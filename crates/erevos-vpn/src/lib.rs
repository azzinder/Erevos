// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! A VPN for the app alone. What the app sends goes out through a provider's WireGuard server
//! ([`tunnel`], all of it inside the app: no VPN permission, no other app touched), or through a
//! SOCKS5 or HTTPS proxy ([`upstream`]). The rest of the phone goes on as it was.
//!
//! Everything in the app reaches it the same way: a door on `127.0.0.1` that speaks HTTP's
//! CONNECT ([`door`]), opened only with a secret the app keeps, because other apps on the phone
//! can knock on it too. Rust code in the same process asks [`dial`] instead.
//!
//! "Never without the VPN" is not a rule checked on the side: with it on, when the tunnel or the
//! proxy is down the door answers 503 and opens nothing, so nothing leaves the phone the direct
//! way. With it off, the same moment opens a direct connection instead.
//!
//! Where a connection goes ([`Vpn::dial`]):
//! - to this device itself (`localhost`, `127.0.0.1`): straight, it never leaves the device;
//! - WireGuard: what the file's `AllowedIPs` holds goes through the tunnel and the rest straight,
//!   as the file asks; names are looked up by the tunnel's name server, through the tunnel;
//!   an address of a kind the file leaves no way for (IPv6, with a file that sends all of IPv4
//!   and names no IPv6) is not reached at all, as straight would show the phone's own;
//! - with "home devices outside the VPN" on, an address of the home network (192.168.x.x and the
//!   like) goes straight, unless the file names that network on purpose;
//! - a proxy: everything else through it, by name.
//!
//! With a provider that agrees a post-quantum key inside its tunnel ([`agree`]), nothing but that
//! goes through until it has, or has not within a few seconds.
//!
//! A call can use no door: [`forward`] lends it a port on `127.0.0.1` that leads to its call
//! server alone, by the same rules.

mod agree;
pub mod conf;
pub mod door;
pub mod forward;
mod sender;
pub mod stun;
pub mod shadow;
pub mod tunnel;
pub mod upstream;

use std::io;
use std::net::IpAddr;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::Duration;

use tokio::io::{AsyncRead, AsyncWrite};
use tokio::net::TcpStream;

pub use conf::{parse as parse_conf, Conf, ConfError};
pub use tunnel::Tunnel;
pub use upstream::{Kind, Proxy};

/// A connection, whichever way it went.
pub trait Io: AsyncRead + AsyncWrite + Unpin + Send {}
impl<T: AsyncRead + AsyncWrite + Unpin + Send> Io for T {}
pub type Line = Box<dyn Io>;

/// How long a connection waits for a tunnel that is still shaking hands.
const WAIT_UP: Duration = Duration::from_secs(4);

/// How often a server that does not answer is asked again while the spare proxy carries things.
const ASK_AGAIN: Duration = Duration::from_secs(20);

/// The kind of the error that says "the VPN is down and nothing may go without it".
pub const DOWN: io::ErrorKind = io::ErrorKind::NotConnected;

fn down() -> io::Error {
    io::Error::new(DOWN, "vpn-down")
}

pub enum Way {
    Wire(Conf),
    Proxy(Proxy),
}

pub struct Settings {
    pub way: Way,
    /// "Never without the VPN": when it is down, nothing goes.
    pub never_without: bool,
    /// Devices of the home network are reached straight.
    pub home_direct: bool,
    /// A proxy to go through while the WireGuard server does not answer; unused with a proxy as the way.
    pub spare: Option<Proxy>,
}

enum Running {
    Wire(Tunnel),
    Proxy(Proxy, AtomicBool),
}

/// What the door and [`dial`] share.
pub(crate) struct Core {
    way: Running,
    never_without: bool,
    home_direct: bool,
    /// The spare proxy, and whether what was last sent went through it, and whether it answered.
    spare: Option<Proxy>,
    on_spare: AtomicBool,
    spare_up: Arc<AtomicBool>,
    /// When the quiet server was last asked again, while the spare carries things.
    asked_again: Mutex<Option<std::time::Instant>>,
}

/// How it is, for the app.
#[derive(Clone, Debug, Default)]
pub struct Status {
    /// "wire" or "proxy".
    pub kind: &'static str,
    pub up: bool,
    pub handshake: Option<Duration>,
    pub rtt: Option<u32>,
    pub sent: usize,
    pub received: usize,
    pub endpoint: Option<String>,
    pub names: Option<String>,
    /// The tunnel's keys hold one agreed post-quantum with the provider.
    pub quantum: bool,
    pub port: u16,
    /// WireGuard does not answer and the spare proxy carries what is sent (then `up` says whether the proxy answers).
    pub spare: bool,
}

