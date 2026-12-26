// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! The VPN end to end, with no network: a WireGuard server made here (boringtun and smoltcp, as
//! the app's side) with an echo service and a name server inside its tunnel, and small proxies.
//! What is proven: the door opens only with its secret; bytes and names go through the tunnel;
//! and with "never without the VPN" a dead tunnel or proxy lets nothing out the direct way.

use std::collections::VecDeque;
use std::net::{IpAddr, Ipv4Addr, SocketAddr};
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use base64::Engine;
use boringtun::noise::{Tunn, TunnResult};
use boringtun::x25519::{PublicKey, StaticSecret};
use erevos_vpn::conf::{Conf, Net};
use libcrux_ml_kem::mlkem1024::{self, MlKem1024PublicKey};
use erevos_vpn::{Kind, Proxy, Settings, Vpn, Way};
use smoltcp::iface::{Config, Interface, SocketSet};
use smoltcp::phy::{Device, DeviceCapabilities, Medium, RxToken, TxToken};
use smoltcp::socket::{tcp, udp};
use smoltcp::time::Instant as StackInstant;
use smoltcp::wire::{HardwareAddress, IpAddress, IpCidr};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream, UdpSocket};

struct Queue {
    rx: VecDeque<Vec<u8>>,
    tx: VecDeque<Vec<u8>>,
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
    fn receive(&mut self, _: StackInstant) -> Option<(Rx, Tx<'_>)> {
        let packet = self.rx.pop_front()?;
        Some((Rx(packet), Tx(&mut self.tx)))
    }
    fn transmit(&mut self, _: StackInstant) -> Option<Tx<'_>> {
        Some(Tx(&mut self.tx))
    }
    fn capabilities(&self) -> DeviceCapabilities {
        let mut caps = DeviceCapabilities::default();
        caps.medium = Medium::Ip;
        caps.max_transmission_unit = 1280;
        caps
    }
}

const FAR: Ipv4Addr = Ipv4Addr::new(10, 9, 0, 1);
const NEAR: Ipv4Addr = Ipv4Addr::new(10, 9, 0, 2);

/// What the provider's service that agrees post-quantum keys does, at SERVICE inside the tunnel.
#[derive(Clone, Copy, PartialEq)]
enum Agrees {
    /// No such service: its address answers nothing.
    No,
    Yes,
    /// It takes the connection and says nothing.
    Silent,
    /// It answers, and then knows nothing of the key it agreed.
    Forgets,
}

/// Mullvad's address for its name server and that service.
const SERVICE: Ipv4Addr = Ipv4Addr::new(10, 64, 0, 1);

/// The provider's server, made here.
struct Far {
    /// How many keys were agreed, and whether it is to forget the last, as one started again.
    agreed: Arc<AtomicUsize>,
    forget: Arc<AtomicBool>,
    /// What came for an echo through the first tunnel, whose keys are X25519's alone.
    plain: Arc<AtomicUsize>,
    at: SocketAddr,
    public: [u8; 32],
    /// Where the packets that came out of the tunnel were going.
    went: Arc<Mutex<Vec<Ipv4Addr>>>,
    task: tokio::task::JoinHandle<()>,
}

fn answer(ask: &[u8]) -> Option<Vec<u8>> {
    let mut at = 12;
    let mut name = String::new();
    loop {
        let len = usize::from(*ask.get(at)?);
        at += 1;
        if len == 0 {
            break;
        }
        name.push_str(std::str::from_utf8(ask.get(at..at + len)?).ok()?);
        name.push('.');
        at += len;
    }
    let kind = u16::from_be_bytes([*ask.get(at)?, *ask.get(at + 1)?]);
    let question = &ask[12..at + 4];
    let known = name == "echo.test.";
    let gives = known && kind == 1;
    let mut out = vec![ask[0], ask[1], 0x81, if known { 0x80 } else { 0x83 }, 0, 1, 0, u8::from(gives), 0, 0, 0, 0];
    out.extend_from_slice(question);
    if gives {
        out.extend_from_slice(&[0xc0, 0x0c, 0, 1, 0, 1, 0, 0, 0, 60, 0, 4]);
        out.extend_from_slice(&FAR.octets());
    }
    Some(out)
}

/// The service's answer to a whole request, once it is one, and the tunnel it agreed: HTTP/2 with
/// gRPC in it, as far as this one call goes. The key it encapsulates to is where the app put it.
fn agree(asked: &[u8], secret: &StaticSecret) -> Option<(Vec<u8>, Tunn)> {
    let mut at = 24;
    assert!(b"PRI * HTTP/2.0\r\n\r\nSM\r\n\r\n".starts_with(&asked[..asked.len().min(24)]));
    let mut message = Vec::new();
    loop {
        let head = asked.get(at..at + 9)?;
        let length = usize::from(head[1]) << 8 | usize::from(head[2]);
        let body = asked.get(at + 9..at + 9 + length)?;
        at += 9 + length;
        if head[3] == 0 {
            message.extend_from_slice(body);
            if head[4] & 1 == 1 {
                break;
            }
        }
    }
    // Five bytes of gRPC; the two WireGuard keys, 32 bytes each; then the kind of key and the key.
    let ephemeral: [u8; 32] = message[5 + 34 + 2..5 + 68].try_into().unwrap();
    let kind = message.windows(11).position(|part| part == b"ML-KEM-1024").unwrap();
    let key: [u8; 1568] = message[message.len() - 1568..].try_into().unwrap();
    assert_eq!(kind + 11 + 3 + 1568, message.len());
    let (ciphertext, shared) = mlkem1024::encapsulate(&MlKem1024PublicKey::from(key), rand::random());
    let length = |n: usize| [(n & 0x7f) as u8 | 0x80, (n >> 7) as u8];
    let mut inner = vec![0x0a];
    inner.extend(length(1568));
    inner.extend_from_slice(ciphertext.as_slice());
    let mut body = vec![0x0a];
    body.extend(length(inner.len()));
    body.extend(inner);
    let mut data = vec![0];
    data.extend((body.len() as u32).to_be_bytes());
    data.extend(body);
    let mut out = vec![0, 0, 0, 4, 0, 0, 0, 0, 0]; // Its settings,
    out.extend([0, 0, 8, 6, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8]); // a ping,
    out.extend([0, 0, 1, 1, 4, 0, 0, 0, 1, 0x88]); // status 200,
    for piece in data.chunks(1000) {
        out.extend([0, (piece.len() >> 8) as u8, piece.len() as u8, 0, 0, 0, 0, 0, 1]); // the message in pieces,
        out.extend_from_slice(piece);
    }
    out.extend([0, 0, 1, 1, 5, 0, 0, 0, 1, 0x88]); // and the trailers.
    Some((out, Tunn::new(secret.clone(), PublicKey::from(ephemeral), Some(shared), None, 8, None)))
}

async fn far(near_public: [u8; 32]) -> Far {
    far_that(near_public, Agrees::No).await
}

