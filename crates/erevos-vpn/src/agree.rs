// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! A post-quantum key with a provider that agrees one. WireGuard's own handshake is X25519, and
//! what makes a tunnel post-quantum is a PresharedKey mixed into it that was itself agreed
//! post-quantum. Mullvad's servers agree one inside the tunnel the file opens: the app sends a new
//! WireGuard key and an ML-KEM-1024 key to a service at 10.64.0.1, takes back what the server
//! encapsulated to it, and opens a second tunnel with that key and that secret, in place of the
//! first (`talpid-tunnel-config-client` in Mullvad's app, `ephemeralpeer.proto`). Whoever records
//! the first tunnel and opens it years later finds an ML-KEM ciphertext in it.
//!
//! The service speaks gRPC: one request and one answer over HTTP/2, in the clear inside the
//! tunnel. That is written out here, for this one call: a request with no compressed header, an
//! answer whose headers are passed over, as only a whole message counts.

use std::io;
use std::net::{IpAddr, Ipv4Addr, SocketAddr};

use boringtun::x25519::{PublicKey, StaticSecret};
use libcrux_ml_kem::mlkem1024::{self, MlKem1024Ciphertext};
use tokio::io::{AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt};

use crate::conf::Conf;

/// Mullvad's service, the same address on each of its servers.
const SERVICE: Ipv4Addr = Ipv4Addr::new(10, 64, 0, 1);
const PORT: u16 = 1337;
const PATH: &str = "/ephemeralpeer.EphemeralPeer/RegisterPeerV1";
const ALGORITHM: &str = "ML-KEM-1024";
/// The most an answer may be; a real one is under 2 KB.
const MOST: usize = 64 * 1024;
const FRAME_MOST: usize = 16 * 1024;

/// The second tunnel's keys.
pub(crate) struct Agreed {
    pub private_key: [u8; 32],
    pub preshared: [u8; 32],
}

/// Where the provider of this file agrees a post-quantum key, when it is one that does: known by
/// the name server its files give, Mullvad's own (10.64.0.1, or 100.64.0.1 to .63 for the ones that
/// block adverts), as nothing else in a file names the provider. At another provider with the same
/// address nothing answers there, and the tunnel stays as it was. A file with a PresharedKey of its
/// own keeps that.
pub(crate) fn service(conf: &Conf) -> Option<SocketAddr> {
    let named = conf.dns.iter().any(|ip| match ip {
        IpAddr::V4(ip) => *ip == SERVICE || (ip.octets()[..3] == [100, 64, 0] && (1..64).contains(&ip.octets()[3])),
        IpAddr::V6(_) => false,
    });
    let reached = conf.addresses.iter().any(|net| net.addr.is_ipv4()) && conf.carries(IpAddr::V4(SERVICE));
    (conf.preshared.is_none() && named && reached).then(|| SocketAddr::new(IpAddr::V4(SERVICE), PORT))
}

fn bad(why: &'static str) -> io::Error {
    io::Error::new(io::ErrorKind::InvalidData, why)
}

/// Asks the service at the other end of `stream` for a second tunnel beside the one of `parent`,
/// the file's private key.
pub(crate) async fn ask(mut stream: impl AsyncRead + AsyncWrite + Unpin, parent: [u8; 32]) -> io::Result<Agreed> {
    let private_key: [u8; 32] = rand::random();
    let mut seed = [0u8; 64];
    seed[..32].copy_from_slice(&rand::random::<[u8; 32]>());
    seed[32..].copy_from_slice(&rand::random::<[u8; 32]>());
    let pair = mlkem1024::generate_key_pair(seed);

    let mut kem = Vec::new();
    field(&mut kem, 1, ALGORITHM.as_bytes());
    field(&mut kem, 2, pair.public_key().as_slice());
    let mut kems = Vec::new();
    field(&mut kems, 1, &kem);
    let mut request = Vec::new();
    field(&mut request, 1, PublicKey::from(&StaticSecret::from(parent)).as_bytes());
    field(&mut request, 2, PublicKey::from(&StaticSecret::from(private_key)).as_bytes());
    field(&mut request, 3, &kems);

    let answer = call(&mut stream, &request).await?;
    let given = only_field(&answer, 1).ok_or_else(|| bad("no post-quantum answer"))?;
    // One key was sent, so one ciphertext comes back: another count is another protocol.
    let ciphertext = only_field(given, 1).ok_or_else(|| bad("not one ciphertext"))?;
    let ciphertext: [u8; 1568] = ciphertext.try_into().map_err(|_| bad("not an ML-KEM-1024 ciphertext"))?;
    let preshared = mlkem1024::decapsulate(pair.private_key(), &MlKem1024Ciphertext::from(ciphertext));
    Ok(Agreed { private_key, preshared })
}