/// An address of a home or office network, or of the link itself.
pub fn is_home(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(ip) => ip.is_private() || ip.is_link_local(),
        IpAddr::V6(ip) => (ip.segments()[0] & 0xfe00) == 0xfc00 || (ip.segments()[0] & 0xffc0) == 0xfe80,
    }
}

fn literal(host: &str) -> Option<IpAddr> {
    host.trim_start_matches('[').trim_end_matches(']').parse().ok()
}

pub(crate) fn is_self(host: &str) -> bool {
    host.eq_ignore_ascii_case("localhost") || literal(host).is_some_and(|ip| ip.is_loopback())
}

/// How long a place may take to answer a connection, or a proxy its greeting.
pub(crate) const ANSWER: Duration = Duration::from_secs(20);

fn no_way() -> io::Error {
    io::Error::new(io::ErrorKind::AddrNotAvailable, "the VPN has no way to that kind of address")
}

fn slow() -> io::Error {
    io::Error::new(io::ErrorKind::TimedOut, "no answer")
}

async fn straight(host: &str, port: u16) -> io::Result<Line> {
    let host = host.trim_start_matches('[').trim_end_matches(']');
    let stream = tokio::time::timeout(ANSWER, TcpStream::connect((host, port))).await.map_err(|_| slow())??;
    let _ = stream.set_nodelay(true);
    Ok(Box::new(stream))
}

impl Core {
    /// Whether `ip` goes through the tunnel of `conf`.
    fn carried(&self, conf: &Conf, ip: IpAddr) -> bool {
        if self.home_direct && is_home(ip) {
            // Only when the file names that network itself, not when it says "everything".
            return conf.allowed.iter().any(|net| net.bits > 0 && net.holds(ip));
        }
        conf.carries(ip)
    }

    async fn dial(&self, host: &str, port: u16) -> io::Result<Line> {
        if is_self(host) {
            return straight(host, port).await;
        }
        match &self.way {
            Running::Wire(tunnel) => {
                let conf = tunnel.conf();
                if let Some(ip) = literal(host) {
                    if !ip.is_loopback() && conf.shuts(ip) && !(self.home_direct && is_home(ip)) {
                        return Err(no_way());
                    }
                    if !self.carried(conf, ip) {
                        return straight(host, port).await;
                    }
                }
                // Already on the spare proxy: each connection does not wait again for a server known to be quiet.
                let wait = if self.spare.is_some() && self.on_spare.load(Ordering::Relaxed) { Duration::ZERO } else { WAIT_UP };
                if !tunnel.wait_up(wait).await {
                    let Some(spare) = &self.spare else {
                        return if self.never_without { Err(down()) } else { straight(host, port).await };
                    };
                    // An address of a home network that came this far is one the file itself sends
                    // through the tunnel: the person's own home, behind WireGuard. A proxy somewhere
                    // else does not lead there, and straight would knock at whatever answers to that
                    // address on the Wi-Fi the phone happens to be on. It waits for the tunnel.
                    if literal(host).is_some_and(is_home) {
                        return if self.never_without { Err(down()) } else { straight(host, port).await };
                    }
                    // Everything else the tunnel would carry, by name: the proxy looks names up itself.
                    self.on_spare.store(true, Ordering::Relaxed);
                    // The way back: a quiet tunnel that nothing is sent through would not notice its
                    // server answering again, so it is asked, now and then, as the button does.
                    if let Ok(mut asked) = self.asked_again.lock() {
                        if asked.is_none_or(|at| at.elapsed() >= ASK_AGAIN) {
                            *asked = Some(std::time::Instant::now());
                            tunnel.again();
                        }
                    }
                    // A Shadowsocks server says nothing as a connection opens, not even to a wrong key: its
                    // connection says it is up once an answer opens. Silence is not taken as down, nor as
                    // leave to go straight: it may be the place asked for that does not answer.
                    let says = spare.kind != Kind::Shadowsocks;
                    return match upstream::through(spare, host, port, &self.spare_up).await {
                        Ok(line) => {
                            if says {
                                self.spare_up.store(true, Ordering::Relaxed);
                            }
                            Ok(line)
                        }
                        Err(upstream::Fail::Target(e)) => {
                            if says {
                                self.spare_up.store(true, Ordering::Relaxed);
                            }
                            Err(e)
                        }
                        Err(upstream::Fail::Proxy(_)) => {
                            self.spare_up.store(false, Ordering::Relaxed);
                            if self.never_without {
                                Err(down())
                            } else {
                                straight(host, port).await
                            }
                        }
                    };
                }
                // The server answers (again): back through the tunnel.
                self.on_spare.store(false, Ordering::Relaxed);
                let addrs = match literal(host) {
                    Some(ip) => vec![ip],
                    // A file that sends only some networks through the tunnel, its name server not
                    // among them, leaves the names to the phone as it leaves the rest.
                    None if !tunnel.names_inside() => {
                        let found = tokio::time::timeout(ANSWER, tokio::net::lookup_host((host, port))).await.map_err(|_| slow())??;
                        found.map(|at| at.ip()).collect()
                    }
                    None => tunnel.resolve(host).await?,
                };
                // An address of a kind the file leaves no way for is passed over, not reached straight.
                let addrs: Vec<IpAddr> = addrs.into_iter().filter(|ip| !conf.shuts(*ip) || (self.home_direct && is_home(*ip))).collect();
                let mut last = if addrs.is_empty() { no_way() } else { io::Error::new(io::ErrorKind::NotFound, "no such name") };
                for ip in addrs.into_iter().take(2) {
                    let line: io::Result<Line> = if self.carried(conf, ip) {
                        tunnel.connect((ip, port).into()).await.map(|stream| Box::new(stream) as Line)
                    } else {
                        straight(&ip.to_string(), port).await
                    };
                    match line {
                        Ok(line) => return Ok(line),
                        Err(e) => last = e,
                    }
                }
                Err(last)
            }
            Running::Proxy(proxy, up) => {
                if self.home_direct && literal(host).is_some_and(is_home) {
                    return straight(host, port).await;
                }
                match upstream::through(proxy, host, port, &Arc::default()).await {
                    Ok(line) => {
                        up.store(true, Ordering::Relaxed);
                        Ok(line)
                    }
                    Err(upstream::Fail::Target(e)) => {
                        up.store(true, Ordering::Relaxed);
                        Err(e)
                    }
                    Err(upstream::Fail::Proxy(_)) => {
                        up.store(false, Ordering::Relaxed);
                        if self.never_without {
                            Err(down())
                        } else {
                            straight(host, port).await
                        }
                    }
                }
            }
        }
    }
}