async fn far_that(near_public: [u8; 32], agrees: Agrees) -> Far {
    let secret = StaticSecret::from(rand::random::<[u8; 32]>());
    let public = PublicKey::from(&secret).to_bytes();
    let socket = UdpSocket::bind("127.0.0.1:0").await.unwrap();
    let at = socket.local_addr().unwrap();
    let went = Arc::new(Mutex::new(Vec::new()));
    let seen = went.clone();
    let (agreed, forget, plain) = (Arc::new(AtomicUsize::new(0)), Arc::new(AtomicBool::new(false)), Arc::new(AtomicUsize::new(0)));
    let (count, forgets, plainly) = (agreed.clone(), forget.clone(), plain.clone());
    let task = tokio::spawn(async move {
        let mut tunn = Tunn::new(secret.clone(), PublicKey::from(near_public), None, None, 7, None);
        // As Mullvad's: the first tunnel and the agreed one are two, and a handshake of one puts the
        // other aside.
        let mut aside: Option<Tunn> = None;
        let mut on_agreed = false;
        let mut asked: Vec<u8> = Vec::new();
        let mut answered = false;
        let mut card = Queue { rx: VecDeque::new(), tx: VecDeque::new() };
        let mut iface = Interface::new(Config::new(HardwareAddress::Ip), &mut card, StackInstant::now());
        iface.update_ip_addrs(|addrs| {
            addrs.push(IpCidr::new(IpAddress::Ipv4(FAR), 24)).unwrap();
            if agrees != Agrees::No {
                addrs.push(IpCidr::new(IpAddress::Ipv4(SERVICE), 32)).unwrap();
            }
        });
        iface.routes_mut().add_default_ipv4_route(Ipv4Addr::new(0, 0, 0, 1)).unwrap();
        let mut sockets = SocketSet::new(vec![]);
        let echoes: Vec<_> = (0..4).map(|_| sockets.add(tcp::Socket::new(tcp::SocketBuffer::new(vec![0; 65536]), tcp::SocketBuffer::new(vec![0; 65536])))).collect();
        let source = sockets.add(tcp::Socket::new(tcp::SocketBuffer::new(vec![0; 4096]), tcp::SocketBuffer::new(vec![0; 512 * 1024])));
        let mut given = 0usize;
        let mut sinks: Vec<_> = (0..4).map(|_| (sockets.add(tcp::Socket::new(tcp::SocketBuffer::new(vec![0; 1024 * 1024]), tcp::SocketBuffer::new(vec![0; 4096]))), 0usize)).collect();
        let service = sockets.add(tcp::Socket::new(tcp::SocketBuffer::new(vec![0; 8192]), tcp::SocketBuffer::new(vec![0; 8192])));
        let mut names = udp::Socket::new(
            udp::PacketBuffer::new(vec![udp::PacketMetadata::EMPTY; 8], vec![0; 4096]),
            udp::PacketBuffer::new(vec![udp::PacketMetadata::EMPTY; 8], vec![0; 4096]),
        );
        names.bind(53).unwrap();
        let names = sockets.add(names);
        let mut peer: Option<SocketAddr> = None;
        let (mut datagram, mut out) = (vec![0u8; 65536], vec![0u8; 65536]);
        let mut timers = Instant::now();
        loop {
            let mut outbox: Vec<Vec<u8>> = Vec::new();
            while let Ok((n, from)) = socket.try_recv_from(&mut datagram) {
                peer = Some(from);
                if forgets.swap(false, Ordering::SeqCst) {
                    if on_agreed {
                        tunn = aside.take().unwrap();
                        on_agreed = false;
                    }
                    aside = None;
                }
                // A handshake begins with a 1, and only the tunnel it is for can read it.
                if datagram[0] == 1 {
                    if let Some(other) = aside.as_mut() {
                        if let TunnResult::WriteToNetwork(packet) = other.decapsulate(None, &datagram[..n], &mut out) {
                            outbox.push(packet.to_vec());
                            std::mem::swap(&mut tunn, other);
                            on_agreed = !on_agreed;
                            continue;
                        }
                    }
                }
                let mut first = true;
                loop {
                    let result = if first { tunn.decapsulate(None, &datagram[..n], &mut out) } else { tunn.decapsulate(None, &[], &mut out) };
                    first = false;
                    match result {
                        TunnResult::WriteToNetwork(packet) => {
                            outbox.push(packet.to_vec());
                            continue;
                        }
                        TunnResult::WriteToTunnelV4(packet, _) => {
                            let to = Ipv4Addr::new(packet[16], packet[17], packet[18], packet[19]);
                            seen.lock().unwrap().push(to);
                            if !on_agreed && !(to == SERVICE && packet[9] == 6 && packet[22..24] == 1337u16.to_be_bytes()) {
                                plainly.fetch_add(1, Ordering::SeqCst);
                            }
                            card.rx.push_back(packet.to_vec());
                        }
                        _ => {}
                    }
                    break;
                }
            }
            iface.poll(StackInstant::now(), &mut card, &mut sockets);
            if agrees != Agrees::No {
                let service = sockets.get_mut::<tcp::Socket>(service);
                // Its answer arrived: ready for the next one to ask.
                if answered && service.send_queue() == 0 {
                    service.abort();
                }
                if !service.is_open() {
                    asked.clear();
                    answered = false;
                    service.listen(1337).unwrap();
                }
                while service.can_recv() {
                    service
                        .recv(|piece| {
                            asked.extend_from_slice(piece);
                            (piece.len(), ())
                        })
                        .unwrap();
                }
                if agrees != Agrees::Silent && !answered && service.may_send() {
                    if let Some((reply, new)) = (asked.len() > 24).then(|| agree(&asked, &secret)).flatten() {
                        answered = true;
                        service.send_slice(&reply).unwrap();
                        count.fetch_add(1, Ordering::SeqCst);
                        aside = (agrees == Agrees::Yes).then_some(new);
                    }
                }
            }
            for echo in &echoes {
                let echo = sockets.get_mut::<tcp::Socket>(*echo);
                if !echo.is_open() {
                    echo.listen(7).unwrap();
                }
                while echo.can_recv() && echo.can_send() {
                    let room = echo.send_capacity() - echo.send_queue();
                    let mut piece = vec![0u8; room.min(16384)];
                    let n = echo.recv_slice(&mut piece).unwrap();
                    if n == 0 {
                        break;
                    }
                    echo.send_slice(&piece[..n]).unwrap();
                }
                if !echo.may_recv() && echo.may_send() && echo.send_queue() == 0 {
                    echo.close();
                }
            }
            {
                // A file without end, for as long as someone reads it.
                let source = sockets.get_mut::<tcp::Socket>(source);
                if !source.is_open() {
                    given = 0;
                    source.listen(19).unwrap();
                }
                while source.can_send() {
                    let piece: Vec<u8> = (given..given + 16384).map(|i| (i % 251) as u8).collect();
                    given += source.send_slice(&piece).unwrap();
                }
                if !source.may_recv() && source.may_send() {
                    source.abort();
                }
            }
            for (sink, taken) in &mut sinks {
                // Takes a file, and says at its end how much came as it should.
                let sink = sockets.get_mut::<tcp::Socket>(*sink);
                if !sink.is_open() {
                    *taken = 0;
                    sink.listen(9).unwrap();
                }
                while sink.can_recv() {
                    sink.recv(|piece| {
                        *taken += piece.iter().enumerate().take_while(|(i, b)| **b == ((*taken + i) % 251) as u8).count();
                        (piece.len(), ())
                    })
                    .unwrap();
                }
                if sink.state() == tcp::State::CloseWait {
                    sink.send_slice(&(*taken as u64).to_be_bytes()).unwrap();
                    sink.close();
                }
            }
            {
                let names = sockets.get_mut::<udp::Socket>(names);
                while let Ok((ask, meta)) = names.recv() {
                    let ask = ask.to_vec();
                    if let Some(reply) = answer(&ask) {
                        let _ = names.send_slice(&reply, meta);
                    }
                }
            }
            iface.poll(StackInstant::now(), &mut card, &mut sockets);
            while let Some(packet) = card.tx.pop_front() {
                if let TunnResult::WriteToNetwork(sealed) = tunn.encapsulate(&packet, &mut out) {
                    outbox.push(sealed.to_vec());
                }
            }
            if timers.elapsed() > Duration::from_millis(100) {
                timers = Instant::now();
                if let TunnResult::WriteToNetwork(packet) = tunn.update_timers(&mut out) {
                    outbox.push(packet.to_vec());
                }
            }
            if let Some(peer) = peer {
                for (i, packet) in outbox.iter().enumerate() {
                    // As a line would space them: all at once is more than a socket holds.
                    if i % 16 == 15 {
                        tokio::time::sleep(Duration::from_millis(1)).await;
                    }
                    let _ = socket.send_to(packet, peer).await;
                }
            }
            tokio::time::sleep(Duration::from_millis(1)).await;
        }
    });
    Far { agreed, forget, plain, at, public, went, task }
}

fn near_keys() -> ([u8; 32], [u8; 32]) {
    let secret = StaticSecret::from(rand::random::<[u8; 32]>());
    (secret.to_bytes(), PublicKey::from(&secret).to_bytes())
}

fn conf(private_key: [u8; 32], far_public: [u8; 32], endpoint: SocketAddr) -> Conf {
    Conf {
        private_key,
        addresses: vec![Net { addr: IpAddr::V4(NEAR), bits: 32 }],
        dns: vec![IpAddr::V4(FAR)],
        mtu: 1280,
        public_key: far_public,
        preshared: None,
        endpoint: (endpoint.ip().to_string(), endpoint.port()),
        allowed: vec![Net { addr: IpAddr::V4(Ipv4Addr::UNSPECIFIED), bits: 0 }],
        keepalive: 25,
    }
}

/// A listener on this machine's own address in its network: a place the direct way reaches, and
/// the tunnel and the proxies here do not. It counts who came.
struct Outside {
    at: SocketAddr,
    came: Arc<AtomicUsize>,
}

