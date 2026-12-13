// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! The door on 127.0.0.1: an HTTP proxy for the app's own traffic. `CONNECT host:port` opens a
//! connection the VPN's way; a plain `http://` request is passed on, one request to a connection.
//!
//! Other apps on the phone can reach 127.0.0.1 too, so every request must carry the secret
//! (`Proxy-Authorization: Basic`, name `erevos`); without it the door answers 407 and opens
//! nothing. When the VPN is down and nothing may go without it, it answers 503.

use std::sync::Arc;

use base64::Engine;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use tokio::task::JoinSet;

use crate::{Core, DOWN};

const MOST_HEAD: usize = 16 * 1024;

pub(crate) async fn serve(listener: TcpListener, core: Arc<Core>, token: String) {
    let pass = Arc::new(base64::engine::general_purpose::STANDARD.encode(format!("erevos:{token}")));
    // The connections end with the door: stopping the VPN leaves none of them open.
    let mut open = JoinSet::new();
    loop {
        tokio::select! {
            came = listener.accept() => {
                let Ok((stream, _)) = came else { continue };
                let _ = stream.set_nodelay(true);
                open.spawn(one(stream, core.clone(), pass.clone()));
            }
            Some(_) = open.join_next(), if !open.is_empty() => {}
        }
    }
}

fn same(a: &[u8], b: &[u8]) -> bool {
    a.len() == b.len() && a.iter().zip(b).fold(0u8, |acc, (x, y)| acc | (x ^ y)) == 0
}

async fn say(stream: &mut TcpStream, status: &str, more: &str) {
    let _ = stream.write_all(format!("HTTP/1.1 {status}\r\n{more}Content-Length: 0\r\nConnection: close\r\n\r\n").as_bytes()).await;
    let _ = stream.shutdown().await;
}

/// `host:port` or `[v6]:port`.
fn place(text: &str, usual: Option<u16>) -> Option<(String, u16)> {
    let (host, port) = match text.strip_prefix('[') {
        Some(rest) => {
            let (host, after) = rest.split_once(']')?;
            (host, after.strip_prefix(':'))
        }
        None => match text.rsplit_once(':') {
            Some((host, port)) => (host, Some(port)),
            None => (text, None),
        },
    };
    let port = match port {
        Some(port) => port.parse::<u16>().ok().filter(|port| *port != 0)?,
        None => usual?,
    };
    let fine = !host.is_empty() && host.len() <= 253 && host.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | ':' | '_'));
    fine.then(|| (host.to_string(), port))
}

async fn one(mut stream: TcpStream, core: Arc<Core>, pass: Arc<String>) {
    let mut head = Vec::with_capacity(1024);
    let mut piece = [0u8; 2048];
    let end = loop {
        if let Some(at) = head.windows(4).position(|w| w == b"\r\n\r\n") {
            break at + 4;
        }
        if head.len() > MOST_HEAD {
            return say(&mut stream, "431 Request Header Fields Too Large", "").await;
        }
        match tokio::time::timeout(std::time::Duration::from_secs(30), stream.read(&mut piece)).await {
            Ok(Ok(n)) if n > 0 => head.extend_from_slice(&piece[..n]),
            _ => return,
        }
    };
    let rest = head.split_off(end);
    let Ok(text) = std::str::from_utf8(&head) else { return say(&mut stream, "400 Bad Request", "").await };
    let mut lines = text.split("\r\n");
    let mut first = lines.next().unwrap_or("").split(' ');
    let (Some(method), Some(target), Some(version)) = (first.next(), first.next(), first.next()) else { return say(&mut stream, "400 Bad Request", "").await };
    let headers: Vec<(&str, &str)> = lines.filter(|line| !line.is_empty()).filter_map(|line| line.split_once(':')).map(|(name, value)| (name.trim(), value.trim())).collect();

    let given = headers.iter().find(|(name, _)| name.eq_ignore_ascii_case("proxy-authorization")).map(|(_, value)| *value);
    let opens = given.and_then(|value| value.split_once(' ')).is_some_and(|(scheme, both)| scheme.eq_ignore_ascii_case("basic") && same(both.trim().as_bytes(), pass.as_bytes()));
    if !opens {
        return say(&mut stream, "407 Proxy Authentication Required", "Proxy-Authenticate: Basic realm=\"Erevos\"\r\n").await;
    }

    let connect = method.eq_ignore_ascii_case("CONNECT");
    let (host, port, path) = if connect {
        match place(target, None) {
            Some((host, port)) => (host, port, ""),
            None => return say(&mut stream, "400 Bad Request", "").await,
        }
    } else {
        // A request in the clear, with the whole address in its first line.
        let Some(after) = target.get(..7).filter(|scheme| scheme.eq_ignore_ascii_case("http://")).map(|_| &target[7..]) else {
            return say(&mut stream, "400 Bad Request", "").await;
        };
        let (at, path) = match after.find(['/', '?']) {
            Some(i) => (&after[..i], &after[i..]),
            None => (after, "/"),
        };
        match place(at.rsplit_once('@').map_or(at, |(_, at)| at), Some(80)) {
            Some((host, port)) => (host, port, path),
            None => return say(&mut stream, "400 Bad Request", "").await,
        }
    };

    let mut line = match core.dial(&host, port).await {
        Ok(line) => line,
        Err(e) if e.kind() == DOWN => return say(&mut stream, "503 Service Unavailable", "X-Erevos-Vpn: down\r\n").await,
        Err(_) => return say(&mut stream, "502 Bad Gateway", "").await,
    };

    if connect {
        if stream.write_all(b"HTTP/1.1 200 Connection established\r\n\r\n").await.is_err() {
            return;
        }
    } else {
        // Passed on as a server expects it, and one request to a connection: the next one may be
        // for another place, and must come through the door again.
        let path = if path.starts_with('/') { path.to_string() } else { format!("/{path}") };
        let mut ask = format!("{method} {path} {version}\r\n");
        for (name, value) in &headers {
            let lower = name.to_ascii_lowercase();
            if lower.starts_with("proxy-") || lower == "connection" || lower == "keep-alive" {
                continue;
            }
            ask.push_str(&format!("{name}: {value}\r\n"));
        }
        ask.push_str("Connection: close\r\n\r\n");
        if line.write_all(ask.as_bytes()).await.is_err() {
            return say(&mut stream, "502 Bad Gateway", "").await;
        }
    }
    if !rest.is_empty() && line.write_all(&rest).await.is_err() {
        return;
    }
    let _ = tokio::io::copy_bidirectional(&mut stream, &mut line).await;
}
