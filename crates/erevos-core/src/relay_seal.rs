// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! Sealing a relay request for the destination relay, so a forwarding relay
//! in between can carry it without reading it.
//!
//! Two-hop sending, as in SimpleX private routing: the phone gives the sealed
//! request to its own relay, which passes it on to the contact's relay. The
//! first relay sees the phone's address but not which queue the message is
//! for; the second sees the queue but only the first relay's address.
//!
//! A sealed request is: version, a fresh X25519 public key, then the queue's
//! sender id and the message, encrypted with ChaCha20-Poly1305 under a key
//! derived from the X25519 result and both public keys. Each key is used for
//! one request only, so the nonce is zero.
//!
//! Post-quantum (version 2): the relay has an ML-KEM-768 key too (FIPS 203),
//! made from randomness of its own and never from the X25519 secret (which a
//! quantum computer could find from the public key); the relay keeps its seed
//! in a file beside its key file, and a relay that moves takes both. A phone asks for it with a fresh X25519 key of its own
//! (`RelayKey::pq_answer`), and takes it only with the proof that the holder
//! of the relay's X25519 key gave it (`checked_pq_key`), so the relay in
//! between that passes the answer on cannot put a key of its own in its
//! place. A sealed request of version 2 is: version, a fresh X25519 public
//! key, an ML-KEM ciphertext to the relay's key, then the queue's sender id
//! and the message, encrypted under a key derived from both secrets: someone
//! who keeps it today and has a quantum computer one day still cannot open
//! it. A relay opens both versions; a phone seals version 2 only to a relay
//! that gave it the key, so a relay from before it still takes version 1.
//!
//! Not audited.

use chacha20poly1305::aead::{Aead, KeyInit, Payload};
use chacha20poly1305::ChaCha20Poly1305;
use hkdf::Hkdf;
use crate::mlkem::{self, DecapsulationKey};
use rand_core::OsRng;
use sha2::{Digest, Sha256};
use x25519_dalek::{EphemeralSecret, PublicKey, StaticSecret};
use zeroize::{Zeroize, Zeroizing};

use crate::Error;

const VERSION: u8 = 1;
const VERSION_PQ: u8 = 2;
pub const SENDER_ID_LEN: usize = 24;
const TAG_LEN: usize = 16;
/// Bytes a sealed request adds to the message.
pub const OVERHEAD: usize = 1 + 32 + SENDER_ID_LEN + TAG_LEN;
/// Bytes of a relay's ML-KEM-768 encapsulation key.
/// Bytes of the seed a relay keeps for its ML-KEM key (`RelayKey::pq_seed`).
pub const PQ_SEED_LEN: usize = 64;
pub const PQ_KEY_LEN: usize = 1184;
/// Bytes of an ML-KEM-768 ciphertext.
pub const PQ_CIPHERTEXT_LEN: usize = 1088;
/// Bytes a post-quantum sealed request (version 2) adds to the message.
pub const OVERHEAD_PQ: usize = OVERHEAD + PQ_CIPHERTEXT_LEN;
/// Bytes of the proof with a relay's ML-KEM key (`RelayKey::pq_answer`).
pub const PQ_PROOF_LEN: usize = 32;
/// Bytes of a relay's answer with its ML-KEM key: the key, then the proof.
pub const PQ_ANSWER_LEN: usize = PQ_KEY_LEN + PQ_PROOF_LEN;

/// A relay's long-term key for opening sealed requests: its X25519 key, and
/// on a relay its ML-KEM-768 key. The two are made apart, each from its own
/// randomness: a quantum computer that finds the X25519 secret from the public
/// key learns nothing of the ML-KEM key. The relay keeps the ML-KEM seed in a
/// file of its own beside the key file (`pq_seed`, `with_pq_seed`).
pub struct RelayKey {
    secret: StaticSecret,
    // None for a key from `from_secret_bytes` alone: a phone opening what was
    // sealed to its own key (groups, SMS) never needs one.
    pq: Option<DecapsulationKey>,
}

impl RelayKey {
    /// A new key with both halves.
    pub fn generate() -> Self {
        RelayKey::from_secret_bytes(StaticSecret::random_from_rng(OsRng).to_bytes()).with_new_pq()
    }

    /// The X25519 half alone, with no ML-KEM key.
    pub fn from_secret_bytes(bytes: [u8; 32]) -> Self {
        RelayKey { secret: StaticSecret::from(bytes), pq: None }
    }

