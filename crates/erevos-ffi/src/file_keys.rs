// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! The storage keys: what a space and its hidden chats seal their files with, kept here, in the
//! core, while the space is open. The app holds only a number for each, and asks here for every
//! file sealed and opened with one, for what is made from one, and for the password slot or the
//! list that holds one (docs/vault.md). What is sealed is exactly what the app sealed itself
//! before: AES-256-GCM, a random 12-byte nonce, then the sealed bytes and their 16-byte tag, so
//! files go on opening in either direction.
//!
//! The same key always has the same number while it is here, so two numbers are the same key only
//! when they are equal. When a space closes, its keys are not wiped at once: something it was
//! saving may still be on its way to the disk, and would be lost. [`file_keys_close`] marks them
//! all, and from then on a key no call used for a whole [`SWEEP`] is wiped, one that comes meanwhile
//! too, until a space opens again ([`file_key_keep`]). A number whose key was wiped fails with [`GONE`], in every call, never as a wrong key.
//!
//! Numbers cross as 4 bytes big-endian; 0 is never one. Not audited.

use std::collections::BTreeMap;
use std::sync::Mutex;

use aes_gcm::aead::{Aead, KeyInit};
use aes_gcm::{Aes256Gcm, Nonce};
use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use hmac::{Hmac, Mac};
use sha2::{Digest, Sha256};
use zeroize::{Zeroize, Zeroizing};

use crate::{hard_key, Result};

const NONCE_LEN: usize = 12;
const KEY_LEN: usize = 32;
/// How a text sealed by the app starts, before its base64 (app/lib/crypto.ts).
const TEXT_PREFIX: &str = "EVENC1:";
/// The error of a number whose key is not here any more. The app looks for these words.
pub const GONE: &str = "that storage key is gone";
/// The error of what does not open: another key's, or changed.
pub const SHUT: &str = "that does not open with this key";
/// Once a space closed, how long a key stays that nothing uses: at least this, at most twice this.
#[cfg(not(target_arch = "wasm32"))]
const SWEEP: std::time::Duration = std::time::Duration::from_secs(120);

type Key = Zeroizing<[u8; KEY_LEN]>;

struct Kept {
    key: Key,
    /// Its space closed: it goes once a sweep finds it unused since the one before.
    closing: bool,
    used: bool,
}

struct State {
    next: u32,
    keys: BTreeMap<u32, Kept>,
    /// No space is open since the last one closed: what comes now goes too, unless a space opens.
    closed: bool,
    /// Whether a thread is sweeping (on the web the app calls the sweep).
    #[cfg(not(target_arch = "wasm32"))]
    sweeping: bool,
}

static STATE: Mutex<State> = Mutex::new(State {
    next: 0,
    keys: BTreeMap::new(),
    closed: false,
    #[cfg(not(target_arch = "wasm32"))]
    sweeping: false,
});

fn state() -> std::sync::MutexGuard<'static, State> {
    // Every change below is one insert, one remove or one flag: nothing is left half done.
    STATE.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
}

fn same(a: &[u8], b: &[u8]) -> bool {
    a.len() == b.len() && a.iter().zip(b).fold(0u8, |diff, (x, y)| diff | (x ^ y)) == 0
}

fn random<const N: usize>() -> Result<[u8; N]> {
    let mut bytes = [0u8; N];
    getrandom02::getrandom(&mut bytes).map_err(|_| "no secure random source".to_string())?;
    Ok(bytes)
}

fn key_of(bytes: &[u8]) -> Result<Key> {
    let mut key = Zeroizing::new([0u8; KEY_LEN]);
    if bytes.len() != KEY_LEN {
        return Err("a storage key is 32 bytes".to_string());
    }
    key.copy_from_slice(bytes);
    Ok(key)
}

fn number_of(bytes: &[u8]) -> Result<u32> {
    let bytes = <[u8; 4]>::try_from(bytes).map_err(|_| "a key's number is 4 bytes".to_string())?;
    Ok(u32::from_be_bytes(bytes))
}

