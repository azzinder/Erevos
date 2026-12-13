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
//! - with "home devices outside the VPN" on, an address of the home network (192.168.x.x and the
//!   like) goes straight, unless the file names that network on purpose;
//! - a proxy: everything else through it, by name.

pub mod conf;
pub mod door;
pub mod stun;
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
    pub port: u16,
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

fn is_self(host: &str) -> bool {
    host.eq_ignore_ascii_case("localhost") || literal(host).is_some_and(|ip| ip.is_loopback())
}

async fn straight(host: &str, port: u16) -> io::Result<Line> {
    let host = host.trim_start_matches('[').trim_end_matches(']');
    let stream = TcpStream::connect((host, port)).await?;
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
                    if !self.carried(conf, ip) {
                        return straight(host, port).await;
                    }
                }
                if !tunnel.wait_up(WAIT_UP).await {
                    return if self.never_without { Err(down()) } else { straight(host, port).await };
                }
                let addrs = match literal(host) {
                    Some(ip) => vec![ip],
                    None => tunnel.resolve(host).await?,
                };
                let mut last = io::Error::new(io::ErrorKind::NotFound, "no such name");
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
                match upstream::through(proxy, host, port).await {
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
}

impl Vpn {
    /// Opens the way out and the door. Call inside a runtime.
    pub async fn open(settings: Settings) -> io::Result<Vpn> {
        let way = match settings.way {
            Way::Wire(conf) => Running::Wire(Tunnel::start(conf)),
            Way::Proxy(proxy) => Running::Proxy(proxy, AtomicBool::new(true)),
        };
        let core = Arc::new(Core { way, never_without: settings.never_without, home_direct: settings.home_direct });
        let listener = tokio::net::TcpListener::bind(("127.0.0.1", 0)).await?;
        let port = listener.local_addr()?.port();
        let secret: [u8; 24] = rand::random();
        let token: String = secret.iter().map(|b| format!("{b:02x}")).collect();
        let door = tokio::spawn(door::serve(listener, core.clone(), token.clone()));
        Ok(Vpn { core, port, token, door })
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

    pub fn status(&self) -> Status {
        match &self.core.way {
            Running::Wire(tunnel) => {
                let live = tunnel.live();
                Status {
                    kind: "wire",
                    up: live.up,
                    handshake: live.handshake,
                    rtt: live.rtt,
                    sent: live.sent,
                    received: live.received,
                    endpoint: live.endpoint.map(|addr| addr.to_string()),
                    names: live.names.map(|ip| ip.to_string()),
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