    /// This key with a new ML-KEM key from fresh randomness.
    pub fn with_new_pq(self) -> Self {
        RelayKey { secret: self.secret, pq: Some(DecapsulationKey::generate()) }
    }

    /// This key with the ML-KEM key that `pq_seed` gave.
    pub fn with_pq_seed(self, seed: &[u8; PQ_SEED_LEN]) -> Self {
        RelayKey { secret: self.secret, pq: Some(DecapsulationKey::from_seed(seed)) }
    }

    /// The seed of the ML-KEM key, to keep (`with_pq_seed`), if it has one.
    pub fn pq_seed(&self) -> Option<Zeroizing<[u8; PQ_SEED_LEN]>> {
        Some(self.pq.as_ref()?.seed())
    }

    pub fn to_secret_bytes(&self) -> [u8; 32] {
        self.secret.to_bytes()
    }

    /// What phones put in their contact links, so senders can seal to this relay.
    pub fn public(&self) -> [u8; 32] {
        PublicKey::from(&self.secret).to_bytes()
    }

    /// The relay's ML-KEM-768 encapsulation key (`PQ_KEY_LEN` bytes), if it
    /// has one.
    pub fn pq_public(&self) -> Option<Vec<u8>> {
        Some(self.pq.as_ref()?.public())
    }

    /// The answer to a phone that asks for the ML-KEM key with the fresh
    /// X25519 public key `asker`: the key, then a proof (`PQ_PROOF_LEN`
    /// bytes) that only the holder of this relay's X25519 secret can make for
    /// that asker.
    pub fn pq_answer(&self, asker: &[u8; 32]) -> Result<Vec<u8>, Error> {
        let shared = self.secret.diffie_hellman(&PublicKey::from(*asker));
        if !shared.was_contributory() {
            return Err(Error::Malformed);
        }
        let key = self.pq_public().ok_or(Error::Malformed)?;
        let proof = pq_proof(shared.as_bytes(), asker, &self.public(), &key)?;
        let mut out = key;
        out.extend_from_slice(&proof);
        Ok(out)
    }

    /// Opens a sealed request of either version: the queue's sender id, then
    /// the message.
    pub fn open(&self, sealed: &[u8]) -> Result<([u8; SENDER_ID_LEN], Vec<u8>), Error> {
        let (head, cipher) = match sealed.first() {
            Some(&VERSION) if sealed.len() >= OVERHEAD => {
                let ephemeral: [u8; 32] = sealed[1..33].try_into().map_err(|_| Error::Malformed)?;
                let shared = self.secret.diffie_hellman(&PublicKey::from(ephemeral));
                // A low-order key gives a secret anyone can work out: refused, as seal does.
                if !shared.was_contributory() {
                    return Err(Error::Malformed);
                }
                (33, cipher(shared.as_bytes(), &ephemeral, &self.public())?)
            }
            Some(&VERSION_PQ) if sealed.len() >= OVERHEAD_PQ => {
                let ephemeral: [u8; 32] = sealed[1..33].try_into().map_err(|_| Error::Malformed)?;
                let pq = self.pq.as_ref().ok_or(Error::Malformed)?;
                let ciphertext = &sealed[33..33 + PQ_CIPHERTEXT_LEN];
                let pq_shared = pq.decapsulate(ciphertext)?;
                let shared = self.secret.diffie_hellman(&PublicKey::from(ephemeral));
                if !shared.was_contributory() {
                    return Err(Error::Malformed);
                }
                let key = pq.public();
                let made = cipher_pq(shared.as_bytes(), &pq_shared[..], &ephemeral, &self.public(), &key, ciphertext);
                (33 + PQ_CIPHERTEXT_LEN, made?)
            }
            _ => return Err(Error::Malformed),
        };
        let mut plain = cipher
            .decrypt(&[0u8; 12].into(), Payload { msg: &sealed[head..], aad: &sealed[..head] })
            .map_err(|_| Error::Crypto)?;
        let mut sender = [0u8; SENDER_ID_LEN];
        sender.copy_from_slice(&plain[..SENDER_ID_LEN]);
        let message = plain[SENDER_ID_LEN..].to_vec();
        plain.zeroize();
        Ok((sender, message))
    }
}

