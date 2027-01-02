// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! What ties a sign-in to the TLS connection it runs in (channel binding, RFC 5056), for an XMPP
//! server's SCRAM-...-PLUS: whoever sits in between, even with a certificate the phone accepts, has
//! another connection to each side, so other values, and the server refuses the sign-in.

use sha2::{Digest, Sha256, Sha384, Sha512};
use tokio_rustls::rustls::{ClientConnection, ProtocolVersion};

/// The values of one connection, each only where it can be had.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Binding {
    /// `tls-exporter` (RFC 9266): drawn from the keys of this very connection. In TLS 1.3 alone, as
    /// in 1.2 it is safe only with an extension rustls does not say whether it agreed on.
    pub exporter: Option<Vec<u8>>,
    /// `tls-server-end-point` (RFC 5929): the hash of the server's certificate.
    pub end_point: Option<Vec<u8>>,
}

/// The values of a connection whose TLS is ready.
pub fn of(tls: &ClientConnection) -> Binding {
    let exporter = (tls.protocol_version() == Some(ProtocolVersion::TLSv1_3))
        .then(|| tls.export_keying_material([0u8; 32], b"EXPORTER-Channel-Binding", None).ok().map(|key| key.to_vec()))
        .flatten();
    let end_point = tls.peer_certificates().and_then(<[_]>::first).and_then(|cert| end_point(cert));
    Binding { exporter, end_point }
}

/// One DER value: its tag, what it holds, and what follows it.
fn der(bytes: &[u8]) -> Option<(u8, &[u8], &[u8])> {
    let (&tag, rest) = bytes.split_first()?;
    let (&first, rest) = rest.split_first()?;
    let (length, rest) = if first < 0x80 {
        (usize::from(first), rest)
    } else {
        let count = usize::from(first & 0x7f);
        if count == 0 || count > 4 || rest.len() < count {
            return None;
        }
        let (length, rest) = rest.split_at(count);
        (length.iter().try_fold(0usize, |sum, byte| sum.checked_mul(256)?.checked_add(usize::from(*byte)))?, rest)
    };
    (rest.len() >= length).then(|| (tag, &rest[..length], &rest[length..]))
}

const SEQUENCE: u8 = 0x30;
const OID: u8 = 0x06;

/// The certificate hashed with the hash of its own signature, SHA-256 in place of MD5 and SHA-1
/// (RFC 5929 §4.1). None where the signature names no one hash (Ed25519), for which the value is
/// not defined, or where the certificate cannot be read.
fn end_point(cert: &[u8]) -> Option<Vec<u8>> {
    let (SEQUENCE, inside, _) = der(cert)? else { return None };
    let (SEQUENCE, _, rest) = der(inside)? else { return None };
    let (SEQUENCE, algorithm, _) = der(rest)? else { return None };
    let (OID, name, parameters) = der(algorithm)? else { return None };
    Some(match hash_of(name, parameters)? {
        256 => Sha256::digest(cert).to_vec(),
        384 => Sha384::digest(cert).to_vec(),
        _ => Sha512::digest(cert).to_vec(),
    })
}

fn hash_of(name: &[u8], parameters: &[u8]) -> Option<u16> {
    // 1.2.840.113549.1.1, RSA's, and 1.2.840.10045.4, ECDSA's.
    const RSA: &[u8] = &[0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01];
    const ECDSA: &[u8] = &[0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04];
    if let Some(kind) = name.strip_prefix(RSA) {
        return match kind {
            [4 | 5 | 11] => Some(256),
            [12] => Some(384),
            [13] => Some(512),
            [10] => pss_hash(parameters),
            _ => None,
        };
    }
    match name.strip_prefix(ECDSA)? {
        [1] | [3, 2] => Some(256),
        [3, 3] => Some(384),
        [3, 4] => Some(512),
        _ => None,
    }
}

