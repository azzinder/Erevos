// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! The WireGuard tunnel itself, all inside the app: boringtun speaks WireGuard with the
//! provider's server over one UDP socket, and smoltcp is the small TCP/IP stack on the tunnel's
//! inner side. Nothing of the phone's own network stack is touched, so no VPN permission is asked
//! and no other app is affected.
//!
//! One task owns all of it. A connection asked through [`Tunnel::connect`] comes back as a
//! stream; names are looked up through the tunnel's own name server ([`Tunnel::resolve`]), never
//! the phone's.

use std::collections::{HashMap, VecDeque};
use std::io;
use std::net::{IpAddr, Ipv4Addr, Ipv6Addr, SocketAddr};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use boringtun::noise::{Tunn, TunnResult};
use boringtun::x25519::{PublicKey, StaticSecret};
use smoltcp::iface::{Config, Interface, SocketHandle, SocketSet};
use smoltcp::phy::{Device, DeviceCapabilities, Medium, RxToken, TxToken};
use smoltcp::socket::{dns, tcp};
use smoltcp::time::Instant as StackInstant;
use smoltcp::wire::{DnsQueryType, HardwareAddress, IpAddress, IpCidr, IpEndpoint};
use tokio::io::{AsyncReadExt, AsyncWriteExt, DuplexStream};
use tokio::net::UdpSocket;
use tokio::sync::{mpsc, oneshot, Notify};

use crate::agree::{self, Agreed};
use crate::conf::Conf;
use crate::sender::Sender;

/// How long a connection may take to open.
const OPENING: Duration = Duration::from_secs(20);
/// How long a name may take.
const ASKING: Duration = Duration::from_secs(8);
/// How long a looked-up name is believed.
const NAME_LASTS: Duration = Duration::from_secs(60);
/// After something was sent, the server must be heard within this long (WireGuard's own
/// keepalive, 10 s, and one handshake retry, 5 s): past it the tunnel counts as down.
const HEARD_WITHIN: Duration = Duration::from_secs(15);
/// With nothing open through it, a tunnel sends nothing, and so would not notice its server gone:
/// this often it asks its name server a name, which is something sent that must be answered.
const PROBE_EVERY: Duration = Duration::from_secs(75);
/// The name asked then, when the server's own address in the file is not a name.
const PROBE_NAME: &str = "example.com";
/// How long a provider may take to agree a post-quantum key (`agree`), and the tunnel made with it to
/// be answered. Past either the file's own tunnel goes on, as with a provider that agrees none.
const AGREE_WITHIN: Duration = Duration::from_secs(6);
const SWITCH_WITHIN: Duration = Duration::from_secs(5);
/// When it is asked again after that.
const AGREE_AGAIN: Duration = Duration::from_secs(600);
/// One piece of a stream.
const PIECE: usize = 16 * 1024;
/// What a connection holds of what came and the app has not read yet: the most the far side sends
/// before it hears back, so the most that arrives in one round trip. 128 KB held a server 50 ms away
/// to 20 Mbit/s, however fast the line (#271). Taken from the phone only as it fills.
const ROOM_IN: usize = 1024 * 1024;
/// What it holds of what the app wrote and the far side has not taken yet. How much of it goes at
/// once is [`crate::sender`]'s to say. More than one round trip's worth, since what follows a lost
/// packet waits here until that one is made good.
const ROOM_OUT: usize = 1024 * 1024;
/// With more than this on its way out, only whole packets go: see [`whole_only`].
const LITTLE: usize = 32 * 1024;
/// The name servers when the file names none: Quad9's, asked through the tunnel like any other.
const NAMES_V4: IpAddr = IpAddr::V4(Ipv4Addr::new(9, 9, 9, 9));
const NAMES_V6: IpAddr = IpAddr::V6(Ipv6Addr::new(0x2620, 0xfe, 0, 0, 0, 0, 0, 0xfe));

/// How the tunnel is, for the app to show.
#[derive(Clone, Debug, Default)]
pub struct Live {
    /// The server answered the handshake and has been heard since anything was sent.
    pub up: bool,
    /// Since the last handshake.
    pub handshake: Option<Duration>,
    /// The handshake's round trip, in milliseconds.
    pub rtt: Option<u32>,
    pub sent: usize,
    pub received: usize,
    /// Where the server's name led.
    pub endpoint: Option<SocketAddr>,
    /// The name server in use.
    pub names: Option<IpAddr>,
    /// The server answers, and a post-quantum key is being agreed with it before anything else goes.
    pub agreeing: bool,
    /// The tunnel in use has a key agreed post-quantum.
    pub quantum: bool,
}