impl State {
    /// Keeps `key`, and says its number: the one it has when it is here already, which then stays.
    fn keep(&mut self, key: Key) -> Vec<u8> {
        let mut known = None;
        for (number, kept) in &self.keys {
            if same(&*kept.key, &*key) {
                known = Some(*number);
            }
        }
        let closing = self.closed;
        if let Some(kept) = known.and_then(|number| self.keys.get_mut(&number)) {
            kept.closing = closing;
            kept.used = true;
        }
        let number = known.unwrap_or_else(|| {
            loop {
                self.next = self.next.wrapping_add(1);
                if self.next != 0 && !self.keys.contains_key(&self.next) {
                    break;
                }
            }
            self.keys.insert(self.next, Kept { key, closing, used: true });
            self.next
        });
        self.watch();
        number.to_be_bytes().to_vec()
    }

    /// Has a thread wipe what goes, if anything does and none is on it.
    #[cfg(not(target_arch = "wasm32"))]
    fn watch(&mut self) {
        if self.closed && !self.sweeping && !self.keys.is_empty() {
            self.sweeping = std::thread::Builder::new().name("erevos-keys".to_string()).spawn(sweeper).is_ok();
        }
    }

    /// On the web the app calls the sweep (`file_keys_sweep`).
    #[cfg(target_arch = "wasm32")]
    fn watch(&mut self) {}
}

/// The key of `number`, for one use of it here.
pub(crate) fn storage_key(number: &[u8]) -> Result<Key> {
    let number = number_of(number)?;
    let mut state = state();
    let kept = state.keys.get_mut(&number).ok_or_else(|| GONE.to_string())?;
    kept.used = true;
    Ok(kept.key.clone())
}

fn seal(key: &[u8; KEY_LEN], data: &[u8]) -> Result<Vec<u8>> {
    let nonce = random::<NONCE_LEN>()?;
    let sealed = Aes256Gcm::new(key.into()).encrypt(Nonce::from_slice(&nonce), data).map_err(|_| "too much to seal".to_string())?;
    Ok([&nonce[..], &sealed].concat())
}

fn open(key: &[u8; KEY_LEN], sealed: &[u8]) -> Result<Vec<u8>> {
    let (nonce, sealed) = sealed.split_at_checked(NONCE_LEN).ok_or_else(|| SHUT.to_string())?;
    Aes256Gcm::new(key.into()).decrypt(Nonce::from_slice(nonce), sealed).map_err(|_| SHUT.to_string())
}

/// Keeps a storage key the app had as bytes (the keystore's, a fingerprint's), and gives its number.
pub fn file_key_add(key: &[u8]) -> Result<Vec<u8>> {
    let key = key_of(key)?;
    Ok(state().keep(key))
}

/// A new random storage key: its number.
pub fn file_key_new(_nothing: &[u8]) -> Result<Vec<u8>> {
    let key = Zeroizing::new(random::<KEY_LEN>()?);
    Ok(state().keep(key))
}

/// The key itself: only for where the system keeps it (the keystore of a space with no password, a
/// fingerprint's key).
pub fn file_key_out(number: &[u8]) -> Result<Vec<u8>> {
    Ok(storage_key(number)?.to_vec())
}

/// The space of this key is open now: it stays, and so do those that come from now on.
pub fn file_key_keep(number: &[u8]) -> Result<Vec<u8>> {
    let number = number_of(number)?;
    let mut state = state();
    let kept = state.keys.get_mut(&number).ok_or_else(|| GONE.to_string())?;
    kept.closing = false;
    kept.used = true;
    state.closed = false;
    Ok(Vec::new())
}

/// Seals `data`: the nonce, then AES-256-GCM's.
pub fn file_key_seal(number: &[u8], data: &[u8]) -> Result<Vec<u8>> {
    seal(&*storage_key(number)?, data)
}