/// One gRPC call: `request` sent whole, the answer's message given back.
async fn call(stream: &mut (impl AsyncRead + AsyncWrite + Unpin), request: &[u8]) -> io::Result<Vec<u8>> {
    // HPACK (RFC 7541), every field a literal that is not indexed, but for the two of its table.
    let mut headers = vec![0x83, 0x86];
    text(&mut headers, &[0x04], PATH);
    text(&mut headers, &[0x01], "10.64.0.1:1337");
    text(&mut headers, &[0x0f, 0x10], "application/grpc");
    headers.push(0x00);
    text(&mut headers, &[], "te");
    text(&mut headers, &[], "trailers");

    let mut message = vec![0u8];
    message.extend_from_slice(&(request.len() as u32).to_be_bytes());
    message.extend_from_slice(request);

    let mut out = b"PRI * HTTP/2.0\r\n\r\nSM\r\n\r\n".to_vec();
    frame(&mut out, SETTINGS, 0, 0, &[]);
    frame(&mut out, HEADERS, END_HEADERS, 1, &headers);
    frame(&mut out, DATA, END_STREAM, 1, &message);
    stream.write_all(&out).await?;
    stream.flush().await?;

    let mut answer: Vec<u8> = Vec::new();
    let mut read = 0;
    loop {
        let mut head = [0u8; 9];
        stream.read_exact(&mut head).await?;
        let length = usize::from(head[0]) << 16 | usize::from(head[1]) << 8 | usize::from(head[2]);
        read += head.len() + length;
        if length > FRAME_MOST || read > MOST {
            return Err(bad("too long an answer"));
        }
        let mut body = vec![0u8; length];
        stream.read_exact(&mut body).await?;
        let (kind, flags) = (head[3], head[4]);
        let on = u32::from_be_bytes([head[5] & 0x7f, head[6], head[7], head[8]]);
        match kind {
            DATA if on == 1 => {
                let piece = if flags & PADDED != 0 {
                    let pad = usize::from(*body.first().ok_or_else(|| bad("a frame cut short"))?);
                    body.get(1..length.saturating_sub(pad)).ok_or_else(|| bad("a frame cut short"))?
                } else {
                    &body[..]
                };
                answer.extend_from_slice(piece);
                if flags & END_STREAM != 0 {
                    break;
                }
            }
            HEADERS if on == 1 && flags & END_STREAM != 0 => break,
            RESET if on == 1 => return Err(bad("the service refused")),
            SETTINGS | PING if flags & ACK == 0 => {
                let mut back = Vec::new();
                frame(&mut back, kind, ACK, 0, if kind == PING { &body } else { &[] });
                stream.write_all(&back).await?;
                stream.flush().await?;
            }
            _ => {}
        }
    }
    // A refusal is an answer with no message, its reason in the headers.
    let whole = answer.get(5..).filter(|rest| answer[0] == 0 && rest.len() == u32::from_be_bytes([answer[1], answer[2], answer[3], answer[4]]) as usize);
    whole.map(<[u8]>::to_vec).ok_or_else(|| bad("the service refused"))
}

const DATA: u8 = 0;
const HEADERS: u8 = 1;
const RESET: u8 = 3;
const SETTINGS: u8 = 4;
const PING: u8 = 6;
const ACK: u8 = 1;
const END_STREAM: u8 = 1;
const END_HEADERS: u8 = 4;
const PADDED: u8 = 8;

/// An HTTP/2 frame (RFC 9113).
fn frame(out: &mut Vec<u8>, kind: u8, flags: u8, on: u32, body: &[u8]) {
    out.extend_from_slice(&(body.len() as u32).to_be_bytes()[1..]);
    out.extend_from_slice(&[kind, flags]);
    out.extend_from_slice(&on.to_be_bytes());
    out.extend_from_slice(body);
}

/// An HPACK text under 127 bytes, not Huffman coded, after `before`.
fn text(out: &mut Vec<u8>, before: &[u8], text: &str) {
    out.extend_from_slice(before);
    out.push(text.len() as u8);
    out.extend_from_slice(text.as_bytes());
}

/// A protobuf field of bytes.
fn field(out: &mut Vec<u8>, number: u8, bytes: &[u8]) {
    out.push(number << 3 | 2);
    let mut length = bytes.len();
    while length >= 0x80 {
        out.push((length & 0x7f) as u8 | 0x80);
        length >>= 7;
    }
    out.push(length as u8);
    out.extend_from_slice(bytes);
}

