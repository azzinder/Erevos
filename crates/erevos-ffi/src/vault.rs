// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! The vault: an account's and its conversations' secret keys kept here, in the core, while a
//! space is open, so the app holds only handles (numbers) to them and, to keep them, only sealed
//! states that only the core opens (docs/vault.md). Everything else in this crate keeps nothing
//! between calls; this does, until `vault_close`, which wipes what the vault held.
//!
//! A vault is opened with a storage key (32 bytes, the space's own key, which the app already
//! keeps its files under). Every state the vault gives back is sealed under a key made from it:
//! [`SEALED_VERSION`], a 24-byte nonce, then XChaCha20-Poly1305 of the state with the kind of
//! state ([`KIND_ACCOUNT`], [`KIND_CONVERSATION`], [`KIND_PREKEYS`], [`KIND_GROUP`]) in the
//! associated data, so a sealed conversation never loads as an account or the other way round.
//!
//! A call that changes a conversation (sealing or opening a message) changes it here only when it
//! succeeds: a packet that does not open leaves the conversation as it was, as when the app passed
//! the bytes in again. A handle and its vault: closing the vault forgets every handle it gave.
//!
//! Handles cross as 4 bytes big-endian; 0 is never one. Not audited.

use std::collections::BTreeMap;
use std::sync::Mutex;

use chacha20poly1305::aead::{Aead, KeyInit, Payload};
use chacha20poly1305::{XChaCha20Poly1305, XNonce};
use hmac::{Hmac, Mac};
use sha2::Sha256;
use zeroize::Zeroizing;

use erevos_core::conversation::{self, Account, Conversation};
use erevos_core::pqxdh::{PrekeyBundle, Prekeys};

use crate::{fail, parts, unparts, Result};

/// The first byte of a sealed state: never the first byte of a state as bytes (they start with
/// erevos_core's format version, 1), so the app tells a sealed state from one kept before the vault.
pub const SEALED_VERSION: u8 = 0xE7;
/// The kinds of state, in the associated data of their seal.
pub const KIND_ACCOUNT: u8 = b'a';
pub const KIND_CONVERSATION: u8 = b'c';
pub const KIND_PREKEYS: u8 = b'p';
pub const KIND_GROUP: u8 = b'g';

const NONCE_LEN: usize = 24;
const TAG_LEN: usize = 16;
/// What the vault's seal key is made from the storage key with, so it is never the key the app
/// seals its own files with.
const KEY_LABEL: &[u8] = b"Erevos vault 1 seal key";
const AD_LABEL: &[u8] = b"Erevos vault 1";
/// What the key of an account's packets is made of before the identity (app/lib/sealed-packet.ts).
const PACKET_KEY_LABEL: &[u8] = b"erevos packet key v1 ";

/// A vault's seal key.
struct Vault {
    key: Zeroizing<[u8; 32]>,
}

/// What a handle holds: secret bytes as `to_secret_bytes` gives them, wiped when dropped.
enum Item {
    Account(Zeroizing<Vec<u8>>),
    Conversation(Zeroizing<Vec<u8>>),
}

struct Held {
    vault: u32,
    item: Item,
}

struct State {
    next: u32,
    vaults: BTreeMap<u32, Vault>,
    items: BTreeMap<u32, Held>,
}

static STATE: Mutex<State> = Mutex::new(State { next: 0, vaults: BTreeMap::new(), items: BTreeMap::new() });

fn state() -> std::sync::MutexGuard<'static, State> {
    // A panic while it was held left nothing half done that matters more than the vault going on:
    // every change below is one insert or one replace.
    STATE.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
}

impl State {
    /// A number not in use as a vault or a handle, never 0.
    fn fresh(&mut self) -> u32 {
        loop {
            self.next = self.next.wrapping_add(1);
            if self.next != 0 && !self.vaults.contains_key(&self.next) && !self.items.contains_key(&self.next) {
                return self.next;
            }
        }
    }

    fn vault(&self, id: u32) -> Result<&Vault> {
        self.vaults.get(&id).ok_or_else(|| "that vault is closed".to_string())
    }

    fn held(&self, handle: u32) -> Result<&Held> {
        self.items.get(&handle).ok_or_else(|| "that handle is gone".to_string())
    }

    /// Keeps `item` in vault `vault` under a new handle.
    fn keep(&mut self, vault: u32, item: Item) -> Result<u32> {
        self.vault(vault)?;
        let handle = self.fresh();
        self.items.insert(handle, Held { vault, item });
        Ok(handle)
    }

    fn account(&self, handle: u32) -> Result<(u32, Account)> {
        match self.held(handle)? {
            Held { vault, item: Item::Account(bytes) } => Ok((*vault, Account::from_secret_bytes(bytes).map_err(fail)?)),
            _ => Err("that handle is not an account".to_string()),
        }
    }

    fn conversation(&self, handle: u32) -> Result<(u32, Conversation)> {
        match self.held(handle)? {
            Held { vault, item: Item::Conversation(bytes) } => Ok((*vault, Conversation::from_secret_bytes(bytes).map_err(fail)?)),
            _ => Err("that handle is not a conversation".to_string()),
        }
    }

    /// Puts the conversation back under its handle, as it is now, and gives it sealed.
    fn put_conversation(&mut self, handle: u32, conversation: &Conversation) -> Result<Vec<u8>> {
        let bytes = conversation.to_secret_bytes();
        let held = self.items.get(&handle).ok_or_else(|| "that handle is gone".to_string())?;
        let sealed = seal(self.vault(held.vault)?, KIND_CONVERSATION, &bytes)?;
        if let Some(held) = self.items.get_mut(&handle) {
            held.item = Item::Conversation(bytes);
        }
        Ok(sealed)
    }
}

fn handle_of(bytes: &[u8]) -> Result<u32> {
    let bytes = <[u8; 4]>::try_from(bytes).map_err(|_| "a handle is 4 bytes".to_string())?;
    Ok(u32::from_be_bytes(bytes))
}

fn seal_key(storage_key: &[u8]) -> Result<Zeroizing<[u8; 32]>> {
    if storage_key.len() != 32 {
        return Err("a storage key is 32 bytes".to_string());
    }
    let mut mac = <Hmac<Sha256> as Mac>::new_from_slice(storage_key).map_err(|e| e.to_string())?;
    mac.update(KEY_LABEL);
    let mut key = Zeroizing::new([0u8; 32]);
    key.copy_from_slice(&mac.finalize().into_bytes());
    Ok(key)
}