/// Opens what [`file_key_seal`], or the app before it, sealed.
pub fn file_key_open(number: &[u8], sealed: &[u8]) -> Result<Vec<u8>> {
    open(&*storage_key(number)?, sealed)
}

/// SHA-256 of `label` and the key after it, 32 bytes: a secret or a tag that tells nothing of the key.
pub fn file_key_hash(number: &[u8], label: &[u8]) -> Result<Vec<u8>> {
    Ok(hashed(&*storage_key(number)?, label).to_vec())
}

fn hashed(key: &[u8; KEY_LEN], label: &[u8]) -> Key {
    let mut hash = Sha256::new();
    hash.update(label);
    hash.update(key);
    Zeroizing::new(hash.finalize().into())
}

/// The key [`file_key_hash`] would give, kept here as a storage key of its own: its number.
pub fn file_key_from(number: &[u8], label: &[u8]) -> Result<Vec<u8>> {
    let key = hashed(&*storage_key(number)?, label);
    Ok(state().keep(key))
}

/// HKDF-SHA256 of the key with no salt and `info`, 32 bytes.
pub fn file_key_hkdf(number: &[u8], info: &[u8]) -> Result<Vec<u8>> {
    let mac = |key: &[u8], parts: &[&[u8]]| -> Result<Key> {
        let mut mac = <Hmac<Sha256> as Mac>::new_from_slice(key).map_err(|e| e.to_string())?;
        for part in parts {
            mac.update(part);
        }
        Ok(Zeroizing::new(mac.finalize().into_bytes().into()))
    };
    let key = storage_key(number)?;
    // RFC 5869: extract with a salt of zeros, then the one block 32 bytes take.
    let extracted = mac(&[0u8; 32], &[&*key])?;
    Ok(mac(&*extracted, &[info, &[1]])?.to_vec())
}

/// A password slot (app/lock/config.ts): `k` is what PBKDF2 gave for the password typed. The key
/// the slot's check answers for, from Argon2id with `salt` and `cost` (none in a slot from before
/// it: an empty `salt`).
fn slot_key(k: &[u8], salt: &[u8], cost: &[u8]) -> Result<Option<Key>> {
    if salt.is_empty() {
        return Ok(None);
    }
    let from = Zeroizing::new(<[u8; 32]>::from(Sha256::digest(k)));
    let made = Zeroizing::new(hard_key(&*from, salt, cost)?);
    Ok(Some(key_of(&made)?))
}

/// The number of the key a password slot holds, or nothing when `k` is not that slot's password:
/// `check` tells it, and `sealed` is what the slot's key text holds, as bytes.
pub fn file_key_slot_open(k: &[u8], salt: &[u8], cost: &[u8], check: &[u8], sealed: &[u8]) -> Result<Vec<u8>> {
    let k = key_of(k)?;
    let a = slot_key(&*k, salt, cost)?;
    if !same(&Sha256::digest(**a.as_ref().unwrap_or(&k)), check) {
        return Ok(Vec::new());
    }
    let hex = match a {
        Some(a) => {
            let text = open(&a, sealed)?;
            let inner = text.strip_prefix(TEXT_PREFIX.as_bytes()).and_then(|b64| STANDARD.decode(b64).ok()).ok_or_else(|| SHUT.to_string())?;
            Zeroizing::new(open(&k, &inner)?)
        }
        None => Zeroizing::new(open(&k, sealed)?),
    };
    let key = key_of_hex(&hex).ok_or_else(|| SHUT.to_string())?;
    Ok(state().keep(key))
}

