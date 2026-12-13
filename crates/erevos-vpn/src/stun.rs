// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! "What address does a server see?", asked of a call server the plain way every call asks it: one
//! STUN binding request (RFC 8489) over the connection given, and the address it answers with.

use std::io;
use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};

use tokio::io::{AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt};

const COOKIE: [u8; 4] = [0x21, 0x12, 0xa4, 0x42];

fn bad(text: &str) -> io::Error {
    io::Error::new(io::ErrorKind::InvalidData, text.to_string())
}

/// The address the server at the other end of `io` sees this connection come from.
pub async fn seen<S: AsyncRead + AsyncWrite + Unpin>(io: &mut S) -> io::Result<IpAddr> {
    let id: [u8; 12] = rand::random();
    let mut ask = vec![0x00, 0x01, 0x00, 0x00];
    ask.extend_from_slice(&COOKIE);
    ask.extend_from_slice(&id);
    io.write_all(&ask).await?;
    let mut head = [0u8; 20];
    io.read_exact(&mut head).await?;
    let len = usize::from(u16::from_be_bytes([head[2], head[3]]));
    if head[..2] != [0x01, 0x01] || head[4..8] != COOKIE || head[8..] != id || len > 2048 {
        return Err(bad("not a STUN answer"));
    }
    let mut body = vec![0u8; len];
    io.read_exact(&mut body).await?;
    read(&body, &id).ok_or_else(|| bad("the STUN answer names no address"))
}

/// The address in a binding answer's attributes: the masked one when there, else the plain one.
pub fn read(body: &[u8], id: &[u8; 12]) -> Option<IpAddr> {
    let mut plain = None;
    let mut at = 0;
    while at + 4 <= body.len() {
        let kind = u16::from_be_bytes([body[at], body[at + 1]]);
        let len = usize::from(u16::from_be_bytes([body[at + 2], body[at + 3]]));
        let value = body.get(at + 4..at + 4 + len)?;
        if (kind == 0x0020 || kind == 0x0001) && value.len() >= 8 {
            let masked = kind == 0x0020;
            let mut mask = COOKIE.to_vec();
            mask.extend_from_slice(id);
            let found = match value[1] {
                1 => {
                    let mut ip = [0u8; 4];
                    ip.copy_from_slice(&value[4..8]);
                    if masked {
                        ip.iter_mut().zip(&mask).for_each(|(b, m)| *b ^= m);
                    }
                    Some(IpAddr::V4(Ipv4Addr::from(ip)))
                }
                2 if value.len() >= 20 => {
                    let mut ip = [0u8; 16];
                    ip.copy_from_slice(&value[4..20]);
                    if masked {
                        ip.iter_mut().zip(&mask).for_each(|(b, m)| *b ^= m);
                    }
                    Some(IpAddr::V6(Ipv6Addr::from(ip)))
                }
                _ => None,
            };
            if masked && found.is_some() {
                return found;
            }
            plain = plain.or(found);
        }
        at += 4 + len.div_ceil(4) * 4;
    }
    plain
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_masked_address() {
        let id = [7u8; 12];
        // 192.0.2.1 port 32853, masked with the cookie.
        let body = [0x00, 0x20, 0x00, 0x08, 0x00, 0x01, 0xa1, 0x47, 0xe1, 0x12, 0xa6, 0x43];
        assert_eq!(read(&body, &id), Some("192.0.2.1".parse().unwrap()));
    }

    #[test]
    fn reads_the_plain_address_and_an_ipv6_one() {
        let id = [0u8; 12];
        let plain = [0x80, 0x22, 0x00, 0x03, b'a', b'b', b'c', 0, 0x00, 0x01, 0x00, 0x08, 0x00, 0x01, 0x12, 0x34, 198, 51, 100, 7];
        assert_eq!(read(&plain, &id), Some("198.51.100.7".parse().unwrap()));
        let mut six = vec![0x00, 0x20, 0x00, 0x14, 0x00, 0x02, 0x00, 0x00];
        let ip: Ipv6Addr = "2001:db8::9".parse().unwrap();
        let mut mask = COOKIE.to_vec();
        mask.extend_from_slice(&id);
        six.extend(ip.octets().iter().zip(&mask).map(|(b, m)| b ^ m));
        assert_eq!(read(&six, &id), Some(IpAddr::V6(ip)));
        assert_eq!(read(&[0x00, 0x20, 0x00, 0x08, 0, 1], &id), None);
        assert_eq!(read(&[], &id), None);
    }
}