enum Cmd {
    Connect(SocketAddr, oneshot::Sender<io::Result<DuplexStream>>),
    Resolve(String, oneshot::Sender<io::Result<Vec<IpAddr>>>),
    Again,
    Stop,
}

/// A running tunnel. Dropping every handle stops it.
#[derive(Clone)]
pub struct Tunnel {
    cmd: mpsc::UnboundedSender<Cmd>,
    wake: Arc<Notify>,
    live: Arc<Mutex<Live>>,
    conf: Arc<Conf>,
}

fn gone() -> io::Error {
    io::Error::new(io::ErrorKind::NotConnected, "the VPN is not running")
}

impl Tunnel {
    /// Starts the tunnel on the runtime this is called in. It keeps trying its server for as long
    /// as it runs.
    pub fn start(conf: Conf) -> Tunnel {
        let (cmd, orders) = mpsc::unbounded_channel();
        let wake = Arc::new(Notify::new());
        let live = Arc::new(Mutex::new(Live::default()));
        let conf = Arc::new(conf);
        tokio::spawn(run(conf.clone(), orders, wake.clone(), live.clone()));
        Tunnel { cmd, wake, live, conf }
    }

    pub fn conf(&self) -> &Conf {
        &self.conf
    }

    pub fn live(&self) -> Live {
        self.live.lock().map(|live| live.clone()).unwrap_or_default()
    }

    /// Whether the tunnel's name server is itself reached through the tunnel. A file that sends
    /// only some networks through it (a company's, say) and names a server outside them, or none,
    /// leaves the names to the phone, as it leaves everything else.
    pub fn names_inside(&self) -> bool {
        name_servers(&self.conf).first().is_some_and(|ip| self.conf.carries(*ip))
    }

    pub fn up(&self) -> bool {
        self.live.lock().map(|live| live.up).unwrap_or(false)
    }

    /// Waits until the tunnel is up, for at most `most`; longer while its server is there and a
    /// post-quantum key is being agreed, which has an end of its own.
    pub async fn wait_up(&self, most: Duration) -> bool {
        let mut until = Instant::now() + most;
        let last = until + AGREE_WITHIN + SWITCH_WITHIN;
        loop {
            if self.up() {
                return true;
            }
            if !most.is_zero() && self.live.lock().is_ok_and(|live| live.agreeing) {
                until = last;
            }
            if Instant::now() >= until {
                return false;
            }
            tokio::time::sleep(Duration::from_millis(50)).await;
        }
    }

    fn order(&self, cmd: Cmd) -> io::Result<()> {
        self.cmd.send(cmd).map_err(|_| gone())?;
        self.wake.notify_one();
        Ok(())
    }

    /// A TCP connection to `to`, through the tunnel.
    pub async fn connect(&self, to: SocketAddr) -> io::Result<DuplexStream> {
        let (reply, answer) = oneshot::channel();
        self.order(Cmd::Connect(to, reply))?;
        answer.await.map_err(|_| gone())?
    }

    /// The addresses of `name`, asked of the tunnel's name server through the tunnel.
    pub async fn resolve(&self, name: &str) -> io::Result<Vec<IpAddr>> {
        let (reply, answer) = oneshot::channel();
        self.order(Cmd::Resolve(name.to_string(), reply))?;
        answer.await.map_err(|_| gone())?
    }

    /// Starts the handshake again now: the user asked, or the network changed.
    pub fn again(&self) {
        let _ = self.order(Cmd::Again);
    }

    pub fn stop(&self) {
        let _ = self.order(Cmd::Stop);
    }
}

/// The stack's network card: two queues of IP packets.
struct Queue {
    rx: VecDeque<Vec<u8>>,
    tx: VecDeque<Vec<u8>>,
    mtu: usize,
}

struct Rx(Vec<u8>);
struct Tx<'a>(&'a mut VecDeque<Vec<u8>>);

impl RxToken for Rx {
    fn consume<R, F: FnOnce(&[u8]) -> R>(self, f: F) -> R {
        f(&self.0)
    }
}

impl TxToken for Tx<'_> {
    fn consume<R, F: FnOnce(&mut [u8]) -> R>(self, len: usize, f: F) -> R {
        let mut packet = vec![0u8; len];
        let result = f(&mut packet);
        self.0.push_back(packet);
        result
    }
}

impl Device for Queue {
    type RxToken<'a> = Rx;
    type TxToken<'a> = Tx<'a>;

    fn receive(&mut self, _now: StackInstant) -> Option<(Rx, Tx<'_>)> {
        let packet = self.rx.pop_front()?;
        Some((Rx(packet), Tx(&mut self.tx)))
    }