async fn outside() -> Option<Outside> {
    let probe = UdpSocket::bind("0.0.0.0:0").await.ok()?;
    probe.connect("192.0.2.1:9").await.ok()?;
    let ip = probe.local_addr().ok()?.ip();
    if ip.is_loopback() || ip.is_unspecified() {
        return None;
    }
    let listener = TcpListener::bind((ip, 0)).await.ok()?;
    let at = listener.local_addr().ok()?;
    let came = Arc::new(AtomicUsize::new(0));
    let count = came.clone();
    tokio::spawn(async move {
        while let Ok((mut stream, _)) = listener.accept().await {
            count.fetch_add(1, Ordering::SeqCst);
            tokio::spawn(async move {
                let mut piece = [0u8; 1024];
                while let Ok(n) = stream.read(&mut piece).await {
                    if n == 0 || stream.write_all(&piece[..n]).await.is_err() {
                        break;
                    }
                }
            });
        }
    });
    Some(Outside { at, came })
}

fn basic(token: &str) -> String {
    format!("Proxy-Authorization: Basic {}\r\n", base64::engine::general_purpose::STANDARD.encode(format!("erevos:{token}")))
}

/// Sends `ask` to the door and answers the status line's code, the head, and the stream.
async fn knock(port: u16, ask: &str) -> (u16, String, TcpStream) {
    let mut stream = TcpStream::connect(("127.0.0.1", port)).await.unwrap();
    stream.write_all(ask.as_bytes()).await.unwrap();
    let mut head = Vec::new();
    let mut one = [0u8; 1];
    while !head.ends_with(b"\r\n\r\n") {
        match stream.read(&mut one).await {
            Ok(1) => head.push(one[0]),
            _ => break,
        }
    }
    let head = String::from_utf8_lossy(&head).to_string();
    let code = head.split(' ').nth(1).and_then(|code| code.parse().ok()).unwrap_or(0);
    (code, head, stream)
}

async fn connect(vpn: &Vpn, to: &str) -> (u16, String, TcpStream) {
    knock(vpn.port(), &format!("CONNECT {to} HTTP/1.1\r\nHost: {to}\r\n{}\r\n", basic(vpn.token()))).await
}