/// A slot for the key of `number`, for the password `k` is of: its check (32 bytes), then what its
/// key text holds, as bytes.
pub fn file_key_slot_seal(number: &[u8], k: &[u8], salt: &[u8], cost: &[u8]) -> Result<Vec<u8>> {
    let k = key_of(k)?;
    let a = slot_key(&*k, salt, cost)?.ok_or_else(|| "a new slot has a salt".to_string())?;
    let inner = seal(&k, hex_of(&*storage_key(number)?).as_bytes())?;
    let sealed = seal(&a, format!("{TEXT_PREFIX}{}", STANDARD.encode(inner)).as_bytes())?;
    Ok([&Sha256::digest(*a)[..], &sealed].concat())
}

/// A list of keys sealed with the key of `number`, as app/lock/hidden-keep.ts keeps it (their hex, as
/// JSON): their numbers, `count` of them, a random key's where the list holds none.
pub fn file_key_list_open(number: &[u8], sealed: &[u8], count: &[u8]) -> Result<Vec<u8>> {
    let count = number_of(count)?.min(64) as usize;
    let text = Zeroizing::new(open(&*storage_key(number)?, sealed)?);
    let mut list: Vec<serde_json::Value> = serde_json::from_slice(&text).map_err(|_| SHUT.to_string())?;
    let mut numbers = Vec::with_capacity(4 * count);
    for at in 0..count {
        let key = match list.get_mut(at) {
            Some(serde_json::Value::String(hex)) => {
                let key = key_of_hex(hex.as_bytes());
                hex.zeroize();
                key
            }
            _ => None,
        };
        let key = match key {
            Some(key) => key,
            None => Zeroizing::new(random::<KEY_LEN>()?),
        };
        numbers.extend(state().keep(key));
    }
    Ok(numbers)
}

/// The keys of `numbers`, one after another, sealed as a list with the key of `number`.
pub fn file_key_list_seal(number: &[u8], numbers: &[u8]) -> Result<Vec<u8>> {
    if !numbers.len().is_multiple_of(4) {
        return Err("a key's number is 4 bytes".to_string());
    }
    let mut text = Zeroizing::new(String::with_capacity(2 + numbers.len() / 4 * (2 * KEY_LEN + 3)));
    text.push('[');
    for (at, one) in numbers.as_chunks::<4>().0.iter().enumerate() {
        if at > 0 {
            text.push(',');
        }
        text.push('"');
        text.push_str(&hex_of(&*storage_key(one)?));
        text.push('"');
    }
    text.push(']');
    seal(&*storage_key(number)?, text.as_bytes())
}

/// The space closed: every key here goes, each once nothing used it for a while.
pub fn file_keys_close(_nothing: &[u8]) -> Result<Vec<u8>> {
    let mut state = state();
    for kept in state.keys.values_mut() {
        kept.closing = true;
        kept.used = true;
    }
    state.closed = true;
    state.watch();
    #[cfg(not(target_arch = "wasm32"))]
    if !state.sweeping {
        // No thread could be had to wipe them later: they go now.
        state.keys.clear();
    }
    Ok(Vec::new())
}

#[cfg(not(target_arch = "wasm32"))]
fn sweeper() {
    loop {
        std::thread::sleep(SWEEP);
        let mut state = state();
        if sweep(&mut state) == 0 {
            // Said under the same lock, so a close after it starts another.
            state.sweeping = false;
            return;
        }
    }
}

/// Wipes the keys of closed spaces that nothing used since the sweep before; how many still wait.
fn sweep(state: &mut State) -> u32 {
    state.keys.retain(|_, kept| !kept.closing || std::mem::take(&mut kept.used));
    state.keys.values().filter(|kept| kept.closing).count() as u32
}

/// One sweep, for where the core has no thread of its own: how many keys still wait, 4 bytes.
pub fn file_keys_sweep(_nothing: &[u8]) -> Result<Vec<u8>> {
    Ok(sweep(&mut state()).to_be_bytes().to_vec())
}

/// Every key goes now: Erevos is wiping itself.
pub fn file_keys_wipe(_nothing: &[u8]) -> Result<Vec<u8>> {
    state().keys.clear();
    Ok(Vec::new())
}

