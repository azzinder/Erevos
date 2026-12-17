// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! The post-quantum half of an account's signatures (#228): an ML-DSA-65
//! key (FIPS 204) beside the Ed25519 identity key.
//!
//! A signature can only be forged at the moment it is checked, so what a
//! quantum computer built later could do is pass off a new statement, such
//! as a list of linked devices with one of its own, as the account's. The
//! account gives its ML-DSA key to its contacts inside the conversation
//! with them ([`key_statement`]), signed by itself for the account's X25519
//! identity, which shows it holds the key's secret; a contact keeps the
//! first one it takes for good, and from then on wants both signatures on
//! every statement. Safety numbers do not change: they cover the X25519
//! identity, and the key comes inside the conversation they cover, today,
//! while Ed25519 still holds. A contact met only after such a computer
//! exists is no better off than before.
//!
//! The ML-DSA key is not stored: it comes from the Ed25519 identity's
//! secret seed (HKDF-SHA-256, its own label), so every account has one
//! without a new backup format. The seed cannot be found from the public
//! key even with a quantum computer: that gives only the scalar, which is a
//! SHA-512 of the seed. Signatures are ML-DSA's deterministic variant, with
//! the context `erevos`. ML-DSA is Cryspen's libcrux, formally verified; it
//! gives the same keys and signatures, byte for byte, as RustCrypto's ml-dsa
//! it replaced (the checks below hold them side by side).
//!
//! Not audited.

use crate::pqxdh::{signed_statement, Identity};
use crate::Error;
use hkdf::Hkdf;
use libcrux_ml_dsa::ml_dsa_65::{self, MLDSA65KeyPair, MLDSA65Signature, MLDSA65VerificationKey};
use sha2::Sha256;
use zeroize::Zeroizing;

/// ML-DSA-65 verifying key and signature sizes, in bytes.
pub const PQ_VERIFY_LEN: usize = 1952;
pub const PQ_SIGNATURE_LEN: usize = 3309;
/// A key statement: the key, then its signature.
pub const KEY_STATEMENT_LEN: usize = PQ_VERIFY_LEN + PQ_SIGNATURE_LEN;

const SEED_INFO: &[u8] = b"erevos ml-dsa-65 seed v1";
const CONTEXT: &[u8] = b"erevos";
const KEY_CONTEXT: &[u8] = b"pq key";

/// The identity's ML-DSA key pair; its signing key is wiped when dropped.
struct PqKey(MLDSA65KeyPair);

impl Drop for PqKey {
    fn drop(&mut self) {
        use zeroize::Zeroize;
        self.0.signing_key.as_mut_slice().zeroize();
    }
}

fn signing_key(identity: &Identity) -> PqKey {
    let seed = Zeroizing::new(identity.signing.to_bytes());
    let mut xi = Zeroizing::new([0u8; 32]);
    Hkdf::<Sha256>::new(None, seed.as_ref())
        .expand(SEED_INFO, xi.as_mut())
        .expect("32 bytes is a valid hkdf length");
    PqKey(ml_dsa_65::generate_key_pair(*xi))
}

/// The identity's ML-DSA verifying key.
pub fn verify_key(identity: &Identity) -> Vec<u8> {
    signing_key(identity).0.verification_key.as_slice().to_vec()
}

/// Signs `message` under `context` ([`signed_statement`]) with the identity's
/// ML-DSA key: the same bytes its Ed25519 key signs for that statement.
pub fn sign(identity: &Identity, context: &[u8], message: &[u8]) -> Result<Vec<u8>, Error> {
    sign_bytes(&signing_key(identity), &signed_statement(context, message)?)
}

// Deterministic: the randomness is all zeros (FIPS 204, 3.4).
fn sign_bytes(key: &PqKey, bytes: &[u8]) -> Result<Vec<u8>, Error> {
    let signature = ml_dsa_65::sign(&key.0.signing_key, bytes, CONTEXT, [0u8; 32]).map_err(|_| Error::Malformed)?;
    Ok(signature.as_slice().to_vec())
}

/// Checks an ML-DSA signature by `key` (a verifying key, [`PQ_VERIFY_LEN`]
/// bytes) of `message` under `context`.
pub fn verify(key: &[u8], context: &[u8], message: &[u8], signature: &[u8]) -> Result<(), Error> {
    verify_bytes(key, &signed_statement(context, message)?, signature)
}

fn verify_bytes(key: &[u8], bytes: &[u8], signature: &[u8]) -> Result<(), Error> {
    let key = MLDSA65VerificationKey::new(key.try_into().map_err(|_| Error::Malformed)?);
    let signature = MLDSA65Signature::new(signature.try_into().map_err(|_| Error::Malformed)?);
    ml_dsa_65::verify(&key, bytes, CONTEXT, &signature).map_err(|_| Error::BadSignature)
}

/// What a key statement signs: the key and the account's X25519 identity.
fn key_message(key: &[u8], identity_dh: &[u8; 32]) -> Result<Vec<u8>, Error> {
    let mut out = Vec::with_capacity(key.len() + 32);
    out.extend_from_slice(key);
    out.extend_from_slice(identity_dh);
    signed_statement(KEY_CONTEXT, &out)
}

/// The identity's ML-DSA key signed by itself for the identity, for the
/// account to give its contacts inside their conversations. What vouches
/// that it is the account's is the conversation it comes in, which only that
/// identity could be in; the signature shows that whoever gave it holds its
/// secret, so no one gives someone else's key as their own.
pub fn key_statement(identity: &Identity) -> Result<Vec<u8>, Error> {
    let pq = signing_key(identity);
    let key = pq.0.verification_key.as_slice().to_vec();
    let dh = x25519_dalek::PublicKey::from(&identity.dh).to_bytes();
    let signature = sign_bytes(&pq, &key_message(&key, &dh)?)?;
    let mut out = Vec::with_capacity(KEY_STATEMENT_LEN);
    out.extend_from_slice(&key);
    out.extend_from_slice(&signature);
    Ok(out)
}