/// The relay's ML-KEM key from its answer (`RelayKey::pq_answer`) to a
/// phone that asked with the fresh X25519 secret `asker`, once the proof shows
/// the holder of `relay`'s X25519 secret gave it: `Error::NotTheRelay` when
/// it does not.
pub fn checked_pq_key(relay: &[u8; 32], asker: &[u8; 32], answer: &[u8]) -> Result<Vec<u8>, Error> {
    if answer.len() != PQ_ANSWER_LEN {
        return Err(Error::Malformed);
    }
    let secret = StaticSecret::from(*asker);
    let shared = secret.diffie_hellman(&PublicKey::from(*relay));
    if !shared.was_contributory() {
        return Err(Error::Malformed);
    }
    let (key, given) = answer.split_at(PQ_KEY_LEN);
    let proof = pq_proof(shared.as_bytes(), PublicKey::from(&secret).as_bytes(), relay, key)?;
    // Compared to the end, so timing does not show how much of it matched.
    if proof.iter().zip(given).fold(0u8, |acc, (a, b)| acc | (a ^ b)) != 0 {
        return Err(Error::NotTheRelay);
    }
    mlkem::check_key(key)?;
    Ok(key.to_vec())
}

fn pq_proof(shared: &[u8; 32], asker: &[u8; 32], relay: &[u8; 32], key: &[u8]) -> Result<[u8; PQ_PROOF_LEN], Error> {
    let mut info = b"erevos relay seal ml-kem key".to_vec();
    info.extend_from_slice(asker);
    info.extend_from_slice(relay);
    info.extend_from_slice(&Sha256::digest(key));
    let mut proof = [0u8; PQ_PROOF_LEN];
    Hkdf::<Sha256>::new(None, shared).expand(&info, &mut proof).map_err(|_| Error::Crypto)?;
    Ok(proof)
}

/// Seals a send to the relay whose public keys are `relay` (X25519) and
/// `relay_pq` (ML-KEM-768, as `checked_pq_key` gave it): version 2.
pub fn seal_pq(relay: &[u8; 32], relay_pq: &[u8], sender_id: &[u8; SENDER_ID_LEN], message: &[u8]) -> Result<Vec<u8>, Error> {
    mlkem::check_key(relay_pq)?;
    let secret = EphemeralSecret::random_from_rng(OsRng);
    let ephemeral = PublicKey::from(&secret).to_bytes();
    let shared = secret.diffie_hellman(&PublicKey::from(*relay));
    if !shared.was_contributory() {
        return Err(Error::Malformed);
    }
    let (ciphertext, pq_shared) = mlkem::encapsulate(relay_pq)?;
    let cipher = cipher_pq(shared.as_bytes(), &pq_shared[..], &ephemeral, relay, relay_pq, &ciphertext)?;
    let mut head = Vec::with_capacity(OVERHEAD_PQ + message.len());
    head.push(VERSION_PQ);
    head.extend_from_slice(&ephemeral);
    head.extend_from_slice(ciphertext.as_slice());
    let mut plain = Vec::with_capacity(SENDER_ID_LEN + message.len());
    plain.extend_from_slice(sender_id);
    plain.extend_from_slice(message);
    let body = cipher
        .encrypt(&[0u8; 12].into(), Payload { msg: &plain, aad: &head })
        .map_err(|_| Error::Crypto)?;
    plain.zeroize();
    head.extend_from_slice(&body);
    Ok(head)
}

fn cipher_pq(
    shared: &[u8; 32],
    pq_shared: &[u8],
    ephemeral: &[u8; 32],
    relay: &[u8; 32],
    relay_pq: &[u8],
    ciphertext: &[u8],
) -> Result<ChaCha20Poly1305, Error> {
    let mut input = Zeroizing::new([0u8; 64]);
    input[..32].copy_from_slice(shared);
    input[32..].copy_from_slice(pq_shared);
    let mut info = b"erevos relay seal v2".to_vec();
    info.extend_from_slice(ephemeral);
    info.extend_from_slice(relay);
    info.extend_from_slice(&Sha256::digest(relay_pq));
    info.extend_from_slice(&Sha256::digest(ciphertext));
    let mut key = [0u8; 32];
    Hkdf::<Sha256>::new(None, &input[..])
        .expand(&info, &mut key)
        .map_err(|_| Error::Crypto)?;
    let cipher = ChaCha20Poly1305::new(&key.into());
    key.zeroize();
    Ok(cipher)
}