    fn transmit(&mut self, _now: StackInstant) -> Option<Tx<'_>> {
        if self.tx.len() < 1024 { Some(Tx(&mut self.tx)) } else { None }
    }

    fn capabilities(&self) -> DeviceCapabilities {
        let mut caps = DeviceCapabilities::default();
        caps.medium = Medium::Ip;
        caps.max_transmission_unit = self.mtu;
        caps
    }
}

/// One connection through the tunnel.
struct Line {
    handle: SocketHandle,
    /// Its port on this side.
    port: u16,
    born: Instant,
    /// Still opening: whoever asked waits here.
    opening: Option<oneshot::Sender<io::Result<DuplexStream>>>,
    /// What the app wrote, on its way out.
    out: Option<mpsc::Receiver<Vec<u8>>>,
    pending: Option<(Vec<u8>, usize)>,
    closed: bool,
    /// What the server sent, on its way to the app.
    back: Option<mpsc::Sender<Vec<u8>>>,
}

struct Asking {
    query: dns::QueryHandle,
    name: String,
    born: Instant,
    /// Asked for an IPv4 address first; an IPv6 one may follow.
    then_v6: bool,
    reply: oneshot::Sender<io::Result<Vec<IpAddr>>>,
}

/// The app's side of a connection and the two small tasks that carry its bytes to and from the
/// tunnel's task.
fn pipes(wake: &Arc<Notify>) -> (DuplexStream, mpsc::Receiver<Vec<u8>>, mpsc::Sender<Vec<u8>>) {
    let (app, ours) = tokio::io::duplex(4 * PIECE);
    let (mut from_app, mut to_app) = tokio::io::split(ours);
    let (out_tx, out_rx) = mpsc::channel::<Vec<u8>>(8);
    let (back_tx, mut back_rx) = mpsc::channel::<Vec<u8>>(8);
    let woke = wake.clone();
    tokio::spawn(async move {
        let mut piece = vec![0u8; PIECE];
        loop {
            match from_app.read(&mut piece).await {
                Ok(0) | Err(_) => break,
                Ok(n) => {
                    if out_tx.send(piece[..n].to_vec()).await.is_err() {
                        break;
                    }
                    woke.notify_one();
                }
            }
        }
        drop(out_tx);
        woke.notify_one();
    });
    let woke = wake.clone();
    tokio::spawn(async move {
        while let Some(piece) = back_rx.recv().await {
            if to_app.write_all(&piece).await.is_err() {
                break;
            }
            woke.notify_one();
        }
        let _ = to_app.shutdown().await;
        drop(back_rx);
        woke.notify_one();
    });
    (app, out_rx, back_tx)
}

/// A connection's end in the stack.
fn line_socket() -> tcp::Socket<'static> {
    let mut socket = tcp::Socket::new(tcp::SocketBuffer::new(vec![0u8; ROOM_IN]), tcp::SocketBuffer::new(vec![0u8; ROOM_OUT]));
    socket.set_keep_alive(Some(smoltcp::time::Duration::from_secs(30)));
    socket.set_timeout(Some(smoltcp::time::Duration::from_secs(90)));
    socket.set_nagle_enabled(false);
    socket
}

/// Whether what is short of a whole packet waits for the rest (Nagle's rule). For a message it must
/// not: its second piece would wait until the far side had answered the first, a round trip more for
/// every request (#271). For a file it must: each small piece sent makes room for as small a one, and
/// the whole of it would go in crumbs.
fn whole_only(waiting: bool, on_its_way: usize) -> bool {
    waiting || on_its_way > LITTLE
}

async fn find(endpoint: &(String, u16)) -> Option<SocketAddr> {
    if let Ok(ip) = endpoint.0.parse::<IpAddr>() {
        return Some(SocketAddr::new(ip, endpoint.1));
    }
    // The provider's own name is the one thing asked of the phone's name server: the tunnel that
    // would carry the question does not exist yet.
    let mut found: Vec<SocketAddr> = tokio::net::lookup_host((endpoint.0.as_str(), endpoint.1)).await.ok()?.collect();
    found.sort_by_key(|addr| addr.is_ipv6());
    found.into_iter().next()
}

