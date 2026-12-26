// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! The other way out, for networks that cut UDP and providers that hand out a proxy instead of a
//! `.conf`: a SOCKS5 proxy, an HTTPS one (CONNECT inside TLS) or a Shadowsocks 2022 server
//! (src/shadow.rs). The proxy is given the name of where to go, never an address looked up on the
//! phone, so no name is asked outside it.

use std::io;
use std::sync::atomic::AtomicBool;
use std::sync::Arc;

use base64::Engine;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpStream;
use tokio_rustls::rustls::pki_types::ServerName;
use tokio_rustls::rustls::RootCertStore;
use tokio_rustls::TlsConnector;

use crate::{Io, Line};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    Socks5,
    /// CONNECT inside TLS.
    Https,
    /// A Shadowsocks 2022 server (src/shadow.rs): the method in `user`, the key in `pass`.
    Shadowsocks,
    /// CONNECT in the clear: for the crate's own tests, never offered in the app, because the
    /// name and password would cross the network readable.
    Http,
}

#[derive(Clone, Debug)]
pub struct Proxy {
    pub kind: Kind,
    pub host: String,
    pub port: u16,
    pub user: String,
    pub pass: String,
}

/// Why a connection through the proxy did not open.
#[derive(Debug)]
pub enum Fail {
    /// The proxy itself: not reached, or it refused the name and password.
    Proxy(io::Error),
    /// The proxy is fine and says the place asked for cannot be reached.
    Target(io::Error),
}

impl Fail {
    pub fn into_io(self) -> io::Error {
        match self {
            Fail::Proxy(e) | Fail::Target(e) => e,
        }
    }
}

fn proxy(kind: io::ErrorKind, text: &str) -> Fail {
    Fail::Proxy(io::Error::new(kind, text.to_string()))
}

fn target(kind: io::ErrorKind, text: &str) -> Fail {
    Fail::Target(io::Error::new(kind, text.to_string()))
}

/// A connection to `host:port` through `via`. A proxy that does not take the connection, or its
/// greeting, in time is a proxy that is down; one that took them and then does not open the place
/// in time has a place that does not answer. `heard` is set by
/// a Shadowsocks server's connection once it is answered (src/shadow.rs): the others say so as it opens.
pub(crate) async fn through(via: &Proxy, host: &str, port: u16, heard: &Arc<AtomicBool>) -> Result<Line, Fail> {
    let quiet = || proxy(io::ErrorKind::TimedOut, "the proxy does not answer");
    let tcp = tokio::time::timeout(crate::ANSWER, TcpStream::connect((via.host.as_str(), via.port))).await.map_err(|_| quiet())?.map_err(Fail::Proxy)?;
    let _ = tcp.set_nodelay(true);
    let asked = async {
        match via.kind {
            Kind::Socks5 => socks5(tcp, via, host, port).await,
            Kind::Shadowsocks => crate::shadow::through(tcp, via, host, port, heard).await,
            Kind::Http => connect(tcp, via, host, port).await,
            Kind::Https => {
                let mut roots = RootCertStore::empty();
                roots.extend(webpki_roots::TLS_SERVER_ROOTS.iter().cloned());
                let config = erevos_tls::client_config(roots);
                let name = ServerName::try_from(via.host.clone()).map_err(|_| proxy(io::ErrorKind::InvalidInput, "the proxy's name is not a name"))?;
                let tls = tokio::time::timeout(crate::ANSWER, TlsConnector::from(Arc::new(config)).connect(name, tcp)).await.map_err(|_| quiet())?.map_err(Fail::Proxy)?;
                connect(tls, via, host, port).await
            }
        }
    };
    match tokio::time::timeout(crate::ANSWER * 2, asked).await {
        Ok(done) => done,
        Err(_) => Err(target(io::ErrorKind::TimedOut, "no answer")),
    }
}