async fn echoes(stream: &mut TcpStream, bytes: &[u8]) -> bool {
    let (mut read, mut write) = stream.split();
    let send = async {
        write.write_all(bytes).await.unwrap();
    };
    let take = async {
        let mut back = vec![0u8; bytes.len()];
        read.read_exact(&mut back).await.map(|_| back == bytes).unwrap_or(false)
    };
    tokio::time::timeout(Duration::from_secs(20), async { tokio::join!(send, take).1 }).await.unwrap_or(false)
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn wireguard_carries_and_never_leaks() {
    let (near_secret, near_public) = near_keys();
    let far = far(near_public).await;
    let vpn = Vpn::open(Settings { way: Way::Wire(conf(near_secret, far.public, far.at)), never_without: true, home_direct: false, spare: None }).await.unwrap();

    // The door: closed without its secret.
    let (code, head, _) = knock(vpn.port(), "CONNECT echo.test:7 HTTP/1.1\r\nHost: echo.test:7\r\n\r\n").await;
    assert_eq!(code, 407, "{head}");
    assert!(head.contains("Proxy-Authenticate: Basic"));
    let (code, _, _) = knock(vpn.port(), &format!("CONNECT echo.test:7 HTTP/1.1\r\n{}\r\n", basic("guess"))).await;
    assert_eq!(code, 407);
    let (code, _, _) = knock(vpn.port(), &format!("GET https://echo.test/ HTTP/1.1\r\n{}\r\n", basic(vpn.token()))).await;
    assert_eq!(code, 400);

    // Through the tunnel: the name is known only to the name server inside it.
    let (code, head, mut stream) = connect(&vpn, "echo.test:7").await;
    assert_eq!(code, 200, "{head}");
    assert!(echoes(&mut stream, b"hello through the tunnel").await);
    let much: Vec<u8> = (0..300_000u32).map(|i| (i % 251) as u8).collect();
    assert!(echoes(&mut stream, &much).await, "300 KB there and back");
    drop(stream);
    let status = vpn.status();
    assert!(status.up);
    assert_eq!(status.kind, "wire");
    assert_eq!(status.names.as_deref(), Some("10.9.0.1"));
    assert!(status.handshake.is_some());

    // A request in the clear is passed on as a server expects it, without the door's secret.
    let ask = format!("GET http://echo.test:7/a?b=1 HTTP/1.1\r\nHost: echo.test:7\r\nProxy-Connection: keep-alive\r\n{}X-Mine: 1\r\n\r\n", basic(vpn.token()));
    let mut stream = TcpStream::connect(("127.0.0.1", vpn.port())).await.unwrap();
    stream.write_all(ask.as_bytes()).await.unwrap();
    let mut back = Vec::new();
    let mut piece = [0u8; 512];
    while !back.ends_with(b"\r\n\r\n") {
        let n = tokio::time::timeout(Duration::from_secs(10), stream.read(&mut piece)).await.unwrap().unwrap();
        assert!(n > 0);
        back.extend_from_slice(&piece[..n]);
    }
    let back = String::from_utf8(back).unwrap();
    assert!(back.starts_with("GET /a?b=1 HTTP/1.1\r\n"), "{back}");
    assert!(back.contains("X-Mine: 1\r\n") && back.contains("Connection: close\r\n"));
    assert!(!back.to_lowercase().contains("proxy-"), "{back}");
    drop(stream);

    // No such name inside the tunnel: nothing is asked outside it.
    let (code, _, _) = connect(&vpn, "nowhere.test:7").await;
    assert_eq!(code, 502);

    // A place the direct way reaches goes into the tunnel all the same.
    let outside = outside().await;
    if let Some(outside) = &outside {
        let asked = tokio::time::timeout(Duration::from_millis(1500), connect(&vpn, &outside.at.to_string())).await;
        assert!(asked.is_err() || asked.is_ok_and(|(code, _, _)| code != 200));
        assert_eq!(outside.came.load(Ordering::SeqCst), 0, "it went straight");
        let IpAddr::V4(ip) = outside.at.ip() else { panic!() };
        assert!(far.went.lock().unwrap().contains(&ip), "it did not go into the tunnel");
    }

    // The server dies. Within WireGuard's own patience the tunnel counts as down, and then the
    // door answers 503 and nothing goes the direct way.
    far.task.abort();
    let _ = tokio::time::timeout(Duration::from_millis(500), connect(&vpn, "echo.test:7")).await;
    let since = Instant::now();
    while vpn.status().up {
        assert!(since.elapsed() < Duration::from_secs(25), "never noticed the dead server");
        tokio::time::sleep(Duration::from_millis(200)).await;
    }
    let to = outside.as_ref().map(|outside| outside.at.to_string()).unwrap_or("192.0.2.7:80".to_string());
    let (code, head, _) = connect(&vpn, &to).await;
    assert_eq!(code, 503, "{head}");
    assert!(head.contains("X-Erevos-Vpn: down"));
    let (code, _, _) = connect(&vpn, "echo.test:7").await;
    assert_eq!(code, 503);
    if let Some(outside) = &outside {
        assert_eq!(outside.came.load(Ordering::SeqCst), 0, "it leaked");
    }

    // This device itself is always reached: it never leaves the device.
    let here = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let (code, _, _) = connect(&vpn, &here.local_addr().unwrap().to_string()).await;
    assert_eq!(code, 200);
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn without_the_rule_a_dead_tunnel_goes_straight() {
    let Some(outside) = outside().await else { return };
    let (near_secret, _) = near_keys();
    let dead = UdpSocket::bind("127.0.0.1:0").await.unwrap();
    let vpn = Vpn::open(Settings { way: Way::Wire(conf(near_secret, near_keys().1, dead.local_addr().unwrap())), never_without: false, home_direct: false, spare: None }).await.unwrap();
    let (code, _, mut stream) = connect(&vpn, &outside.at.to_string()).await;
    assert_eq!(code, 200);
    assert!(echoes(&mut stream, b"straight").await);
    assert_eq!(outside.came.load(Ordering::SeqCst), 1);
    assert!(!vpn.status().up);
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn home_devices_stay_outside_when_asked() {
    let Some(outside) = outside().await else { return };
    if !erevos_vpn::is_home(outside.at.ip()) {
        return;
    }
    let (near_secret, near_public) = near_keys();
    let far = far(near_public).await;
    let mut file = conf(near_secret, far.public, far.at);
    let vpn = Vpn::open(Settings { way: Way::Wire(file.clone()), never_without: true, home_direct: true, spare: None }).await.unwrap();
    let (code, _, mut stream) = connect(&vpn, &outside.at.to_string()).await;
    assert_eq!(code, 200);
    assert!(echoes(&mut stream, b"at home").await);
    assert_eq!(outside.came.load(Ordering::SeqCst), 1);
    assert!(far.went.lock().unwrap().iter().all(|ip| IpAddr::V4(*ip) != outside.at.ip()));
    drop(vpn);

    // Unless the file names that network itself: then it is the tunnel's.
    file.allowed.push(Net { addr: outside.at.ip(), bits: 32 });
    let vpn = Vpn::open(Settings { way: Way::Wire(file), never_without: true, home_direct: true, spare: None }).await.unwrap();
    let asked = tokio::time::timeout(Duration::from_millis(1500), connect(&vpn, &outside.at.to_string())).await;
    assert!(asked.is_err() || asked.is_ok_and(|(code, _, _)| code != 200));
    assert_eq!(outside.came.load(Ordering::SeqCst), 1);
    far.task.abort();
}

/// A SOCKS5 proxy that wants a name and password and knows one place, `echo.test`.
async fn socks(echo: SocketAddr) -> SocketAddr {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let at = listener.local_addr().unwrap();
    tokio::spawn(async move {
        while let Ok((mut stream, _)) = listener.accept().await {
            tokio::spawn(async move {
                let mut two = [0u8; 2];
                stream.read_exact(&mut two).await.ok()?;
                let mut methods = vec![0u8; usize::from(two[1])];
                stream.read_exact(&mut methods).await.ok()?;
                if !methods.contains(&2) {
                    stream.write_all(&[5, 0xff]).await.ok()?;
                    return None;
                }
                stream.write_all(&[5, 2]).await.ok()?;
                stream.read_exact(&mut two).await.ok()?;
                let mut user = vec![0u8; usize::from(two[1])];
                stream.read_exact(&mut user).await.ok()?;
                let mut len = [0u8; 1];
                stream.read_exact(&mut len).await.ok()?;
                let mut pass = vec![0u8; usize::from(len[0])];
                stream.read_exact(&mut pass).await.ok()?;
                let fine = user == b"me" && pass == b"secret";
                stream.write_all(&[1, u8::from(!fine)]).await.ok()?;
                if !fine {
                    return None;
                }
                let mut head = [0u8; 4];
                stream.read_exact(&mut head).await.ok()?;
                let name = match head[3] {
                    3 => {
                        stream.read_exact(&mut len).await.ok()?;
                        let mut name = vec![0u8; usize::from(len[0])];
                        stream.read_exact(&mut name).await.ok()?;
                        String::from_utf8(name).ok()?
                    }
                    1 => {
                        let mut ip = [0u8; 4];
                        stream.read_exact(&mut ip).await.ok()?;
                        Ipv4Addr::from(ip).to_string()
                    }
                    _ => return None,
                };
                stream.read_exact(&mut two).await.ok()?;
                if name != "echo.test" {
                    stream.write_all(&[5, 4, 0, 1, 0, 0, 0, 0, 0, 0]).await.ok()?;
                    return None;
                }
                let mut to = TcpStream::connect(echo).await.ok()?;
                stream.write_all(&[5, 0, 0, 1, 0, 0, 0, 0, 0, 0]).await.ok()?;
                tokio::io::copy_bidirectional(&mut stream, &mut to).await.ok()?;
                Some(())
            });
        }
    });
    at
}

/// An HTTP proxy (CONNECT) that wants `me:secret` and knows `echo.test`.
async fn http_proxy(echo: SocketAddr) -> SocketAddr {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let at = listener.local_addr().unwrap();
    let want = base64::engine::general_purpose::STANDARD.encode("me:secret");
    tokio::spawn(async move {
        while let Ok((mut stream, _)) = listener.accept().await {
            let want = want.clone();
            tokio::spawn(async move {
                let mut head = Vec::new();
                let mut one = [0u8; 1];
                while !head.ends_with(b"\r\n\r\n") {
                    stream.read_exact(&mut one).await.ok()?;
                    head.push(one[0]);
                }
                let head = String::from_utf8(head).ok()?;
                if !head.contains(&format!("Proxy-Authorization: Basic {want}\r\n")) {
                    stream.write_all(b"HTTP/1.1 407 Proxy Authentication Required\r\n\r\n").await.ok()?;
                    return None;
                }
                if !head.starts_with("CONNECT echo.test:7 ") {
                    stream.write_all(b"HTTP/1.1 502 Bad Gateway\r\n\r\n").await.ok()?;
                    return None;
                }
                let mut to = TcpStream::connect(echo).await.ok()?;
                stream.write_all(b"HTTP/1.1 200 OK\r\n\r\n").await.ok()?;
                tokio::io::copy_bidirectional(&mut stream, &mut to).await.ok()?;
                Some(())
            });
        }
    });
    at
}

async fn local_echo() -> SocketAddr {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let at = listener.local_addr().unwrap();
    tokio::spawn(async move {
        while let Ok((mut stream, _)) = listener.accept().await {
            tokio::spawn(async move {
                let mut piece = [0u8; 4096];
                while let Ok(n) = stream.read(&mut piece).await {
                    if n == 0 || stream.write_all(&piece[..n]).await.is_err() {
                        break;
                    }
                }
            });
        }
    });
    at
}

fn proxy(kind: Kind, at: SocketAddr, pass: &str) -> Way {
    Way::Proxy(Proxy { kind, host: at.ip().to_string(), port: at.port(), user: "me".to_string(), pass: pass.to_string() })
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn a_proxy_carries_and_never_leaks() {
    let echo = local_echo().await;
    let outside = outside().await;
    for kind in [Kind::Socks5, Kind::Http] {
        let at = if kind == Kind::Socks5 { socks(echo).await } else { http_proxy(echo).await };
        let vpn = Vpn::open(Settings { way: proxy(kind, at, "secret"), never_without: true, home_direct: false, spare: None }).await.unwrap();
        // By name: only the proxy knows where echo.test is.
        let (code, head, mut stream) = connect(&vpn, "echo.test:7").await;
        assert_eq!(code, 200, "{kind:?} {head}");
        assert!(echoes(&mut stream, b"hello through the proxy").await);
        assert!(vpn.status().up);
        // The proxy cannot reach it: an error, and the proxy still counts as up.
        let (code, _, _) = connect(&vpn, "elsewhere.test:7").await;
        assert_eq!(code, 502);
        assert!(vpn.status().up);
        // A place the direct way reaches is asked of the proxy, which here does not know it.
        if let Some(outside) = &outside {
            let (code, _, _) = connect(&vpn, &outside.at.to_string()).await;
            assert_eq!(code, 502);
            assert_eq!(outside.came.load(Ordering::SeqCst), 0, "it went straight");
        }
        drop(vpn);

        // The wrong password: the proxy refuses, and nothing goes without it.
        let vpn = Vpn::open(Settings { way: proxy(kind, at, "wrong"), never_without: true, home_direct: false, spare: None }).await.unwrap();
        let to = outside.as_ref().map(|outside| outside.at.to_string()).unwrap_or("echo.test:7".to_string());
        let (code, head, _) = connect(&vpn, &to).await;
        assert_eq!(code, 503, "{kind:?} {head}");
        assert!(!vpn.status().up);
        if let Some(outside) = &outside {
            assert_eq!(outside.came.load(Ordering::SeqCst), 0, "it leaked");
        }
    }

    // A proxy that is not there.
    let gone = TcpListener::bind("127.0.0.1:0").await.unwrap().local_addr().unwrap();
    let Some(outside) = outside else { return };
    let vpn = Vpn::open(Settings { way: proxy(Kind::Socks5, gone, ""), never_without: true, home_direct: false, spare: None }).await.unwrap();
    let (code, _, _) = connect(&vpn, &outside.at.to_string()).await;
    assert_eq!(code, 503);
    assert_eq!(outside.came.load(Ordering::SeqCst), 0, "it leaked");
    drop(vpn);
    // Without the rule, the same moment goes straight.
    let vpn = Vpn::open(Settings { way: proxy(Kind::Socks5, gone, ""), never_without: false, home_direct: false, spare: None }).await.unwrap();
    let (code, _, mut stream) = connect(&vpn, &outside.at.to_string()).await;
    assert_eq!(code, 200);
    assert!(echoes(&mut stream, b"straight").await);
    assert_eq!(outside.came.load(Ordering::SeqCst), 1);
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn the_address_a_server_sees() {
    // A STUN server over TCP, answering with the address it saw.
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let at = listener.local_addr().unwrap();
    tokio::spawn(async move {
        while let Ok((mut stream, from)) = listener.accept().await {
            let mut ask = [0u8; 20];
            if stream.read_exact(&mut ask).await.is_err() {
                continue;
            }
            let IpAddr::V4(ip) = from.ip() else { continue };
            let mut reply = vec![0x01, 0x01, 0x00, 0x0c];
            reply.extend_from_slice(&ask[4..20]);
            reply.extend_from_slice(&[0x00, 0x20, 0x00, 0x08, 0x00, 0x01, 0, 0]);
            reply.extend(ip.octets().iter().zip(&ask[4..8]).map(|(b, m)| b ^ m));
            let _ = stream.write_all(&reply).await;
        }
    });
    let mut stream = TcpStream::connect(at).await.unwrap();
    assert_eq!(erevos_vpn::stun::seen(&mut stream).await.unwrap(), IpAddr::V4(Ipv4Addr::LOCALHOST));
}

/// Signs in to the door over SOCKS5 with `pass` and asks for `host:port` by name. Answers the
/// reply's code (0: open), or 0xff when the door took none of the ways offered, or 0xfe when the
/// password was refused.
async fn socks_knock(door: u16, ways: &[u8], pass: &str, host: &str, port: u16) -> (u8, TcpStream) {
    let mut stream = TcpStream::connect(("127.0.0.1", door)).await.unwrap();
    let mut hello = vec![5, ways.len() as u8];
    hello.extend_from_slice(ways);
    stream.write_all(&hello).await.unwrap();
    let mut two = [0u8; 2];
    stream.read_exact(&mut two).await.unwrap();
    if two != [5, 2] {
        return (0xff, stream);
    }
    let mut sign = vec![1, 6];
    sign.extend_from_slice(b"signal");
    sign.push(pass.len() as u8);
    sign.extend_from_slice(pass.as_bytes());
    stream.write_all(&sign).await.unwrap();
    stream.read_exact(&mut two).await.unwrap();
    if two != [1, 0] {
        return (0xfe, stream);
    }
    let mut ask = vec![5, 1, 0, 3, host.len() as u8];
    ask.extend_from_slice(host.as_bytes());
    ask.extend_from_slice(&port.to_be_bytes());
    stream.write_all(&ask).await.unwrap();
    let mut reply = [0u8; 10];
    if stream.read_exact(&mut reply).await.is_err() {
        return (0xfd, stream);
    }
    (reply[1], stream)
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn the_door_speaks_socks5_with_its_password_and_never_leaks() {
    let echo = local_echo().await;
    let outside = outside().await;
    let at = socks(echo).await;
    let vpn = Vpn::open(Settings { way: proxy(Kind::Socks5, at, "secret"), never_without: true, home_direct: false, spare: None }).await.unwrap();
    // With the password, by name: it goes the VPN's way.
    let (code, mut stream) = socks_knock(vpn.port(), &[0, 2], vpn.token(), "echo.test", 7).await;
    assert_eq!(code, 0);
    assert!(echoes(&mut stream, b"hello over socks").await);
    // No password on offer, or the wrong one: nothing opens.
    let (code, _) = socks_knock(vpn.port(), &[0], vpn.token(), "echo.test", 7).await;
    assert_eq!(code, 0xff);
    let (code, _) = socks_knock(vpn.port(), &[2], "not-the-token", "echo.test", 7).await;
    assert_eq!(code, 0xfe);
    // What the VPN cannot reach is an error, and never goes straight.
    if let Some(outside) = &outside {
        let (code, _) = socks_knock(vpn.port(), &[2], vpn.token(), &outside.at.ip().to_string(), outside.at.port()).await;
        assert_eq!(code, 4);
        assert_eq!(outside.came.load(Ordering::SeqCst), 0, "it went straight");
    }
    // The HTTP door is still there, on the same port.
    let (code, head, _) = connect(&vpn, "echo.test:7").await;
    assert_eq!(code, 200, "{head}");
    drop(vpn);

    // The VPN down, and nothing may go without it: "not allowed", and nothing leaves.
    let gone = TcpListener::bind("127.0.0.1:0").await.unwrap().local_addr().unwrap();
    let vpn = Vpn::open(Settings { way: proxy(Kind::Socks5, gone, ""), never_without: true, home_direct: false, spare: None }).await.unwrap();
    let to = outside.as_ref().map(|outside| (outside.at.ip().to_string(), outside.at.port())).unwrap_or(("echo.test".to_string(), 7));
    let (code, _) = socks_knock(vpn.port(), &[2], vpn.token(), &to.0, to.1).await;
    assert_eq!(code, 2);
    if let Some(outside) = &outside {
        assert_eq!(outside.came.load(Ordering::SeqCst), 0, "it leaked");
    }
}

fn spare_of(kind: Kind, at: SocketAddr) -> Option<Proxy> {
    Some(Proxy { kind, host: at.ip().to_string(), port: at.port(), user: "me".to_string(), pass: "secret".to_string() })
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn a_spare_proxy_carries_while_wireguard_is_quiet_and_never_leaks() {
    let echo = local_echo().await;
    let outside = outside().await;
    let (near_secret, near_public) = near_keys();
    let at = socks(echo).await;

    // A server that answers: the tunnel carries, and the spare is not touched.
    let far = far(near_public).await;
    let vpn = Vpn::open(Settings { way: Way::Wire(conf(near_secret, far.public, far.at)), never_without: true, home_direct: false, spare: spare_of(Kind::Socks5, at) }).await.unwrap();
    let (code, head, mut stream) = connect(&vpn, "echo.test:7").await;
    assert_eq!(code, 200, "{head}");
    assert!(echoes(&mut stream, b"through the tunnel").await);
    assert!(vpn.status().up && !vpn.status().spare);
    drop(vpn);

    // A server that never answers: after the wait, the spare carries, by name, and says so.
    let dead = UdpSocket::bind("127.0.0.1:0").await.unwrap();
    let quiet = || Way::Wire(conf(near_secret, near_keys().1, dead.local_addr().unwrap()));
    let vpn = Vpn::open(Settings { way: quiet(), never_without: true, home_direct: false, spare: spare_of(Kind::Socks5, at) }).await.unwrap();
    let (code, head, mut stream) = connect(&vpn, "echo.test:7").await;
    assert_eq!(code, 200, "{head}");
    assert!(echoes(&mut stream, b"through the spare").await);
    let now = vpn.status();
    assert!(now.up && now.spare, "{now:?}");
    // The next one does not wait for the quiet server again.
    let began = std::time::Instant::now();
    let (code, _, _) = connect(&vpn, "echo.test:7").await;
    assert_eq!(code, 200);
    assert!(began.elapsed() < Duration::from_secs(2), "{:?}", began.elapsed());
    // What the spare cannot reach is an error, never straight. An address of a home network is
    // not even asked of the spare: the file sends it through the tunnel, so it is the person's own
    // home behind WireGuard, where no proxy leads, and it waits for the tunnel.
    if let Some(outside) = &outside {
        let (code, _, _) = connect(&vpn, &outside.at.to_string()).await;
        assert_eq!(code, if erevos_vpn::is_home(outside.at.ip()) { 503 } else { 502 });
        assert_eq!(outside.came.load(Ordering::SeqCst), 0, "it went straight");
    }
    let (code, _, _) = connect(&vpn, "192.168.77.7:7").await;
    assert_eq!(code, 503, "a home address behind WireGuard was asked of the spare proxy");
    drop(vpn);

    // The same with "home devices outside the VPN" on, where the file names that network itself:
    // it is the tunnel's, and with the tunnel quiet it does not go straight on a Wi-Fi that is not home.
    if let Some(outside) = outside.as_ref().filter(|outside| erevos_vpn::is_home(outside.at.ip())) {
        let mut file = conf(near_secret, near_keys().1, dead.local_addr().unwrap());
        file.allowed.push(Net { addr: outside.at.ip(), bits: 32 });
        let vpn = Vpn::open(Settings { way: Way::Wire(file.clone()), never_without: true, home_direct: true, spare: spare_of(Kind::Socks5, at) }).await.unwrap();
        let (code, _, _) = connect(&vpn, &outside.at.to_string()).await;
        assert_eq!(code, 503);
        assert_eq!(outside.came.load(Ordering::SeqCst), 0, "a home address behind WireGuard went straight");
        drop(vpn);
        // Without "Never without the VPN" it goes straight, as it does with no spare.
        let vpn = Vpn::open(Settings { way: Way::Wire(file), never_without: false, home_direct: true, spare: spare_of(Kind::Socks5, at) }).await.unwrap();
        let (code, _, mut stream) = connect(&vpn, &outside.at.to_string()).await;
        assert_eq!(code, 200);
        assert!(echoes(&mut stream, b"straight, as asked").await);
        assert_eq!(outside.came.load(Ordering::SeqCst), 1);
    }

    // Both gone, and nothing may go without the VPN: nothing goes.
    let gone = TcpListener::bind("127.0.0.1:0").await.unwrap().local_addr().unwrap();
    let vpn = Vpn::open(Settings { way: quiet(), never_without: true, home_direct: false, spare: spare_of(Kind::Socks5, gone) }).await.unwrap();
    // Asked by name, the way the spare is tried: an address of a home network (where a CI runner's
    // own address may be) is refused before the spare is, so it says nothing of the spare.
    let (code, head, _) = connect(&vpn, "echo.test:7").await;
    assert_eq!(code, 503, "{head}");
    let now = vpn.status();
    assert!(!now.up && now.spare, "{now:?}");
    if let Some(outside) = &outside {
        // It already came once, straight as asked, above.
        let before = outside.came.load(Ordering::SeqCst);
        let (code, head, _) = connect(&vpn, &outside.at.to_string()).await;
        assert_eq!(code, 503, "{head}");
        assert_eq!(outside.came.load(Ordering::SeqCst), before, "it leaked");
    }
    drop(vpn);

    // A proxy as the way takes no spare.
    let vpn = Vpn::open(Settings { way: proxy(Kind::Socks5, gone, ""), never_without: true, home_direct: false, spare: spare_of(Kind::Socks5, at) }).await.unwrap();
    let (code, _, _) = connect(&vpn, "echo.test:7").await;
    assert_eq!(code, 503);
    assert!(!vpn.status().spare);
}

// A certificate for "echo.test" that nobody but these tests trusts, and its key: made for here,
// guarding nothing.
const TEST_CERT: &str = "MIIBkTCCATigAwIBAgIUFgpKufRS9D0tHh+YMYkZRUMmbPEwCgYIKoZIzj0EAwIwFDESMBAGA1UEAwwJZWNoby50ZXN0MCAXDTI2MTIxMzE5NTQzMVoYDzIxMjYxMTE5MTk1NDMxWjAUMRIwEAYDVQQDDAllY2hvLnRlc3QwWTATBgcqhkjOPQIBBggqhkjOPQMBBwNCAATL1N+aZnMGQf+PcxVWBzW6UduBqAgYiqZP5AndCq7rOiFZc8StncxsE6zdJXbAts3LbLPcMJy1comotNdnbzkho2YwZDAdBgNVHQ4EFgQUC2XFsv5tQdbjgu/dnaye2BOEaF8wHwYDVR0jBBgwFoAUC2XFsv5tQdbjgu/dnaye2BOEaF8wFAYDVR0RBA0wC4IJZWNoby50ZXN0MAwGA1UdEwEB/wQCMAAwCgYIKoZIzj0EAwIDRwAwRAIgGelshs6aDIrn+Q7uqYkuZhvMAbfrrfROyka0kib0UJcCIAZm5AQ0pkerGxuJRCAitcDye7mm+U8WJx/P3qs71vJT";
const TEST_KEY: &str = "MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgJ5M4BJ5h5MOI4s0xg2I+YHz8nMaOGnNK0rsPE7GAKoWhRANCAATL1N+aZnMGQf+PcxVWBzW6UduBqAgYiqZP5AndCq7rOiFZc8StncxsE6zdJXbAts3LbLPcMJy1comotNdnbzkh";

fn der(text: &str) -> Vec<u8> {
    base64::engine::general_purpose::STANDARD.decode(text).unwrap()
}

/// An echo service that speaks TLS as "echo.test". It counts who got through the greeting.
async fn tls_echo() -> (SocketAddr, Arc<AtomicUsize>) {
    use tokio_rustls::rustls::pki_types::{CertificateDer, PrivateKeyDer, PrivatePkcs8KeyDer};
    let config = tokio_rustls::rustls::ServerConfig::builder()
        .with_no_client_auth()
        .with_single_cert(vec![CertificateDer::from(der(TEST_CERT))], PrivateKeyDer::Pkcs8(PrivatePkcs8KeyDer::from(der(TEST_KEY))))
        .unwrap();
    let acceptor = tokio_rustls::TlsAcceptor::from(Arc::new(config));
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let at = listener.local_addr().unwrap();
    let greeted = Arc::new(AtomicUsize::new(0));
    let count = greeted.clone();
    tokio::spawn(async move {
        while let Ok((stream, _)) = listener.accept().await {
            let acceptor = acceptor.clone();
            let count = count.clone();
            tokio::spawn(async move {
                let Ok(mut stream) = acceptor.accept(stream).await else { return };
                count.fetch_add(1, Ordering::SeqCst);
                let mut piece = [0u8; 4096];
                while let Ok(n) = stream.read(&mut piece).await {
                    if n == 0 || stream.write_all(&piece[..n]).await.is_err() {
                        break;
                    }
                }
            });
        }
    });
    (at, greeted)
}

/// Whether the connection was closed with nothing said.
async fn closed(stream: &mut TcpStream) -> bool {
    let _ = stream.write_all(b"anyone?").await;
    let mut piece = [0u8; 16];
    matches!(tokio::time::timeout(Duration::from_secs(30), stream.read(&mut piece)).await, Ok(Ok(0)) | Ok(Err(_)))
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn a_call_gets_a_port_that_leads_to_its_server_alone_and_never_leaks() {
    let echo = local_echo().await;
    let at = socks(echo).await;
    let vpn = Vpn::open(Settings { way: proxy(Kind::Socks5, at, "secret"), never_without: true, home_direct: false, spare: None }).await.unwrap();
    // In the clear: what is written to the port comes back from the server, with no word to any door.
    let lent = vpn.forward("echo.test", 7, false).await.unwrap();
    let mut stream = TcpStream::connect(("127.0.0.1", lent)).await.unwrap();
    assert!(echoes(&mut stream, b"a call, through the VPN").await);
    // Asked again, the same port; another place, another.
    assert_eq!(vpn.forward("ECHO.test", 7, false).await.unwrap(), lent);
    assert_ne!(vpn.forward("echo.test", 8, false).await.unwrap(), lent);
    // A place the proxy cannot reach: the connection closes, and that is all.
    let nowhere = vpn.forward("elsewhere.test", 7, false).await.unwrap();
    assert!(closed(&mut TcpStream::connect(("127.0.0.1", nowhere)).await.unwrap()).await);
    // Not a place at all.
    assert!(vpn.forward("echo.test/../x", 7, false).await.is_err());
    assert!(vpn.forward("echo.test", 0, false).await.is_err());
    // Never this device itself: a call server named so by an account's server would lead past the VPN.
    for here in ["localhost", "LOCALHOST", "127.0.0.1", "127.9.9.9", "[::1]", "::1"] {
        assert!(vpn.forward(here, 3478, false).await.is_err(), "{here}");
    }
    // It ends with the VPN.
    drop(vpn);
    tokio::time::sleep(Duration::from_millis(200)).await;
    assert!(TcpStream::connect(("127.0.0.1", lent)).await.is_err(), "the port outlived the VPN");

    // The VPN down, and nothing may go without it: the port opens nothing, the direct way least of all.
    let gone = TcpListener::bind("127.0.0.1:0").await.unwrap().local_addr().unwrap();
    if let Some(outside) = outside().await {
        let vpn = Vpn::open(Settings { way: proxy(Kind::Socks5, gone, ""), never_without: true, home_direct: false, spare: None }).await.unwrap();
        let lent = vpn.forward(&outside.at.ip().to_string(), outside.at.port(), false).await.unwrap();
        assert!(closed(&mut TcpStream::connect(("127.0.0.1", lent)).await.unwrap()).await);
        assert_eq!(outside.came.load(Ordering::SeqCst), 0, "it leaked");
    }
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn a_call_server_over_tls_is_greeted_by_the_vpn_and_checked() {
    use tokio_rustls::rustls::pki_types::CertificateDer;
    use tokio_rustls::rustls::{ClientConfig, RootCertStore};
    let (echo, greeted) = tls_echo().await;
    let at = socks(echo).await;
    let vpn = Vpn::open(Settings { way: proxy(Kind::Socks5, at, "secret"), never_without: true, home_direct: false, spare: None }).await.unwrap();
    // Trusting the tests' certificate: the caller speaks in the clear, the server hears TLS.
    let mut roots = RootCertStore::empty();
    roots.add(CertificateDer::from(der(TEST_CERT))).unwrap();
    let trust = Arc::new(ClientConfig::builder().with_root_certificates(roots).with_no_client_auth());
    let lent = vpn.forward_trusting("echo.test", 7, trust).await.unwrap();
    let mut stream = TcpStream::connect(("127.0.0.1", lent)).await.unwrap();
    assert!(echoes(&mut stream, b"in the clear here, sealed from there on").await);
    assert_eq!(greeted.load(Ordering::SeqCst), 1);
    // The same server by a port in the clear is another way lent, and says nothing a call understands.
    assert_ne!(vpn.forward("echo.test", 7, false).await.unwrap(), lent);
    drop(vpn);

    // As the app asks it, the world's authorities alone are trusted: a certificate none of them
    // signed is not the call server's, and nothing is passed on.
    let vpn = Vpn::open(Settings { way: proxy(Kind::Socks5, at, "secret"), never_without: true, home_direct: false, spare: None }).await.unwrap();
    let lent = vpn.forward("echo.test", 7, true).await.unwrap();
    assert!(closed(&mut TcpStream::connect(("127.0.0.1", lent)).await.unwrap()).await);
    assert_eq!(greeted.load(Ordering::SeqCst), 1, "a server with a certificate nobody signed was believed");
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn a_kind_of_address_the_file_does_not_name_is_not_reached_and_names_follow_the_file() {
    let (near_secret, near_public) = near_keys();
    let far = far(near_public).await;
    // The file sends all of IPv4 and has no word of IPv6: an IPv6 address is not reached at all,
    // where straight would have shown the phone's own.
    let vpn = Vpn::open(Settings { way: Way::Wire(conf(near_secret, far.public, far.at)), never_without: true, home_direct: false, spare: None }).await.unwrap();
    let (code, head, _) = connect(&vpn, "[2001:db8::7]:7").await;
    assert_eq!(code, 502, "{head}");
    // This device itself is no such address.
    let echo = local_echo().await;
    let (code, _, mut stream) = connect(&vpn, &format!("[::1]:{}", echo.port())).await;
    if code == 200 {
        // Only where this machine has no IPv6 at all does the echo, on 127.0.0.1, not answer there.
        let _ = echoes(&mut stream, b"here").await;
    }
    // Its handshake is over before the next one's begins. On a busy machine the next one was at times never
    // up in time; the likely reason, not proven: the server here answers at the last address it heard.
    assert!(until(15, || vpn.status().up).await);
    drop(vpn);

    // A file for some networks only, its name server not among them: names are the phone's to
    // look up, as the rest is the phone's to reach, and what the file names still goes inside.
    let mut some = conf(near_secret, far.public, far.at);
    some.allowed = vec![Net { addr: IpAddr::V4(Ipv4Addr::new(10, 9, 0, 0)), bits: 24 }];
    some.dns = vec![IpAddr::V4(Ipv4Addr::new(9, 9, 9, 9))];
    let vpn = Vpn::open(Settings { way: Way::Wire(some), never_without: true, home_direct: false, spare: None }).await.unwrap();
    let before = far.went.lock().unwrap().len();
    // A name for this machine that is not the word "localhost", which never leaves the device anyway.
    let mut here = None;
    for name in ["localhost.".to_string(), "localhost.localdomain".to_string(), std::env::var("HOSTNAME").unwrap_or_default(), std::fs::read_to_string("/etc/hostname").unwrap_or_default().trim().to_string()] {
        if name.is_empty() {
            continue;
        }
        if let Ok(mut found) = tokio::net::lookup_host((name.as_str(), echo.port())).await {
            if found.next().is_some_and(|at| at.ip() == IpAddr::V4(Ipv4Addr::LOCALHOST)) {
                here = Some(name.clone());
                break;
            }
        }
    }
    if let Some(here) = here {
        let (code, head, mut stream) = connect(&vpn, &format!("{here}:{}", echo.port())).await;
        assert_eq!(code, 200, "{here} {head}");
        assert!(echoes(&mut stream, b"looked up by the phone").await);
    }
    // And a name nobody knows is asked of the phone's name server, not inside the tunnel.
    let (code, _, _) = connect(&vpn, "echo.test:7").await;
    assert_ne!(code, 200, "a name only the tunnel's name server knows was found");
    assert!(far.went.lock().unwrap()[before..].iter().all(|ip| *ip != Ipv4Addr::new(9, 9, 9, 9)), "the name was asked inside a tunnel that does not carry its name server");
    let (code, head, mut stream) = connect(&vpn, "10.9.0.1:7").await;
    assert_eq!(code, 200, "{head}");
    assert!(echoes(&mut stream, b"what the file names, inside").await);
    far.task.abort();
}

/// The VPN with a provider that `agrees`, its file as Mullvad gives it.
async fn agreeing(agrees: Agrees) -> (Far, Vpn) {
    let (near_secret, near_public) = near_keys();
    let far = far_that(near_public, agrees).await;
    let conf = Conf { dns: vec![IpAddr::V4(SERVICE)], ..conf(near_secret, far.public, far.at) };
    let vpn = Vpn::open(Settings { way: Way::Wire(conf), never_without: true, home_direct: false, spare: None }).await.unwrap();
    (far, vpn)
}

async fn until(most: u64, mut holds: impl FnMut() -> bool) -> bool {
    let end = Instant::now() + Duration::from_secs(most);
    while !holds() {
        if Instant::now() > end {
            return false;
        }
        tokio::time::sleep(Duration::from_millis(20)).await;
    }
    true
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn a_post_quantum_key_is_agreed_before_anything_goes() {
    let (far, vpn) = agreeing(Agrees::Yes).await;
    // Asked for at once: it waits for the key, and goes with it.
    let (code, head, mut stream) = connect(&vpn, "10.9.0.1:7").await;
    assert_eq!(code, 200, "{head}");
    assert!(echoes(&mut stream, &vec![5; 100_000]).await);
    assert!(vpn.status().quantum && vpn.status().up);
    assert_eq!(far.agreed.load(Ordering::SeqCst), 1);
    assert_eq!(far.plain.load(Ordering::SeqCst), 0, "nothing went with X25519 alone");

    // The network changed, or the button: a new key, and the connection open before goes on.
    vpn.again();
    assert!(until(8, || far.agreed.load(Ordering::SeqCst) == 2 && vpn.status().quantum).await);
    assert!(echoes(&mut stream, b"still here").await);
    assert_eq!(far.plain.load(Ordering::SeqCst), 0);
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn a_server_that_forgot_the_key_agrees_another() {
    let (far, vpn) = agreeing(Agrees::Yes).await;
    let (code, _, mut stream) = connect(&vpn, "10.9.0.1:7").await;
    assert_eq!(code, 200);
    assert!(echoes(&mut stream, b"one").await);
    far.forget.store(true, Ordering::SeqCst);
    // What is sent now is not heard; the tunnel notices, starts over, and the same bytes arrive.
    let mut ended = false;
    let begun = Instant::now();
    while begun.elapsed() < Duration::from_secs(40) && !ended {
        ended = far.agreed.load(Ordering::SeqCst) == 2 || !echoes(&mut stream, b"two").await;
    }
    assert!(until(20, || far.agreed.load(Ordering::SeqCst) == 2 && vpn.status().quantum && vpn.status().up).await);
    let (code, _, mut stream) = connect(&vpn, "10.9.0.1:7").await;
    assert_eq!(code, 200);
    assert!(echoes(&mut stream, b"three").await);
    assert_eq!(far.plain.load(Ordering::SeqCst), 0);
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn a_provider_that_agrees_none_still_carries_and_is_not_called_post_quantum() {
    // One with nothing at that address, one that says nothing, one that forgets what it agreed.
    let each = [Agrees::No, Agrees::Silent, Agrees::Forgets].map(|agrees| {
        tokio::spawn(async move {
            let (far, vpn) = agreeing(agrees).await;
            let begun = Instant::now();
            let (code, head, mut stream) = connect(&vpn, "10.9.0.1:7").await;
            assert_eq!(code, 200, "{head}");
            assert!(begun.elapsed() < Duration::from_secs(13));
            assert!(echoes(&mut stream, b"hello").await);
            assert!(vpn.status().up && !vpn.status().quantum);
            assert_eq!(far.agreed.load(Ordering::SeqCst), usize::from(agrees == Agrees::Forgets));
        })
    });
    for one in each {
        one.await.unwrap();
    }
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn while_the_key_is_agreed_nothing_goes_the_direct_way() {
    let Some(outside) = outside().await else { return };
    let (near_secret, near_public) = near_keys();
    let far = far_that(near_public, Agrees::Silent).await;
    let conf = Conf { dns: vec![IpAddr::V4(SERVICE)], ..conf(near_secret, far.public, far.at) };
    // Even with a direct way allowed when the VPN is down: a server that is there is waited for.
    let vpn = Vpn::open(Settings { way: Way::Wire(conf), never_without: false, home_direct: false, spare: None }).await.unwrap();
    let asked = tokio::time::timeout(Duration::from_secs(9), connect(&vpn, &outside.at.to_string())).await;
    assert_eq!(outside.came.load(Ordering::SeqCst), 0);
    drop(asked);
    assert!(until(10, || vpn.status().up).await);
}

/// The way between them.
struct Road {
    cut: Arc<AtomicBool>,
    /// The most bytes that were on it at once, towards the server and back.
    most: [Arc<AtomicUsize>; 2],
}

/// The provider's server further away: what goes between the app and `far` takes `half` each way,
/// and nothing sent while `cut` is on arrives.
/// With `drops`, one in so many of what the app sends is lost.
async fn far_away(far: SocketAddr, half: Duration, drops: usize) -> (SocketAddr, Road) {
    let near_side = Arc::new(UdpSocket::bind("127.0.0.1:0").await.unwrap());
    let far_side = Arc::new(UdpSocket::bind("127.0.0.1:0").await.unwrap());
    far_side.connect(far).await.unwrap();
    let at = near_side.local_addr().unwrap();
    let app: Arc<Mutex<Option<SocketAddr>>> = Arc::default();
    let cut = Arc::new(AtomicBool::new(false));
    let most = [Arc::new(AtomicUsize::new(0)), Arc::new(AtomicUsize::new(0))];
    for up in [true, false] {
        let (from, to) = if up { (near_side.clone(), far_side.clone()) } else { (far_side.clone(), near_side.clone()) };
        let (later, mut due) = tokio::sync::mpsc::unbounded_channel::<(Instant, Vec<u8>)>();
        let (asker, cut) = (app.clone(), cut.clone());
        let most = most[usize::from(!up)].clone();
        let on_it = Arc::new(AtomicUsize::new(0));
        let off = on_it.clone();
        tokio::spawn(async move {
            let mut piece = vec![0u8; 65536];
            let mut count = 0usize;
            loop {
                let Ok((n, who)) = from.recv_from(&mut piece).await else { continue };
                if up {
                    *asker.lock().unwrap() = Some(who);
                }
                count += 1;
                let dropped = up && drops > 0 && count.is_multiple_of(drops);
                if !dropped && !cut.load(Ordering::SeqCst) {
                    most.fetch_max(on_it.fetch_add(n, Ordering::SeqCst) + n, Ordering::SeqCst);
                    let _ = later.send((Instant::now() + half, piece[..n].to_vec()));
                }
            }
        });
        let app = app.clone();
        tokio::spawn(async move {
            while let Some((when, packet)) = due.recv().await {
                tokio::time::sleep_until(when.into()).await;
                off.fetch_sub(packet.len(), Ordering::SeqCst);
                let who = *app.lock().unwrap();
                let _ = match who {
                    Some(who) if !up => to.send_to(&packet, who).await,
                    _ => to.send(&packet).await,
                };
            }
        });
    }
    (at, Road { cut, most })
}

/// A VPN whose server is 100 ms away, there and back.
async fn far_vpn(drops: usize) -> (Far, Vpn, Road) {
    let (near_secret, near_public) = near_keys();
    let far = far(near_public).await;
    let (at, road) = far_away(far.at, Duration::from_millis(50), drops).await;
    let vpn = Vpn::open(Settings { way: Way::Wire(conf(near_secret, far.public, at)), never_without: true, home_direct: false, spare: None }).await.unwrap();
    (far, vpn, road)
}

/// Reads `most` bytes of the file without end, each where it should be.
async fn take_file(line: &mut erevos_vpn::Line, from: usize, most: usize) {
    let mut piece = vec![0u8; 65536];
    let mut at = from;
    while at < from + most {
        let room = piece.len().min(from + most - at);
        let n = tokio::time::timeout(Duration::from_secs(120), line.read(&mut piece[..room])).await.expect("the file stopped").unwrap();
        assert!(n > 0, "it ended at {at}");
        assert!(piece[..n].iter().enumerate().all(|(i, b)| *b == ((at + i) % 251) as u8), "not the same bytes after {at}");
        at += n;
    }
}

// #271: the second piece of a request waited until the server had answered the first.
#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn a_request_in_two_pieces_takes_one_round_trip() {
    let (_far, vpn, _) = far_vpn(0).await;
    let mut line = vpn.dial("10.9.0.1", 7).await.unwrap();
    let mut best = Duration::MAX;
    // The same line again and again, as an app keeps one open.
    for _ in 0..6 {
        let began = Instant::now();
        line.write_all(&[1; 200]).await.unwrap();
        tokio::time::sleep(Duration::from_millis(5)).await;
        line.write_all(&[2; 300]).await.unwrap();
        let mut back = [0u8; 500];
        tokio::time::timeout(Duration::from_secs(10), line.read_exact(&mut back)).await.unwrap().unwrap();
        assert!(back[..200] == [1; 200] && back[200..] == [2; 300]);
        best = best.min(began.elapsed());
    }
    assert!(best < Duration::from_millis(170), "{best:?} for a round trip of 100 ms");
}

// #271: no more than 128 KB came in each round trip, however fast the line. What is measured is how
// much was on its way at once, not the time, which is the machine's as much as the tunnel's.
#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn a_file_from_far_away_comes_as_fast_as_the_line_takes_it() {
    let (_far, vpn, road) = far_vpn(0).await;
    // Twice, one after the other: the first leaves nothing behind that slows the second.
    for _ in 0..2 {
        road.most[1].store(0, Ordering::SeqCst);
        let mut line = vpn.dial("10.9.0.1", 19).await.unwrap();
        take_file(&mut line, 0, 2 << 20).await;
        drop(line);
        let most = road.most[1].load(Ordering::SeqCst);
        assert!(most > 256 * 1024, "never more than {most} bytes on their way");
        tokio::time::sleep(Duration::from_millis(300)).await;
    }
}

// The server silent in the middle of a file and of a message, then there again: both go on, whole.
#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn a_silence_in_the_middle_loses_nothing() {
    let (_far, vpn, road) = far_vpn(0).await;
    let mut file = vpn.dial("10.9.0.1", 19).await.unwrap();
    let mut line = vpn.dial("10.9.0.1", 7).await.unwrap();
    take_file(&mut file, 0, 1 << 20).await;
    road.cut.store(true, Ordering::SeqCst);
    let sent: Vec<u8> = (0..200_000u32).map(|i| (i % 241) as u8).collect();
    let (mut read, mut write) = tokio::io::split(&mut line);
    let there = async {
        write.write_all(&sent).await.unwrap();
    };
    let back = async {
        let mut back = vec![0u8; sent.len()];
        tokio::time::timeout(Duration::from_secs(120), read.read_exact(&mut back)).await.expect("the message stopped").unwrap();
        assert!(back == sent, "not the same bytes");
    };
    let again = async {
        tokio::time::sleep(Duration::from_secs(2)).await;
        road.cut.store(false, Ordering::SeqCst);
    };
    tokio::join!(there, back, again, take_file(&mut file, 1 << 20, 1 << 20));
}

// #271: no more than 64 KB went in each round trip, and each packet lost on the way cost a second or more
// (src/sender.rs has what a loss costs, on a clock of its own).
#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn a_file_goes_far_away_whole_though_some_of_it_is_lost() {
    let (_far, vpn, road) = far_vpn(300).await;
    let file: Vec<u8> = (0..3usize << 20).map(|i| (i % 251) as u8).collect();
    for _ in 0..2 {
        road.most[0].store(0, Ordering::SeqCst);
        let mut line = vpn.dial("10.9.0.1", 9).await.unwrap();
        line.write_all(&file).await.unwrap();
        line.shutdown().await.unwrap();
        let mut came = [0u8; 8];
        tokio::time::timeout(Duration::from_secs(120), line.read_exact(&mut came)).await.expect("the file stopped").unwrap();
        assert_eq!(u64::from_be_bytes(came), file.len() as u64);
        let most = road.most[0].load(Ordering::SeqCst);
        assert!(most > 100 * 1024, "never more than {most} bytes on their way");
        drop(line);
        tokio::time::sleep(Duration::from_millis(500)).await;
    }
}