/// Seals a send to the relay whose public key is `relay`.
pub fn seal(relay: &[u8; 32], sender_id: &[u8; SENDER_ID_LEN], message: &[u8]) -> Result<Vec<u8>, Error> {
    let secret = EphemeralSecret::random_from_rng(OsRng);
    let ephemeral = PublicKey::from(&secret).to_bytes();
    let shared = secret.diffie_hellman(&PublicKey::from(*relay));
    if !shared.was_contributory() {
        return Err(Error::Malformed);
    }
    let cipher = cipher(shared.as_bytes(), &ephemeral, relay)?;
    let mut head = vec![VERSION];
    head.extend_from_slice(&ephemeral);
    let mut plain = Vec::with_capacity(SENDER_ID_LEN + message.len());
    plain.extend_from_slice(sender_id);
    plain.extend_from_slice(message);
    let body = cipher
        .encrypt(&[0u8; 12].into(), Payload { msg: &plain, aad: &head })
        .map_err(|_| Error::Crypto)?;
    plain.zeroize();
    head.extend_from_slice(&body);
    Ok(head)
}

fn cipher(shared: &[u8; 32], ephemeral: &[u8; 32], relay: &[u8; 32]) -> Result<ChaCha20Poly1305, Error> {
    let mut info = b"erevos relay seal v1".to_vec();
    info.extend_from_slice(ephemeral);
    info.extend_from_slice(relay);
    let mut key = [0u8; 32];
    Hkdf::<Sha256>::new(None, shared)
        .expand(&info, &mut key)
        .map_err(|_| Error::Crypto)?;
    let cipher = ChaCha20Poly1305::new(&key.into());
    key.zeroize();
    Ok(cipher)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_relay_opens_what_was_sealed_to_it() {
        let relay = RelayKey::generate();
        let sealed = seal(&relay.public(), &[7; 24], b"hello").unwrap();
        assert_eq!(sealed.len(), OVERHEAD + 5);
        let (sender, message) = relay.open(&sealed).unwrap();
        assert_eq!(sender, [7; 24]);
        assert_eq!(message, b"hello");
    }

    #[test]
    fn a_request_sealed_with_a_low_order_key_is_refused() {
        let relay = RelayKey::generate();
        let mut one = [0u8; 32];
        one[0] = 1;
        for ephemeral in [[0u8; 32], one] {
            // What a sender would make with it: the all-zero secret, which anyone can work out.
            let made = cipher(&[0u8; 32], &ephemeral, &relay.public()).unwrap();
            let mut sealed = vec![VERSION];
            sealed.extend_from_slice(&ephemeral);
            let body = made.encrypt(&[0u8; 12].into(), Payload { msg: &[9u8; SENDER_ID_LEN + 2], aad: &sealed }).unwrap();
            sealed.extend_from_slice(&body);
            assert!(matches!(relay.open(&sealed), Err(Error::Malformed)));
        }
        // The same for the post-quantum version.
        let relay = RelayKey::generate();
        let mut sealed = seal_pq(&relay.public(), &relay.pq_public().unwrap(), &[7; 24], b"hello").unwrap();
        sealed[1..33].copy_from_slice(&[0u8; 32]);
        assert!(matches!(relay.open(&sealed), Err(Error::Malformed)));
    }

    #[test]
    fn another_relay_cannot_open_it() {
        let sealed = seal(&RelayKey::generate().public(), &[7; 24], b"hello").unwrap();
        assert!(matches!(RelayKey::generate().open(&sealed), Err(Error::Crypto)));
    }

    #[test]
    fn a_changed_byte_is_refused() {
        let relay = RelayKey::generate();
        let sealed = seal(&relay.public(), &[7; 24], b"hello").unwrap();
        for at in [0, 5, sealed.len() - 1] {
            let mut bad = sealed.clone();
            bad[at] ^= 1;
            assert!(relay.open(&bad).is_err());
        }
        assert!(relay.open(&sealed[..OVERHEAD - 1]).is_err());
    }

    #[test]
    fn the_key_survives_saving() {
        let relay = RelayKey::generate();
        let again = RelayKey::from_secret_bytes(relay.to_secret_bytes());
        assert_eq!(again.public(), relay.public());
        let sealed = seal(&relay.public(), &[1; 24], b"x").unwrap();
        assert!(again.open(&sealed).is_ok());
    }

    #[test]
    fn a_low_order_relay_key_is_refused() {
        assert!(seal(&[0; 32], &[1; 24], b"x").is_err());
    }

    fn pq_key_of(relay: &RelayKey) -> Vec<u8> {
        let asker = StaticSecret::random_from_rng(OsRng);
        let answer = relay.pq_answer(PublicKey::from(&asker).as_bytes()).unwrap();
        assert_eq!(answer.len(), PQ_ANSWER_LEN);
        checked_pq_key(&relay.public(), &asker.to_bytes(), &answer).unwrap()
    }

    #[test]
    fn the_relay_opens_what_was_sealed_to_both_its_keys() {
        let relay = RelayKey::generate();
        let pq = pq_key_of(&relay);
        let sealed = seal_pq(&relay.public(), &pq, &[7; 24], b"hello").unwrap();
        assert_eq!(sealed.len(), OVERHEAD_PQ + 5);
        assert_eq!(sealed[0], VERSION_PQ);
        let (sender, message) = relay.open(&sealed).unwrap();
        assert_eq!(sender, [7; 24]);
        assert_eq!(message, b"hello");
        // Version 1 still opens beside it.
        assert!(relay.open(&seal(&relay.public(), &[7; 24], b"hi").unwrap()).is_ok());
    }

    #[test]
    fn the_ml_kem_key_is_not_made_from_the_x25519_secret() {
        let relay = RelayKey::generate();
        // The same X25519 secret alone gives no ML-KEM key, and a new one
        // beside it is another key.
        let bare = RelayKey::from_secret_bytes(relay.to_secret_bytes());
        assert!(bare.pq_public().is_none() && bare.pq_seed().is_none());
        assert!(bare.pq_answer(&[9; 32]).is_err());
        let fresh = RelayKey::from_secret_bytes(relay.to_secret_bytes()).with_new_pq();
        assert_ne!(fresh.pq_public(), relay.pq_public());
        let sealed = seal_pq(&relay.public(), &pq_key_of(&relay), &[1; 24], b"x").unwrap();
        assert!(bare.open(&sealed).is_err());
        assert!(fresh.open(&sealed).is_err());
        // The kept seed gives it back.
        let again = RelayKey::from_secret_bytes(relay.to_secret_bytes()).with_pq_seed(&relay.pq_seed().unwrap());
        assert_eq!(again.pq_public(), relay.pq_public());
        assert!(again.open(&sealed).is_ok());
        // Version 1 opens without it.
        assert!(bare.open(&seal(&relay.public(), &[1; 24], b"x").unwrap()).is_ok());
    }

    #[test]
    fn another_relays_ml_kem_key_is_refused() {
        let relay = RelayKey::generate();
        let other = RelayKey::generate();
        let asker = StaticSecret::random_from_rng(OsRng);
        let asked = PublicKey::from(&asker).to_bytes();
        // The relay in between gives its own key with its own proof.
        let answer = other.pq_answer(&asked).unwrap();
        assert!(matches!(checked_pq_key(&relay.public(), &asker.to_bytes(), &answer), Err(Error::NotTheRelay)));
        // Or its own key with the right relay's proof.
        let right = relay.pq_answer(&asked).unwrap();
        let swapped = [&other.pq_public().unwrap()[..], &right[PQ_KEY_LEN..]].concat();
        assert!(matches!(checked_pq_key(&relay.public(), &asker.to_bytes(), &swapped), Err(Error::NotTheRelay)));
        // An answer for another asker.
        let elsewhere = relay.pq_answer(&PublicKey::from(&StaticSecret::random_from_rng(OsRng)).to_bytes()).unwrap();
        assert!(checked_pq_key(&relay.public(), &asker.to_bytes(), &elsewhere).is_err());
        assert!(checked_pq_key(&relay.public(), &asker.to_bytes(), &right[1..]).is_err());
        assert!(checked_pq_key(&relay.public(), &asker.to_bytes(), &right).is_ok());
        assert!(relay.pq_answer(&[0; 32]).is_err());
    }

    #[test]
    fn a_changed_pq_sealed_byte_or_another_relay_is_refused() {
        let relay = RelayKey::generate();
        let sealed = seal_pq(&relay.public(), &pq_key_of(&relay), &[7; 24], b"hello").unwrap();
        for at in [0, 5, 40, 33 + PQ_CIPHERTEXT_LEN - 1, sealed.len() - 1] {
            let mut bad = sealed.clone();
            bad[at] ^= 1;
            assert!(relay.open(&bad).is_err());
        }
        assert!(relay.open(&sealed[..OVERHEAD_PQ - 1]).is_err());
        assert!(RelayKey::generate().open(&sealed).is_err());
        assert!(seal_pq(&relay.public(), &[0; 10], &[7; 24], b"x").is_err());
        assert!(seal_pq(&[0; 32], &relay.pq_public().unwrap(), &[7; 24], b"x").is_err());
    }
}
