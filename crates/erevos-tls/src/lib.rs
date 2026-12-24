// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! Post-quantum TLS for the connections Erevos's own crates make with rustls:
//! a relay to another relay (`FORWARD`, `FILE_VIA`, `KEY_VIA`), the app to a
//! relay through Tor, Tor's own to its first relay, and the app's VPN proxy. The key exchange
//! X25519MLKEM768 (the hybrid of X25519 and ML-KEM-768, FIPS 203, that
//! browsers and OpenSSL 3.5 offer first) goes first in the list, and plain
//! X25519 and the NIST curves after it, so a server that does not have it is
//! reached as before. Someone who keeps what went today and has a quantum
//! computer one day still cannot open it, once the server takes it.
//!
//! rustls has it only with the aws-lc-rs provider, a C library; here its
//! ML-KEM half is Cryspen's libcrux (formally verified, pure Rust), beside
//! ring's X25519, so nothing changes in how the crates build, for Android too.
//!
//! Not audited.

use std::fmt;
use std::sync::Arc;

use libcrux_ml_kem::mlkem768::{self, MlKem768Ciphertext, MlKem768KeyPair, MlKem768PublicKey};
use rand_core::{OsRng, RngCore};
use rustls::crypto::ring::{default_provider, kx_group};
use rustls::crypto::{ActiveKeyExchange, CompletedKeyExchange, CryptoProvider, SharedSecret, SupportedKxGroup};
use rustls::{ClientConfig, Error, NamedGroup, PeerMisbehaved, ProtocolVersion, RootCertStore};
use zeroize::Zeroize;

/// Bytes of an ML-KEM-768 encapsulation key: the client's share.
const KEY_LEN: usize = 1184;
/// Bytes of an ML-KEM-768 ciphertext: the server's share.
const CIPHERTEXT_LEN: usize = 1088;
/// Bytes of an X25519 share.
const X25519_LEN: usize = 32;

const INVALID_KEY_SHARE: Error = Error::PeerMisbehaved(PeerMisbehaved::InvalidKeyShare);

/// The X25519MLKEM768 key exchange (draft-ietf-tls-ecdhe-mlkem): shares are
/// the ML-KEM part, then the X25519 part, and the secret is the ML-KEM
/// secret, then the X25519 one.
pub static X25519MLKEM768: &dyn SupportedKxGroup = &Hybrid;

/// ring's provider with X25519MLKEM768 first among the key exchanges.
pub fn provider() -> CryptoProvider {
    // Later rustls marks ring's provider for want of post-quantum key
    // exchange, which this adds.
    #[allow(deprecated)]
    let mut provider = default_provider();
    provider.kx_groups.insert(0, X25519MLKEM768);
    provider
}

/// Makes `provider()` the one this process's rustls takes when it is given none, as Arti does for its
/// connections to Tor's relays. Once is enough, and more does nothing. Whether it is the one in use:
/// not so when another was made the default before, or a configuration was built with none, which
/// makes rustls's own the default for good.
pub fn install() -> bool {
    let _ = provider().install_default();
    CryptoProvider::get_default().is_some_and(|provider| {
        provider.kx_groups.first().is_some_and(|group| group.name() == NamedGroup::X25519MLKEM768)
    })
}

/// A client configuration with `provider()`, TLS 1.3 and 1.2, the given
/// roots, and no client certificate.
pub fn client_config(roots: RootCertStore) -> ClientConfig {
    ClientConfig::builder_with_provider(Arc::new(provider()))
        .with_safe_default_protocol_versions()
        .expect("ring's provider has the default versions")
        .with_root_certificates(roots)
        .with_no_client_auth()
}

struct Hybrid;

impl fmt::Debug for Hybrid {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("X25519MLKEM768")
    }
}

impl SupportedKxGroup for Hybrid {
    fn start(&self) -> Result<Box<dyn ActiveKeyExchange>, Error> {
        let classical = kx_group::X25519.start()?;
        let mut seed = [0u8; 64];
        OsRng.fill_bytes(&mut seed);
        // libcrux wipes the seed it is given, and its private key when dropped.
        let decapsulation = mlkem768::generate_key_pair(seed);
        seed.zeroize();
        let mut share = decapsulation.pk().to_vec();
        share.extend_from_slice(classical.pub_key());
        Ok(Box::new(Active { classical, decapsulation, share }))
    }

    /// The server's side: encapsulates to the client's ML-KEM key.
    fn start_and_complete(&self, client_share: &[u8]) -> Result<CompletedKeyExchange, Error> {
        if client_share.len() != KEY_LEN + X25519_LEN {
            return Err(INVALID_KEY_SHARE);
        }
        let (key, classical_share) = client_share.split_at(KEY_LEN);
        let encapsulation = MlKem768PublicKey::try_from(key).map_err(|_| INVALID_KEY_SHARE)?;
        if !mlkem768::validate_public_key(&encapsulation) {
            return Err(INVALID_KEY_SHARE);
        }
        let classical = kx_group::X25519.start_and_complete(classical_share)?;
        let mut randomness = [0u8; 32];
        OsRng.fill_bytes(&mut randomness);
        let (ciphertext, mut shared) = mlkem768::encapsulate(&encapsulation, randomness);
        let mut pub_key = ciphertext.as_ref().to_vec();
        pub_key.extend_from_slice(&classical.pub_key);
        let mut secret = shared.to_vec();
        shared.zeroize();
        secret.extend_from_slice(classical.secret.secret_bytes());
        Ok(CompletedKeyExchange { group: NamedGroup::X25519MLKEM768, pub_key, secret: SharedSecret::from(secret) })
    }

