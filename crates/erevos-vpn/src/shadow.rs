// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! A Shadowsocks 2022 server as the way out (#247; SIP022, TCP only): the ciphers
//! `2022-blake3-aes-128-gcm`, `2022-blake3-aes-256-gcm` and `2022-blake3-chacha20-poly1305`, the
//! key the base64 one the server gives. Each connection takes a fresh salt and its own session key
//! (BLAKE3 derive_key), every chunk sealed with a counted nonce; the server is given the name of
//! where to go, never an address looked up on the phone. The answer's header must name this
//! connection's salt and a time within 30 seconds, or the connection ends.
//!
//! A server with many users (SIP023, as the proxy of an Erevos server is) gives its own key and the
//! user's, `server:user`: the connection is then the user's, and each key before the last one says
//! after the salt, encrypted, which key comes next. For the AES ciphers only.
//!
//! The method travels in `Proxy::user`, the key in `Proxy::pass`.

use std::io;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use aes_gcm::aead::{Aead, KeyInit};
use aes_gcm::aes::cipher::BlockEncrypt;
use aes_gcm::aes::{Aes128, Aes256};
use aes_gcm::{Aes128Gcm, Aes256Gcm};
use base64::Engine;
use chacha20poly1305::ChaCha20Poly1305;
use rand::RngExt;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpStream;

use crate::upstream::{Fail, Proxy};
use crate::Line;

const TAG: usize = 16;
const MOST: usize = 0xFFFF;
const SKEW: u64 = 30;
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Method {
    Aes128,
    Aes256,
    ChaCha,
}

impl Method {
    pub fn of(name: &str) -> Option<Method> {
        match name {
            "2022-blake3-aes-128-gcm" => Some(Method::Aes128),
            "2022-blake3-aes-256-gcm" => Some(Method::Aes256),
            "2022-blake3-chacha20-poly1305" => Some(Method::ChaCha),
            _ => None,
        }
    }

    fn key_len(self) -> usize {
        if self == Method::Aes128 { 16 } else { 32 }
    }
}

/// The key of a method from its base64, of the method's length; None when it is not one. Standard
/// or URL-safe letters, with or without the «=» at the end: the same rule as the app's
/// (lib/proxy-link.ts ssKeyFine).
pub fn key_of(method: Method, text: &str) -> Option<Vec<u8>> {
    let plain: String = text.trim().trim_end_matches('=').chars().map(|c| match c {
        '-' => '+',
        '_' => '/',
        c => c,
    }).collect();
    // Lenient on the last letter's spare bits, as the app's check is (it counts letters only).
    let engine = base64::engine::GeneralPurpose::new(
        &base64::alphabet::STANDARD,
        base64::engine::GeneralPurposeConfig::new().with_decode_padding_mode(base64::engine::DecodePaddingMode::RequireNone).with_decode_allow_trailing_bits(true),
    );
    let key = engine.decode(plain).ok()?;
    (key.len() == method.key_len()).then_some(key)
}

/// The keys of a method, apart by «:»: the user's last, those that lead to it before (SIP023, AES
/// only). None when any of them is not one of this cipher.
pub fn keys_of(method: Method, text: &str) -> Option<Vec<Vec<u8>>> {
    let keys = text.trim().split(':').map(|key| key_of(method, key)).collect::<Option<Vec<_>>>()?;
    (keys.len() == 1 || method != Method::ChaCha).then_some(keys)
}

/// What goes between the salt and the sealed headers when there is more than one key: for each but
/// the last, 16 bytes that tell whoever holds it which key comes next.
fn identities(method: Method, keys: &[Vec<u8>], salt: &[u8]) -> Vec<u8> {
    let mut out = Vec::with_capacity(16 * keys.len().saturating_sub(1));
    for pair in keys.windows(2) {
        let mut sub = vec![0u8; method.key_len()];
        blake3::Hasher::new_derive_key("shadowsocks 2022 identity subkey").update(&pair[0]).update(salt).finalize_xof().fill(&mut sub);
        let mut block = aes_gcm::aes::Block::default();
        block.copy_from_slice(&blake3::hash(&pair[1]).as_bytes()[..16]);
        if method == Method::Aes128 {
            Aes128::new_from_slice(&sub).expect("16 bytes").encrypt_block(&mut block);
        } else {
            Aes256::new_from_slice(&sub).expect("32 bytes").encrypt_block(&mut block);
        }
        out.extend_from_slice(&block);
    }
    out
}