/// The bytes of field `number` of a protobuf message, when it is there once; the others are passed over.
fn only_field(message: &[u8], number: u64) -> Option<&[u8]> {
    fn varint(message: &[u8], at: &mut usize) -> Option<u64> {
        let mut value = 0u64;
        for shift in (0..64).step_by(7) {
            let byte = *message.get(*at)?;
            *at += 1;
            value |= u64::from(byte & 0x7f) << shift;
            if byte & 0x80 == 0 {
                return Some(value);
            }
        }
        None
    }
    let mut at = 0;
    let mut found = None;
    while at < message.len() {
        let key = varint(message, &mut at)?;
        let length = match key & 7 {
            0 => {
                varint(message, &mut at)?;
                continue;
            }
            1 => 8,
            2 => usize::try_from(varint(message, &mut at)?).ok()?,
            5 => 4,
            _ => return None,
        };
        let bytes = message.get(at..at.checked_add(length)?)?;
        at += length;
        if key == number << 3 | 2 && found.replace(bytes).is_some() {
            return None;
        }
    }
    found
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::conf::Net;

    fn conf(dns: &str) -> Conf {
        Conf {
            private_key: [1; 32],
            addresses: vec![Net { addr: "10.70.1.2".parse().unwrap(), bits: 32 }],
            dns: vec![dns.parse().unwrap()],
            mtu: 1280,
            public_key: [2; 32],
            preshared: None,
            endpoint: ("192.0.2.1".into(), 51820),
            allowed: vec![Net { addr: "0.0.0.0".parse().unwrap(), bits: 0 }],
            keepalive: 25,
        }
    }

    #[test]
    fn only_a_file_of_that_provider_asks() {
        assert!(service(&conf("10.64.0.1")).is_some());
        assert!(service(&conf("100.64.0.7")).is_some());
        for other in ["10.2.0.1", "100.64.0.0", "100.64.0.64", "100.64.1.1", "9.9.9.9", "fc00::1"] {
            assert!(service(&conf(other)).is_none(), "{other}");
        }
        assert!(service(&Conf { preshared: Some([3; 32]), ..conf("10.64.0.1") }).is_none());
        assert!(service(&Conf { allowed: vec![Net { addr: "10.70.0.0".parse().unwrap(), bits: 16 }], ..conf("10.64.0.1") }).is_none());
        assert!(service(&Conf { addresses: vec![Net { addr: "fc00::2".parse().unwrap(), bits: 128 }], ..conf("10.64.0.1") }).is_none());
    }

    #[test]
    fn a_message_is_read_whole_or_not_at_all() {
        let mut message = vec![0x18, 0x96, 0x01];
        field(&mut message, 1, &[7; 300]);
        assert_eq!(only_field(&message, 1), Some(&[7u8; 300][..]));
        assert_eq!(only_field(&message, 2), None);
        for cut in 1..message.len() {
            if cut != 3 {
                assert_eq!(only_field(&message[..cut], 1), None, "{cut}");
            }
        }
        field(&mut message, 1, &[8]);
        assert_eq!(only_field(&message, 1), None, "twice");
        assert_eq!(only_field(&[0x0a, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x01], 1), None);
        assert_eq!(only_field(&[0x80; 20], 1), None);
    }

    async fn answered(bytes: Vec<u8>) -> io::Result<Agreed> {
        let (ours, mut theirs) = tokio::io::duplex(1 << 20);
        tokio::spawn(async move {
            let _ = theirs.write_all(&bytes).await;
            let _ = theirs.shutdown().await;
            let mut rest = Vec::new();
            let _ = theirs.read_to_end(&mut rest).await;
        });
        ask(ours, [5; 32]).await
    }

    #[tokio::test]
    async fn an_answer_cut_wrong_or_endless_is_refused() {
        let message = |body: &[u8]| {
            let mut out = vec![0u8];
            out.extend_from_slice(&(body.len() as u32).to_be_bytes());
            out.extend_from_slice(body);
            out
        };
        let with = |ciphertexts: &[usize]| {
            let mut inner = Vec::new();
            for length in ciphertexts {
                field(&mut inner, 1, &vec![9; *length]);
            }
            let mut outer = Vec::new();
            field(&mut outer, 1, &inner);
            let mut out = Vec::new();
            frame(&mut out, DATA, END_STREAM, 1, &message(&outer));
            out
        };
        // Right in its form: a secret comes of it, whatever was encapsulated.
        assert!(answered(with(&[1568])).await.is_ok());
        for wrong in [with(&[]), with(&[1567]), with(&[1568, 1568])] {
            assert!(answered(wrong).await.is_err());
        }
        let good = with(&[1568]);
        for cut in [0, 5, 9, 20, good.len() - 1] {
            assert!(answered(good[..cut].to_vec()).await.is_err(), "{cut}");
        }
        let one = |kind, flags, body: &[u8]| {
            let mut out = Vec::new();
            frame(&mut out, kind, flags, 1, body);
            out
        };
        // Refused in the headers alone, reset, padded past its end, or a length that is not its own.
        assert!(answered(one(HEADERS, END_STREAM | END_HEADERS, &[0x88])).await.is_err());
        assert!(answered(one(RESET, 0, &[0; 4])).await.is_err());
        assert!(answered(one(DATA, END_STREAM | PADDED, &[200, 1])).await.is_err());
        assert!(answered(one(DATA, END_STREAM, &[0, 0, 0, 0, 9, 1])).await.is_err());
        assert!(answered(vec![0xff; 9]).await.is_err());
        // Settings without end.
        let mut endless = Vec::new();
        for _ in 0..20_000 {
            frame(&mut endless, SETTINGS, ACK, 0, &[]);
        }
        assert!(answered(endless).await.is_err());
    }
}
