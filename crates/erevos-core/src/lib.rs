// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! Erevos core: protocol, crypto and storage shared by every app.
//!
//! Not audited. Do not rely on it to protect anyone yet.

pub mod bind;
pub mod conversation;
pub mod coupon;
pub mod cpace;
pub mod voice_shift;
pub mod frame;
pub mod keep;
pub mod mlkem;
pub mod mesh;
pub mod padding;
pub mod pqsign;
pub mod pqxdh;
pub mod ratchet;
pub mod relay_channel;
pub mod relay_seal;
pub mod spqr;
pub mod wire;

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("message failed to authenticate")]
    Crypto,
    #[error("malformed input")]
    Malformed,
    #[error("session cannot send yet")]
    NotReady,
    #[error("too many skipped messages")]
    TooManySkipped,
    #[error("sending chain exhausted")]
    ChainExhausted,
    #[error("message too large")]
    TooLarge,
    #[error("prekey bundle signature is invalid")]
    BadSignature,
    #[error("store is full")]
    Full,
    #[error("one-time prekey is unknown or already used")]
    UnknownPrekey,
    #[error("the relay did not prove its key")]
    NotTheRelay,
    #[error("sealing is held in a conversation put back from a backup")]
    Held,
}

/// Checks an Ed25519 signature (strictly, so no other bytes pass for the same
/// one) by the 32-byte public key `key` over `message`: what the app checks a
/// release's signed statements with (app/lib/update-signature.ts).
pub fn verify_signature(key: &[u8], message: &[u8], signature: &[u8]) -> Result<(), Error> {
    let key = <[u8; 32]>::try_from(key).map_err(|_| Error::Malformed)?;
    let signature = <[u8; 64]>::try_from(signature).map_err(|_| Error::Malformed)?;
    let key = ed25519_dalek::VerifyingKey::from_bytes(&key).map_err(|_| Error::Malformed)?;
    key.verify_strict(message, &ed25519_dalek::Signature::from_bytes(&signature))
        .map_err(|_| Error::BadSignature)
}