/// The hash RSASSA-PSS names in its parameters (RFC 4055): SHA-1 when it names none.
fn pss_hash(parameters: &[u8]) -> Option<u16> {
    // 2.16.840.1.101.3.4.2, NIST's hashes.
    const NIST: &[u8] = &[0x60, 0x86, 0x48, 0x01, 0x65, 0x03, 0x04, 0x02];
    let (SEQUENCE, inside, _) = der(parameters)? else { return None };
    let Some((0xa0, named, _)) = der(inside) else { return Some(256) };
    let (SEQUENCE, algorithm, _) = der(named)? else { return None };
    let (OID, name, _) = der(algorithm)? else { return None };
    match name.strip_prefix(NIST) {
        Some([1]) => Some(256),
        Some([2]) => Some(384),
        Some([3]) => Some(512),
        // SHA-1, 1.3.14.3.2.26.
        _ if name == [0x2b, 0x0e, 0x03, 0x02, 0x1a] => Some(256),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tagged(tag: u8, inside: &[u8]) -> Vec<u8> {
        let mut out = vec![tag];
        match inside.len() {
            n if n < 0x80 => out.push(n as u8),
            n => out.extend([0x82, (n >> 8) as u8, n as u8]),
        }
        out.extend_from_slice(inside);
        out
    }

    /// A certificate as far as its signature's name, which is all that is read of it.
    fn cert(name: &[u8], parameters: &[u8]) -> Vec<u8> {
        let algorithm = tagged(SEQUENCE, &[tagged(OID, name), parameters.to_vec()].concat());
        tagged(SEQUENCE, &[tagged(SEQUENCE, &[7; 300]), algorithm, tagged(3, &[0; 65])].concat())
    }

    const RSA: [u8; 8] = [0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01];
    const ECDSA: [u8; 6] = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04];
    const NIST: [u8; 8] = [0x60, 0x86, 0x48, 0x01, 0x65, 0x03, 0x04, 0x02];

    #[test]
    fn a_certificate_is_hashed_as_its_signature_was() {
        let null = [5, 0];
        for (name, parameters, length) in [
            ([&RSA[..], &[4]].concat(), &null[..], 32),
            ([&RSA[..], &[5]].concat(), &null[..], 32),
            ([&RSA[..], &[11]].concat(), &null[..], 32),
            ([&RSA[..], &[12]].concat(), &null[..], 48),
            ([&RSA[..], &[13]].concat(), &null[..], 64),
            ([&ECDSA[..], &[1]].concat(), &[][..], 32),
            ([&ECDSA[..], &[3, 2]].concat(), &[][..], 32),
            ([&ECDSA[..], &[3, 3]].concat(), &[][..], 48),
            ([&ECDSA[..], &[3, 4]].concat(), &[][..], 64),
        ] {
            let cert = cert(&name, parameters);
            let value = end_point(&cert).unwrap();
            assert_eq!(value.len(), length);
            if length == 32 {
                assert_eq!(value, Sha256::digest(&cert).to_vec());
            }
        }
        for (hash, length) in [(1u8, 32), (2, 48), (3, 64)] {
            let named = tagged(0xa0, &tagged(SEQUENCE, &tagged(OID, &[&NIST[..], &[hash]].concat())));
            assert_eq!(end_point(&cert(&[&RSA[..], &[10]].concat(), &tagged(SEQUENCE, &named))).unwrap().len(), length);
        }
        // PSS that names no hash is SHA-1, so SHA-256 here.
        assert_eq!(end_point(&cert(&[&RSA[..], &[10]].concat(), &tagged(SEQUENCE, &[]))).unwrap().len(), 32);
    }

    #[test]
    fn what_has_no_value_or_cannot_be_read_gives_none() {
        // Ed25519 (1.3.101.112) hashes inside itself.
        assert_eq!(end_point(&cert(&[0x2b, 0x65, 0x70], &[])), None);
        let good = cert(&[&ECDSA[..], &[3, 2]].concat(), &[]);
        for cut in 0..good.len() {
            assert_eq!(end_point(&good[..cut]), None);
        }
        for bad in [&[][..], &[0x30, 0x80], &[0x30, 0x85, 1, 1, 1, 1, 1], &[0x30, 0x84, 0xff, 0xff, 0xff, 0xff], &[4, 1, 0]] {
            assert_eq!(end_point(bad), None);
        }
    }
}