enum Sealer {
    Aes128(Box<Aes128Gcm>),
    Aes256(Box<Aes256Gcm>),
    ChaCha(Box<ChaCha20Poly1305>),
}

/// One direction of a connection: its session key and its count of chunks.
struct Session {
    sealer: Sealer,
    count: u64,
}

impl Session {
    fn new(method: Method, key: &[u8], salt: &[u8]) -> Session {
        let mut material = key.to_vec();
        material.extend_from_slice(salt);
        let mut sub = vec![0u8; method.key_len()];
        blake3::Hasher::new_derive_key("shadowsocks 2022 session subkey").update(&material).finalize_xof().fill(&mut sub);
        let sealer = match method {
            Method::Aes128 => Sealer::Aes128(Box::new(Aes128Gcm::new_from_slice(&sub).expect("16 bytes"))),
            Method::Aes256 => Sealer::Aes256(Box::new(Aes256Gcm::new_from_slice(&sub).expect("32 bytes"))),
            Method::ChaCha => Sealer::ChaCha(Box::new(ChaCha20Poly1305::new_from_slice(&sub).expect("32 bytes"))),
        };
        Session { sealer, count: 0 }
    }

    fn nonce(&mut self) -> [u8; 12] {
        let mut nonce = [0u8; 12];
        nonce[..8].copy_from_slice(&self.count.to_le_bytes());
        self.count += 1;
        nonce
    }

    fn seal(&mut self, plain: &[u8]) -> Vec<u8> {
        let nonce = self.nonce();
        let sealed = match &self.sealer {
            Sealer::Aes128(c) => c.encrypt((&nonce).into(), plain),
            Sealer::Aes256(c) => c.encrypt((&nonce).into(), plain),
            Sealer::ChaCha(c) => c.encrypt((&nonce).into(), plain),
        };
        sealed.expect("sealing does not fail")
    }

    fn open(&mut self, sealed: &[u8]) -> io::Result<Vec<u8>> {
        let nonce = self.nonce();
        let plain = match &self.sealer {
            Sealer::Aes128(c) => c.decrypt((&nonce).into(), sealed),
            Sealer::Aes256(c) => c.decrypt((&nonce).into(), sealed),
            Sealer::ChaCha(c) => c.decrypt((&nonce).into(), sealed),
        };
        plain.map_err(|_| io::Error::new(io::ErrorKind::InvalidData, "the Shadowsocks server's answer does not open with this key"))
    }
}

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or(Duration::ZERO).as_secs()
}

/// Where to go, as SOCKS writes it: an IPv4 or IPv6 address, else the name.
fn address(host: &str, port: u16) -> io::Result<Vec<u8>> {
    let mut out = Vec::with_capacity(host.len() + 4);
    match host.trim_start_matches('[').trim_end_matches(']').parse::<std::net::IpAddr>() {
        Ok(std::net::IpAddr::V4(ip)) => {
            out.push(1);
            out.extend_from_slice(&ip.octets());
        }
        Ok(std::net::IpAddr::V6(ip)) => {
            out.push(4);
            out.extend_from_slice(&ip.octets());
        }
        Err(_) => {
            if host.is_empty() || host.len() > 255 {
                return Err(io::Error::new(io::ErrorKind::InvalidInput, "the name is too long"));
            }
            out.push(3);
            out.push(host.len() as u8);
            out.extend_from_slice(host.as_bytes());
        }
    }
    out.extend_from_slice(&port.to_be_bytes());
    Ok(out)
}

/// The first bytes of a connection to `host:port`: the salt, which user it is where the server has
/// many (`identities`), then the sealed headers (with padding of 1 to 900 bytes, as no payload goes with them). The salt is answered back.
fn request(method: Method, keys: &[Vec<u8>], host: &str, port: u16) -> io::Result<(Vec<u8>, Vec<u8>, Session)> {
    let key = keys.last().ok_or_else(|| io::Error::new(io::ErrorKind::InvalidInput, "no key"))?;
    let mut rng = rand::rng();
    let mut salt = vec![0u8; method.key_len()];
    rng.fill(&mut salt[..]);
    let mut out = Session::new(method, key, &salt);
    let mut variable = address(host, port)?;
    let padding: usize = rng.random_range(1..=900);
    variable.extend_from_slice(&(padding as u16).to_be_bytes());
    let mut pad = vec![0u8; padding];
    rng.fill(&mut pad[..]);
    variable.extend_from_slice(&pad);
    let mut fixed = vec![0u8];
    fixed.extend_from_slice(&now().to_be_bytes());
    fixed.extend_from_slice(&(variable.len() as u16).to_be_bytes());
    let mut first = salt.clone();
    first.extend_from_slice(&identities(method, keys, &salt));
    first.extend_from_slice(&out.seal(&fixed));
    first.extend_from_slice(&out.seal(&variable));
    Ok((first, salt, out))
}