/// A running VPN: its way out and its door. Dropping it closes both.
pub struct Vpn {
    core: Arc<Core>,
    port: u16,
    token: String,
    door: tokio::task::JoinHandle<()>,
    forwards: forward::Forwards,
}

impl Vpn {
    /// Opens the way out and the door. Call inside a runtime.
    pub async fn open(settings: Settings) -> io::Result<Vpn> {
        let way = match settings.way {
            Way::Wire(conf) => Running::Wire(Tunnel::start(conf)),
            Way::Proxy(proxy) => Running::Proxy(proxy, AtomicBool::new(true)),
        };
        let spare = if matches!(way, Running::Wire(_)) { settings.spare } else { None };
        let core = Arc::new(Core { way, never_without: settings.never_without, home_direct: settings.home_direct, spare, on_spare: AtomicBool::new(false), spare_up: Arc::default(), asked_again: Mutex::new(None) });
        let listener = tokio::net::TcpListener::bind(("127.0.0.1", 0)).await?;
        let port = listener.local_addr()?.port();
        let secret: [u8; 24] = rand::random();
        let token: String = secret.iter().map(|b| format!("{b:02x}")).collect();
        let door = tokio::spawn(door::serve(listener, core.clone(), token.clone()));
        Ok(Vpn { core, port, token, door, forwards: forward::Forwards::default() })
    }

    /// The door's port on 127.0.0.1.
    pub fn port(&self) -> u16 {
        self.port
    }

    /// What opens the door: the password of `Proxy-Authorization: Basic`, with the name `erevos`,
    /// and of SOCKS5 under any name.
    pub fn token(&self) -> &str {
        &self.token
    }

    pub async fn dial(&self, host: &str, port: u16) -> io::Result<Line> {
        self.core.dial(host, port).await
    }

    /// A port on 127.0.0.1 that leads to `host:port` the VPN's way, for a call ([`forward`]). With
    /// `tls` the VPN speaks TLS to the server itself, checking its certificate for `host`, and the
    /// caller speaks to the port in the clear. Asked again for the same place, the same port.
    pub async fn forward(&self, host: &str, port: u16, tls: bool) -> io::Result<u16> {
        self.forwards.lend(&self.core, host, port, tls.then(forward::trusted)).await
    }

    /// As [`Vpn::forward`] with TLS, checking the certificate against `trust`: for the tests, which
    /// have no certificate the world trusts.
    #[doc(hidden)]
    pub async fn forward_trusting(&self, host: &str, port: u16, trust: Arc<tokio_rustls::rustls::ClientConfig>) -> io::Result<u16> {
        self.forwards.lend(&self.core, host, port, Some(trust)).await
    }