fn associated(kind: u8) -> Vec<u8> {
    let mut ad = AD_LABEL.to_vec();
    ad.push(kind);
    ad
}

fn seal(vault: &Vault, kind: u8, secret: &[u8]) -> Result<Vec<u8>> {
    let mut nonce = [0u8; NONCE_LEN];
    getrandom02::getrandom(&mut nonce).map_err(|e| e.to_string())?;
    let cipher = XChaCha20Poly1305::new_from_slice(&vault.key[..]).map_err(|e| e.to_string())?;
    let ad = associated(kind);
    let sealed = cipher
        .encrypt(XNonce::from_slice(&nonce), Payload { msg: secret, aad: &ad })
        .map_err(|_| "the vault could not seal".to_string())?;
    let mut out = Vec::with_capacity(1 + NONCE_LEN + sealed.len());
    out.push(SEALED_VERSION);
    out.extend_from_slice(&nonce);
    out.extend_from_slice(&sealed);
    Ok(out)
}

fn unseal(vault: &Vault, kind: u8, sealed: &[u8]) -> Result<Zeroizing<Vec<u8>>> {
    if sealed.len() < 1 + NONCE_LEN + TAG_LEN || sealed[0] != SEALED_VERSION {
        return Err("that is not a sealed vault state".to_string());
    }
    let cipher = XChaCha20Poly1305::new_from_slice(&vault.key[..]).map_err(|e| e.to_string())?;
    let ad = associated(kind);
    cipher
        .decrypt(XNonce::from_slice(&sealed[1..1 + NONCE_LEN]), Payload { msg: &sealed[1 + NONCE_LEN..], aad: &ad })
        .map(Zeroizing::new)
        .map_err(|_| "that state is not this vault's, or is damaged".to_string())
}

fn handle_bytes(handle: u32) -> [u8; 4] {
    handle.to_be_bytes()
}

// The vault.

/// Opens a vault with the space's storage key (32 bytes): its number.
pub fn vault_open(storage_key: &[u8]) -> Result<Vec<u8>> {
    let key = seal_key(storage_key)?;
    let mut state = state();
    let id = state.fresh();
    state.vaults.insert(id, Vault { key });
    Ok(handle_bytes(id).to_vec())
}

/// Opens a vault with a storage key kept here (src/file_keys.rs), by its number.
pub fn vault_open_kept(number: &[u8]) -> Result<Vec<u8>> {
    vault_open(&*crate::file_keys::storage_key(number)?)
}

/// Closes a vault: its key and everything its handles held are wiped, and the handles are gone.
/// Closing one already closed does nothing.
pub fn vault_close(vault: &[u8]) -> Result<Vec<u8>> {
    let id = handle_of(vault)?;
    let mut state = state();
    state.vaults.remove(&id);
    state.items.retain(|_, held| held.vault != id);
    Ok(Vec::new())
}

/// Closes every vault, as when the app locks.
pub fn vault_close_all(_nothing: &[u8]) -> Result<Vec<u8>> {
    let mut state = state();
    state.vaults.clear();
    state.items.clear();
    Ok(Vec::new())
}

/// Lets go of one handle (a contact deleted, say): what it held is wiped.
pub fn vault_forget(handle: &[u8]) -> Result<Vec<u8>> {
    let handle = handle_of(handle)?;
    state().items.remove(&handle);
    Ok(Vec::new())
}

// Accounts.

/// A new account in the vault: its handle, then its state sealed.
pub fn vault_account_new(vault: &[u8]) -> Result<Vec<u8>> {
    let vault = handle_of(vault)?;
    let bytes = Account::generate().to_secret_bytes();
    let mut state = state();
    let sealed = seal(state.vault(vault)?, KIND_ACCOUNT, &bytes)?;
    let handle = state.keep(vault, Item::Account(bytes))?;
    Ok(parts(&[&handle_bytes(handle), &sealed]))
}

/// An account from its state as `vault_account_new` sealed it: its handle.
pub fn vault_account_load(vault: &[u8], sealed: &[u8]) -> Result<Vec<u8>> {
    let vault = handle_of(vault)?;
    let mut state = state();
    let bytes = unseal(state.vault(vault)?, KIND_ACCOUNT, sealed)?;
    Account::from_secret_bytes(&bytes).map_err(fail)?;
    Ok(handle_bytes(state.keep(vault, Item::Account(bytes))?).to_vec())
}

/// An account from the bytes the app kept before the vault (`account_new`), brought in once:
/// its handle, then its state sealed for the app to keep instead.
pub fn vault_account_import(vault: &[u8], secret: &[u8]) -> Result<Vec<u8>> {
    let vault = handle_of(vault)?;
    // Kept as given, not written out again: the key of its packets (`vault_account_packet_key`)
    // is made from these very bytes, as the app made it before.
    Account::from_secret_bytes(secret).map_err(fail)?;
    let bytes = Zeroizing::new(secret.to_vec());
    let mut state = state();
    let sealed = seal(state.vault(vault)?, KIND_ACCOUNT, &bytes)?;
    let handle = state.keep(vault, Item::Account(bytes))?;
    Ok(parts(&[&handle_bytes(handle), &sealed]))
}

/// The account's signed public keys, for a contact link (`account_bundle`).
pub fn vault_account_bundle(account: &[u8]) -> Result<Vec<u8>> {
    Ok(state().account(handle_of(account)?)?.1.bundle().to_bytes())
}

/// The account's identity key (`account_identity`).
pub fn vault_account_identity(account: &[u8]) -> Result<Vec<u8>> {
    Ok(state().account(handle_of(account)?)?.1.identity_key().to_vec())
}

/// The account's Ed25519 signature (`account_sign`).
pub fn vault_account_sign(account: &[u8], context: &[u8], message: &[u8]) -> Result<Vec<u8>> {
    Ok(state().account(handle_of(account)?)?.1.sign(context, message).map_err(fail)?.to_vec())
}

/// The account's ML-DSA signature (`account_sign_pq`).
pub fn vault_account_sign_pq(account: &[u8], context: &[u8], message: &[u8]) -> Result<Vec<u8>> {
    state().account(handle_of(account)?)?.1.sign_pq(context, message).map_err(fail)
}