/// The name servers a tunnel asks: the file's, of the kinds of address the tunnel has, or Quad9's.
pub(crate) fn name_servers(conf: &Conf) -> Vec<IpAddr> {
    let has_v4 = conf.addresses.iter().any(|net| net.addr.is_ipv4());
    let has_v6 = conf.addresses.iter().any(|net| net.addr.is_ipv6());
    let mut asked: Vec<IpAddr> = conf.dns.iter().copied().filter(|ip| if ip.is_ipv4() { has_v4 } else { has_v6 }).collect();
    if asked.is_empty() {
        asked.push(if has_v4 { NAMES_V4 } else { NAMES_V6 });
    }
    asked.truncate(2);
    asked
}

/// How far a post-quantum key with the provider is.
enum Agreeing {
    /// Not a provider that agrees one, or its file has one already.
    Never,
    /// As soon as the server answers.
    Wanted,
    Asking(oneshot::Receiver<Option<Agreed>>),
    /// The tunnel with the new key, waiting for its first answer.
    Switching(Instant),
    Agreed,
    /// Not this time.
    Failed(Instant),
}

/// The file's own tunnel.
fn plain(conf: &Conf) -> Tunn {
    let secret = StaticSecret::from(conf.private_key);
    Tunn::new(secret, PublicKey::from(conf.public_key), conf.preshared, Some(conf.keepalive), rand::random::<u32>() >> 8, None)
}

/// The tunnel with the keys agreed inside the file's own.
fn agreed_tunnel(conf: &Conf, agreed: Agreed) -> Tunn {
    let secret = StaticSecret::from(agreed.private_key);
    Tunn::new(secret, PublicKey::from(conf.public_key), Some(agreed.preshared), Some(conf.keepalive), rand::random::<u32>() >> 8, None)
}

/// Whether an IPv4 packet, as the stack makes them (no options), is TCP for `to`. The port counts:
/// the provider's name server is at the same address, and what is asked of it waits like the rest.
fn is_for(packet: &[u8], to: SocketAddr) -> bool {
    let IpAddr::V4(ip) = to.ip() else { return false };
    packet.first() == Some(&0x45) && packet.get(9) == Some(&6) && packet.get(16..20) == Some(&ip.octets()[..]) && packet.get(22..24) == Some(&to.port().to_be_bytes()[..])
}