/// Checks a key statement ([`key_statement`]) of the account whose X25519
/// identity is `identity_dh`: the ML-DSA key, when it signed itself for that
/// identity. Take it only from inside a conversation with that identity.
pub fn key_of(identity_dh: &[u8; 32], statement: &[u8]) -> Result<Vec<u8>, Error> {
    if statement.len() != KEY_STATEMENT_LEN {
        return Err(Error::Malformed);
    }
    let (key, signature) = statement.split_at(PQ_VERIFY_LEN);
    verify_bytes(key, &key_message(key, identity_dh)?, signature)?;
    Ok(key.to_vec())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::conversation::Account;

    // RustCrypto's ml-dsa, which Erevos used before, beside libcrux: the
    // same seed gives the same verifying key and the same deterministic
    // signatures, and each takes the other's.
    #[test]
    fn the_same_bytes_as_rustcryptos_ml_dsa() {
        use ml_dsa::{EncodedSignature, EncodedVerifyingKey, Keypair, MlDsa65, Signature, SigningKey, VerifyingKey};
        for _ in 0..10 {
            let identity = &Identity::generate();
            let seed = Zeroizing::new(identity.signing.to_bytes());
            let mut xi = [0u8; 32];
            Hkdf::<Sha256>::new(None, seed.as_ref()).expand(SEED_INFO, &mut xi).unwrap();
            let theirs = SigningKey::<MlDsa65>::from_seed(&xi.into());
            assert_eq!(theirs.verifying_key().encode().to_vec(), verify_key(identity), "the verifying key");
            let statement = signed_statement(b"devices", b"the list").unwrap();
            let their_signature = theirs.expanded_key().sign_deterministic(&statement, CONTEXT).unwrap().encode().to_vec();
            let ours = sign(identity, b"devices", b"the list").unwrap();
            assert_eq!(ours, their_signature, "the signature");
            // Each checks the other's: here a statement signed before still holds.
            verify(&verify_key(identity), b"devices", b"the list", &their_signature).unwrap();
            let key = VerifyingKey::<MlDsa65>::decode(&EncodedVerifyingKey::<MlDsa65>::try_from(&verify_key(identity)[..]).unwrap());
            let signature = Signature::<MlDsa65>::decode(&EncodedSignature::<MlDsa65>::try_from(&ours[..]).unwrap()).unwrap();
            assert!(key.verify_with_context(&statement, CONTEXT, &signature));
            assert_eq!(key_statement(identity).unwrap().len(), KEY_STATEMENT_LEN);
        }
    }

    #[test]
    fn the_key_comes_from_the_seed_and_signs() {
        let alice = Account::generate();
        let key = alice.pq_key();
        assert_eq!(key.len(), PQ_VERIFY_LEN);
        assert_eq!(key, alice.pq_key(), "the same seed gives the same key");
        assert_ne!(key, Account::generate().pq_key());
        let again = Account::from_secret_bytes(&alice.to_secret_bytes()).unwrap();
        assert_eq!(key, again.pq_key(), "a stored account keeps its key");

        let signature = alice.sign_pq(b"devices", b"the list").unwrap();
        assert_eq!(signature.len(), PQ_SIGNATURE_LEN);
        verify(&key, b"devices", b"the list", &signature).unwrap();
        assert!(verify(&key, b"devices", b"another list", &signature).is_err());
        assert!(verify(&key, b"passes", b"the list", &signature).is_err());
        assert!(verify(&Account::generate().pq_key(), b"devices", b"the list", &signature).is_err());
        assert!(verify(&key, b"devices", b"the list", &signature[1..]).is_err());
        assert!(verify(&key[1..], b"devices", b"the list", &signature).is_err());
        assert!(alice.sign_pq(b"dev\0ices", b"x").is_err());
        let mut bent = signature.clone();
        bent[100] ^= 1;
        assert!(verify(&key, b"devices", b"the list", &bent).is_err());
    }

    #[test]
    fn a_key_statement_holds_only_for_its_own_identity() {
        let alice = Account::generate();
        let bob = Account::generate();
        let statement = alice.pq_key_statement().unwrap();
        assert_eq!(statement.len(), KEY_STATEMENT_LEN);
        assert_eq!(key_of(&alice.identity_key(), &statement).unwrap(), alice.pq_key());
        assert!(key_of(&bob.identity_key(), &statement).is_err(), "another identity");
        // Bob's key with Alice's signature, or his statement for her identity, does not pass.
        let mut swapped = statement.clone();
        swapped[..PQ_VERIFY_LEN].copy_from_slice(&bob.pq_key());
        assert!(key_of(&alice.identity_key(), &swapped).is_err());
        assert!(key_of(&alice.identity_key(), &bob.pq_key_statement().unwrap()).is_err());
        for at in [10, PQ_VERIFY_LEN + 200] {
            let mut bent = statement.clone();
            bent[at] ^= 1;
            assert!(key_of(&alice.identity_key(), &bent).is_err(), "byte {at}");
        }
        assert!(key_of(&alice.identity_key(), &statement[1..]).is_err());
        // A key statement is not a signed statement of another kind.
        assert!(verify(&alice.pq_key(), b"devices", &[], &statement[PQ_VERIFY_LEN..]).is_err());
    }
}