/// The account's ML-DSA key statement (`account_pq_key`).
pub fn vault_account_pq_key(account: &[u8]) -> Result<Vec<u8>> {
    state().account(handle_of(account)?)?.1.pq_key_statement().map_err(fail)
}

/// The key the account gives the contact with `identity` (hex, or `endpoint`) for the packets they
/// send it: HMAC-SHA256 keyed with the account's bytes as kept of `"erevos packet key v1 " +
/// identity`, the same as app/lib/sealed-packet.ts ownPacketKey made from the bytes. 32 bytes.
pub fn vault_account_packet_key(account: &[u8], identity: &[u8]) -> Result<Vec<u8>> {
    let state = state();
    match state.held(handle_of(account)?)? {
        Held { item: Item::Account(bytes), .. } => {
            let mut mac = <Hmac<Sha256> as Mac>::new_from_slice(bytes).map_err(|e| e.to_string())?;
            mac.update(PACKET_KEY_LABEL);
            mac.update(identity);
            Ok(mac.finalize().into_bytes().to_vec())
        }
        _ => Err("that handle is not an account".to_string()),
    }
}

/// The account's X25519 identity binding its Ed25519 key (`account_bind`).
pub fn vault_account_bind(account: &[u8]) -> Result<Vec<u8>> {
    Ok(state().account(handle_of(account)?)?.1.bind().to_vec())
}

/// Fresh prekeys signed by the account (`account_prekeys`): their secret sealed, then their
/// bundle. The app keeps the sealed secret and gives it back to `vault_conversation_accept_any`.
pub fn vault_account_prekeys(account: &[u8]) -> Result<Vec<u8>> {
    let state = state();
    let (vault, account) = state.account(handle_of(account)?)?;
    let (prekeys, bundle) = account.new_prekeys();
    let sealed = seal(state.vault(vault)?, KIND_PREKEYS, &prekeys.to_secret_bytes())?;
    Ok(parts(&[&sealed, &bundle.to_bytes()]))
}

/// Prekeys the app kept before the vault (a secret `account_prekeys` gave), sealed in the
/// account's vault once, to keep instead.
pub fn vault_prekeys_import(account: &[u8], secret: &[u8]) -> Result<Vec<u8>> {
    let state = state();
    let (vault, _) = state.account(handle_of(account)?)?;
    let bytes = Prekeys::from_secret_bytes(secret).map_err(fail)?.to_secret_bytes();
    seal(state.vault(vault)?, KIND_PREKEYS, &bytes)
}

// Conversations.

/// A conversation from its state as the vault sealed it: its handle.
pub fn vault_conversation_load(vault: &[u8], sealed: &[u8]) -> Result<Vec<u8>> {
    let vault = handle_of(vault)?;
    let mut state = state();
    let bytes = unseal(state.vault(vault)?, KIND_CONVERSATION, sealed)?;
    Conversation::from_secret_bytes(&bytes).map_err(fail)?;
    Ok(handle_bytes(state.keep(vault, Item::Conversation(bytes))?).to_vec())
}

/// A conversation from the bytes the app kept before the vault, brought in once: its handle,
/// then its state sealed for the app to keep instead.
pub fn vault_conversation_import(vault: &[u8], secret: &[u8]) -> Result<Vec<u8>> {
    let vault = handle_of(vault)?;
    let bytes = Conversation::from_secret_bytes(secret).map_err(fail)?.to_secret_bytes();
    let mut state = state();
    let sealed = seal(state.vault(vault)?, KIND_CONVERSATION, &bytes)?;
    let handle = state.keep(vault, Item::Conversation(bytes))?;
    Ok(parts(&[&handle_bytes(handle), &sealed]))
}

/// A conversation's state sealed in one vault (`from`), sealed for another (`to`), as when a chat
/// moves between a space and its hidden chats: its state sealed for `to`. It opens in no vault
/// it is not sealed for, so a chat moved without this would not open where it went.
pub fn vault_conversation_reseal(from: &[u8], sealed: &[u8], to: &[u8]) -> Result<Vec<u8>> {
    let (from, to) = (handle_of(from)?, handle_of(to)?);
    let state = state();
    let bytes = unseal(state.vault(from)?, KIND_CONVERSATION, sealed)?;
    Conversation::from_secret_bytes(&bytes).map_err(fail)?;
    seal(state.vault(to)?, KIND_CONVERSATION, &bytes)
}

/// Keeps a conversation just made in the account's vault: its handle, its state sealed, then
/// `then` (the first packet, or the plaintext).
fn keep_new(state: &mut State, vault: u32, conversation: &Conversation, then: &[u8]) -> Result<Vec<u8>> {
    let bytes = conversation.to_secret_bytes();
    let sealed = seal(state.vault(vault)?, KIND_CONVERSATION, &bytes)?;
    let handle = state.keep(vault, Item::Conversation(bytes))?;
    Ok(parts(&[&handle_bytes(handle), &sealed, then]))
}

/// Starts a conversation (`conversation_start`): its handle, its state sealed, then the first packet.
pub fn vault_conversation_start(account: &[u8], bundle: &[u8], plaintext: &[u8]) -> Result<Vec<u8>> {
    let mut state = state();
    let (vault, account) = state.account(handle_of(account)?)?;
    let bundle = PrekeyBundle::from_bytes(bundle).map_err(fail)?;
    let (conversation, packet) = conversation::start(&account, &bundle, plaintext).map_err(fail)?;
    keep_new(&mut state, vault, &conversation, &packet)
}

/// Opens a first packet (`conversation_accept`): the handle of the conversation it starts, its
/// state sealed, then the plaintext.
pub fn vault_conversation_accept(account: &[u8], packet: &[u8]) -> Result<Vec<u8>> {
    let mut state = state();
    // The account has no one-time prekeys, so accepting leaves it unchanged (as lib.rs).
    let (vault, mut account) = state.account(handle_of(account)?)?;
    let (conversation, plaintext) = conversation::accept(&mut account, packet).map_err(fail)?;
    keep_new(&mut state, vault, &conversation, &plaintext)
}