fn hex_of(key: &[u8; KEY_LEN]) -> Zeroizing<String> {
    const DIGITS: &[u8; 16] = b"0123456789abcdef";
    let mut text = Zeroizing::new(String::with_capacity(2 * KEY_LEN));
    for byte in key {
        text.push(char::from(DIGITS[usize::from(byte >> 4)]));
        text.push(char::from(DIGITS[usize::from(byte & 15)]));
    }
    text
}

/// 64 lowercase hex digits, as the app writes a key; anything else is none.
fn key_of_hex(text: &[u8]) -> Option<Key> {
    if text.len() != 2 * KEY_LEN {
        return None;
    }
    let digit = |c: u8| match c {
        b'0'..=b'9' => Some(c - b'0'),
        b'a'..=b'f' => Some(c - b'a' + 10),
        _ => None,
    };
    let mut key = Zeroizing::new([0u8; KEY_LEN]);
    for (byte, pair) in key.iter_mut().zip(text.as_chunks::<2>().0) {
        *byte = digit(pair[0])? << 4 | digit(pair[1])?;
    }
    Some(key)
}

#[cfg(test)]
mod tests {
    use super::*;

    // The keys are the process's, and the tests run side by side: those that close or sweep hold this.
    static ALONE: Mutex<()> = Mutex::new(());
    fn alone() -> std::sync::MutexGuard<'static, ()> {
        ALONE.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
    }
    const COST: [u8; 8] = [0, 0, 0, 8, 0, 0, 0, 1];

    #[test]
    fn seals_as_the_app_did() {
        let _alone = alone();
        let id = file_key_add(&[7; 32]).unwrap();
        // Another AES-256-GCM opens it, and it opens another's.
        let sealed = file_key_seal(&id, b"a page").unwrap();
        assert_eq!(sealed.len(), 12 + 6 + 16);
        assert_eq!(Aes256Gcm::new(&[7; 32].into()).decrypt(Nonce::from_slice(&sealed[..12]), &sealed[12..]).unwrap(), b"a page");
        assert_eq!(file_key_open(&id, &sealed).unwrap(), b"a page");
        let mut changed = sealed.clone();
        changed[14] ^= 1;
        assert_eq!(file_key_open(&id, &changed).unwrap_err(), SHUT);
        for short in [0, 11, 12, 27] {
            assert_eq!(file_key_open(&id, &sealed[..short]).unwrap_err(), SHUT);
        }
        let other = file_key_new(&[]).unwrap();
        assert_eq!(file_key_open(&other, &sealed).unwrap_err(), SHUT);
        assert_ne!(sealed, file_key_seal(&id, b"a page").unwrap());
    }

    #[test]
    fn one_key_has_one_number() {
        let _alone = alone();
        let id = file_key_add(&[8; 32]).unwrap();
        assert_eq!(file_key_add(&[8; 32]).unwrap(), id);
        assert_ne!(file_key_add(&[9; 32]).unwrap(), id);
        assert_eq!(file_key_out(&id).unwrap(), [8; 32]);
        assert!(file_key_add(&[8; 31]).is_err());
        assert!(file_key_seal(&[0; 4], b"x").is_err());
        assert!(file_key_seal(b"", b"x").is_err());
    }

    #[test]
    fn makes_the_same_from_a_key() {
        let _alone = alone();
        let id = file_key_add(&[1; 32]).unwrap();
        let hash = Sha256::digest([&b"label"[..], &[1; 32]].concat()).to_vec();
        assert_eq!(file_key_hash(&id, b"label").unwrap(), hash);
        assert_eq!(file_key_out(&file_key_from(&id, b"label").unwrap()).unwrap(), hash);
        // RFC 5869, test case 3's shape (no salt), on this module's 32-byte keys: checked with the
        // app's own HKDF in app/checks/file-keys.check.ts.
        assert_eq!(file_key_hkdf(&id, b"info").unwrap().len(), 32);
    }

    #[test]
    fn a_slot_opens_with_its_password_only() {
        let _alone = alone();
        let id = file_key_add(&[3; 32]).unwrap();
        let slot = file_key_slot_seal(&id, &[5; 32], &[1; 16], &COST).unwrap();
        let (check, sealed) = slot.split_at(32);
        assert_eq!(file_key_slot_open(&[5; 32], &[1; 16], &COST, check, sealed).unwrap(), id);
        assert!(file_key_slot_open(&[6; 32], &[1; 16], &COST, check, sealed).unwrap().is_empty());
        assert_eq!(file_key_slot_open(&[5; 32], &[1; 16], &COST, check, &sealed[..40]).unwrap_err(), SHUT);
        // One from before Argon2id: the check is SHA-256 of K, the key sealed with K alone.
        let old = seal(&[5; 32], hex_of(&[3; 32]).as_bytes()).unwrap();
        assert_eq!(file_key_slot_open(&[5; 32], &[], &[], &Sha256::digest([5; 32]), &old).unwrap(), id);
        assert!(file_key_slot_open(&[6; 32], &[], &[], &Sha256::digest([5; 32]), &old).unwrap().is_empty());
    }

    #[test]
    fn a_list_of_keys() {
        let _alone = alone();
        let id = file_key_add(&[4; 32]).unwrap();
        let (a, b) = (file_key_new(&[]).unwrap(), file_key_new(&[]).unwrap());
        let sealed = file_key_list_seal(&id, &[&a[..], &b].concat()).unwrap();
        let opened = file_key_list_open(&id, &sealed, &[0, 0, 0, 3]).unwrap();
        assert_eq!(opened[..8], [&a[..], &b].concat());
        // None there: a random one.
        assert_eq!(opened.len(), 12);
        assert!(!same(&opened[8..], &a) && !same(&opened[8..], &b));
        let text: Vec<String> = serde_json::from_slice(&file_key_open(&id, &sealed).unwrap()).unwrap();
        assert_eq!(text[0].len(), 64);
        assert_eq!(file_key_list_open(&a, &sealed, &[0, 0, 0, 3]).unwrap_err(), SHUT);
        assert!(file_key_list_open(&id, &file_key_seal(&id, b"{}").unwrap(), &[0, 0, 0, 3]).is_err());
    }

    #[test]
    fn a_closed_spaces_key_goes_once_unused() {
        let _alone = alone();
        let (late, idle) = (file_key_new(&[]).unwrap(), file_key_new(&[]).unwrap());
        file_keys_close(&[]).unwrap();
        // The first sweep only starts the wait.
        file_keys_sweep(&[]).unwrap();
        file_key_seal(&late, b"a save on its way").unwrap();
        // One that comes with no space open goes too.
        let stray = file_key_new(&[]).unwrap();
        file_keys_sweep(&[]).unwrap();
        assert!(file_key_seal(&stray, b"x").is_ok());
        file_key_seal(&late, b"another").unwrap();
        assert_eq!(file_key_seal(&idle, b"x").unwrap_err(), GONE);
        assert_eq!(file_key_open(&idle, b"x").unwrap_err(), GONE);
        assert_eq!(file_key_keep(&idle).unwrap_err(), GONE);
        // Used in between, it stayed; its space open again, it stays for good.
        file_key_keep(&late).unwrap();
        for _ in 0..3 {
            file_keys_sweep(&[]).unwrap();
        }
        assert!(file_key_seal(&late, b"x").is_ok());
        assert_eq!(file_key_seal(&stray, b"x").unwrap_err(), GONE);
        let next = file_key_new(&[]).unwrap();
        for _ in 0..2 {
            file_keys_sweep(&[]).unwrap();
        }
        assert!(file_key_seal(&next, b"x").is_ok());
        file_keys_wipe(&[]).unwrap();
        assert_eq!(file_key_seal(&late, b"x").unwrap_err(), GONE);
    }
}
