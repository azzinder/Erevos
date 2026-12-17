// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! ML-KEM-768 (FIPS 203) from Cryspen's libcrux, whose ML-KEM is formally
//! verified. A decapsulation key is kept as its 64-byte seed (d then z), as
//! it was with RustCrypto's ml-kem before: the same seed gives the same keys,
//! and the same ciphertexts open to the same secrets (the checks below hold
//! the two side by side), so keys and sessions kept before still work.
//!
//! Not audited.

use crate::Error;
use libcrux_ml_kem::mlkem768::{self, MlKem768Ciphertext, MlKem768KeyPair, MlKem768PublicKey};
use rand_core::{OsRng, RngCore};
use zeroize::{Zeroize, Zeroizing};

/// Sizes in bytes: the seed, an encapsulation key, a ciphertext, a shared secret.
pub const SEED_LEN: usize = 64;
pub const KEY_LEN: usize = 1184;
pub const CIPHERTEXT_LEN: usize = 1088;

/// A decapsulation key, with the seed it came from. Its secrets are wiped when dropped: the seed
/// is Zeroizing, and libcrux wipes its private key itself.
pub struct DecapsulationKey {
    seed: Zeroizing<[u8; SEED_LEN]>,
    pair: MlKem768KeyPair,
}

impl DecapsulationKey {
    /// A new key.
    pub fn generate() -> Self {
        let mut seed = Zeroizing::new([0u8; SEED_LEN]);
        OsRng.fill_bytes(seed.as_mut());
        Self::from_seed(&seed)
    }

    /// The key a seed gives (FIPS 203 ML-KEM.KeyGen_internal(d, z)).
    pub fn from_seed(seed: &[u8; SEED_LEN]) -> Self {
        let pair = mlkem768::generate_key_pair(*seed);
        Self { seed: Zeroizing::new(*seed), pair }
    }

    /// From a seed given as bytes, which must be [`SEED_LEN`] long.
    pub fn from_seed_slice(seed: &[u8]) -> Result<Self, Error> {
        let seed: Zeroizing<[u8; SEED_LEN]> = Zeroizing::new(seed.try_into().map_err(|_| Error::Malformed)?);
        Ok(Self::from_seed(&seed))
    }

    /// The seed, to keep.
    pub fn seed(&self) -> Zeroizing<[u8; SEED_LEN]> {
        self.seed.clone()
    }

    /// The encapsulation key, to give.
    pub fn public(&self) -> Vec<u8> {
        self.pair.pk().to_vec()
    }

    /// The shared secret in `ciphertext`. A ciphertext of the right length
    /// but not made for this key gives a secret no one else has (implicit
    /// rejection), as FIPS 203 says.
    pub fn decapsulate(&self, ciphertext: &[u8]) -> Result<Zeroizing<[u8; 32]>, Error> {
        let ciphertext = MlKem768Ciphertext::try_from(ciphertext).map_err(|_| Error::Malformed)?;
        Ok(Zeroizing::new(mlkem768::decapsulate(self.pair.private_key(), &ciphertext)))
    }
}

/// Checks an encapsulation key: its length, and that it is one (FIPS 203, 7.2).
pub fn check_key(key: &[u8]) -> Result<MlKem768PublicKey, Error> {
    let key = MlKem768PublicKey::try_from(key).map_err(|_| Error::Malformed)?;
    if mlkem768::validate_public_key(&key) {
        Ok(key)
    } else {
        Err(Error::Malformed)
    }
}

/// A ciphertext for `key` and the secret it carries.
pub fn encapsulate(key: &[u8]) -> Result<(Vec<u8>, Zeroizing<[u8; 32]>), Error> {
    let key = check_key(key)?;
    let mut randomness = [0u8; 32];
    OsRng.fill_bytes(&mut randomness);
    let (ciphertext, shared) = mlkem768::encapsulate(&key, randomness);
    randomness.zeroize();
    Ok((ciphertext.as_ref().to_vec(), Zeroizing::new(shared)))
}

#[cfg(test)]
mod tests {
    use super::*;
    use ml_kem::{Ciphertext, Decapsulate, Encapsulate, EncapsulationKey, KeyExport, MlKem768, Seed, TryKeyInit};

    // RustCrypto's ml-kem, which Erevos used before, beside libcrux: keys
    // made from one seed, and ciphertexts made by either, are the same.
    #[test]
    fn the_same_bytes_as_rustcryptos_ml_kem() {
        for _ in 0..20 {
            let ours = DecapsulationKey::generate();
            let theirs = ml_kem::DecapsulationKey::<MlKem768>::from_seed(Seed::try_from(&ours.seed()[..]).unwrap());
            assert_eq!(theirs.to_bytes().as_slice(), &ours.seed()[..], "the seed it keeps");
            let key = theirs.encapsulation_key().to_bytes().as_slice().to_vec();
            assert_eq!(key, ours.public(), "the encapsulation key a seed gives");
            assert_eq!(key.len(), KEY_LEN);

            // Theirs made, ours opened, and the other way.
            let (ct, ss) = EncapsulationKey::<MlKem768>::new_from_slice(&ours.public()).unwrap().encapsulate();
            assert_eq!(ct.as_slice().len(), CIPHERTEXT_LEN);
            assert_eq!(&ours.decapsulate(ct.as_slice()).unwrap()[..], ss.as_slice());
            let (ct, ss) = encapsulate(&key).unwrap();
            let opened = theirs.decapsulate(&Ciphertext::<MlKem768>::try_from(ct.as_slice()).unwrap());
            assert_eq!(opened.as_slice(), &ss[..]);

            // A ciphertext bent on the way gives both the same other secret.
            let mut bent = ct.clone();
            bent[7] ^= 1;
            let theirs_bent = theirs.decapsulate(&Ciphertext::<MlKem768>::try_from(bent.as_slice()).unwrap());
            assert_eq!(&ours.decapsulate(&bent).unwrap()[..], theirs_bent.as_slice());
            assert_ne!(&ours.decapsulate(&bent).unwrap()[..], &ss[..]);
        }
    }

    #[test]
    fn wrong_lengths_and_keys_are_refused() {
        let key = DecapsulationKey::generate();
        assert!(key.decapsulate(&[0; CIPHERTEXT_LEN - 1]).is_err());
        assert!(encapsulate(&key.public()[1..]).is_err());
        assert!(DecapsulationKey::from_seed_slice(&[0; 63]).is_err());
        // A key whose numbers are not below q is not one.
        let mut bad = key.public();
        bad[0] = 0xff;
        bad[1] = 0xff;
        assert!(check_key(&bad).is_err());
        assert!(EncapsulationKey::<MlKem768>::new_from_slice(&bad).is_err(), "as RustCrypto's refused it");
    }
}