/// Opens a first packet as `conversation_accept_any` does, with the account's newer prekeys as
/// the vault sealed them (`prekeys`, parts of what `vault_account_prekeys` gave): the handle of
/// the conversation it starts, its state sealed, then the plaintext.
pub fn vault_conversation_accept_any(account: &[u8], prekeys: &[u8], packet: &[u8]) -> Result<Vec<u8>> {
    let mut state = state();
    let (vault, mut account) = state.account(handle_of(account)?)?;
    let mut found = None;
    for sealed in unparts(prekeys)? {
        let bytes = unseal(state.vault(vault)?, KIND_PREKEYS, sealed)?;
        let mut keys = Prekeys::from_secret_bytes(&bytes).map_err(fail)?;
        if let Ok(opened) = conversation::accept_with(&account, &mut keys, packet) {
            found = Some(opened);
            break;
        }
    }
    let (conversation, plaintext) = match found {
        Some(opened) => opened,
        None => conversation::accept(&mut account, packet).map_err(fail)?,
    };
    keep_new(&mut state, vault, &conversation, &plaintext)
}

/// Seals a message (`conversation_seal`): the conversation's state sealed, then the packet.
pub fn vault_conversation_seal(conversation: &[u8], plaintext: &[u8]) -> Result<Vec<u8>> {
    let handle = handle_of(conversation)?;
    let mut state = state();
    let (_, mut conversation) = state.conversation(handle)?;
    let packet = conversation.seal(plaintext).map_err(fail)?;
    let sealed = state.put_conversation(handle, &conversation)?;
    Ok(parts(&[&sealed, &packet]))
}

/// Opens a following packet (`conversation_open`): the conversation's state sealed, then the
/// plaintext. A packet that does not open leaves the conversation as it was.
pub fn vault_conversation_open(conversation: &[u8], packet: &[u8]) -> Result<Vec<u8>> {
    let handle = handle_of(conversation)?;
    let mut state = state();
    let (_, mut conversation) = state.conversation(handle)?;
    let plaintext = conversation.open(packet).map_err(fail)?;
    let sealed = state.put_conversation(handle, &conversation)?;
    Ok(parts(&[&sealed, &plaintext]))
}

/// Changes the conversation under `handle` with `change` and gives its state sealed.
fn change(handle: &[u8], change: impl FnOnce(&mut Conversation) -> Result<()>) -> Result<Vec<u8>> {
    let handle = handle_of(handle)?;
    let mut state = state();
    let (_, mut conversation) = state.conversation(handle)?;
    change(&mut conversation)?;
    state.put_conversation(handle, &conversation)
}

/// A conversation put back from a backup, made safe to seal in again (`conversation_restored`):
/// its state sealed.
pub fn vault_conversation_restored(conversation: &[u8]) -> Result<Vec<u8>> {
    change(conversation, |c| c.restored().map_err(fail))
}

/// Holds sealing in the chain put back (`conversation_hold`): its state sealed.
pub fn vault_conversation_hold(conversation: &[u8]) -> Result<Vec<u8>> {
    change(conversation, |c| {
        c.hold();
        Ok(())
    })
}

/// Turns the post-quantum ratchet on (`conversation_enable_pq`): its state sealed.
pub fn vault_conversation_enable_pq(conversation: &[u8]) -> Result<Vec<u8>> {
    change(conversation, |c| {
        c.enable_pq();
        Ok(())
    })
}

/// Whether the post-quantum ratchet is on: one byte, 1 or 0 (`conversation_pq`).
pub fn vault_conversation_pq(conversation: &[u8]) -> Result<Vec<u8>> {
    Ok(vec![u8::from(state().conversation(handle_of(conversation)?)?.1.pq().is_some())])
}

/// The other person's identity key (`conversation_peer`).
pub fn vault_conversation_peer(conversation: &[u8]) -> Result<Vec<u8>> {
    Ok(state().conversation(handle_of(conversation)?)?.1.peer().to_vec())
}

// Groups (crates/erevos-group). A member's MLS state is one blob that every group call takes and
// most give back changed, so the vault keeps no handle for it: the app keeps it sealed (kind
// KIND_GROUP), and `vault_group` opens it here, makes the call, and seals what changed again. The
// state as bytes is never handed to the app, but by `vault_group_export`, when the groups move to
// another device of the same account (app/lib/groups.ts moveOut).

/// How a group call gives the state back: first of its parts, alone, or not at all.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
enum Gives {
    First,
    Alone,
    Nothing,
}

/// A copy of a vault's seal key, so a group call does not hold every other vault call meanwhile.
fn vault_copy(vault: &[u8]) -> Result<Vault> {
    let id = handle_of(vault)?;
    let state = state();
    Ok(Vault { key: state.vault(id)?.key.clone() })
}

