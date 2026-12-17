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
//! The method travels in `Proxy::user`, the key in `Proxy::pass`.

use std::io;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use aes_gcm::aead::{Aead, KeyInit};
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

/// The first bytes of a connection to `host:port`: the salt, then the sealed headers (with
/// padding of 1 to 900 bytes, as no payload goes with them). The salt is answered back.
fn request(method: Method, key: &[u8], host: &str, port: u16) -> io::Result<(Vec<u8>, Vec<u8>, Session)> {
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
    first.extend_from_slice(&out.seal(&fixed));
    first.extend_from_slice(&out.seal(&variable));
    Ok((first, salt, out))
}

/// A connection to `host:port` through the Shadowsocks server `via`. The server answers only once
/// the place does, so a server that is reached is taken as up; a wrong key or a place that cannot
/// be reached shows as the connection closing.
pub async fn through(tcp: TcpStream, via: &Proxy, host: &str, port: u16) -> Result<Line, Fail> {
    let bad = |text: &str| Fail::Proxy(io::Error::new(io::ErrorKind::InvalidInput, text.to_string()));
    let method = Method::of(&via.user).ok_or_else(|| bad("not a Shadowsocks 2022 cipher"))?;
    let key = key_of(method, &via.pass).ok_or_else(|| bad("the Shadowsocks key is not one of this cipher"))?;
    let (first, salt, mut out) = request(method, &key, host, port).map_err(Fail::Target)?;
    let (mut from, mut to) = tcp.into_split();
    to.write_all(&first).await.map_err(Fail::Proxy)?;

    let (mine, theirs) = tokio::io::duplex(2 * MOST);
    let (mut app_in, mut app_out) = tokio::io::split(theirs);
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
    });
    // In: the server's salt and header, which must name this salt, then its chunks, opened.
    tokio::spawn(async move {
        let answer = async {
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
            let mut length = usize::from(u16::from_be_bytes([head[9 + salt.len()], head[10 + salt.len()]]));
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
        let _ = answer.await;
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
        let (first, salt, _) = request(Method::Aes128, &key, "example.org", 443).unwrap();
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
}