    pub fn status(&self) -> Status {
        match &self.core.way {
            Running::Wire(tunnel) => {
                let live = tunnel.live();
                // The tunnel's own word first: it may be up again before anything is sent through it.
                let spare = !live.up && self.core.spare.is_some() && self.core.on_spare.load(Ordering::Relaxed);
                Status {
                    kind: "wire",
                    up: live.up || (spare && self.core.spare_up.load(Ordering::Relaxed)),
                    spare,
                    handshake: live.handshake,
                    rtt: live.rtt,
                    sent: live.sent,
                    received: live.received,
                    endpoint: live.endpoint.map(|addr| addr.to_string()),
                    names: live.names.map(|ip| ip.to_string()),
                    quantum: live.quantum,
                    port: self.port,
                }
            }
            Running::Proxy(proxy, up) => Status { kind: "proxy", up: up.load(Ordering::Relaxed), endpoint: Some(format!("{}:{}", proxy.host, proxy.port)), port: self.port, ..Status::default() },
        }
    }

    /// Try the server again now.
    pub fn again(&self) {
        if let Running::Wire(tunnel) = &self.core.way {
            tunnel.again();
        }
    }
}

impl Drop for Vpn {
    fn drop(&mut self) {
        self.door.abort();
        if let Running::Wire(tunnel) = &self.core.way {
            tunnel.stop();
        }
    }
}

// The one VPN of the app, for the code that cannot be handed one.

static RUNTIME: OnceLock<tokio::runtime::Runtime> = OnceLock::new();
static NOW: Mutex<Option<Arc<Vpn>>> = Mutex::new(None);

fn runtime() -> io::Result<&'static tokio::runtime::Runtime> {
    if let Some(rt) = RUNTIME.get() {
        return Ok(rt);
    }
    let rt = tokio::runtime::Builder::new_multi_thread().worker_threads(2).thread_name("erevos-vpn").enable_all().build()?;
    Ok(RUNTIME.get_or_init(|| rt))
}

pub fn current() -> Option<Arc<Vpn>> {
    NOW.lock().ok()?.clone()
}

/// Starts the app's VPN, in place of the one running. Answers the door's port and its secret.
pub fn start(settings: Settings) -> io::Result<(u16, String)> {
    let rt = runtime()?;
    let vpn = Arc::new(rt.block_on(Vpn::open(settings))?);
    let door = (vpn.port(), vpn.token().to_string());
    let before = NOW.lock().map_err(|_| io::Error::other("poisoned"))?.replace(vpn);
    if let Some(before) = before {
        rt.block_on(async move { drop(before) });
    }
    Ok(door)
}

pub fn stop() {
    let before = NOW.lock().ok().and_then(|mut now| now.take());
    if let (Some(before), Ok(rt)) = (before, runtime()) {
        rt.block_on(async move { drop(before) });
    }
}

pub fn status() -> Option<Status> {
    current().map(|vpn| vpn.status())
}

pub fn again() {
    if let Some(vpn) = current() {
        vpn.again();
    }
}

/// A port on 127.0.0.1 that leads to `host:port` through the VPN ([`Vpn::forward`]); `None` when
/// no VPN runs.
pub fn forward(host: &str, port: u16, tls: bool) -> io::Result<Option<u16>> {
    let Some(vpn) = current() else { return Ok(None) };
    runtime()?.block_on(vpn.forward(host, port, tls)).map(Some)
}

/// A connection for Rust code in the app: through the VPN when one runs, straight when none does.
pub async fn dial(host: &str, port: u16) -> io::Result<Line> {
    match current() {
        Some(vpn) => vpn.dial(host, port).await,
        None => straight(host, port).await,
    }
}

/// The address a call server (`host:port`, STUN over TCP) sees: through the VPN, or straight when
/// `through` is false (asked once before the VPN turns on, so the two can be told apart). Never
/// straight while a VPN runs: that would show the server the very address the VPN hides.
pub fn seen(host: &str, port: u16, through: bool) -> io::Result<IpAddr> {
    let rt = runtime()?;
    rt.block_on(async {
        tokio::time::timeout(Duration::from_secs(12), async {
            let mut line = match (through, current()) {
                (true, Some(vpn)) => vpn.dial(host, port).await?,
                (true, None) => return Err(down()),
                (false, Some(_)) => return Err(io::Error::new(io::ErrorKind::PermissionDenied, "the VPN is on")),
                (false, None) => straight(host, port).await?,
            };
            stun::seen(&mut line).await
        })
        .await
        .map_err(|_| io::Error::new(io::ErrorKind::TimedOut, "no answer"))?
    })
}