/// Makes group call `call` (its name in the app, as `groupSeal`) on `state` with `args`: what it
/// gives, and how it gives the state back. A call that takes no state is not one of these.
fn group_call(call: &[u8], state: &[u8], args: &[&[u8]]) -> Result<(Zeroizing<Vec<u8>>, Gives)> {
    // The call's values, `N` of them, or an error.
    fn values<'a, const N: usize>(args: &[&'a [u8]]) -> Result<[&'a [u8]; N]> {
        <[&[u8]; N]>::try_from(args).map_err(|_| format!("that group call takes {N} values"))
    }
    use crate::group as g;
    let (out, gives) = match call {
        b"groupKeyPackage" => (values::<0>(args).and_then(|[]| g::group_key_package(state))?, Gives::First),
        b"groupSetAbout" => (g::group_set_about(state, values::<1>(args)?[0])?, Gives::Alone),
        b"groupCreate" => (values::<0>(args).and_then(|[]| g::group_create(state))?, Gives::First),
        b"groupAdd" => values::<2>(args).and_then(|[id, package]| Ok((g::group_add(state, id, package)?, Gives::First)))?,
        b"groupRemove" => values::<2>(args).and_then(|[id, leaf]| Ok((g::group_remove(state, id, leaf)?, Gives::First)))?,
        b"groupCommitPending" => (g::group_commit_pending(state, values::<1>(args)?[0])?, Gives::First),
        b"groupJoin" => (g::group_join(state, values::<1>(args)?[0])?, Gives::First),
        b"groupSeal" => values::<2>(args).and_then(|[id, text]| Ok((g::group_seal(state, id, text)?, Gives::First)))?,
        b"groupLeave" => (g::group_leave(state, values::<1>(args)?[0])?, Gives::First),
        b"groupForget" => (g::group_forget(state, values::<1>(args)?[0])?, Gives::Alone),
        b"groupMembers" => (g::group_members(state, values::<1>(args)?[0])?, Gives::Nothing),
        b"groupOpen" => (g::group_open(state, values::<1>(args)?[0])?, Gives::First),
        b"groupNewSigner" => (values::<0>(args).and_then(|[]| g::group_new_signer(state))?, Gives::First),
        b"groupKeyPackageAs" => values::<2>(args).and_then(|[key, about]| Ok((g::group_key_package_as(state, key, about)?, Gives::First)))?,
        b"groupCreatePublic" => values::<3>(args).and_then(|[key, about, rules]| Ok((g::group_create_public(state, key, about, rules)?, Gives::First)))?,
        b"groupRules" => (g::group_rules(state, values::<1>(args)?[0])?, Gives::Nothing),
        b"groupCommit" => values::<4>(args).and_then(|[id, packages, removes, rules]| Ok((g::group_commit(state, id, packages, removes, rules)?, Gives::First)))?,
        b"groupRenewal" => values::<2>(args).and_then(|[id, about]| Ok((g::group_renewal(state, id, about)?, Gives::First)))?,
        b"groupRenew" => values::<3>(args).and_then(|[id, leaf, package]| Ok((g::group_renew(state, id, leaf, package)?, Gives::First)))?,
        b"groupSelfUpdate" => (g::group_self_update(state, values::<1>(args)?[0])?, Gives::First),
        b"groupSelfUpdateAs" => values::<2>(args).and_then(|[id, about]| Ok((g::group_self_update_as(state, id, about)?, Gives::First)))?,
        b"groupRejoin" => values::<2>(args).and_then(|[id, welcome]| Ok((g::group_rejoin(state, id, welcome)?, Gives::Alone)))?,
        b"groupKeyPackagePq" => (values::<0>(args).and_then(|[]| g::group_key_package_pq(state))?, Gives::First),
        b"groupCreatePq" => (values::<0>(args).and_then(|[]| g::group_create_pq(state))?, Gives::First),
        b"groupPq" => (g::group_pq(state, values::<1>(args)?[0])?, Gives::Nothing),
        b"groupMove" => values::<2>(args).and_then(|[id, packages]| Ok((g::group_move(state, id, packages)?, Gives::First)))?,
        b"groupJoinMoved" => values::<2>(args).and_then(|[id, welcome]| Ok((g::group_join_moved(state, id, welcome)?, Gives::Alone)))?,
        b"groupJoinAs" => values::<2>(args).and_then(|[id, welcome]| Ok((g::group_join_as(state, id, welcome)?, Gives::First)))?,
        b"groupRenewalPq" => values::<2>(args).and_then(|[id, about]| Ok((g::group_renewal_pq(state, id, about)?, Gives::First)))?,
        b"groupKeyPackageAsPq" => values::<2>(args).and_then(|[key, about]| Ok((g::group_key_package_as_pq(state, key, about)?, Gives::First)))?,
        b"groupCreatePublicPq" => values::<3>(args).and_then(|[key, about, rules]| Ok((g::group_create_public_pq(state, key, about, rules)?, Gives::First)))?,
        b"groupGrow" => values::<2>(args).and_then(|[id, packages]| Ok((g::group_grow(state, id, packages)?, Gives::First)))?,
        b"groupJoinPublicAs" => values::<2>(args).and_then(|[id, welcome]| Ok((g::group_join_public_as(state, id, welcome)?, Gives::First)))?,
        b"groupSettle" => (g::group_settle(state, values::<1>(args)?[0])?, Gives::Alone),
        b"groupIn" => (g::group_in(state, values::<1>(args)?[0])?, Gives::Nothing),
        _ => return Err("that is not a group call the vault makes".to_string()),
    };
    Ok((Zeroizing::new(out), gives))
}

/// A new member's state (`group_new`), saying `about` of itself, sealed in the vault.
pub fn vault_group_new(vault: &[u8], about: &[u8]) -> Result<Vec<u8>> {
    let vault = vault_copy(vault)?;
    let member = Zeroizing::new(crate::group_new(about)?);
    seal(&vault, KIND_GROUP, &member)
}

/// A member's state kept before the vault, sealed in it: the state sealed.
pub fn vault_group_import(vault: &[u8], state: &[u8]) -> Result<Vec<u8>> {
    let vault = vault_copy(vault)?;
    erevos_group::Member::from_bytes(state).map_err(|e| e.to_string())?;
    seal(&vault, KIND_GROUP, state)
}

/// A member's state sealed in the vault, as bytes, for the groups to move to another device of
/// the same account (they go to it sealed for it: app/lib/devices.ts). Nothing else asks for it.
pub fn vault_group_export(vault: &[u8], sealed: &[u8]) -> Result<Vec<u8>> {
    let vault = vault_copy(vault)?;
    let state = unseal(&vault, KIND_GROUP, sealed)?;
    Ok(state.to_vec())
}