async fn socks5(mut io: TcpStream, via: &Proxy, host: &str, port: u16) -> Result<Line, Fail> {
    let with_name = !via.user.is_empty() || !via.pass.is_empty();
    if via.user.len() > 255 || via.pass.len() > 255 || host.len() > 255 {
        return Err(proxy(io::ErrorKind::InvalidInput, "too long for SOCKS5"));
    }
    let hello: &[u8] = if with_name { &[5, 2, 0, 2] } else { &[5, 1, 0] };
    io.write_all(hello).await.map_err(Fail::Proxy)?;
    let mut two = [0u8; 2];
    io.read_exact(&mut two).await.map_err(Fail::Proxy)?;
    match two {
        [5, 0] => {}
        [5, 2] if with_name => {
            let mut auth = vec![1, via.user.len() as u8];
            auth.extend_from_slice(via.user.as_bytes());
            auth.push(via.pass.len() as u8);
            auth.extend_from_slice(via.pass.as_bytes());
            io.write_all(&auth).await.map_err(Fail::Proxy)?;
            io.read_exact(&mut two).await.map_err(Fail::Proxy)?;
            if two[1] != 0 {
                return Err(proxy(io::ErrorKind::PermissionDenied, "the proxy refused the name and password"));
            }
        }
        [5, _] => return Err(proxy(io::ErrorKind::PermissionDenied, "the proxy asks for a name and password")),
        _ => return Err(proxy(io::ErrorKind::InvalidData, "not a SOCKS5 proxy")),
    }
    let mut ask = vec![5, 1, 0];
    match host.trim_start_matches('[').trim_end_matches(']').parse::<std::net::IpAddr>() {
        Ok(std::net::IpAddr::V4(ip)) => {
            ask.push(1);
            ask.extend_from_slice(&ip.octets());
        }
        Ok(std::net::IpAddr::V6(ip)) => {
            ask.push(4);
            ask.extend_from_slice(&ip.octets());
        }
        Err(_) => {
            ask.push(3);
            ask.push(host.len() as u8);
            ask.extend_from_slice(host.as_bytes());
        }
    }
    ask.extend_from_slice(&port.to_be_bytes());
    io.write_all(&ask).await.map_err(Fail::Proxy)?;
    let mut head = [0u8; 4];
    io.read_exact(&mut head).await.map_err(Fail::Proxy)?;
    if head[0] != 5 {
        return Err(proxy(io::ErrorKind::InvalidData, "not a SOCKS5 proxy"));
    }
    if head[1] != 0 {
        return Err(target(io::ErrorKind::ConnectionRefused, "the proxy could not reach it"));
    }
    let rest = match head[3] {
        1 => 4 + 2,
        4 => 16 + 2,
        3 => {
            let mut len = [0u8; 1];
            io.read_exact(&mut len).await.map_err(Fail::Proxy)?;
            usize::from(len[0]) + 2
        }
        _ => return Err(proxy(io::ErrorKind::InvalidData, "not a SOCKS5 proxy")),
    };
    let mut bound = vec![0u8; rest];
    io.read_exact(&mut bound).await.map_err(Fail::Proxy)?;
    Ok(Box::new(io))
}

async fn connect<S: Io + 'static>(mut io: S, via: &Proxy, host: &str, port: u16) -> Result<Line, Fail> {
    let to = if host.contains(':') && !host.starts_with('[') { format!("[{host}]:{port}") } else { format!("{host}:{port}") };
    let mut ask = format!("CONNECT {to} HTTP/1.1\r\nHost: {to}\r\n");
    if !via.user.is_empty() || !via.pass.is_empty() {
        let both = base64::engine::general_purpose::STANDARD.encode(format!("{}:{}", via.user, via.pass));
        ask.push_str(&format!("Proxy-Authorization: Basic {both}\r\n"));
    }
    ask.push_str("\r\n");
    io.write_all(ask.as_bytes()).await.map_err(Fail::Proxy)?;
    // One byte at a time, so nothing of what follows the answer is taken from the stream.
    let mut head = Vec::with_capacity(256);
    let mut one = [0u8; 1];
    while !head.ends_with(b"\r\n\r\n") {
        if head.len() > 16 * 1024 {
            return Err(proxy(io::ErrorKind::InvalidData, "not an HTTP proxy"));
        }
        io.read_exact(&mut one).await.map_err(Fail::Proxy)?;
        head.push(one[0]);
    }
    let line = String::from_utf8_lossy(&head);
    let status = line.split_whitespace().nth(1).and_then(|code| code.parse::<u16>().ok());
    match status {
        Some(200..=299) => Ok(Box::new(io)),
        Some(407) | Some(401) => Err(proxy(io::ErrorKind::PermissionDenied, "the proxy refused the name and password")),
        Some(_) => Err(target(io::ErrorKind::ConnectionRefused, "the proxy could not reach it")),
        None => Err(proxy(io::ErrorKind::InvalidData, "not an HTTP proxy")),
    }
}