async fn run(conf: Arc<Conf>, mut orders: mpsc::UnboundedReceiver<Cmd>, wake: Arc<Notify>, live: Arc<Mutex<Live>>) {
    let mut tunn = plain(&conf);
    let service = agree::service(&conf);
    let mut agreeing = if service.is_some() { Agreeing::Wanted } else { Agreeing::Never };
    // Nothing but the agreement itself goes through the file's own tunnel meanwhile.
    let mut hold = service.is_some();
    // What the tunnel asks of itself, beside `orders`.
    let mut own: VecDeque<Cmd> = VecDeque::new();

    let has_v4 = conf.addresses.iter().any(|net| net.addr.is_ipv4());
    let has_v6 = conf.addresses.iter().any(|net| net.addr.is_ipv6());
    let names = name_servers(&conf);

    let mut card = Queue { rx: VecDeque::new(), tx: VecDeque::new(), mtu: usize::from(conf.mtu) };
    let mut config = Config::new(HardwareAddress::Ip);
    config.random_seed = rand::random();
    let mut iface = Interface::new(config, &mut card, StackInstant::now());
    iface.update_ip_addrs(|addrs| {
        for net in conf.addresses.iter().take(4) {
            let _ = addrs.push(IpCidr::new(IpAddress::from(net.addr), net.bits));
        }
    });
    // A tunnel has no neighbours and no gateway: every packet goes into it as it is. The stack
    // only wants a route to exist.
    if has_v4 {
        let _ = iface.routes_mut().add_default_ipv4_route(Ipv4Addr::new(0, 0, 0, 1));
    }
    if has_v6 {
        let _ = iface.routes_mut().add_default_ipv6_route(Ipv6Addr::new(0xfe80, 0, 0, 0, 0, 0, 0, 1));
    }
    let mut sockets = SocketSet::new(vec![]);
    let name_servers: Vec<IpAddress> = names.iter().map(|ip| IpAddress::from(*ip)).collect();
    let names_handle = sockets.add(dns::Socket::new(&name_servers, vec![]));

    let mut endpoint = find(&conf.endpoint).await;
    let mut udp = bind(endpoint).await;
    if let Ok(mut live) = live.lock() {
        live.endpoint = endpoint;
        live.names = names.first().copied();
    }

    let mut lines: Vec<Line> = Vec::new();
    let mut sender = Sender::default();
    let mut asking: Vec<Asking> = Vec::new();
    let mut known: HashMap<String, (Vec<IpAddr>, Instant)> = HashMap::new();
    let mut port: u16 = 49152 + (rand::random::<u16>() % 16000);
    let mut datagram = vec![0u8; 65536];
    let mut out = vec![0u8; 65536];
    let mut outbox: Vec<Vec<u8>> = Vec::new();
    let mut last_timers = Instant::now() - Duration::from_secs(1);
    // Since something was sent with nothing heard after it.
    let mut unheard: Option<Instant> = None;
    let mut found_at = Instant::now();
    let mut shake = true;
    // The quiet tunnel's question (PROBE_EVERY), its answer awaited here so that it is not dropped.
    let probes = names.first().is_some_and(|ip| conf.carries(*ip));
    let probe_name = if conf.endpoint.0.parse::<IpAddr>().is_ok() || conf.endpoint.0.starts_with('[') { PROBE_NAME.to_string() } else { conf.endpoint.0.trim_end_matches('.').to_ascii_lowercase() };
    let mut probed = Instant::now();
    let mut _probe: Option<oneshot::Receiver<io::Result<Vec<IpAddr>>>> = None;

    loop {
        let mut busy = false;

        // The first handshake, and each one asked for by hand.
        if std::mem::take(&mut shake) {
            if let TunnResult::WriteToNetwork(packet) = tunn.format_handshake_initiation(&mut out, false) {
                outbox.push(packet.to_vec());
            }
        }

        // What the server sent.
        if let Some(udp) = udp.as_ref() {
            for _ in 0..64 {
                let Ok((n, from)) = udp.try_recv_from(&mut datagram) else { break };
                busy = true;
                let mut first = true;
                loop {
                    let result = if first { tunn.decapsulate(Some(from.ip()), &datagram[..n], &mut out) } else { tunn.decapsulate(None, &[], &mut out) };
                    first = false;
                    match result {
                        TunnResult::WriteToNetwork(packet) => {
                            unheard = None;
                            outbox.push(packet.to_vec());
                            continue;
                        }
                        TunnResult::WriteToTunnelV4(packet, src) => {
                            unheard = None;
                            // Only what the file lets this server speak for.
                            if conf.carries(IpAddr::V4(src)) && card.rx.len() < 1024 {
                                sender.heard(packet, Instant::now());
                                card.rx.push_back(packet.to_vec());
                            }
                        }
                        TunnResult::WriteToTunnelV6(packet, src) => {
                            unheard = None;
                            if conf.carries(IpAddr::V6(src)) && card.rx.len() < 1024 {
                                sender.heard(packet, Instant::now());
                                card.rx.push_back(packet.to_vec());
                            }
                        }
                        TunnResult::Done => unheard = None,
                        TunnResult::Err(_) => {}
                    }
                    break;
                }
            }
        }

        // The post-quantum key: asked for once the server answers, and the tunnel changed to it.
        // The app's connections go on over the change, as only what carries them is another.
        if let Some(service) = service {
            let shaken = tunn.stats().0.is_some();
            let quiet = unheard.is_some_and(|since| since.elapsed() >= HEARD_WITHIN);
            let next = match &mut agreeing {
                Agreeing::Wanted if shaken => {
                    let (reply, line) = oneshot::channel();
                    own.push_back(Cmd::Connect(service, reply));
                    let (done, answer) = oneshot::channel();
                    let (parent, woke) = (conf.private_key, wake.clone());
                    tokio::spawn(async move {
                        let asked = async { agree::ask(line.await.map_err(|_| gone())??, parent).await };
                        let agreed = tokio::time::timeout(AGREE_WITHIN, asked).await.ok().and_then(Result::ok);
                        let _ = done.send(agreed);
                        woke.notify_one();
                    });
                    Some(Agreeing::Asking(answer))
                }
                Agreeing::Asking(answer) => match answer.try_recv() {
                    Ok(Some(agreed)) => {
                        tunn = agreed_tunnel(&conf, agreed);
                        shake = true;
                        unheard = None;
                        Some(Agreeing::Switching(Instant::now()))
                    }
                    Err(oneshot::error::TryRecvError::Empty) => None,
                    Ok(None) | Err(oneshot::error::TryRecvError::Closed) => Some(Agreeing::Failed(Instant::now())),
                },
                Agreeing::Switching(_) if shaken => Some(Agreeing::Agreed),
                Agreeing::Switching(since) if since.elapsed() >= SWITCH_WITHIN => {
                    tunn = plain(&conf);
                    shake = true;
                    unheard = None;
                    Some(Agreeing::Failed(Instant::now()))
                }
                // The server let go of it (it started again, say), or is not there: from the start.
                Agreeing::Agreed if quiet || !shaken => {
                    tunn = plain(&conf);
                    shake = true;
                    unheard = None;
                    hold = true;
                    Some(Agreeing::Wanted)
                }
                Agreeing::Failed(at) if at.elapsed() >= AGREE_AGAIN && shaken => Some(Agreeing::Wanted),
                _ => None,
            };
            if let Some(next) = next {
                busy = true;
                hold &= !matches!(next, Agreeing::Agreed | Agreeing::Failed(_));
                agreeing = next;
            }
        }

        // What the app asks.
        loop {
            match own.pop_front().map_or_else(|| orders.try_recv(), Ok) {
                Ok(Cmd::Connect(to, reply)) => {
                    busy = true;
                    let fits = if to.is_ipv4() { has_v4 } else { has_v6 };
                    if !fits {
                        let _ = reply.send(Err(io::Error::new(io::ErrorKind::AddrNotAvailable, "the VPN has no address of that kind")));
                        continue;
                    }
                    let mut socket = line_socket();
                    port = if port >= 65000 { 49152 } else { port + 1 };
                    match socket.connect(iface.context(), IpEndpoint::from(to), port) {
                        Ok(()) => {
                            let handle = sockets.add(socket);
                            lines.push(Line { handle, port, born: Instant::now(), opening: Some(reply), out: None, pending: None, closed: false, back: None });
                        }
                        Err(_) => {
                            let _ = reply.send(Err(io::Error::new(io::ErrorKind::AddrNotAvailable, "the VPN cannot reach that address")));
                        }
                    }
                }
                Ok(Cmd::Resolve(name, reply)) => {
                    busy = true;
                    let name = name.trim_end_matches('.').to_ascii_lowercase();
                    if let Some((addrs, at)) = known.get(&name) {
                        if at.elapsed() < NAME_LASTS {
                            let _ = reply.send(Ok(addrs.clone()));
                            continue;
                        }
                    }
                    let kind = if has_v4 { DnsQueryType::A } else { DnsQueryType::Aaaa };
                    match sockets.get_mut::<dns::Socket>(names_handle).start_query(iface.context(), &name, kind) {
                        Ok(query) => asking.push(Asking { query, name, born: Instant::now(), then_v6: has_v4 && has_v6, reply }),
                        Err(_) => {
                            let _ = reply.send(Err(io::Error::new(io::ErrorKind::InvalidInput, "not a name")));
                        }
                    }
                }
                Ok(Cmd::Again) => {
                    busy = true;
                    endpoint = find(&conf.endpoint).await.or(endpoint);
                    udp = bind(endpoint).await;
                    found_at = Instant::now();
                    shake = true;
                    // A server keeps a tunnel agreed before only while it is used: it is agreed anew.
                    if service.is_some() {
                        tunn = plain(&conf);
                        agreeing = Agreeing::Wanted;
                        hold = true;
                        unheard = None;
                    }
                }
                Ok(Cmd::Stop) | Err(mpsc::error::TryRecvError::Disconnected) => {
                    for line in lines.drain(..) {
                        if let Some(reply) = line.opening {
                            let _ = reply.send(Err(gone()));
                        }
                    }
                    for one in asking.drain(..) {
                        let _ = one.reply.send(Err(gone()));
                    }
                    if let Ok(mut live) = live.lock() {
                        *live = Live::default();
                    }
                    return;
                }
                Err(mpsc::error::TryRecvError::Empty) => break,
            }
        }

        // What the app wrote goes into its connection.
        for line in lines.iter_mut() {
            let socket = sockets.get_mut::<tcp::Socket>(line.handle);
            for _ in 0..8 {
                if line.pending.is_none() {
                    match line.out.as_mut().map(|out| out.try_recv()) {
                        Some(Ok(piece)) => line.pending = Some((piece, 0)),
                        Some(Err(mpsc::error::TryRecvError::Disconnected)) => {
                            line.out = None;
                            if !line.closed {
                                line.closed = true;
                                socket.close();
                                busy = true;
                            }
                        }
                        _ => {}
                    }
                }
                let Some((piece, at)) = line.pending.as_mut() else { break };
                if !socket.may_send() {
                    line.pending = None;
                    break;
                }
                if !socket.can_send() {
                    break;
                }
                let n = socket.send_slice(&piece[*at..]).unwrap_or(0);
                if n == 0 {
                    break;
                }
                busy = true;
                *at += n;
                if *at == piece.len() {
                    line.pending = None;
                }
            }
            socket.set_nagle_enabled(whole_only(line.pending.is_some(), socket.send_queue()));
        }

        iface.poll(StackInstant::now(), &mut card, &mut sockets);

        // What came back goes to the app; connections open and end.
        let mut ended: Vec<SocketHandle> = Vec::new();
        for line in lines.iter_mut() {
            let socket = sockets.get_mut::<tcp::Socket>(line.handle);
            let state = socket.state();
            if line.opening.is_some() {
                let refused = state == tcp::State::Closed;
                let late = line.born.elapsed() > OPENING;
                let dropped = line.opening.as_ref().is_some_and(|reply| reply.is_closed());
                if refused || late || dropped {
                    socket.abort();
                    let kind = if late { io::ErrorKind::TimedOut } else { io::ErrorKind::ConnectionRefused };
                    let _ = line.opening.take().map(|reply| reply.send(Err(io::Error::new(kind, "no connection through the VPN"))));
                    ended.push(line.handle);
                    busy = true;
                    continue;
                }
                if matches!(state, tcp::State::SynSent | tcp::State::SynReceived | tcp::State::Listen) {
                    continue;
                }
                let (app, out_rx, back_tx) = pipes(&wake);
                line.out = Some(out_rx);
                line.back = Some(back_tx);
                busy = true;
                if line.opening.take().map(|reply| reply.send(Ok(app)).is_err()).unwrap_or(true) {
                    socket.abort();
                    ended.push(line.handle);
                    continue;
                }
            }
            if let Some(back) = line.back.as_ref() {
                if back.is_closed() {
                    // The app let go of the connection.
                    socket.abort();
                    line.back = None;
                    line.out = None;
                    busy = true;
                } else {
                    while socket.can_recv() {
                        let Ok(permit) = back.try_reserve() else { break };
                        let mut piece = vec![0u8; PIECE];
                        let n = socket.recv_slice(&mut piece).unwrap_or(0);
                        if n == 0 {
                            break;
                        }
                        piece.truncate(n);
                        permit.send(piece);
                        busy = true;
                    }
                    if !socket.may_recv() && !socket.can_recv() {
                        line.back = None;
                        busy = true;
                    }
                }
            }
            if line.back.is_none() && matches!(socket.state(), tcp::State::Closed | tcp::State::TimeWait) {
                ended.push(line.handle);
            }
        }
        if !ended.is_empty() {
            lines.retain(|line| !ended.contains(&line.handle));
            for handle in ended {
                sockets.remove(handle);
            }
            sender.keep(|port| lines.iter().any(|line| line.port == port));
        }

        // Names.
        if !asking.is_empty() {
            let mut still = Vec::with_capacity(asking.len());
            for mut one in asking.drain(..) {
                let names_socket = sockets.get_mut::<dns::Socket>(names_handle);
                if one.reply.is_closed() {
                    names_socket.cancel_query(one.query);
                    continue;
                }
                match names_socket.get_query_result(one.query) {
                    Ok(found) => {
                        let addrs: Vec<IpAddr> = found.iter().map(|ip| IpAddr::from(*ip)).collect();
                        if known.len() >= 256 {
                            known.clear();
                        }
                        known.insert(one.name, (addrs.clone(), Instant::now()));
                        let _ = one.reply.send(Ok(addrs));
                        busy = true;
                    }
                    Err(dns::GetQueryResultError::Pending) if one.born.elapsed() < ASKING => still.push(one),
                    Err(dns::GetQueryResultError::Pending) => {
                        names_socket.cancel_query(one.query);
                        let _ = one.reply.send(Err(io::Error::new(io::ErrorKind::TimedOut, "the VPN's name server did not answer")));
                    }
                    Err(_) if one.then_v6 => match names_socket.start_query(iface.context(), &one.name, DnsQueryType::Aaaa) {
                        Ok(query) => {
                            one.query = query;
                            one.then_v6 = false;
                            still.push(one);
                            busy = true;
                        }
                        Err(_) => {
                            let _ = one.reply.send(Err(io::Error::new(io::ErrorKind::NotFound, "no such name")));
                        }
                    },
                    Err(_) => {
                        let _ = one.reply.send(Err(io::Error::new(io::ErrorKind::NotFound, "no such name")));
                    }
                }
            }
            asking = still;
        }

        // What the stack wants sent goes into WireGuard.
        let now = Instant::now();
        let open = |packet: &[u8]| !hold || service.is_some_and(|service| is_for(packet, service));
        let mut going: Vec<Vec<u8>> = Vec::new();
        while let Some(packet) = card.tx.pop_front() {
            busy = true;
            // Held: the stack sends it again, and it goes when the key is agreed.
            going.extend(sender.take(packet, now).filter(|packet| open(packet)));
        }
        sender.give(now, open, &mut going);
        for packet in going {
            busy = true;
            if out.len() < packet.len() + 64 {
                continue;
            }
            if let TunnResult::WriteToNetwork(sealed) = tunn.encapsulate(&packet, &mut out) {
                outbox.push(sealed.to_vec());
                unheard.get_or_insert_with(Instant::now);
            }
        }

        // Something is sent through a tunnel that has been quiet, to hear whether its server is there.
        if !lines.is_empty() || !asking.is_empty() {
            probed = Instant::now();
        } else if probes && probed.elapsed() >= PROBE_EVERY && tunn.stats().0.is_some() {
            probed = Instant::now();
            let kind = if has_v4 { DnsQueryType::A } else { DnsQueryType::Aaaa };
            if let Ok(query) = sockets.get_mut::<dns::Socket>(names_handle).start_query(iface.context(), &probe_name, kind) {
                let (reply, answer) = oneshot::channel();
                _probe = Some(answer);
                asking.push(Asking { query, name: probe_name.clone(), born: Instant::now(), then_v6: false, reply });
                busy = true;
            }
        }

        // WireGuard's own clock.
        let idle = lines.is_empty() && asking.is_empty();
        let every = if idle { Duration::from_secs(1) } else { Duration::from_millis(250) };
        if last_timers.elapsed() >= every {
            last_timers = Instant::now();
            match tunn.update_timers(&mut out) {
                TunnResult::WriteToNetwork(packet) => outbox.push(packet.to_vec()),
                TunnResult::Err(_) => {
                    // It gave up after a minute and a half: the server's name may lead elsewhere
                    // by now. It is looked up again, and the tunnel goes on trying.
                    if found_at.elapsed() > Duration::from_secs(30) {
                        endpoint = find(&conf.endpoint).await.or(endpoint);
                        udp = bind(endpoint).await;
                        found_at = Instant::now();
                    }
                    shake = true;
                }
                _ => {}
            }
            if endpoint.is_none() && found_at.elapsed() > Duration::from_secs(5) {
                // No network when it started, or the name did not answer: it asks again.
                endpoint = find(&conf.endpoint).await;
                udp = bind(endpoint).await;
                found_at = Instant::now();
                shake = endpoint.is_some();
            }
        }
        // How it is, said at once: whoever waits for "up" is waiting to send.
        {
            let (handshake, sent, received, _, rtt) = tunn.stats();
            let up = !hold && handshake.is_some() && unheard.is_none_or(|since| since.elapsed() < HEARD_WITHIN);
            if let Ok(mut live) = live.lock() {
                live.up = up;
                live.agreeing = hold && !matches!(agreeing, Agreeing::Wanted);
                live.quantum = matches!(agreeing, Agreeing::Agreed);
                live.handshake = handshake;
                live.rtt = rtt;
                live.sent = sent;
                live.received = received;
                live.endpoint = endpoint;
            }
        }

        if !outbox.is_empty() {
            busy = true;
            if let (Some(udp), Some(to)) = (udp.as_ref(), endpoint) {
                for packet in outbox.drain(..) {
                    let _ = udp.send_to(&packet, to).await;
                }
            } else {
                outbox.clear();
            }
        }

        if busy {
            tokio::task::yield_now().await;
            continue;
        }
        let stack = iface.poll_delay(StackInstant::now(), &sockets).map(|wait| Duration::from_micros(wait.total_micros()));
        let due = sender.due(Instant::now()).unwrap_or(every);
        let wait = stack.unwrap_or(every).min(every).min(due).max(Duration::from_millis(1));
        tokio::select! {
            _ = async { match udp.as_ref() { Some(udp) => { let _ = udp.readable().await; } None => std::future::pending::<()>().await } } => {}
            _ = wake.notified() => {}
            _ = tokio::time::sleep(wait) => {}
        }
    }
}

async fn bind(endpoint: Option<SocketAddr>) -> Option<UdpSocket> {
    let local: SocketAddr = match endpoint? {
        SocketAddr::V4(_) => (Ipv4Addr::UNSPECIFIED, 0).into(),
        SocketAddr::V6(_) => (Ipv6Addr::UNSPECIFIED, 0).into(),
    };
    UdpSocket::bind(local).await.ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_message_goes_at_once_and_a_file_in_whole_packets() {
        assert!(!line_socket().nagle_enabled());
        assert!(!whole_only(false, 0));
        assert!(!whole_only(false, 1500));
        // A file: more waits than there is room for, or much is on its way.
        assert!(whole_only(true, 0));
        assert!(whole_only(false, ROOM_OUT));
    }
}