/// Group call `call` (its name in the app, as `groupSeal`) on the state `sealed` in the vault,
/// with `args` (the call's other values, as parts): what the call gives, with the state in it
/// sealed again. The state the call gives back is sealed anew; one that does not open leaves
/// nothing changed, as when the app passed the state in.
pub fn vault_group(vault: &[u8], call: &[u8], sealed: &[u8], args: &[u8]) -> Result<Vec<u8>> {
    let vault = vault_copy(vault)?;
    let state = unseal(&vault, KIND_GROUP, sealed)?;
    let args = unparts(args)?;
    let (out, gives) = group_call(call, &state, &args)?;
    match gives {
        Gives::Nothing => Ok(out.to_vec()),
        Gives::Alone => seal(&vault, KIND_GROUP, &out),
        Gives::First => {
            let given = unparts(&out)?;
            let (first, rest) = given.split_first().ok_or_else(|| "the group call gave nothing".to_string())?;
            let sealed = seal(&vault, KIND_GROUP, first)?;
            let mut all: Vec<&[u8]> = vec![&sealed];
            all.extend(rest.iter().copied());
            Ok(parts(&all))
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn split(bytes: &[u8]) -> Vec<Vec<u8>> {
        unparts(bytes).unwrap().into_iter().map(<[u8]>::to_vec).collect()
    }

    fn open_vault(seed: u8) -> Vec<u8> {
        vault_open(&[seed; 32]).unwrap()
    }

    /// Alice and Bob, each with a vault and an account, Bob's bundle, and a conversation started
    /// by Alice and accepted by Bob: (alice vault, bob vault, alice conv handle, bob conv handle).
    fn pair() -> (Vec<u8>, Vec<u8>, Vec<u8>, Vec<u8>) {
        let av = open_vault(1);
        let bv = open_vault(2);
        let a = split(&vault_account_new(&av).unwrap());
        let b = split(&vault_account_new(&bv).unwrap());
        let bundle = vault_account_bundle(&b[0]).unwrap();
        let started = split(&vault_conversation_start(&a[0], &bundle, b"hello").unwrap());
        let accepted = split(&vault_conversation_accept(&b[0], &started[2]).unwrap());
        assert_eq!(accepted[2], b"hello");
        (av, bv, started[0].clone(), accepted[0].clone())
    }

    #[test]
    fn messages_go_both_ways_through_handles() {
        let (av, bv, ac, bc) = pair();
        for i in 0..5u8 {
            let sent = split(&vault_conversation_seal(&bc, &[i; 3]).unwrap());
            let got = split(&vault_conversation_open(&ac, &sent[1]).unwrap());
            assert_eq!(got[1], [i; 3]);
            let sent = split(&vault_conversation_seal(&ac, &[i; 4]).unwrap());
            let got = split(&vault_conversation_open(&bc, &sent[1]).unwrap());
            assert_eq!(got[1], [i; 4]);
        }
        vault_close(&av).unwrap();
        vault_close(&bv).unwrap();
    }

    #[test]
    fn a_sealed_state_loads_again_after_close() {
        let (av, bv, ac, bc) = pair();
        let sent = split(&vault_conversation_seal(&ac, b"one").unwrap());
        let kept = sent[0].clone();
        vault_close(&av).unwrap();
        // The handle went with the vault.
        assert!(vault_conversation_seal(&ac, b"x").is_err());
        // The same storage key opens a new vault that reads what the first sealed.
        let av2 = open_vault(1);
        let ac2 = vault_conversation_load(&av2, &kept).unwrap();
        assert_eq!(split(&vault_conversation_open(&bc, &sent[1]).unwrap())[1], b"one");
        let sent = split(&vault_conversation_seal(&ac2, b"two").unwrap());
        assert_eq!(split(&vault_conversation_open(&bc, &sent[1]).unwrap())[1], b"two");
        vault_close(&av2).unwrap();
        vault_close(&bv).unwrap();
    }

    #[test]
    fn another_key_or_kind_does_not_load() {
        let (av, bv, ac, _) = pair();
        let sealed = split(&vault_conversation_seal(&ac, b"x").unwrap())[0].clone();
        let other = open_vault(9);
        assert!(vault_conversation_load(&other, &sealed).is_err());
        assert!(vault_account_load(&av, &sealed).is_err());
        let mut damaged = sealed.clone();
        let last = damaged.len() - 1;
        damaged[last] ^= 1;
        assert!(vault_conversation_load(&av, &damaged).is_err());
        assert!(vault_conversation_load(&av, &sealed[..20]).is_err());
        for v in [av, bv, other] {
            vault_close(&v).unwrap();
        }
    }

    #[test]
    fn a_bad_packet_leaves_the_conversation_as_it_was() {
        let (av, bv, ac, bc) = pair();
        let sent = split(&vault_conversation_seal(&bc, b"real").unwrap());
        let mut bad = sent[1].clone();
        let last = bad.len() - 1;
        bad[last] ^= 0x55;
        assert!(vault_conversation_open(&ac, &bad).is_err());
        assert_eq!(split(&vault_conversation_open(&ac, &sent[1]).unwrap())[1], b"real");
        // A replay of an opened packet fails and changes nothing either.
        assert!(vault_conversation_open(&ac, &sent[1]).is_err());
        let next = split(&vault_conversation_seal(&bc, b"next").unwrap());
        assert_eq!(split(&vault_conversation_open(&ac, &next[1]).unwrap())[1], b"next");
        vault_close(&av).unwrap();
        vault_close(&bv).unwrap();
    }

    #[test]
    fn old_bytes_come_in_once_and_work_alike() {
        // As the app keeps them before the vault.
        let alice = crate::account_new();
        let bob = crate::account_new();
        let bundle = crate::account_bundle(&bob).unwrap();
        let started = split(&crate::conversation_start(&alice, &bundle, b"hi").unwrap());
        let accepted = split(&crate::conversation_accept(&bob, &started[1]).unwrap());
        let av = open_vault(3);
        let a = split(&vault_account_import(&av, &alice).unwrap());
        assert_eq!(vault_account_identity(&a[0]).unwrap(), crate::account_identity(&alice).unwrap());
        assert_eq!(vault_account_load(&av, &a[1]).map(|h| h.len()), Ok(4));
        let ac = split(&vault_conversation_import(&av, &started[0]).unwrap());
        assert_eq!(vault_conversation_peer(&ac[0]).unwrap(), crate::account_identity(&bob).unwrap());
        // Alice's conversation in the vault and Bob's still as bytes talk to each other.
        let sent = split(&vault_conversation_seal(&ac[0], b"from vault").unwrap());
        assert_eq!(split(&crate::conversation_open(&accepted[0], &sent[1]).unwrap())[1], b"from vault");
        assert!(vault_conversation_import(&av, b"not a conversation").is_err());
        assert!(vault_account_import(&av, &started[0]).is_err());
        vault_close(&av).unwrap();
    }

    #[test]
    fn newer_prekeys_open_first_packets() {
        let av = open_vault(4);
        let bv = open_vault(5);
        let a = split(&vault_account_new(&av).unwrap());
        let b = split(&vault_account_new(&bv).unwrap());
        let fresh = split(&vault_account_prekeys(&b[0]).unwrap());
        let started = split(&vault_conversation_start(&a[0], &fresh[1], b"via fresh").unwrap());
        // Without the newer prekeys it does not open; with them it does.
        assert!(vault_conversation_accept(&b[0], &started[2]).is_err());
        let accepted = split(&vault_conversation_accept_any(&b[0], &parts(&[&fresh[0]]), &started[2]).unwrap());
        assert_eq!(accepted[2], b"via fresh");
        // Old prekeys brought in as bytes are sealed for the vault and work as well.
        let bob_bytes = crate::account_new();
        let old = split(&crate::account_prekeys(&bob_bytes).unwrap());
        let bob = split(&vault_account_import(&bv, &bob_bytes).unwrap());
        let sealed = vault_prekeys_import(&bob[0], &old[0]).unwrap();
        let started = split(&vault_conversation_start(&a[0], &old[1], b"old keys").unwrap());
        let accepted = split(&vault_conversation_accept_any(&bob[0], &parts(&[&sealed]), &started[2]).unwrap());
        assert_eq!(accepted[2], b"old keys");
        // A conversation's sealed state is not prekeys.
        assert!(vault_conversation_accept_any(&bob[0], &parts(&[&accepted[1]]), &started[2]).is_err());
        vault_close(&av).unwrap();
        vault_close(&bv).unwrap();
    }

    #[test]
    fn signatures_match_the_byte_calls() {
        let account = crate::account_new();
        let v = open_vault(6);
        let a = split(&vault_account_import(&v, &account).unwrap());
        let bundle = vault_account_bundle(&a[0]).unwrap();
        let sig = vault_account_sign(&a[0], b"ctx", b"msg").unwrap();
        assert_eq!(crate::bundle_verify(&bundle, b"ctx", b"msg", &sig).unwrap(), crate::account_identity(&account).unwrap());
        let statement = vault_account_pq_key(&a[0]).unwrap();
        let identity = vault_account_identity(&a[0]).unwrap();
        let key = crate::pq_key_of(&identity, &statement).unwrap();
        let pq_sig = vault_account_sign_pq(&a[0], b"ctx", b"msg").unwrap();
        assert_eq!(crate::pq_verify(&key, b"ctx", b"msg", &pq_sig).unwrap(), vec![1]);
        let bind = vault_account_bind(&a[0]).unwrap();
        assert_eq!(crate::bundle_bound(&bundle, &bind).unwrap(), identity);
        vault_close(&v).unwrap();
    }

    #[test]
    fn hold_restore_and_pq_change_the_kept_state() {
        let (av, bv, ac, bc) = pair();
        assert_eq!(vault_conversation_pq(&ac).unwrap(), vec![0]);
        let sealed = vault_conversation_enable_pq(&ac).unwrap();
        assert_eq!(vault_conversation_pq(&ac).unwrap(), vec![1]);
        let reloaded = vault_conversation_load(&av, &sealed).unwrap();
        assert_eq!(vault_conversation_pq(&reloaded).unwrap(), vec![1]);
        vault_conversation_restored(&bc).unwrap();
        let sent = split(&vault_conversation_seal(&bc, b"after restore").unwrap());
        assert_eq!(split(&vault_conversation_open(&ac, &sent[1]).unwrap())[1], b"after restore");
        vault_conversation_hold(&ac).unwrap();
        vault_close(&av).unwrap();
        vault_close(&bv).unwrap();
    }

    #[test]
    fn wrong_handles_and_closed_vaults_fail_without_panic() {
        let v = open_vault(7);
        let a = split(&vault_account_new(&v).unwrap());
        assert!(vault_conversation_seal(&a[0], b"x").is_err(), "an account is not a conversation");
        assert!(vault_account_bundle(&[0, 0, 0, 0]).is_err());
        assert!(vault_account_bundle(&[1, 2, 3]).is_err());
        assert!(vault_open(&[0; 31]).is_err());
        assert!(vault_open_kept(&[0; 4]).is_err());
        vault_forget(&a[0]).unwrap();
        assert!(vault_account_bundle(&a[0]).is_err());
        vault_close(&v).unwrap();
        vault_close(&v).unwrap();
        assert!(vault_account_new(&v).is_err());
        assert!(vault_conversation_load(&v, &[1; 64]).is_err());
    }
    #[test]
    fn a_sealed_state_never_starts_as_one_kept_as_bytes() {
        let account = crate::account_new();
        assert_ne!(account[0], SEALED_VERSION);
        let v = open_vault(10);
        let a = split(&vault_account_import(&v, &account).unwrap());
        assert_eq!(a[1][0], SEALED_VERSION);
        vault_close(&v).unwrap();
    }

    #[test]
    fn a_moved_chat_is_sealed_again_for_where_it_goes() {
        let (av, bv, ac, bc) = pair();
        let hidden = open_vault(11);
        let sealed = split(&vault_conversation_seal(&ac, b"before").unwrap());
        assert_eq!(split(&vault_conversation_open(&bc, &sealed[1]).unwrap())[1], b"before");
        assert!(vault_conversation_load(&hidden, &sealed[0]).is_err());
        let moved = vault_conversation_reseal(&av, &sealed[0], &hidden).unwrap();
        let there = vault_conversation_load(&hidden, &moved).unwrap();
        let sent = split(&vault_conversation_seal(&there, b"after").unwrap());
        assert_eq!(split(&vault_conversation_open(&bc, &sent[1]).unwrap())[1], b"after");
        assert!(vault_conversation_reseal(&hidden, &sealed[0], &av).is_err(), "not sealed for that vault");
        for v in [av, bv, hidden] {
            vault_close(&v).unwrap();
        }
    }

    #[test]
    fn the_packet_key_is_the_one_the_app_made_from_the_bytes() {
        let account = crate::account_new();
        let v = open_vault(12);
        let a = split(&vault_account_import(&v, &account).unwrap());
        let mut mac = <Hmac<Sha256> as Mac>::new_from_slice(&account).unwrap();
        mac.update(b"erevos packet key v1 ab12");
        assert_eq!(vault_account_packet_key(&a[0], b"ab12").unwrap(), mac.finalize().into_bytes().to_vec());
        // Loaded again from its sealed state: the same bytes, the same key.
        let again = vault_account_load(&v, &a[1]).unwrap();
        assert_eq!(vault_account_packet_key(&again, b"ab12").unwrap(), vault_account_packet_key(&a[0], b"ab12").unwrap());
        assert_ne!(vault_account_packet_key(&a[0], b"endpoint").unwrap(), vault_account_packet_key(&a[0], b"ab12").unwrap());
        vault_close(&v).unwrap();
    }

    #[test]
    fn garbage_answers_without_a_panic() {
        let (av, bv, ac, _) = pair();
        let sealed = split(&vault_conversation_seal(&ac, b"x").unwrap())[0].clone();
        let mut seed = 0x9E37_79B9_7F4A_7C15u64;
        let mut next = move || {
            seed ^= seed >> 12;
            seed ^= seed << 25;
            seed ^= seed >> 27;
            seed.wrapping_mul(0x2545_F491_4F6C_DD1D) as u8
        };
        for round in 0..300 {
            let mut bytes: Vec<u8> = if round % 2 == 0 { sealed.clone() } else { (0..(round % 90)).map(|_| next()).collect() };
            if !bytes.is_empty() {
                let i = next() as usize % bytes.len();
                bytes[i] ^= next() | 1;
            }
            assert!(std::panic::catch_unwind(|| {
                let _ = vault_conversation_load(&av, &bytes);
                let _ = vault_account_load(&av, &bytes);
                let _ = vault_conversation_open(&ac, &bytes);
                let _ = vault_conversation_import(&av, &bytes);
                let _ = vault_account_import(&av, &bytes);
                let _ = vault_conversation_accept_any(&ac, &bytes, &bytes);
            })
            .is_ok());
        }
        vault_close(&av).unwrap();
        vault_close(&bv).unwrap();
    }

    fn group_parts(out: &[u8]) -> Vec<Vec<u8>> {
        split(out)
    }

    fn gcall(vault: &[u8], call: &str, state: &[u8], args: &[&[u8]]) -> Vec<Vec<u8>> {
        group_parts(&vault_group(vault, call.as_bytes(), state, &parts(args)).unwrap())
    }

    #[test]
    fn groups_go_through_the_vault_as_they_went_as_bytes() {
        let av = open_vault(21);
        let bv = open_vault(22);
        let a = vault_group_new(&av, b"alice").unwrap();
        let b = vault_group_new(&bv, b"bob").unwrap();
        assert_eq!(a[0], SEALED_VERSION);
        let made = gcall(&av, "groupCreate", &a, &[]);
        let (a, id) = (made[0].clone(), made[1].clone());
        let packaged = gcall(&bv, "groupKeyPackage", &b, &[]);
        let (b, package) = (packaged[0].clone(), packaged[1].clone());
        let added = gcall(&av, "groupAdd", &a, &[&id, &package]);
        let (a, welcome) = (added[0].clone(), added[2].clone());
        let joined = gcall(&bv, "groupJoin", &b, &[&welcome]);
        let mut b = joined[0].clone();
        assert_eq!(joined[1], id);
        let mut a = a;
        for i in 0..4u8 {
            let sealed = gcall(&av, "groupSeal", &a, &[&id, &[i; 5]]);
            a = sealed[0].clone();
            assert_eq!(a[0], SEALED_VERSION);
            let opened = gcall(&bv, "groupOpen", &b, &[&sealed[1]]);
            b = opened[0].clone();
            assert_eq!(opened[1], [1u8]);
            assert_eq!(opened[5], [i; 5]);
        }
        // A call that gives no state gives what it gives, as it did.
        let members = vault_group(&bv, b"groupMembers", &b, &parts(&[&id])).unwrap();
        assert!(String::from_utf8(members).unwrap().contains("alice"));
        // A call that gives only the state gives it sealed.
        let forgot = vault_group(&bv, b"groupForget", &b, &parts(&[&id])).unwrap();
        assert_eq!(forgot[0], SEALED_VERSION);
        // Out as bytes and in again: the same member, the group there.
        let bytes = vault_group_export(&av, &a).unwrap();
        assert_ne!(bytes[0], SEALED_VERSION);
        let back = vault_group_import(&av, &bytes).unwrap();
        assert!(vault_group(&av, b"groupMembers", &back, &parts(&[&id])).is_ok());
        vault_close(&av).unwrap();
        vault_close(&bv).unwrap();
    }

    #[test]
    fn a_group_state_opens_only_in_its_vault_and_as_a_group() {
        let av = open_vault(23);
        let other = open_vault(24);
        let a = vault_group_new(&av, b"alice").unwrap();
        assert!(vault_group(&other, b"groupCreate", &a, &[]).is_err());
        assert!(vault_group_export(&other, &a).is_err());
        // A conversation's sealed state is not a group's.
        let account = split(&vault_account_new(&av).unwrap());
        assert!(vault_group(&av, b"groupCreate", &account[1], &[]).is_err());
        // A call the vault does not make, or with the wrong number of values.
        assert!(vault_group(&av, b"groupOf", &a, &parts(&[b"x"])).is_err());
        assert!(vault_group(&av, b"groupSeal", &a, &parts(&[b"x"])).is_err());
        assert!(vault_group(&av, b"groupCreate", &a, &parts(&[b"x"])).is_err());
        // Not a member's state: not taken in.
        assert!(vault_group_import(&av, b"not a state").is_err());
        vault_close(&av).unwrap();
        assert!(vault_group(&av, b"groupCreate", &a, &[]).is_err());
        assert!(vault_group_new(&av, b"alice").is_err());
        vault_close(&other).unwrap();
    }

    #[test]
    fn group_garbage_answers_without_a_panic() {
        let av = open_vault(25);
        let a = vault_group_new(&av, b"alice").unwrap();
        let mut seed = 0x2545_F491_4F6C_DD1Du64;
        let mut next = move || {
            seed ^= seed >> 12;
            seed ^= seed << 25;
            seed ^= seed >> 27;
            seed.wrapping_mul(0x9E37_79B9_7F4A_7C15) as u8
        };
        let calls = ["groupSeal", "groupOpen", "groupCommit", "groupRenew", "groupJoin", "groupMembers", "groupIn"];
        for round in 0..200 {
            let mut bytes: Vec<u8> = if round % 2 == 0 { a.clone() } else { (0..(round % 90)).map(|_| next()).collect() };
            if !bytes.is_empty() {
                let i = next() as usize % bytes.len();
                bytes[i] ^= next() | 1;
            }
            let args: Vec<u8> = (0..(round % 40)).map(|_| next()).collect();
            let call = calls[round % calls.len()];
            assert!(std::panic::catch_unwind(|| {
                let _ = vault_group(&av, call.as_bytes(), &bytes, &args);
                let _ = vault_group(&av, call.as_bytes(), &a, &args);
                let _ = vault_group_import(&av, &bytes);
                let _ = vault_group_export(&av, &bytes);
            })
            .is_ok());
        }
        vault_close(&av).unwrap();
    }
}