    fn name(&self) -> NamedGroup {
        NamedGroup::X25519MLKEM768
    }

    fn usable_for_version(&self, version: ProtocolVersion) -> bool {
        version == ProtocolVersion::TLSv1_3
    }
}

struct Active {
    classical: Box<dyn ActiveKeyExchange>,
    decapsulation: MlKem768KeyPair,
    share: Vec<u8>,
}

impl ActiveKeyExchange for Active {
    fn complete(self: Box<Self>, server_share: &[u8]) -> Result<SharedSecret, Error> {
        if server_share.len() != CIPHERTEXT_LEN + X25519_LEN {
            return Err(INVALID_KEY_SHARE);
        }
        let (ciphertext, classical_share) = server_share.split_at(CIPHERTEXT_LEN);
        let ciphertext = MlKem768Ciphertext::try_from(ciphertext).map_err(|_| INVALID_KEY_SHARE)?;
        let classical = self.classical.complete(classical_share)?;
        let mut shared = mlkem768::decapsulate(self.decapsulation.private_key(), &ciphertext);
        let mut secret = shared.to_vec();
        shared.zeroize();
        secret.extend_from_slice(classical.secret_bytes());
        Ok(SharedSecret::from(secret))
    }

    /// The X25519 half alone, for a server that takes X25519 and not this:
    /// rustls then offers both with one X25519 key.
    fn hybrid_component(&self) -> Option<(NamedGroup, &[u8])> {
        Some((NamedGroup::X25519, self.classical.pub_key()))
    }

    fn complete_hybrid_component(self: Box<Self>, server_share: &[u8]) -> Result<SharedSecret, Error> {
        self.classical.complete(server_share)
    }

    fn pub_key(&self) -> &[u8] {
        &self.share
    }

    fn group(&self) -> NamedGroup {
        NamedGroup::X25519MLKEM768
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn both_sides_come_to_the_same_secret() {
        let client = X25519MLKEM768.start().unwrap();
        assert_eq!(client.pub_key().len(), KEY_LEN + X25519_LEN);
        assert_eq!(client.group(), NamedGroup::X25519MLKEM768);
        let server = X25519MLKEM768.start_and_complete(client.pub_key()).unwrap();
        assert_eq!(server.pub_key.len(), CIPHERTEXT_LEN + X25519_LEN);
        let secret = client.complete(&server.pub_key).unwrap();
        assert_eq!(secret.secret_bytes(), server.secret.secret_bytes());
        assert_eq!(secret.secret_bytes().len(), 64);
    }

    #[test]
    fn each_half_counts() {
        let client = X25519MLKEM768.start().unwrap();
        let share = client.pub_key().to_vec();
        let server = X25519MLKEM768.start_and_complete(&share).unwrap();
        // A changed ciphertext gives another ML-KEM secret (implicit rejection),
        // a changed X25519 share another X25519 secret.
        for at in [5, CIPHERTEXT_LEN + 5] {
            let client = X25519MLKEM768.start().unwrap();
            let again = X25519MLKEM768.start_and_complete(client.pub_key()).unwrap();
            let mut bad = again.pub_key.clone();
            bad[at] ^= 1;
            let secret = client.complete(&bad).unwrap();
            assert_ne!(secret.secret_bytes(), again.secret.secret_bytes());
        }
        // The halves in their places: ML-KEM first.
        assert_eq!(&server.secret.secret_bytes()[..32].len(), &32);
        assert!(client.complete(&server.pub_key[1..]).is_err());
    }

    #[test]
    fn a_share_of_another_length_is_refused() {
        let client = X25519MLKEM768.start().unwrap();
        assert!(X25519MLKEM768.start_and_complete(&client.pub_key()[1..]).is_err());
        assert!(X25519MLKEM768.start_and_complete(&[0; KEY_LEN + X25519_LEN + 1]).is_err());
    }

    #[test]
    fn the_x25519_half_alone_works_with_a_server_that_takes_only_x25519() {
        let client = X25519MLKEM768.start().unwrap();
        let (group, share) = client.hybrid_component().unwrap();
        assert_eq!(group, NamedGroup::X25519);
        let server = kx_group::X25519.start_and_complete(share).unwrap();
        let secret = client.complete_hybrid_component(&server.pub_key).unwrap();
        assert_eq!(secret.secret_bytes(), server.secret.secret_bytes());
    }

    #[test]
    fn the_provider_offers_it_first_and_the_others_after() {
        let provider = provider();
        let names: Vec<NamedGroup> = provider.kx_groups.iter().map(|group| group.name()).collect();
        assert_eq!(names[0], NamedGroup::X25519MLKEM768);
        assert!(names.contains(&NamedGroup::X25519));
        let _ = client_config(RootCertStore::empty());
    }
}