/// A connection to `host:port` through the Shadowsocks server `via`. The server answers only once
/// the place does, so a server that is reached is taken as up; a wrong key or a place that cannot
/// be reached shows as the connection closing, and `heard` is set once an answer opens with the key.
pub(crate) async fn through(tcp: TcpStream, via: &Proxy, host: &str, port: u16, heard: &Arc<AtomicBool>) -> Result<Line, Fail> {
    let bad = |text: &str| Fail::Proxy(io::Error::new(io::ErrorKind::InvalidInput, text.to_string()));
    let method = Method::of(&via.user).ok_or_else(|| bad("not a Shadowsocks 2022 cipher"))?;
    let mut keys = keys_of(method, &via.pass).ok_or_else(|| bad("the Shadowsocks key is not one of this cipher"))?;
    let (first, salt, mut out) = request(method, &keys, host, port).map_err(Fail::Target)?;
    // The server answers with the user's own key.
    let key = keys.pop().expect("one key at least");
    let (mut from, mut to) = tcp.into_split();
    to.write_all(&first).await.map_err(Fail::Proxy)?;

    let (mine, theirs) = tokio::io::duplex(2 * MOST);
    let (mut app_in, mut app_out) = tokio::io::split(theirs);
    let (sending, sent) = tokio::sync::oneshot::channel::<()>();
    let heard = heard.clone();
    // Out: what the app writes, sealed in chunks of at most 0xFFFF bytes, each after its length.
    tokio::spawn(async move {
        let mut buffer = vec![0u8; MOST];
        loop {
            let n = match app_in.read(&mut buffer).await {
                Ok(0) | Err(_) => break,
                Ok(n) => n,
            };
            let mut chunk = out.seal(&(n as u16).to_be_bytes());
            chunk.extend_from_slice(&out.seal(&buffer[..n]));
            if to.write_all(&chunk).await.is_err() {
                break;
            }
        }
        let _ = to.shutdown().await;
        drop(sending);
    });
    // In: the server's salt and header, which must name this salt, then its chunks, opened.
    tokio::spawn(async move {
        // Once the app is done sending, or gone, the answer has this long to begin: a server that says
        // nothing would hold the connection for ever.
        let silence = async {
            let _ = sent.await;
            tokio::time::sleep(crate::ANSWER).await;
        };
        let opening = async {
            let mut their_salt = vec![0u8; method.key_len()];
            from.read_exact(&mut their_salt).await?;
            let mut inn = Session::new(method, &key, &their_salt);
            let mut head = vec![0u8; 1 + 8 + salt.len() + 2 + TAG];
            from.read_exact(&mut head).await?;
            let head = inn.open(&head)?;
            let at = u64::from_be_bytes(head[1..9].try_into().expect("8 bytes"));
            if head[0] != 1 || now().abs_diff(at) > SKEW || head[9..9 + salt.len()] != salt[..] {
                return Err(io::Error::new(io::ErrorKind::InvalidData, "not this connection's answer"));
            }
            Ok((inn, usize::from(u16::from_be_bytes([head[9 + salt.len()], head[10 + salt.len()]]))))
        };
        let opened = tokio::select! {
            opened = opening => opened.ok(),
            () = silence => None,
        };
        let Some((mut inn, mut length)) = opened else {
            let _ = app_out.shutdown().await;
            return;
        };
        heard.store(true, Ordering::Relaxed);
        let answer = async {
            loop {
                let mut sealed = vec![0u8; length + TAG];
                from.read_exact(&mut sealed).await?;
                app_out.write_all(&inn.open(&sealed)?).await?;
                let mut two = [0u8; 2 + TAG];
                match from.read_exact(&mut two).await {
                    Ok(_) => {}
                    Err(e) if e.kind() == io::ErrorKind::UnexpectedEof => return Ok(()),
                    Err(e) => return Err(e),
                }
                let size = inn.open(&two)?;
                length = usize::from(u16::from_be_bytes([size[0], size[1]]));
            }
        };
        let _: io::Result<()> = answer.await;
        let _ = app_out.shutdown().await;
    });
    Ok(Box::new(mine))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn methods_and_keys() {
        assert_eq!(Method::of("2022-blake3-aes-256-gcm"), Some(Method::Aes256));
        assert_eq!(Method::of("aes-256-gcm"), None);
        let key32 = base64::engine::general_purpose::STANDARD.encode([7u8; 32]);
        assert!(key_of(Method::Aes256, &key32).is_some());
        assert!(key_of(Method::Aes128, &key32).is_none());
        assert!(key_of(Method::ChaCha, "not base64!").is_none());
        // Without the «=» at the end, or URL-safe, it is the same key, as the app takes it.
        assert_eq!(key_of(Method::Aes256, key32.trim_end_matches('=')), key_of(Method::Aes256, &key32));
        let key16 = base64::engine::general_purpose::STANDARD.encode([0xfbu8; 16]);
        let url16 = base64::engine::general_purpose::URL_SAFE_NO_PAD.encode([0xfbu8; 16]);
        assert_eq!(key_of(Method::Aes128, &url16), key_of(Method::Aes128, &key16));
        assert!(key_of(Method::Aes128, &url16).is_some());
    }

    #[test]
    fn the_request_opens_with_the_same_key_and_salt() {
        let key = [9u8; 16];
        let (first, salt, _) = request(Method::Aes128, &[key.to_vec()], "example.org", 443).unwrap();
        assert_eq!(&first[..16], &salt[..]);
        let mut server = Session::new(Method::Aes128, &key, &salt);
        let fixed = server.open(&first[16..16 + 11 + TAG]).unwrap();
        assert_eq!(fixed[0], 0);
        assert!(now().abs_diff(u64::from_be_bytes(fixed[1..9].try_into().unwrap())) <= 1);
        let length = usize::from(u16::from_be_bytes([fixed[9], fixed[10]]));
        let variable = server.open(&first[16 + 11 + TAG..]).unwrap();
        assert_eq!(variable.len(), length);
        assert_eq!(&variable[..13], b"\x03\x0bexample.org");
        assert_eq!(&variable[13..15], &443u16.to_be_bytes());
        let padding = usize::from(u16::from_be_bytes([variable[15], variable[16]]));
        assert!((1..=900).contains(&padding));
        assert_eq!(variable.len(), 17 + padding);
        // Another key does not open it.
        let mut wrong = Session::new(Method::Aes128, &[1u8; 16], &salt);
        assert!(wrong.open(&first[16..16 + 11 + TAG]).is_err());
    }

    #[test]
    fn many_keys_are_taken_together_or_not_at_all() {
        let of = |byte: u8, n: usize| base64::engine::general_purpose::STANDARD.encode(vec![byte; n]);
        let (a, b) = (of(1, 32), of(2, 32));
        assert_eq!(keys_of(Method::Aes256, &format!("{a}:{b}")), Some(vec![vec![1u8; 32], vec![2u8; 32]]));
        assert_eq!(keys_of(Method::Aes256, &a), Some(vec![vec![1u8; 32]]));
        // ChaCha has no users (SIP023), and one bad key of many is a bad key.
        assert_eq!(keys_of(Method::ChaCha, &format!("{a}:{b}")), None);
        assert_eq!(keys_of(Method::ChaCha, &a).map(|keys| keys.len()), Some(1));
        for bad in [format!("{a}:"), format!(":{b}"), format!("{a}::{b}"), format!("{a}:{}", of(2, 16)), String::new()] {
            assert_eq!(keys_of(Method::Aes256, &bad), None, "{bad}");
        }
    }

    #[test]
    fn a_server_with_many_users_finds_whose_the_connection_is() {
        use aes_gcm::aes::cipher::BlockDecrypt;
        let (server, user) = (vec![3u8; 32], vec![4u8; 32]);
        let (first, salt, _) = request(Method::Aes256, &[server.clone(), user.clone()], "example.org", 443).unwrap();
        // As the server does: its own key opens the 16 bytes after the salt, which name the user's.
        let mut sub = [0u8; 32];
        blake3::Hasher::new_derive_key("shadowsocks 2022 identity subkey").update(&server).update(&salt).finalize_xof().fill(&mut sub);
        let mut block = *aes_gcm::aes::Block::from_slice(&first[32..48]);
        Aes256::new_from_slice(&sub).unwrap().decrypt_block(&mut block);
        assert_eq!(block[..], blake3::hash(&user).as_bytes()[..16]);
        // What follows is the user's, and the server's key alone does not open it.
        let fixed = &first[48..48 + 11 + TAG];
        assert_eq!(Session::new(Method::Aes256, &user, &salt).open(fixed).unwrap()[0], 0);
        assert!(Session::new(Method::Aes256, &server, &salt).open(fixed).is_err());
    }

    // A Shadowsocks server beside a WireGuard server that never answers (#270).

    use crate::{Kind, Settings, Vpn, Way};
    use tokio::net::{TcpListener, UdpSocket};

    const SERVER: [u8; 32] = [3; 32];
    const USER: [u8; 32] = [4; 32];

    /// A Shadowsocks server with users, that answers what it is sent; with `mute` it takes every
    /// connection and says nothing, as one does to a key it does not know.
    async fn server(listener: TcpListener, mute: Arc<AtomicBool>) {
        let mut open = tokio::task::JoinSet::new();
        while let Ok((mut io, _)) = listener.accept().await {
            let mute = mute.clone();
            open.spawn(async move {
                let mut start = vec![0u8; 32 + 16 + 11 + TAG];
                io.read_exact(&mut start).await.ok()?;
                let salt = start[..32].to_vec();
                let mut inn = Session::new(Method::Aes256, &USER, &salt);
                let fixed = inn.open(&start[48..]).ok().filter(|_| !mute.load(Ordering::Relaxed));
                let Some(fixed) = fixed else {
                    let mut rest = [0u8; 1024];
                    while io.read(&mut rest).await.ok()? > 0 {}
                    return None::<()>;
                };
                let mut variable = vec![0u8; usize::from(u16::from_be_bytes([fixed[9], fixed[10]])) + TAG];
                io.read_exact(&mut variable).await.ok()?;
                inn.open(&variable).ok()?;
                let mine = [8u8; 32];
                let mut out = Session::new(Method::Aes256, &USER, &mine);
                let mut first = true;
                loop {
                    let mut size = [0u8; 2 + TAG];
                    io.read_exact(&mut size).await.ok()?;
                    let size = inn.open(&size).ok()?;
                    let mut sealed = vec![0u8; usize::from(u16::from_be_bytes([size[0], size[1]])) + TAG];
                    io.read_exact(&mut sealed).await.ok()?;
                    let plain = inn.open(&sealed).ok()?;
                    let length = (plain.len() as u16).to_be_bytes();
                    let mut answer = Vec::new();
                    if std::mem::take(&mut first) {
                        answer.extend_from_slice(&mine);
                        let mut head = vec![1u8];
                        head.extend_from_slice(&now().to_be_bytes());
                        head.extend_from_slice(&salt);
                        head.extend_from_slice(&length);
                        answer.extend_from_slice(&out.seal(&head));
                    } else {
                        answer.extend_from_slice(&out.seal(&length));
                    }
                    answer.extend_from_slice(&out.seal(&plain));
                    io.write_all(&answer).await.ok()?;
                }
            });
        }
    }

    /// A VPN whose WireGuard server is `dead`, with the Shadowsocks server at `port` as its spare.
    async fn beside(dead: &UdpSocket, port: u16, user: [u8; 32], never_without: bool) -> Vpn {
        let b64 = |key: &[u8]| base64::engine::general_purpose::STANDARD.encode(key);
        let conf = format!(
            "[Interface]\nPrivateKey = {}\nAddress = 10.9.0.2/32\nDNS = 10.9.0.1\n[Peer]\nPublicKey = {}\nAllowedIPs = 0.0.0.0/0\nEndpoint = {}\n",
            b64(&[5; 32]),
            b64(&[9; 32]),
            dead.local_addr().unwrap(),
        );
        let spare = Proxy { kind: Kind::Shadowsocks, host: "127.0.0.1".into(), port, user: "2022-blake3-aes-256-gcm".into(), pass: format!("{}:{}", b64(&SERVER), b64(&user)) };
        Vpn::open(Settings { way: Way::Wire(crate::parse_conf(&conf).unwrap()), never_without, home_direct: false, spare: Some(spare) }).await.unwrap()
    }

    /// Whether `bytes` come back over a connection to `echo.test`, a name only the server knows.
    async fn echoes(vpn: &Vpn, bytes: &[u8], wait: Duration) -> bool {
        let Ok(mut line) = vpn.dial("echo.test", 7).await else { return false };
        line.write_all(bytes).await.unwrap();
        let mut back = vec![0u8; bytes.len()];
        matches!(tokio::time::timeout(wait, line.read_exact(&mut back)).await, Ok(Ok(_))) && back == bytes
    }

    const SOON: Duration = Duration::from_secs(5);

    #[tokio::test(flavor = "multi_thread", worker_threads = 2)]
    async fn a_shadowsocks_spare_carries_falls_and_comes_back() {
        let dead = UdpSocket::bind("127.0.0.1:0").await.unwrap();
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let at = listener.local_addr().unwrap();
        let running = tokio::spawn(server(listener, Arc::default()));
        let vpn = beside(&dead, at.port(), USER, true).await;
        // Opened is not answered: nothing is said of the spare until it answers.
        let mut open = vpn.dial("echo.test", 7).await.unwrap();
        assert!(vpn.status().spare && !vpn.status().up, "{:?}", vpn.status());
        // Twice, and two at once.
        assert!(echoes(&vpn, b"one", SOON).await);
        assert!(vpn.status().spare && vpn.status().up, "{:?}", vpn.status());
        let (a, b) = tokio::join!(echoes(&vpn, b"two", SOON), echoes(&vpn, b"three", SOON));
        assert!(a && b);
        open.write_all(b"still").await.unwrap();
        let mut back = [0u8; 5];
        open.read_exact(&mut back).await.unwrap();
        // The server goes in the middle: what was open ends, and nothing goes straight.
        running.abort();
        let _ = running.await;
        assert_eq!(tokio::time::timeout(SOON, open.read(&mut back)).await.expect("it hangs").unwrap_or(0), 0);
        assert_eq!(vpn.dial("echo.test", 7).await.err().map(|e| e.kind()), Some(crate::DOWN));
        assert!(!vpn.status().up);
        // And comes back.
        let again = tokio::spawn(server(TcpListener::bind(at).await.unwrap(), Arc::default()));
        assert!(echoes(&vpn, b"back", SOON).await);
        assert!(vpn.status().up);
        again.abort();
    }

    #[tokio::test(flavor = "multi_thread", worker_threads = 2)]
    async fn a_shadowsocks_spare_that_answers_nothing_is_not_called_up() {
        let dead = UdpSocket::bind("127.0.0.1:0").await.unwrap();
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let at = listener.local_addr().unwrap();
        let mute = Arc::new(AtomicBool::new(false));
        let running = tokio::spawn(server(listener, mute.clone()));
        // Another user's key: never up.
        let wrong = beside(&dead, at.port(), [6; 32], true).await;
        assert!(!echoes(&wrong, b"who", Duration::from_millis(300)).await);
        assert!(wrong.status().spare && !wrong.status().up);
        // One that answered and then says nothing: what is open ends without an answer, and the next answer is taken.
        let vpn = beside(&dead, at.port(), USER, true).await;
        assert!(echoes(&vpn, b"one", SOON).await && vpn.status().up);
        mute.store(true, Ordering::Relaxed);
        assert!(!echoes(&vpn, b"two", Duration::from_secs(1)).await);
        mute.store(false, Ordering::Relaxed);
        assert!(echoes(&vpn, b"three", SOON).await && vpn.status().up);
        running.abort();
    }

    #[tokio::test(flavor = "multi_thread", worker_threads = 2)]
    async fn connections_with_no_answer_never_send_the_next_ones_straight() {
        // The server says nothing while the place asked for does not answer either: it may be fine, so
        // nothing goes around it, even where things may go without the VPN.
        let dead = UdpSocket::bind("127.0.0.1:0").await.unwrap();
        for answered_before in [true, false] {
            let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
            let port = listener.local_addr().unwrap().port();
            let mute = Arc::new(AtomicBool::new(!answered_before));
            let running = tokio::spawn(server(listener, mute.clone()));
            let vpn = beside(&dead, port, USER, false).await;
            assert_eq!(echoes(&vpn, b"first", Duration::from_secs(1)).await, answered_before);
            mute.store(true, Ordering::Relaxed);
            let wait = Duration::from_secs(6);
            let (a, b, c) = tokio::join!(echoes(&vpn, b"a", wait), echoes(&vpn, b"b", wait), echoes(&vpn, b"c", wait));
            assert!(!a && !b && !c);
            assert_eq!(vpn.status().up, answered_before);
            // A name that leads nowhere: straight it is not found, the spare takes it.
            for _ in 0..3 {
                assert!(vpn.dial("nowhere.invalid", 7).await.is_ok(), "it went straight");
            }
            running.abort();
        }
    }
}
