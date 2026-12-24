// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! Group chats: MLS (RFC 9420) through OpenMLS. Like the rest of the core, nothing is kept here
//! between calls: a member's state (its signing key and every group it is in) goes out as bytes
//! after each call, the app keeps them sealed, and passes them in again.
//!
//! How Erevos uses MLS:
//! - Whoever makes a group is its admin, leaf 0, and the only one who commits: adds, removes,
//!   and the removals members ask for when they leave. Members refuse a commit from anyone else,
//!   so commits never race, and no server has to order them.
//! - Every message, commits included, goes as an MLS PrivateMessage, so whoever carries it learns
//!   neither the text nor who is in the group.
//! - Each member's credential is what the app says about it (where to send to it), signed by its
//!   own key in its key package.
//! - A message from a later epoch than this member's (its commit has not come yet) is told apart,
//!   so the app keeps it and tries it again once the commit comes.
//!
//! Public groups (docs/public-groups.md), which anyone with the group's link can ask to join, are
//! the same but for three things:
//! - Their group context has a `RULES` extension: the leaf of the group's keeper, the one member
//!   whose commits count there (its owner, not always leaf 0), then what the app says of the
//!   group (its admins, bans and link). Every member has the same rules in an epoch, as MLS binds
//!   the group context to the epoch's keys; only the keeper changes them, by a commit.
//! - Each member signs in a public group with a key made for that group alone, so the groups it
//!   is in cannot be told apart by its key, and what it says of itself there is its own to choose.
//! - The keeper commits adds, removals and new rules together (`commit`).
//!
//! Keys that change (post-compromise security): the keeper gives its own leaf new keys with a
//! commit of its own (`self_update`). A member, whose proposals only the keeper could commit, and
//! which a member from before would not take, is put in again instead: it gives the keeper a key
//! package signed with the key it signs with there (`renewal`), the keeper commits its leaf out and
//! the key package in (`renew`), and the member takes the group back from the welcome
//! (`rejoin`). Members from before see a member go and come back in one commit, as the same one.
//!
//! Post-quantum groups (#228): a group made from now on is of the X-Wing ciphersuite (ML-KEM-768
//! with X25519, draft-ietf-mls-pq-ciphersuites), so its secrets go to keys a quantum computer
//! cannot open later; signatures are Ed25519 in both, with the same key. A group made before
//! stays of the classic one until it moves: once every member gave the admin a post-quantum key
//! package (`key_package_pq`), the admin makes a post-quantum group with them all in it
//! (`move_to`), and each member takes it from the welcome (`join_moved`). The app knows the
//! group by the id it first had: the state keeps which group it is in now. The group it was stays
//! for a while to open what members wrote in it before they moved (`settle` forgets it). A public
//! group stays classic: whoever asks to join it may have an Erevos from before.
//!
//! Not audited.

use std::collections::HashMap;

use openmls::prelude::tls_codec::{Deserialize as _, Serialize as _};
use openmls::prelude::*;
use openmls_basic_credential::SignatureKeyPair;
use openmls_memory_storage::MemoryStorage;
use openmls_rust_crypto::RustCrypto;
use openmls_traits::storage::StorageProvider as _;
use openmls_traits::OpenMlsProvider;

// The ciphersuite of groups made before the post-quantum one, and of public groups: X25519,
// AES-128-GCM, SHA-256, Ed25519.
const CLASSIC: Ciphersuite = Ciphersuite::MLS_128_DHKEMX25519_AES128GCM_SHA256_Ed25519;
// The post-quantum one (#228): X-Wing (ML-KEM-768 with X25519) for every key a group's secrets go
// to, with the same AES-128-GCM, SHA-256 and Ed25519 as the classic one.
const PQ: Ciphersuite = Ciphersuite::MLS_128_MLKEM768X25519_AES128GCM_SHA256_Ed25519;
// Members sign with Ed25519 in both, with the same key.
const SIGNATURE: SignatureScheme = SignatureScheme::ED25519;
// The ciphersuites a classic leaf says it can do: those it said before the post-quantum ones
// came, so a classic key package or group is as an Erevos from before makes and takes it.
const CLASSIC_SUITES: [Ciphersuite; 3] = [
    Ciphersuite::MLS_128_DHKEMX25519_AES128GCM_SHA256_Ed25519,
    Ciphersuite::MLS_128_DHKEMP256_AES128GCM_SHA256_P256,
    Ciphersuite::MLS_128_DHKEMX25519_CHACHA20POLY1305_SHA256_Ed25519,
];
const STATE_VERSION: u8 = 1;
// Epochs back whose messages still open: messages from another member sent just before a commit
// came here.
const PAST_EPOCHS: usize = 5;
/// The admin's leaf: the one who made the group, and the only one whose commits count.
pub const ADMIN: u32 = 0;
/// The group context extension of a public group: its keeper's leaf (4 bytes, big-endian), then
/// the app's rules. In the range RFC 9420 leaves for private use.
pub const RULES: u16 = 0xf001;
// Where the state keeps, beside OpenMLS's own values, the key package a member gave for its
// renewal in a group (`renewal`), by its reference: the group's id comes after it.
const RENEWING: &[u8] = b"erevos/renewing/";
// And the post-quantum key package a member left in the classic group a group moved from gave, to
// be put in the post-quantum one with (`renewal_moved`).
const RENEWING_MOVED: &[u8] = b"erevos/renewing-pq/";
// Where the state keeps the group a group moved to, by the id the app knows it by (the id it
// first had: `MOVED`), and that id by the group's id now (`MOVED_FROM`).
const MOVED: &[u8] = b"erevos/moved/";
const MOVED_FROM: &[u8] = b"erevos/moved-from/";
// The MLS id of the group a group was before its last move, when that is not the app's own id for it:
// it had moved before.
const MOVED_LAST: &[u8] = b"erevos/moved-last/";

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("the group state is damaged")]
    State,
    #[error("no such group here")]
    NoGroup,
    #[error("only the group's admin can do that")]
    NotAdmin,
    #[error("the group's keeper cannot take itself out")]
    OwnLeaf,
    #[error("the group's next keeper must be a member who stays in it")]
    NoKeeper,
    #[error("not a group message")]
    Malformed,
    #[error("no member there signs with that key package's key")]
    NotTheMember,
    #[error("not the welcome of a renewal asked here")]
    NotRenewing,
    #[error("the group cannot move now")]
    NotMoving,
    #[error("group: {0}")]
    Mls(String),
}

pub type Result<T> = std::result::Result<T, Error>;

fn mls<E: std::fmt::Debug>(e: E) -> Error {
    Error::Mls(format!("{e:?}"))
}

struct Provider {
    crypto: RustCrypto,
    storage: MemoryStorage,
}

impl OpenMlsProvider for Provider {
    type CryptoProvider = RustCrypto;
    type RandProvider = RustCrypto;
    type StorageProvider = MemoryStorage;

    fn storage(&self) -> &MemoryStorage {
        &self.storage
    }

    fn crypto(&self) -> &RustCrypto {
        &self.crypto
    }

    fn rand(&self) -> &RustCrypto {
        &self.crypto
    }
}

/// One member's MLS state on this phone: its signing key, what it says about itself, and the
/// groups it is in.
pub struct Member {
    provider: Provider,
    signer: SignatureKeyPair,
    about: Vec<u8>,
}

/// What a group message was, once opened.
#[derive(Debug, PartialEq, Eq)]
pub enum Opened {
    /// A message from `sender` (its leaf), saying `about` of itself.
    Message { group: Vec<u8>, sender: u32, about: Vec<u8>, text: Vec<u8> },
    /// The admin changed who is in the group; this member is still in it.
    Changed { group: Vec<u8> },
    /// The admin took this member out: the group is gone from here.
    Removed { group: Vec<u8> },
    /// A member asks to leave. Only the admin acts on it (`commit_pending`).
    Leaving { group: Vec<u8>, sender: u32 },
    /// From an epoch this member has not reached: to try again after the next commit.
    Later { group: Vec<u8> },
    /// The keeper put this member in anew, with the key package it gave (`renewal`): the group
    /// stays here as it was until the welcome comes (`rejoin`).
    Renewing { group: Vec<u8> },
    /// From before this member joined, or too old, or its own: nothing to show.
    Nothing,
}

/// A group member as the app shows it: its leaf, what it says about itself, and the key it signs with.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Seat {
    pub leaf: u32,
    pub about: Vec<u8>,
    pub key: Vec<u8>,
}

/// A group's rules as its group context has them, in its epoch now. A group made by an admin has
/// none: its keeper is `ADMIN` and its rules are empty.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Rules {
    pub epoch: u64,
    pub keeper: u32,
    pub rules: Vec<u8>,
}

fn create_config(suite: Ciphersuite) -> MlsGroupCreateConfig {
    MlsGroupCreateConfig::builder()
        .ciphersuite(suite)
        .capabilities(capabilities(suite))
        .wire_format_policy(PURE_CIPHERTEXT_WIRE_FORMAT_POLICY)
        .max_past_epochs(PAST_EPOCHS)
        .use_ratchet_tree_extension(true)
        .build()
}

fn join_config() -> MlsGroupJoinConfig {
    MlsGroupJoinConfig::builder()
        .wire_format_policy(PURE_CIPHERTEXT_WIRE_FORMAT_POLICY)
        .max_past_epochs(PAST_EPOCHS)
        .use_ratchet_tree_extension(true)
        .build()
}

// What a leaf of a private group says it can do: a post-quantum one both ciphersuites.
fn capabilities(suite: Ciphersuite) -> Capabilities {
    if suite == PQ {
        Capabilities::new(None, Some(&[PQ, CLASSIC]), None, None, None)
    } else {
        Capabilities::new(None, Some(&CLASSIC_SUITES), None, None, None)
    }
}

// What a public group's members can do beyond a private group's: hold its rules.
fn public_capabilities(suite: Ciphersuite) -> Capabilities {
    let suites: &[Ciphersuite] = if suite == PQ { &[PQ, CLASSIC] } else { &[CLASSIC] };
    Capabilities::new(None, Some(suites), Some(&[ExtensionType::Unknown(RULES)]), None, None)
}

// The other of the two kinds of group: what a group of `suite` moves to.
fn other(suite: Ciphersuite) -> Ciphersuite {
    if suite == PQ { CLASSIC } else { PQ }
}

// A new public group's context: its rules, which every member's leaf must be able to hold.
fn public_extensions(rules: &[u8]) -> Result<Extensions<GroupContext>> {
    let required = Extension::RequiredCapabilities(RequiredCapabilitiesExtension::new(&[ExtensionType::Unknown(RULES)], &[], &[]));
    Extensions::from_vec(vec![required, rules_extension(ADMIN, rules)]).map_err(mls)
}

fn rules_extension(keeper: u32, rules: &[u8]) -> Extension {
    Extension::Unknown(RULES, UnknownExtension([&keeper.to_be_bytes(), rules].concat()))
}

// What this member's leaf says it can do in a group like `group`, of `suite`.
fn capabilities_in(group: &MlsGroup, suite: Ciphersuite) -> Capabilities {
    if rules_in(group.extensions()).is_some() { public_capabilities(suite) } else { capabilities(suite) }
}

// A public group's keeper and rules, from its group context; None for a private group.
fn rules_in(extensions: &Extensions<GroupContext>) -> Option<(u32, Vec<u8>)> {
    let bytes = &extensions.unknown(RULES)?.0;
    let keeper = u32::from_be_bytes(bytes.get(..4)?.try_into().ok()?);
    Some((keeper, bytes[4..].to_vec()))
}

// The leaf whose commits count in a group: its keeper's in a public group, the admin's otherwise.
fn keeper_of(group: &MlsGroup) -> u32 {
    rules_in(group.extensions()).map_or(ADMIN, |(keeper, _)| keeper)
}

// The leaves of the members who asked to leave, which the keeper's next commit takes out.
fn leaving(group: &MlsGroup) -> Vec<u32> {
    group
        .pending_proposals()
        .filter_map(|p| match p.proposal() {
            Proposal::Remove(remove) => Some(remove.removed().u32()),
            _ => None,
        })
        .collect()
}

// The key this member signs with in a group.
fn own_key(group: &MlsGroup) -> Option<Vec<u8>> {
    group.own_leaf_node().map(|leaf| leaf.signature_key().as_slice().to_vec())
}

fn credential_with(about: &[u8], signer: &SignatureKeyPair) -> CredentialWithKey {
    CredentialWithKey { credential: BasicCredential::new(about.to_vec()).into(), signature_key: signer.to_public_vec().into() }
}

fn about_of(credential: &Credential) -> Vec<u8> {
    BasicCredential::try_from(credential.clone())
        .map(|c| c.identity().to_vec())
        .unwrap_or_default()
}

fn put(out: &mut Vec<u8>, bytes: &[u8]) {
    out.extend_from_slice(&(bytes.len() as u32).to_be_bytes());
    out.extend_from_slice(bytes);
}

fn take<'a>(rest: &mut &'a [u8]) -> Result<&'a [u8]> {
    if rest.len() < 4 {
        return Err(Error::State);
    }
    let len = u32::from_be_bytes(rest[..4].try_into().unwrap()) as usize;
    // Not 4 + len: on 32 bits (wasm) a damaged length would wrap past it.
    if rest.len() - 4 < len {
        return Err(Error::State);
    }
    let bytes = &rest[4..4 + len];
    *rest = &rest[4 + len..];
    Ok(bytes)
}

impl Member {
    /// A new member, saying `about` of itself to every group it joins.
    pub fn new(about: &[u8]) -> Result<Self> {
        let provider = Provider { crypto: RustCrypto::default(), storage: MemoryStorage::default() };
        let signer = SignatureKeyPair::new(SIGNATURE).map_err(mls)?;
        signer.store(provider.storage()).map_err(mls)?;
        Ok(Self { provider, signer, about: about.to_vec() })
    }

    /// The state as bytes, for the app to keep sealed.
    pub fn to_bytes(&self) -> Vec<u8> {
        let mut out = vec![STATE_VERSION];
        put(&mut out, self.signer.public());
        put(&mut out, &self.about);
        let values = self.provider.storage.values.read().unwrap();
        let mut keys: Vec<&Vec<u8>> = values.keys().collect();
        keys.sort();
        out.extend_from_slice(&(keys.len() as u32).to_be_bytes());
        for key in keys {
            put(&mut out, key);
            put(&mut out, &values[key]);
        }
        out
    }

    pub fn from_bytes(bytes: &[u8]) -> Result<Self> {
        let (&version, mut rest) = bytes.split_first().ok_or(Error::State)?;
        if version != STATE_VERSION {
            return Err(Error::State);
        }
        let public = take(&mut rest)?.to_vec();
        let about = take(&mut rest)?.to_vec();
        if rest.len() < 4 {
            return Err(Error::State);
        }
        let count = u32::from_be_bytes(rest[..4].try_into().unwrap()) as usize;
        rest = &rest[4..];
        let mut values = HashMap::with_capacity(count.min(4096));
        for _ in 0..count {
            let key = take(&mut rest)?.to_vec();
            let value = take(&mut rest)?.to_vec();
            values.insert(key, value);
        }
        if !rest.is_empty() {
            return Err(Error::State);
        }
        let provider = Provider { crypto: RustCrypto::default(), storage: MemoryStorage { values: values.into() } };
        let signer = SignatureKeyPair::read(provider.storage(), &public, SIGNATURE).ok_or(Error::State)?;
        Ok(Self { provider, signer, about })
    }

    /// What this member says about itself.
    pub fn about(&self) -> &[u8] {
        &self.about
    }

    /// Changes what this member says about itself in the groups it joins from now on.
    pub fn set_about(&mut self, about: &[u8]) {
        self.about = about.to_vec();
    }

    fn credential(&self) -> CredentialWithKey {
        credential_with(&self.about, &self.signer)
    }

    // The group the app knows by `id`, as it is now: the one it moved to, if it moved.
    fn group(&self, id: &[u8]) -> Result<MlsGroup> {
        self.load(&self.now_of(id))
    }

    // The group of that MLS id itself.
    fn load(&self, mls_id: &[u8]) -> Result<MlsGroup> {
        MlsGroup::load(self.provider.storage(), &GroupId::from_slice(mls_id)).map_err(mls)?.ok_or(Error::NoGroup)
    }

    // The MLS id of the group the app knows by `id` now: the one it moved to, or its own.
    fn now_of(&self, id: &[u8]) -> Vec<u8> {
        let values = self.provider.storage.values.read().unwrap();
        values.get(&[MOVED, id].concat()).cloned().unwrap_or_else(|| id.to_vec())
    }

    // The id the app knows a group by, from its MLS id: the one it first had, if it moved.
    fn app_id(&self, mls_id: &[u8]) -> Vec<u8> {
        let values = self.provider.storage.values.read().unwrap();
        values.get(&[MOVED_FROM, mls_id].concat()).cloned().unwrap_or_else(|| mls_id.to_vec())
    }

    // The group the app knows by `id` is the one of MLS id `to` from now on, moved from the one it is
    // now; with none, it never moved.
    fn set_moved(&self, id: &[u8], to: Option<&[u8]>) {
        let last = self.now_of(id);
        let mut values = self.provider.storage.values.write().unwrap();
        values.remove(&[MOVED_LAST, id].concat());
        let Some(to) = to else {
            values.remove(&[MOVED, id].concat());
            values.retain(|key, value| !(key.starts_with(MOVED_FROM) && value.as_slice() == id));
            return;
        };
        if last != id {
            values.insert([MOVED_LAST, id].concat(), last);
        }
        values.insert([MOVED, id].concat(), to.to_vec());
        values.insert([MOVED_FROM, to].concat(), id.to_vec());
    }

    // The MLS id of the group a moved group was before its last move.
    fn last_of(&self, id: &[u8]) -> Vec<u8> {
        let values = self.provider.storage.values.read().unwrap();
        values.get(&[MOVED_LAST, id].concat()).cloned().unwrap_or_else(|| id.to_vec())
    }

    // A key made for one public group, kept in the state.
    fn signer_kept(&self, public: &[u8]) -> Result<SignatureKeyPair> {
        SignatureKeyPair::read(self.provider.storage(), public, SIGNATURE).ok_or(Error::State)
    }

    // The key this member signs with in a group when it is not its own one: the one made for it.
    fn group_signer(&self, group: &MlsGroup) -> Result<Option<SignatureKeyPair>> {
        let key = own_key(group).ok_or(Error::State)?;
        if key == self.signer.public() {
            return Ok(None);
        }
        self.signer_kept(&key).map(Some)
    }

    // The key package this member gave for its renewal in a group, if it waits for the welcome.
    fn renewing(&self, id: &[u8]) -> Option<KeyPackageRef> {
        self.renewing_in(RENEWING, id)
    }

    // The key packages this member gave to be put in a group anew with: its renewal's, and the
    // post-quantum one it gave from the classic group the group moved from (`renewal_moved`), which
    // the keeper may use after this member took the moving welcome itself.
    fn asked(&self, id: &[u8]) -> Vec<KeyPackageRef> {
        [self.renewing(id), self.renewing_in(RENEWING_MOVED, id)].into_iter().flatten().collect()
    }

    fn renewing_in(&self, kind: &[u8], id: &[u8]) -> Option<KeyPackageRef> {
        let values = self.provider.storage.values.read().unwrap();
        values.get(&[kind, id].concat()).and_then(|r| KeyPackageRef::tls_deserialize_exact(r).ok())
    }

    // Keeps `asked` as the key package of this member's renewal in a group, or none; the one
    // before goes, with its secrets.
    fn set_renewing(&self, id: &[u8], asked: Option<&KeyPackageRef>) -> Result<()> {
        self.set_renewing_in(RENEWING, id, asked)
    }

    fn set_renewing_in(&self, kind: &[u8], id: &[u8], asked: Option<&KeyPackageRef>) -> Result<()> {
        if let Some(before) = self.renewing_in(kind, id) {
            self.provider.storage().delete_key_package(&before).map_err(mls)?;
        }
        let asked = asked.map(|r| r.tls_serialize_detached()).transpose().map_err(mls)?;
        let mut values = self.provider.storage.values.write().unwrap();
        let key = [kind, id].concat();
        match asked {
            Some(asked) => values.insert(key, asked),
            None => values.remove(&key),
        };
        Ok(())
    }

    /// A new key to sign with in one public group. Returns its public half, which the app says of
    /// itself there (`key_package_as`, `create_public`).
    pub fn new_signer(&mut self) -> Result<Vec<u8>> {
        let signer = SignatureKeyPair::new(SIGNATURE).map_err(mls)?;
        signer.store(self.provider.storage()).map_err(mls)?;
        Ok(signer.to_public_vec())
    }

    /// A key package to ask to join a public group with, classic or post-quantum (`pq`) as the
    /// group is, or for the keeper to move that group with: signed with the key made for it
    /// (`new_signer`), saying `about`. Each is used once.
    pub fn key_package_as(&self, public: &[u8], about: &[u8], pq: bool) -> Result<Vec<u8>> {
        let signer = self.signer_kept(public)?;
        let suite = if pq { PQ } else { CLASSIC };
        let bundle = KeyPackage::builder()
            .leaf_node_capabilities(public_capabilities(suite))
            .build(suite, &self.provider, &signer, credential_with(about, &signer))
            .map_err(mls)?;
        bundle.key_package().tls_serialize_detached().map_err(mls)
    }

    /// Makes a public group, post-quantum with `pq`, with this member as its keeper, at leaf 0,
    /// signing with the key made for it, saying `about`, and with the app's first `rules`. Returns
    /// its id.
    pub fn create_public(&mut self, public: &[u8], about: &[u8], rules: &[u8], pq: bool) -> Result<Vec<u8>> {
        let signer = self.signer_kept(public)?;
        let group = self.new_public(&signer, about, rules, if pq { PQ } else { CLASSIC })?;
        Ok(group.group_id().as_slice().to_vec())
    }

    fn new_public(&self, signer: &SignatureKeyPair, about: &[u8], rules: &[u8], suite: Ciphersuite) -> Result<MlsGroup> {
        MlsGroup::builder()
            .ciphersuite(suite)
            .with_wire_format_policy(PURE_CIPHERTEXT_WIRE_FORMAT_POLICY)
            .max_past_epochs(PAST_EPOCHS)
            .use_ratchet_tree_extension(true)
            .with_capabilities(public_capabilities(suite))
            .with_group_context_extensions(public_extensions(rules)?)
            .build(&self.provider, signer, credential_with(about, signer))
            .map_err(mls)
    }

    /// The group's rules in its epoch now.
    pub fn rules(&self, id: &[u8]) -> Result<Rules> {
        let group = self.group(id)?;
        let (keeper, rules) = rules_in(group.extensions()).unwrap_or((ADMIN, Vec::new()));
        Ok(Rules { epoch: group.epoch().as_u64(), keeper, rules })
    }

    /// One commit by the keeper of a public group: adds members by their key packages, takes
    /// members out by their leaves, and with `rules` gives the group a keeper (by leaf) and rules.
    /// Members who asked to leave go with it. Returns the commit, then the welcome for the new
    /// members, empty when there are none. The keeper never takes itself out: it hands over first.
    pub fn commit(&mut self, id: &[u8], key_packages: &[&[u8]], removes: &[u32], rules: Option<(u32, &[u8])>) -> Result<(Vec<u8>, Vec<u8>)> {
        let mut group = self.keeper_group(id)?;
        let own = group.own_leaf_index().u32();
        let leaving = leaving(&group);
        if removes.contains(&own) || leaving.contains(&own) {
            return Err(Error::OwnLeaf);
        }
        // A leaf left empty is filled by whoever is added next, so the keeper is one who stays.
        if let Some((keeper, _)) = rules {
            if removes.contains(&keeper) || leaving.contains(&keeper) || !group.members().any(|m| m.index.u32() == keeper) {
                return Err(Error::NoKeeper);
            }
        }
        let packages = key_packages.iter().map(|bytes| self.checked_package(bytes)).collect::<Result<Vec<_>>>()?;
        let extensions = match rules {
            Some((keeper, rules)) => {
                let mut extensions = group.extensions().clone();
                extensions.add_or_replace(rules_extension(keeper, rules)).map_err(mls)?;
                Some(extensions)
            }
            None => None,
        };
        let signer = self.group_signer(&group)?;
        let signer = signer.as_ref().unwrap_or(&self.signer);
        let mut builder = group
            .commit_builder()
            .propose_adds(packages)
            .propose_removals(removes.iter().map(|&leaf| LeafNodeIndex::new(leaf)));
        if let Some(extensions) = extensions {
            builder = builder.propose_group_context_extensions(extensions).map_err(mls)?;
        }
        let bundle = builder
            .load_psks(self.provider.storage())
            .map_err(mls)?
            .build(self.provider.rand(), self.provider.crypto(), signer, |_| true)
            .map_err(mls)?
            .stage_commit(&self.provider)
            .map_err(mls)?;
        let (commit, welcome, _) = bundle.into_messages();
        group.merge_pending_commit(&self.provider).map_err(mls)?;
        let welcome = welcome.map(|w| w.to_bytes()).transpose().map_err(mls)?.unwrap_or_default();
        Ok((commit.to_bytes().map_err(mls)?, welcome))
    }

    fn checked_package(&self, bytes: &[u8]) -> Result<KeyPackage> {
        KeyPackageIn::tls_deserialize_exact(bytes)
            .map_err(mls)?
            .validate(self.provider.crypto(), ProtocolVersion::Mls10)
            .map_err(mls)
    }

    /// What a key package says about its member, then the key it signs with, once its signatures
    /// hold: for the keeper to look at before letting it in.
    pub fn package_about(bytes: &[u8]) -> Result<(Vec<u8>, Vec<u8>)> {
        let package = KeyPackageIn::tls_deserialize_exact(bytes)
            .map_err(|_| Error::Malformed)?
            .validate(&RustCrypto::default(), ProtocolVersion::Mls10)
            .map_err(mls)?;
        let leaf = package.leaf_node();
        Ok((about_of(leaf.credential()), leaf.signature_key().as_slice().to_vec()))
    }

    /// The epoch a group message was sent in, without opening it.
    pub fn epoch_of(message: &[u8]) -> Result<u64> {
        let message = MlsMessageIn::tls_deserialize_exact(message).map_err(|_| Error::Malformed)?;
        let protocol = message.try_into_protocol_message().map_err(|_| Error::Malformed)?;
        Ok(protocol.epoch().as_u64())
    }

    /// A key package, for an admin to add this member with to a classic group: one made before
    /// the post-quantum ones, or by an admin with an Erevos from before. Each is used once.
    pub fn key_package(&self) -> Result<Vec<u8>> {
        self.key_package_of(CLASSIC)
    }

    /// A post-quantum key package, for an admin to add this member with to a post-quantum group,
    /// or to move a classic group it is in (`move_to`). Each is used once.
    pub fn key_package_pq(&self) -> Result<Vec<u8>> {
        self.key_package_of(PQ)
    }

    fn key_package_of(&self, suite: Ciphersuite) -> Result<Vec<u8>> {
        let bundle = KeyPackage::builder()
            .leaf_node_capabilities(capabilities(suite))
            .build(suite, &self.provider, &self.signer, self.credential())
            .map_err(mls)?;
        bundle.key_package().tls_serialize_detached().map_err(mls)
    }

    /// Makes a classic group with this member as its admin, for members with an Erevos from
    /// before. Returns its id.
    pub fn create(&mut self) -> Result<Vec<u8>> {
        self.create_of(CLASSIC)
    }

    /// Makes a post-quantum group with this member as its admin. Returns its id.
    pub fn create_pq(&mut self) -> Result<Vec<u8>> {
        self.create_of(PQ)
    }

    fn create_of(&mut self, suite: Ciphersuite) -> Result<Vec<u8>> {
        let group = MlsGroup::new(&self.provider, &self.signer, &create_config(suite), self.credential()).map_err(mls)?;
        Ok(group.group_id().as_slice().to_vec())
    }

    /// Whether the group is post-quantum now: made so, or moved.
    pub fn pq(&self, id: &[u8]) -> Result<bool> {
        Ok(self.group(id)?.ciphersuite() == PQ)
    }

    /// Adds members by their key packages: the commit for the members already in, then the
    /// welcome for the new ones. Admin only.
    pub fn add(&mut self, id: &[u8], key_packages: &[&[u8]]) -> Result<(Vec<u8>, Vec<u8>)> {
        let mut group = self.keeper_group(id)?;
        let packages = key_packages.iter().map(|bytes| self.checked_package(bytes)).collect::<Result<Vec<_>>>()?;
        let signer = self.group_signer(&group)?;
        let (commit, welcome, _) = group.add_members(&self.provider, signer.as_ref().unwrap_or(&self.signer), &packages).map_err(mls)?;
        group.merge_pending_commit(&self.provider).map_err(mls)?;
        Ok((commit.to_bytes().map_err(mls)?, welcome.to_bytes().map_err(mls)?))
    }

    /// Takes members out by their leaves: the commit for everyone in the group before it. Admin only.
    pub fn remove(&mut self, id: &[u8], leaves: &[u32]) -> Result<Vec<u8>> {
        let mut group = self.keeper_group(id)?;
        if leaves.contains(&group.own_leaf_index().u32()) {
            return Err(Error::OwnLeaf);
        }
        let leaves: Vec<LeafNodeIndex> = leaves.iter().map(|&l| LeafNodeIndex::new(l)).collect();
        let signer = self.group_signer(&group)?;
        let (commit, _, _) = group.remove_members(&self.provider, signer.as_ref().unwrap_or(&self.signer), &leaves).map_err(mls)?;
        group.merge_pending_commit(&self.provider).map_err(mls)?;
        commit.to_bytes().map_err(mls)
    }

    /// Commits what members asked (leaving), if anything: the commit, or None. Admin only.
    pub fn commit_pending(&mut self, id: &[u8]) -> Result<Option<Vec<u8>>> {
        let mut group = self.keeper_group(id)?;
        if group.pending_proposals().next().is_none() {
            return Ok(None);
        }
        if leaving(&group).contains(&group.own_leaf_index().u32()) {
            return Err(Error::OwnLeaf);
        }
        let signer = self.group_signer(&group)?;
        let (commit, _, _) = group.commit_to_pending_proposals(&self.provider, signer.as_ref().unwrap_or(&self.signer)).map_err(mls)?;
        group.merge_pending_commit(&self.provider).map_err(mls)?;
        Ok(Some(commit.to_bytes().map_err(mls)?))
    }

    // The group, if this member is the one whose commits count there: its admin, or a public
    // group's keeper.
    fn keeper_group(&self, id: &[u8]) -> Result<MlsGroup> {
        let group = self.group(id)?;
        if group.own_leaf_index().u32() != keeper_of(&group) {
            return Err(Error::NotAdmin);
        }
        Ok(group)
    }

    /// Joins a group from the admin's welcome. Returns its id.
    pub fn join(&mut self, welcome: &[u8]) -> Result<Vec<u8>> {
        let message = MlsMessageIn::tls_deserialize_exact(welcome).map_err(|_| Error::Malformed)?;
        let MlsMessageBodyIn::Welcome(welcome) = message.extract() else {
            return Err(Error::Malformed);
        };
        let staged = StagedWelcome::new_from_welcome(&self.provider, &join_config(), welcome, None).map_err(mls)?;
        let group = staged.into_group(&self.provider).map_err(mls)?;
        Ok(group.group_id().as_slice().to_vec())
    }

    /// Joins a group from the admin's welcome, for the app to know by `id`: the group's own id, or,
    /// for a group that one of that id moved to (`move_to`), the id it has now, with no group known
    /// by `id` here. `public` says which kind the app takes it for: only one of that kind. Returns `id`.
    pub fn join_as(&mut self, id: &[u8], welcome: &[u8], public: bool) -> Result<Vec<u8>> {
        let message = MlsMessageIn::tls_deserialize_exact(welcome).map_err(|_| Error::Malformed)?;
        let MlsMessageBodyIn::Welcome(welcome) = message.extract() else {
            return Err(Error::Malformed);
        };
        let staged = StagedWelcome::new_from_welcome(&self.provider, &join_config(), welcome, None).map_err(mls)?;
        let context = staged.group_context();
        let to = context.group_id().as_slice().to_vec();
        let moved = to != id;
        let free = self.now_of(id) == id && self.load(id).is_err() && self.load(&to).is_err();
        if rules_in(context.extensions()).is_some() != public || (moved && !free) {
            return Err(Error::NotMoving);
        }
        staged.into_group(&self.provider).map_err(mls)?;
        if moved {
            self.set_moved(id, Some(&to));
        }
        Ok(id.to_vec())
    }

    /// A key package for the keeper to put this member in its group anew with (`renew`), so
    /// that its leaf has new keys: signed with the key it signs with there, saying `about`. Not
    /// for the keeper, which renews its own leaf itself (`self_update`). One made again replaces
    /// the one before.
    pub fn renewal(&self, id: &[u8], about: &[u8]) -> Result<Vec<u8>> {
        let group = self.group(id)?;
        if !group.is_active() {
            return Err(Error::NoGroup);
        }
        if group.own_leaf_index().u32() == keeper_of(&group) {
            return Err(Error::OwnLeaf);
        }
        let signer = self.group_signer(&group)?;
        let signer = signer.as_ref().unwrap_or(&self.signer);
        let suite = group.ciphersuite();
        let bundle = KeyPackage::builder()
            .leaf_node_capabilities(capabilities_in(&group, suite))
            .build(suite, &self.provider, signer, credential_with(about, signer))
            .map_err(mls)?;
        let package = bundle.key_package();
        self.set_renewing(id, Some(&package.hash_ref(self.provider.crypto()).map_err(mls)?))?;
        package.tls_serialize_detached().map_err(mls)
    }

    /// A key package of the other kind for the keeper to put this member, still in the group its
    /// group moved from, in the one it moved to with (`renew` there, then `join_moved`): signed
    /// with the key it signs with, saying `about`. One made again replaces the one before.
    pub fn renewal_moved(&self, id: &[u8], about: &[u8]) -> Result<Vec<u8>> {
        let group = self.group(id)?;
        if !group.is_active() {
            return Err(Error::NotMoving);
        }
        if group.own_leaf_index().u32() == keeper_of(&group) {
            return Err(Error::OwnLeaf);
        }
        let signer = self.group_signer(&group)?;
        let signer = signer.as_ref().unwrap_or(&self.signer);
        let suite = other(group.ciphersuite());
        let bundle = KeyPackage::builder()
            .leaf_node_capabilities(capabilities_in(&group, suite))
            .build(suite, &self.provider, signer, credential_with(about, signer))
            .map_err(mls)?;
        let package = bundle.key_package();
        self.set_renewing_in(RENEWING_MOVED, id, Some(&package.hash_ref(self.provider.crypto()).map_err(mls)?))?;
        package.tls_serialize_detached().map_err(mls)
    }

    /// Puts the member at `leaf` in the group anew with the key package it gave for that
    /// (`renewal`): one commit takes its leaf out and the key package in, so its keys are new.
    /// The key package must be signed with the key that leaf signs with, which only the member
    /// has. Keeper only. Returns the commit, then the member's welcome.
    pub fn renew(&mut self, id: &[u8], leaf: u32, key_package: &[u8]) -> Result<(Vec<u8>, Vec<u8>)> {
        let group = self.keeper_group(id)?;
        let package = self.checked_package(key_package)?;
        let key = group.members().find(|m| m.index.u32() == leaf).map(|m| m.signature_key);
        if leaf == group.own_leaf_index().u32() || leaving(&group).contains(&leaf) || key.as_deref() != Some(package.leaf_node().signature_key().as_slice()) {
            return Err(Error::NotTheMember);
        }
        self.commit(id, &[key_package], &[leaf], None)
    }

    /// New keys for the keeper's own leaf, and so for every member's path to it: a commit that
    /// takes out those who asked to leave too. Keeper only: members renew theirs with `renewal`.
    /// With `about`, the leaf says that of itself from then on, as a member's renewal does, signed
    /// with the key it signs with there; without, what it said stays.
    pub fn self_update(&mut self, id: &[u8], about: Option<&[u8]>) -> Result<Vec<u8>> {
        let mut group = self.keeper_group(id)?;
        if leaving(&group).contains(&group.own_leaf_index().u32()) {
            return Err(Error::OwnLeaf);
        }
        let signer = self.group_signer(&group)?;
        let signer = signer.as_ref().unwrap_or(&self.signer);
        let parameters = match about {
            Some(about) => LeafNodeParameters::builder().with_credential_with_key(credential_with(about, signer)).build(),
            None => LeafNodeParameters::default(),
        };
        let bundle = group.self_update(&self.provider, signer, parameters).map_err(mls)?;
        group.merge_pending_commit(&self.provider).map_err(mls)?;
        let (commit, _, _) = bundle.into_messages();
        commit.to_bytes().map_err(mls)
    }

    /// Takes the group back from the keeper's welcome after this member's renewal, in place of
    /// the one kept here: only with the key package of the renewal asked here, for the same group
    /// and of the same kind, from the same keeper, at a later epoch, and with this member signing
    /// with the same key.
    pub fn rejoin(&mut self, id: &[u8], welcome: &[u8]) -> Result<()> {
        let mut old = self.group(id)?;
        let asked = self.asked(id);
        if asked.is_empty() {
            return Err(Error::NotRenewing);
        }
        let keeper = keeper_of(&old);
        let keeper_key = old.members().find(|m| m.index.u32() == keeper).map(|m| m.signature_key).ok_or(Error::State)?;
        let own = own_key(&old).ok_or(Error::State)?;
        let message = MlsMessageIn::tls_deserialize_exact(welcome).map_err(|_| Error::Malformed)?;
        let MlsMessageBodyIn::Welcome(welcome) = message.extract() else {
            return Err(Error::Malformed);
        };
        let builder = StagedWelcome::build_from_welcome(&self.provider, &join_config(), welcome).map_err(mls)?;
        let crypto = self.provider.crypto();
        if !builder.processed_welcome().own_key_package().is_some_and(|p| p.hash_ref(crypto).is_ok_and(|r| asked.contains(&r))) {
            return Err(Error::NotRenewing);
        }
        let staged = builder.replace_old_group().build().map_err(mls)?;
        let context = staged.group_context();
        let same = context.group_id().as_slice() == self.now_of(id)
            && context.ciphersuite() == old.ciphersuite()
            && context.epoch().as_u64() > old.epoch().as_u64()
            && rules_in(context.extensions()).is_some() == rules_in(old.extensions()).is_some()
            && staged.welcome_sender().is_ok_and(|s| s.signature_key().as_slice() == keeper_key)
            && staged.own_leaf_node().is_some_and(|l| l.signature_key().as_slice() == own);
        if !same {
            return Err(Error::NotRenewing);
        }
        old.delete(self.provider.storage()).map_err(mls)?;
        staged.into_group(&self.provider).map_err(mls)?;
        self.set_renewing_in(RENEWING_MOVED, id, None)?;
        self.set_renewing(id, None)
    }

    /// Seals a message to the group.
    pub fn seal(&mut self, id: &[u8], text: &[u8]) -> Result<Vec<u8>> {
        let mut group = self.group(id)?;
        let signer = self.group_signer(&group)?;
        let message = group.create_message(&self.provider, signer.as_ref().unwrap_or(&self.signer), text).map_err(mls)?;
        message.to_bytes().map_err(mls)
    }

    /// Asks the admin to take this member out. The group stays here until the admin's commit
    /// comes (`Opened::Removed`), or the app forgets it. The keeper itself hands the group over
    /// first: none could take it out.
    pub fn leave(&mut self, id: &[u8]) -> Result<Vec<u8>> {
        let mut group = self.group(id)?;
        if group.own_leaf_index().u32() == keeper_of(&group) {
            return Err(Error::OwnLeaf);
        }
        let signer = self.group_signer(&group)?;
        let message = group.leave_group(&self.provider, signer.as_ref().unwrap_or(&self.signer)).map_err(mls)?;
        message.to_bytes().map_err(mls)
    }

    /// Forgets a group on this phone, and the key made for it, if it had one: the group it moved
    /// from too.
    pub fn forget(&mut self, id: &[u8]) -> Result<()> {
        if let Ok(mut group) = self.group(id) {
            self.forget_signer(own_key(&group))?;
            group.delete(self.provider.storage()).map_err(mls)?;
        }
        self.settle(id)?;
        self.set_moved(id, None);
        self.set_renewing_in(RENEWING_MOVED, id, None)?;
        self.set_renewing(id, None)
    }

    // Forgets a key made for one public group, once out of it; never this member's own.
    fn forget_signer(&self, key: Option<Vec<u8>>) -> Result<()> {
        match key.filter(|key| key.as_slice() != self.signer.public()) {
            Some(key) => SignatureKeyPair::delete(self.provider.storage(), &key, SIGNATURE).map_err(mls),
            None => Ok(()),
        }
    }

    /// The group's members, and this member's own leaf.
    pub fn members(&self, id: &[u8]) -> Result<(Vec<Seat>, u32)> {
        let group = self.group(id)?;
        let seats = group
            .members()
            .map(|m| Seat { leaf: m.index.u32(), about: about_of(&m.credential), key: m.signature_key })
            .collect();
        Ok((seats, group.own_leaf_index().u32()))
    }

    /// The group a message is for, without opening it: its MLS id, which is the id the app knows
    /// it by unless it moved (`group_in`).
    pub fn group_of(message: &[u8]) -> Result<Vec<u8>> {
        let message = MlsMessageIn::tls_deserialize_exact(message).map_err(|_| Error::Malformed)?;
        let protocol = message.try_into_protocol_message().map_err(|_| Error::Malformed)?;
        Ok(protocol.group_id().as_slice().to_vec())
    }

    /// The id the app knows the group a message is for by, without opening it: the id it first
    /// had, for a message to the group it moved to too.
    pub fn group_in(&self, message: &[u8]) -> Result<Vec<u8>> {
        Ok(self.app_id(&Self::group_of(message)?))
    }

    /// Moves a group to the other kind: a classic one to a post-quantum one (`pq`), or a
    /// post-quantum one to a classic one, which holds more members. A new group with this member as
    /// its admin and every member in it, by the key packages of that kind they gave for that
    /// (`key_package_pq`, `key_package`, `key_package_as`), each signed with the key that member
    /// signs with in the group, one for each and none more; a public group's rules go with it.
    /// Keeper only, and none asking to leave (the keeper commits that first). Returns the welcome,
    /// for each member to take the group with (`join_moved`). The app knows the group by the same
    /// id after; the one before stays here until `settle`, only to open what members wrote in it
    /// before they moved.
    pub fn move_to(&mut self, id: &[u8], key_packages: &[&[u8]], pq: bool) -> Result<Vec<u8>> {
        let old = self.keeper_group(id)?;
        let suite = if pq { PQ } else { CLASSIC };
        if other(old.ciphersuite()) != suite || !old.is_active() || old.pending_proposals().next().is_some() {
            return Err(Error::NotMoving);
        }
        let own = old.own_leaf_index();
        let members: Vec<Vec<u8>> = old.members().filter(|m| m.index != own).map(|m| m.signature_key).collect();
        let mut packages = key_packages.iter().map(|bytes| self.checked_package(bytes)).collect::<Result<Vec<_>>>()?;
        // In the order of their leaves: each member is where it was, gaps aside, after the keeper.
        packages.sort_by_key(|p| members.iter().position(|key| key.as_slice() == p.leaf_node().signature_key().as_slice()));
        let keys: Vec<&[u8]> = packages.iter().map(|p| p.leaf_node().signature_key().as_slice()).collect();
        if keys != members.iter().map(Vec::as_slice).collect::<Vec<_>>() || packages.iter().any(|p| p.ciphersuite() != suite) {
            return Err(Error::NotTheMember);
        }
        let about = old.own_leaf_node().map(|leaf| about_of(leaf.credential())).ok_or(Error::State)?;
        let signer = self.group_signer(&old)?;
        let signer = signer.as_ref().unwrap_or(&self.signer);
        let mut group = match rules_in(old.extensions()) {
            Some((_, rules)) => self.new_public(signer, &about, &rules, suite)?,
            None => MlsGroup::new(&self.provider, signer, &create_config(suite), credential_with(&about, signer)).map_err(mls)?,
        };
        let welcome = if packages.is_empty() {
            Vec::new()
        } else {
            let (_, welcome, _) = group.add_members(&self.provider, signer, &packages).map_err(mls)?;
            group.merge_pending_commit(&self.provider).map_err(mls)?;
            welcome.to_bytes().map_err(mls)?
        };
        self.forget_last(id)?;
        self.set_moved(id, Some(group.group_id().as_slice()));
        Ok(welcome)
    }

    /// Takes the group of the other kind that this member's group moved to, from its keeper's
    /// welcome (`move_to`): only from the same keeper, with the same members signing with the same
    /// keys, this member among them with its own, and private or public as it was. Or, with the
    /// members the group has now, from the welcome that put this member in it with the key package
    /// it gave for that (`renewal_moved`). The app knows it by the same id after.
    pub fn join_moved(&mut self, id: &[u8], welcome: &[u8]) -> Result<()> {
        let old = self.group(id)?;
        if !old.is_active() {
            return Err(Error::NotMoving);
        }
        let keeper = keeper_of(&old);
        let keeper_key = old.members().find(|m| m.index.u32() == keeper).map(|m| m.signature_key).ok_or(Error::State)?;
        let own = own_key(&old).ok_or(Error::State)?;
        let mut before: Vec<Vec<u8>> = old.members().map(|m| m.signature_key).collect();
        let message = MlsMessageIn::tls_deserialize_exact(welcome).map_err(|_| Error::Malformed)?;
        let MlsMessageBodyIn::Welcome(welcome) = message.extract() else {
            return Err(Error::Malformed);
        };
        let builder = StagedWelcome::build_from_welcome(&self.provider, &join_config(), welcome).map_err(mls)?;
        let crypto = self.provider.crypto();
        let asked = self.renewing_in(RENEWING_MOVED, id);
        let renewed = asked.is_some_and(|asked| builder.processed_welcome().own_key_package().is_some_and(|p| p.hash_ref(crypto).is_ok_and(|r| r == asked)));
        let staged = builder.build().map_err(mls)?;
        let context = staged.group_context();
        let to = context.group_id().as_slice().to_vec();
        let mut after: Vec<Vec<u8>> = staged.members().map(|m| m.signature_key).collect();
        before.sort();
        after.sort();
        let rules = rules_in(context.extensions());
        let same = context.ciphersuite() == other(old.ciphersuite())
            && rules.is_some() == rules_in(old.extensions()).is_some()
            && to != id
            && self.load(&to).is_err()
            && staged.welcome_sender_index().u32() == rules.map_or(ADMIN, |(keeper, _)| keeper)
            && staged.welcome_sender().is_ok_and(|s| s.signature_key().as_slice() == keeper_key)
            && staged.own_leaf_node().is_some_and(|l| l.signature_key().as_slice() == own)
            && (after == before || renewed);
        if !same {
            return Err(Error::NotMoving);
        }
        staged.into_group(&self.provider).map_err(mls)?;
        self.forget_last(id)?;
        self.set_moved(id, Some(&to));
        // Taken by the moving welcome itself, a key package given meanwhile stays: the keeper may
        // put this member in anew with it all the same (`open` says Renewing, `rejoin`).
        if renewed {
            self.set_renewing_in(RENEWING_MOVED, id, None)?;
        }
        Ok(())
    }

    /// Forgets the group a group moved from, once what members wrote in it before they moved has
    /// come. Nothing for a group that did not move.
    pub fn settle(&mut self, id: &[u8]) -> Result<()> {
        if self.now_of(id) == id {
            return Ok(());
        }
        self.set_renewing_in(RENEWING_MOVED, id, None)?;
        self.forget_last(id)
    }

    // Forgets the group a group moved from last, if it moved. A key made for a public group stays
    // while the group is here: it signs with the same one in both.
    fn forget_last(&mut self, id: &[u8]) -> Result<()> {
        if self.now_of(id) == id {
            return Ok(());
        }
        if let Ok(mut old) = self.load(&self.last_of(id)) {
            let key = own_key(&old);
            if self.group(id).ok().and_then(|now| own_key(&now)) != key {
                self.forget_signer(key)?;
            }
            old.delete(self.provider.storage()).map_err(mls)?;
        }
        Ok(())
    }

    // A message to the group a group moved from: what a member wrote there before it
    // moved still opens, from the leaf that member has in the group now (the one signing with the
    // same key); nothing else counts.
    fn open_before(&mut self, id: &[u8], protocol: ProtocolMessage) -> Result<Opened> {
        let last = self.last_of(id);
        if protocol.group_id().as_slice() != last {
            return Ok(Opened::Nothing);
        }
        let Ok(mut group) = self.load(&last) else {
            return Ok(Opened::Nothing);
        };
        if !group.is_active() || protocol.epoch().as_u64() > group.epoch().as_u64() {
            return Ok(Opened::Nothing);
        }
        let processed = match group.process_message(&self.provider, protocol) {
            Ok(processed) => processed,
            Err(_) => return Ok(Opened::Nothing),
        };
        let Sender::Member(leaf) = processed.sender() else {
            return Ok(Opened::Nothing);
        };
        let key = group.members().find(|m| m.index == *leaf).map(|m| m.signature_key);
        let now = self.group(id).ok().and_then(|now| now.members().find(|m| Some(&m.signature_key) == key.as_ref()).map(|m| m.index.u32()));
        let (Some(sender), about) = (now, about_of(processed.credential())) else {
            return Ok(Opened::Nothing);
        };
        match processed.into_content() {
            ProcessedMessageContent::ApplicationMessage(text) => Ok(Opened::Message { group: id.to_vec(), sender, about, text: text.into_bytes() }),
            _ => Ok(Opened::Nothing),
        }
    }

    /// Opens a message to one of this member's groups. The group in what it opens is the id the
    /// app knows it by.
    pub fn open(&mut self, message: &[u8]) -> Result<Opened> {
        let message = MlsMessageIn::tls_deserialize_exact(message).map_err(|_| Error::Malformed)?;
        let protocol = message.try_into_protocol_message().map_err(|_| Error::Malformed)?;
        let mls_id = protocol.group_id().as_slice().to_vec();
        let id = self.app_id(&mls_id);
        if self.now_of(&id) != mls_id {
            return self.open_before(&id, protocol);
        }
        let mut group = self.load(&mls_id)?;
        if !group.is_active() {
            return Ok(Opened::Nothing);
        }
        let epoch = protocol.epoch().as_u64();
        if epoch > group.epoch().as_u64() {
            return Ok(Opened::Later { group: id });
        }
        // Who may commit, as the group was before this message.
        let keeper = keeper_of(&group);
        let processed = match group.process_message(&self.provider, protocol) {
            Ok(processed) => processed,
            // From an epoch too old, or one before this member joined.
            Err(ProcessMessageError::ValidationError(ValidationError::UnableToDecrypt(_)))
            | Err(ProcessMessageError::ValidationError(ValidationError::WrongEpoch)) => return Ok(Opened::Nothing),
            Err(e) => return Err(mls(e)),
        };
        let sender = match processed.sender() {
            Sender::Member(leaf) => leaf.u32(),
            _ => return Ok(Opened::Nothing),
        };
        let about = about_of(processed.credential());
        match processed.into_content() {
            ProcessedMessageContent::ApplicationMessage(text) => {
                Ok(Opened::Message { group: id, sender, about, text: text.into_bytes() })
            }
            ProcessedMessageContent::StagedCommitMessage(staged) => {
                if sender != keeper {
                    return Err(Error::NotAdmin);
                }
                let removed = staged.self_removed();
                // Out and in again, with the key package of its renewal: the welcome puts it back.
                let crypto = self.provider.crypto();
                let asked = self.asked(&id);
                if removed && staged.add_proposals().any(|p| p.add_proposal().key_package().hash_ref(crypto).is_ok_and(|r| asked.contains(&r))) {
                    return Ok(Opened::Renewing { group: id });
                }
                let own = own_key(&group);
                group.merge_staged_commit(&self.provider, *staged).map_err(mls)?;
                if removed {
                    self.forget_signer(own)?;
                    group.delete(self.provider.storage()).map_err(mls)?;
                    // The classic group it moved from goes too.
                    self.settle(&id)?;
                    self.set_moved(&id, None);
                    self.set_renewing(&id, None)?;
                    Ok(Opened::Removed { group: id })
                } else {
                    Ok(Opened::Changed { group: id })
                }
            }
            ProcessedMessageContent::ProposalMessage(proposal) => {
                // Only a member asking to take itself out counts.
                let own = matches!(proposal.proposal(), Proposal::Remove(remove) if remove.removed().u32() == sender);
                if !own {
                    return Ok(Opened::Nothing);
                }
                group.store_pending_proposal(self.provider.storage(), *proposal).map_err(mls)?;
                Ok(Opened::Leaving { group: id, sender })
            }
            _ => Ok(Opened::Nothing),
        }
    }
}

/// The most members a public group has, so its welcome fits in one relay message.
pub const MOST_MEMBERS: usize = 100;
/// The most members a post-quantum group has, so each commit, which goes to every member, fits in
/// one relay message: its keys are about forty times a classic one's. Past 15, its welcomes go in
/// pieces (lib/groups.ts), which an Erevos from before does not put together. A private group with
/// more stays classic.
pub const MOST_PQ_MEMBERS: usize = 30;

#[cfg(test)]
mod kept;

#[cfg(test)]
mod tests {
    use super::*;

    fn kept(member: &Member) -> Member {
        Member::from_bytes(&member.to_bytes()).unwrap()
    }

    #[test]
    fn three_members_talk_and_one_is_taken_out() {
        let mut alice = Member::new(b"alice").unwrap();
        let mut bob = Member::new(b"bob").unwrap();
        let mut carol = Member::new(b"carol").unwrap();

        let id = alice.create().unwrap();
        let (_, welcome) = alice.add(&id, &[&bob.key_package().unwrap()]).unwrap();
        // Every step goes through bytes, as the app keeps it.
        let mut alice = kept(&alice);
        assert_eq!(bob.join(&welcome).unwrap(), id);
        let mut bob = kept(&bob);

        let (commit, welcome) = alice.add(&id, &[&carol.key_package().unwrap()]).unwrap();
        assert_eq!(bob.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        carol.join(&welcome).unwrap();

        let hello = carol.seal(&id, b"hello").unwrap();
        assert_eq!(Member::group_of(&hello).unwrap(), id);
        for member in [&mut alice, &mut bob] {
            assert_eq!(
                member.open(&hello).unwrap(),
                Opened::Message { group: id.clone(), sender: 2, about: b"carol".to_vec(), text: b"hello".to_vec() }
            );
        }
        let (seats, own) = bob.members(&id).unwrap();
        assert_eq!(own, 1);
        assert_eq!(seats.iter().map(|s| s.about.clone()).collect::<Vec<_>>(), [b"alice".to_vec(), b"bob".to_vec(), b"carol".to_vec()]);

        // Bob is taken out: he reads nothing after.
        let commit = alice.remove(&id, &[1]).unwrap();
        assert_eq!(bob.open(&commit).unwrap(), Opened::Removed { group: id.clone() });
        assert_eq!(carol.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        let secret = alice.seal(&id, b"without bob").unwrap();
        assert!(matches!(bob.open(&secret), Err(Error::NoGroup)));
        assert!(matches!(carol.open(&secret).unwrap(), Opened::Message { text, .. } if text == b"without bob"));
    }

    #[test]
    fn a_message_from_the_next_epoch_waits_for_its_commit() {
        let mut alice = Member::new(b"alice").unwrap();
        let mut bob = Member::new(b"bob").unwrap();
        let mut carol = Member::new(b"carol").unwrap();
        let id = alice.create().unwrap();
        let (_, welcome) = alice.add(&id, &[&bob.key_package().unwrap()]).unwrap();
        bob.join(&welcome).unwrap();

        // Carol joins and writes before Bob has the commit that added her.
        let (commit, welcome) = alice.add(&id, &[&carol.key_package().unwrap()]).unwrap();
        carol.join(&welcome).unwrap();
        let early = carol.seal(&id, b"hi all").unwrap();
        assert_eq!(bob.open(&early).unwrap(), Opened::Later { group: id.clone() });
        bob.open(&commit).unwrap();
        assert!(matches!(bob.open(&early).unwrap(), Opened::Message { text, .. } if text == b"hi all"));

        // A message from the epoch before still opens after the next commit.
        let late = bob.seal(&id, b"just before").unwrap();
        let commit = alice.remove(&id, &[2]).unwrap();
        assert!(matches!(alice.open(&late).unwrap(), Opened::Message { .. }));
        bob.open(&commit).unwrap();
    }

    #[test]
    fn a_member_leaves_through_the_admin_and_others_cannot_commit() {
        let mut alice = Member::new(b"alice").unwrap();
        let mut bob = Member::new(b"bob").unwrap();
        let mut carol = Member::new(b"carol").unwrap();
        let id = alice.create().unwrap();
        let (_, welcome) =
            alice.add(&id, &[&bob.key_package().unwrap(), &carol.key_package().unwrap()]).unwrap();
        bob.join(&welcome).unwrap();
        carol.join(&welcome).unwrap();

        assert!(matches!(bob.add(&id, &[&Member::new(b"eve").unwrap().key_package().unwrap()]), Err(Error::NotAdmin)));
        assert!(matches!(bob.remove(&id, &[2]), Err(Error::NotAdmin)));

        let leaving = carol.leave(&id).unwrap();
        assert_eq!(alice.open(&leaving).unwrap(), Opened::Leaving { group: id.clone(), sender: 2 });
        bob.open(&leaving).unwrap();
        let commit = alice.commit_pending(&id).unwrap().unwrap();
        assert_eq!(alice.commit_pending(&id).unwrap(), None);
        assert_eq!(carol.open(&commit).unwrap(), Opened::Removed { group: id.clone() });
        assert_eq!(bob.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        assert_eq!(bob.members(&id).unwrap().0.len(), 2);
    }

    #[test]
    fn damaged_state_and_messages_are_refused() {
        let alice = Member::new(b"alice").unwrap();
        let mut bytes = alice.to_bytes();
        assert!(Member::from_bytes(&bytes[..bytes.len() - 1]).is_err());
        bytes[0] = 9;
        assert!(Member::from_bytes(&bytes).is_err());
        let mut alice = kept(&alice);
        assert!(matches!(alice.open(b"nothing"), Err(Error::Malformed)));
        assert!(matches!(alice.seal(b"no group", b"x"), Err(Error::NoGroup)));
    }

    // A member who asks to join a public group: a key of its own for it, and a key package with it.
    fn asking(member: &mut Member, about: &[u8]) -> (Vec<u8>, Vec<u8>) {
        let key = member.new_signer().unwrap();
        (key.clone(), member.key_package_as(&key, about, false).unwrap())
    }

    #[test]
    fn a_public_group_is_joined_by_key_packages_and_has_its_rules() {
        let mut alice = Member::new(b"alice in chats").unwrap();
        let mut bob = Member::new(b"bob in chats").unwrap();
        let mut carol = Member::new(b"carol in chats").unwrap();
        let key = alice.new_signer().unwrap();
        let id = alice.create_public(&key, b"alice here", b"{\"v\":1}", false).unwrap();
        let mut alice = kept(&alice);
        assert_eq!(alice.rules(&id).unwrap(), Rules { epoch: 0, keeper: 0, rules: b"{\"v\":1}".to_vec() });

        // Bob asks; the keeper looks at what he says, then lets him in with new rules.
        let (bob_key, package) = asking(&mut bob, b"bob here");
        assert_eq!(Member::package_about(&package).unwrap(), (b"bob here".to_vec(), bob_key.clone()));
        let (_, welcome) = alice.commit(&id, &[&package], &[], Some((0, b"{\"v\":2}"))).unwrap();
        assert_eq!(kept(&bob).join(&welcome).unwrap(), id);
        bob.join(&welcome).unwrap();
        assert_eq!(bob.rules(&id).unwrap(), Rules { epoch: 1, keeper: 0, rules: b"{\"v\":2}".to_vec() });

        // Carol too; Bob gets the commit.
        let (_, package) = asking(&mut carol, b"carol here");
        let (commit, welcome) = alice.commit(&id, &[&package], &[], None).unwrap();
        assert_eq!(bob.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        carol.join(&welcome).unwrap();
        assert_eq!(carol.rules(&id).unwrap().rules, b"{\"v\":2}");

        // Each signs with the key made for the group, and says there what it said when it asked.
        let hello = carol.seal(&id, b"hello").unwrap();
        assert_eq!(Member::epoch_of(&hello).unwrap(), 2);
        assert!(matches!(bob.open(&hello).unwrap(), Opened::Message { sender: 2, about, .. } if about == b"carol here"));
        let (seats, own) = bob.members(&id).unwrap();
        assert_eq!(own, 1);
        assert_eq!(seats[1].key, bob_key);
        assert_ne!(seats[1].key, bob.signer.public());
        assert_eq!(seats.iter().map(|s| s.about.clone()).collect::<Vec<_>>(), [b"alice here".to_vec(), b"bob here".to_vec(), b"carol here".to_vec()]);

        // A member's own group still signs with its own key.
        let private = bob.create().unwrap();
        assert_eq!(bob.members(&private).unwrap().0[0].key, bob.signer.public());
        assert_eq!(bob.rules(&private).unwrap(), Rules { epoch: 0, keeper: ADMIN, rules: Vec::new() });
    }

    #[test]
    fn only_the_keeper_commits_and_it_hands_over() {
        let mut alice = Member::new(b"a").unwrap();
        let mut bob = Member::new(b"b").unwrap();
        let mut carol = Member::new(b"c").unwrap();
        let key = alice.new_signer().unwrap();
        let id = alice.create_public(&key, b"alice", b"r", false).unwrap();
        let (_, bob_package) = asking(&mut bob, b"bob");
        let (_, carol_package) = asking(&mut carol, b"carol");
        let (_, welcome) = alice.commit(&id, &[&bob_package, &carol_package], &[], None).unwrap();
        bob.join(&welcome).unwrap();
        carol.join(&welcome).unwrap();

        // Bob is not the keeper: he cannot commit, and a commit he makes all the same is refused.
        assert!(matches!(bob.commit(&id, &[], &[2], None), Err(Error::NotAdmin)));
        let mut group = bob.group(&id).unwrap();
        let signer = bob.group_signer(&group).unwrap().unwrap();
        let (forged, _, _) = group.remove_members(&bob.provider, &signer, &[LeafNodeIndex::new(2)]).unwrap();
        assert!(matches!(carol.open(&forged.to_bytes().unwrap()), Err(Error::NotAdmin)));
        assert!(matches!(alice.open(&forged.to_bytes().unwrap()), Err(Error::NotAdmin)));
        let mut bob = Member::from_bytes(&bob.to_bytes()).unwrap();
        bob.group(&id).unwrap().clear_pending_commit(bob.provider.storage()).unwrap();

        // The keeper does not take itself out, and hands the group over to Bob.
        assert!(matches!(alice.commit(&id, &[], &[0], None), Err(Error::OwnLeaf)));
        assert!(matches!(alice.remove(&id, &[0]), Err(Error::OwnLeaf)));
        assert!(matches!(alice.leave(&id), Err(Error::OwnLeaf)));
        // Nor to a leaf no one is in, or to one it takes out: whoever came there next would keep it.
        assert!(matches!(alice.commit(&id, &[], &[], Some((5, b"no one"))), Err(Error::NoKeeper)));
        assert!(matches!(alice.commit(&id, &[], &[2], Some((2, b"carol, going"))), Err(Error::NoKeeper)));
        let (handed, _) = alice.commit(&id, &[], &[], Some((1, b"bob keeps it"))).unwrap();
        for member in [&mut bob, &mut carol] {
            assert_eq!(member.open(&handed).unwrap(), Opened::Changed { group: id.clone() });
            assert_eq!(member.rules(&id).unwrap().keeper, 1);
        }
        assert!(matches!(alice.commit(&id, &[], &[2], None), Err(Error::NotAdmin)));
        let removed = bob.commit(&id, &[], &[2], None).unwrap().0;
        assert_eq!(alice.open(&removed).unwrap(), Opened::Changed { group: id.clone() });
        assert_eq!(carol.open(&removed).unwrap(), Opened::Removed { group: id.clone() });
        assert!(matches!(carol.seal(&id, b"x"), Err(Error::NoGroup)));
        // A member who asks to leave goes with the keeper's next commit.
        let leaving = alice.leave(&id).unwrap();
        assert_eq!(bob.open(&leaving).unwrap(), Opened::Leaving { group: id.clone(), sender: 0 });
        assert!(matches!(bob.commit(&id, &[], &[], Some((0, b"alice, going"))), Err(Error::NoKeeper)));
        let commit = bob.commit(&id, &[], &[], Some((1, b"bob alone"))).unwrap().0;
        assert_eq!(alice.open(&commit).unwrap(), Opened::Removed { group: id.clone() });
        assert_eq!(bob.members(&id).unwrap().0.len(), 1);
    }

    // Alice's group with Bob at leaf 1 and Carol at leaf 2, each kept through bytes.
    fn three() -> (Member, Member, Member, Vec<u8>) {
        let mut alice = Member::new(b"alice").unwrap();
        let mut bob = Member::new(b"bob").unwrap();
        let mut carol = Member::new(b"carol").unwrap();
        let id = alice.create().unwrap();
        let (_, welcome) = alice.add(&id, &[&bob.key_package().unwrap(), &carol.key_package().unwrap()]).unwrap();
        bob.join(&welcome).unwrap();
        carol.join(&welcome).unwrap();
        (kept(&alice), kept(&bob), kept(&carol), id)
    }

    #[test]
    fn a_member_renews_its_keys_through_the_keeper() {
        let (mut alice, bob, mut carol, id) = three();
        // What someone who took Bob's state before the renewal has.
        let mut stolen = kept(&bob);

        let package = bob.renewal(&id, b"bob, renewed").unwrap();
        let mut bob = kept(&bob);
        let (commit, welcome) = alice.renew(&id, 1, &package).unwrap();
        // The welcome first, as the app sends it: the commit then finds the group past it.
        bob.rejoin(&id, &welcome).unwrap();
        let mut bob = kept(&bob);
        assert!(!matches!(bob.open(&commit), Ok(Opened::Removed { .. })));
        // Carol, who knows nothing of renewals, sees the same member, saying what it says now.
        assert_eq!(carol.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        let (seats, _) = carol.members(&id).unwrap();
        let renewed = seats.iter().find(|s| s.key == bob.signer.public()).unwrap();
        assert_eq!(renewed.about, b"bob, renewed");
        assert_eq!(seats.len(), 3);

        let hello = bob.seal(&id, b"new keys").unwrap();
        for member in [&mut alice, &mut carol] {
            assert!(matches!(member.open(&hello).unwrap(), Opened::Message { text, about, .. } if text == b"new keys" && about == b"bob, renewed"));
        }
        let back = alice.seal(&id, b"welcome back").unwrap();
        assert!(matches!(bob.open(&back).unwrap(), Opened::Message { text, .. } if text == b"welcome back"));
        // The state taken before reads none of it.
        assert_eq!(stolen.open(&commit).unwrap(), Opened::Removed { group: id.clone() });
        assert!(matches!(stolen.open(&back), Err(Error::NoGroup)));
        // Nothing is left of the renewal: a welcome again finds none asked.
        assert!(matches!(bob.rejoin(&id, &welcome), Err(Error::NotRenewing)));
        assert!(bob.renewing(&id).is_none());
    }

    #[test]
    fn a_renewal_whose_commit_comes_first_waits_for_its_welcome() {
        let (mut alice, mut bob, mut carol, id) = three();
        let package = bob.renewal(&id, b"bob").unwrap();
        let (commit, welcome) = alice.renew(&id, 1, &package).unwrap();
        assert_eq!(bob.open(&commit).unwrap(), Opened::Renewing { group: id.clone() });
        carol.open(&commit).unwrap();
        // What the others write meanwhile waits.
        let early = carol.seal(&id, b"while you were out").unwrap();
        assert_eq!(bob.open(&early).unwrap(), Opened::Later { group: id.clone() });
        let mut bob = kept(&bob);
        bob.rejoin(&id, &welcome).unwrap();
        assert!(matches!(bob.open(&early).unwrap(), Opened::Message { text, .. } if text == b"while you were out"));
        let reply = bob.seal(&id, b"back").unwrap();
        assert!(matches!(alice.open(&reply).unwrap(), Opened::Message { .. }));
    }

    #[test]
    fn only_the_member_renews_itself_and_only_from_its_keeper() {
        let (mut alice, mut bob, carol, id) = three();
        assert!(matches!(alice.renewal(&id, b"alice"), Err(Error::OwnLeaf)));
        let bobs = bob.renewal(&id, b"bob").unwrap();
        let carols = carol.renewal(&id, b"carol").unwrap();
        // A key package of another member, or for the keeper's own leaf, or one not from a renewal.
        assert!(matches!(alice.renew(&id, 1, &carols), Err(Error::NotTheMember)));
        assert!(matches!(alice.renew(&id, 0, &bobs), Err(Error::NotTheMember)));
        assert!(matches!(alice.renew(&id, 7, &bobs), Err(Error::NotTheMember)));
        assert!(matches!(bob.renew(&id, 2, &carols), Err(Error::NotAdmin)));
        // A welcome to another group, from one asked for nothing.
        let mut dave = Member::new(b"dave").unwrap();
        let other = dave.create().unwrap();
        let (_, welcome) = dave.add(&other, &[&bob.key_package().unwrap()]).unwrap();
        assert!(matches!(bob.rejoin(&id, &welcome), Err(Error::NotRenewing)));
        // A renewal asked again replaces the one before: the first key package no longer joins.
        bob.renewal(&id, b"bob").unwrap();
        let (_, stale) = alice.renew(&id, 1, &bobs).unwrap();
        assert!(bob.rejoin(&id, &stale).is_err());
    }

    #[test]
    fn a_member_taken_out_while_it_renews_is_out() {
        let (mut alice, mut bob, _carol, id) = three();
        bob.renewal(&id, b"bob").unwrap();
        let commit = alice.remove(&id, &[1]).unwrap();
        assert_eq!(bob.open(&commit).unwrap(), Opened::Removed { group: id.clone() });
        assert!(bob.renewing(&id).is_none());
    }

    #[test]
    fn the_keeper_renews_its_own_keys() {
        let (mut alice, mut bob, mut carol, id) = three();
        let mut stolen = kept(&alice);
        assert!(matches!(bob.self_update(&id, None), Err(Error::NotAdmin)));
        let commit = alice.self_update(&id, None).unwrap();
        for member in [&mut bob, &mut carol] {
            assert_eq!(member.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        }
        let hello = bob.seal(&id, b"hi").unwrap();
        assert!(matches!(alice.open(&hello).unwrap(), Opened::Message { .. }));
        assert!(matches!(carol.open(&hello).unwrap(), Opened::Message { .. }));
        // The state taken before cannot follow it.
        assert!(!matches!(stolen.open(&commit), Ok(Opened::Changed { .. })));
        assert!(!matches!(stolen.open(&hello), Ok(Opened::Message { .. })));
        // Who asked to leave goes with it.
        let leaving = carol.leave(&id).unwrap();
        for member in [&mut alice, &mut bob] {
            assert_eq!(member.open(&leaving).unwrap(), Opened::Leaving { group: id.clone(), sender: 2 });
        }
        let commit = alice.self_update(&id, None).unwrap();
        assert_eq!(carol.open(&commit).unwrap(), Opened::Removed { group: id.clone() });
        assert_eq!(bob.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
    }

    #[test]
    fn the_keeper_says_where_it_reads_now_with_its_new_keys() {
        let (mut alice, mut bob, mut carol, id) = three();
        // Members from before see the new `about` on the keeper's leaf, the same leaf and key.
        let key = alice.members(&id).unwrap().0[0].key.clone();
        let commit = alice.self_update(&id, Some(b"alice, moved")).unwrap();
        for member in [&mut bob, &mut carol] {
            assert_eq!(member.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
            let seats = member.members(&id).unwrap().0;
            assert_eq!((seats[0].leaf, seats[0].about.clone(), seats[0].key.clone()), (0, b"alice, moved".to_vec(), key.clone()));
        }
        let hello = alice.seal(&id, b"from the new queue").unwrap();
        assert!(matches!(bob.open(&hello).unwrap(), Opened::Message { sender: 0, about, .. } if about == b"alice, moved"));
        // Without one, what it said stays.
        let commit = alice.self_update(&id, None).unwrap();
        assert_eq!(carol.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        assert_eq!(carol.members(&id).unwrap().0[0].about, b"alice, moved");
        assert!(matches!(bob.self_update(&id, Some(b"bob")), Err(Error::NotAdmin)));
    }

    #[test]
    fn a_public_keeper_says_where_it_reads_now_with_the_key_made_for_the_group() {
        let mut alice = Member::new(b"a").unwrap();
        let mut bob = Member::new(b"b").unwrap();
        let alice_key = alice.new_signer().unwrap();
        let id = alice.create_public(&alice_key, b"alice", b"r", false).unwrap();
        let (_, package) = asking(&mut bob, b"bob");
        let (_, welcome) = alice.commit(&id, &[&package], &[], None).unwrap();
        bob.join(&welcome).unwrap();
        let commit = alice.self_update(&id, Some(b"alice, moved")).unwrap();
        assert_eq!(bob.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        let seats = bob.members(&id).unwrap().0;
        assert_eq!((seats[0].about.clone(), seats[0].key.clone()), (b"alice, moved".to_vec(), alice_key));
        assert_eq!(bob.rules(&id).unwrap().rules, b"r");
    }

    #[test]
    fn a_public_group_renews_too() {
        let mut alice = Member::new(b"a").unwrap();
        let mut bob = Member::new(b"b").unwrap();
        let key = alice.new_signer().unwrap();
        let id = alice.create_public(&key, b"alice", b"r", false).unwrap();
        let (bob_key, package) = asking(&mut bob, b"bob");
        let (_, welcome) = alice.commit(&id, &[&package], &[], None).unwrap();
        bob.join(&welcome).unwrap();

        let package = bob.renewal(&id, b"bob, renewed").unwrap();
        assert_eq!(Member::package_about(&package).unwrap(), (b"bob, renewed".to_vec(), bob_key.clone()));
        let (commit, welcome) = alice.renew(&id, 1, &package).unwrap();
        bob.rejoin(&id, &welcome).unwrap();
        let _ = bob.open(&commit);
        // Bob signs with the key made for the group still, and the rules stay.
        assert_eq!(bob.members(&id).unwrap().0[1].key, bob_key);
        assert_eq!(bob.rules(&id).unwrap().rules, b"r");
        let commit = alice.self_update(&id, None).unwrap();
        assert_eq!(bob.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        let (commit, _) = alice.commit(&id, &[], &[], Some((0, b"r2"))).unwrap();
        assert_eq!(bob.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        assert_eq!(bob.rules(&id).unwrap().rules, b"r2");
        let hello = bob.seal(&id, b"hi").unwrap();
        assert!(matches!(alice.open(&hello).unwrap(), Opened::Message { about, .. } if about == b"bob, renewed"));
    }

    #[test]
    fn a_public_group_of_the_most_members_fits_its_welcome_in_one_message() {
        // What a member says of itself there, as long as the app makes it.
        let about = |n: usize| format!("{{\"id\":\"{}\",\"sender\":\"{}\",\"relay\":\"wss://relay.example.org/erevos\",\"relayKey\":\"{}\",\"seal\":\"{}\",\"name\":\"Member number {n:>20}\"}}", "a".repeat(64), "b".repeat(48), "c".repeat(43), "d".repeat(43));
        let mut alice = Member::new(b"a").unwrap();
        let key = alice.new_signer().unwrap();
        let id = alice.create_public(&key, about(0).as_bytes(), &[b'r'; 4000], false).unwrap();
        let mut others: Vec<Member> = Vec::new();
        let mut welcome = Vec::new();
        for n in 1..MOST_MEMBERS {
            let mut member = Member::new(b"m").unwrap();
            let (_, package) = asking(&mut member, about(n).as_bytes());
            welcome = alice.commit(&id, &[&package], &[], None).unwrap().1;
            others.push(member);
        }
        assert_eq!(alice.members(&id).unwrap().0.len(), MOST_MEMBERS);
        // A relay takes 64 KiB in one message: the welcome, sealed for its member, fits.
        assert!(welcome.len() < 60_000, "{} bytes", welcome.len());
        others.last_mut().unwrap().join(&welcome).unwrap();
    }

    #[test]
    fn a_classic_key_package_says_what_it_said_before() {
        let bob = Member::new(b"bob").unwrap();
        let package = KeyPackageIn::tls_deserialize_exact(bob.key_package().unwrap()).unwrap().validate(&RustCrypto::default(), ProtocolVersion::Mls10).unwrap();
        assert_eq!(package.ciphersuite(), CLASSIC);
        let said: Vec<Ciphersuite> = package.leaf_node().capabilities().ciphersuites().iter().map(|c| Ciphersuite::try_from(*c).unwrap()).collect();
        assert_eq!(said, CLASSIC_SUITES);
        let package = KeyPackageIn::tls_deserialize_exact(bob.key_package_pq().unwrap()).unwrap().validate(&RustCrypto::default(), ProtocolVersion::Mls10).unwrap();
        assert_eq!(package.ciphersuite(), PQ);
    }

    #[test]
    fn a_post_quantum_group_talks_renews_and_takes_only_post_quantum_members() {
        let mut alice = Member::new(b"alice").unwrap();
        let bob = Member::new(b"bob").unwrap();
        let carol = Member::new(b"carol").unwrap();
        let id = alice.create_pq().unwrap();
        assert!(alice.pq(&id).unwrap());
        // An Erevos from before gives a classic key package: it does not go in.
        assert!(alice.add(&id, &[&carol.key_package().unwrap()]).is_err());
        let (_, welcome) = alice.add(&id, &[&bob.key_package_pq().unwrap(), &carol.key_package_pq().unwrap()]).unwrap();
        let (mut bob, mut carol) = (kept(&bob), kept(&carol));
        assert_eq!(bob.join(&welcome).unwrap(), id);
        assert_eq!(carol.join(&welcome).unwrap(), id);
        let mut alice = kept(&alice);
        assert!(bob.pq(&id).unwrap());

        let hello = bob.seal(&id, b"hello").unwrap();
        assert_eq!(bob.group_in(&hello).unwrap(), id);
        for member in [&mut alice, &mut carol] {
            assert_eq!(member.open(&hello).unwrap(), Opened::Message { group: id.clone(), sender: 1, about: b"bob".to_vec(), text: b"hello".to_vec() });
        }
        // A renewal stays post-quantum.
        let package = bob.renewal(&id, b"bob").unwrap();
        let (commit, welcome) = alice.renew(&id, 1, &package).unwrap();
        bob.rejoin(&id, &welcome).unwrap();
        assert_eq!(carol.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        assert!(bob.pq(&id).unwrap());
        let again = bob.seal(&id, b"again").unwrap();
        assert!(matches!(carol.open(&again).unwrap(), Opened::Message { text, .. } if text == b"again"));
        let commit = alice.self_update(&id, None).unwrap();
        assert_eq!(carol.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
    }

    // Alice's classic group with Bob and Carol, each with a post-quantum key package for it.
    fn moving() -> (Member, Member, Member, Vec<u8>, Vec<u8>, Vec<u8>) {
        let (alice, bob, carol, id) = three();
        let (bob_package, carol_package) = (bob.key_package_pq().unwrap(), carol.key_package_pq().unwrap());
        (alice, kept(&bob), kept(&carol), id, bob_package, carol_package)
    }

    #[test]
    fn a_classic_group_moves_to_a_post_quantum_one_and_keeps_its_id() {
        let (mut alice, mut bob, mut carol, id, bob_package, carol_package) = moving();
        assert!(!alice.pq(&id).unwrap());
        // Written in the classic group just before it moved.
        let before = carol.seal(&id, b"just before").unwrap();
        let welcome = alice.move_to(&id, &[&carol_package, &bob_package], true).unwrap();
        let mut alice = kept(&alice);
        assert!(alice.pq(&id).unwrap());
        bob.join_moved(&id, &welcome).unwrap();
        let mut bob = kept(&bob);
        assert!(bob.pq(&id).unwrap());
        assert_eq!(bob.members(&id).unwrap().0.len(), 3);

        // What Carol wrote before she moved still opens, as the same group.
        assert_eq!(alice.group_in(&before).unwrap(), id);
        for member in [&mut alice, &mut bob] {
            assert!(matches!(member.open(&before).unwrap(), Opened::Message { group, text, .. } if group == id && text == b"just before"));
        }
        carol.join_moved(&id, &welcome).unwrap();
        let mut carol = kept(&carol);

        let after = bob.seal(&id, b"post-quantum").unwrap();
        assert_ne!(Member::group_of(&after).unwrap(), id);
        assert_eq!(carol.group_in(&after).unwrap(), id);
        for member in [&mut alice, &mut carol] {
            assert_eq!(member.open(&after).unwrap(), Opened::Message { group: id.clone(), sender: 1, about: b"bob".to_vec(), text: b"post-quantum".to_vec() });
        }
        // The admin's commits are in the new group: one taking Carol out reaches her there.
        let commit = alice.remove(&id, &[2]).unwrap();
        assert_eq!(carol.open(&commit).unwrap(), Opened::Removed { group: id.clone() });
        assert_eq!(bob.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        // Settled, the classic group is gone: what comes for it opens nothing.
        bob.settle(&id).unwrap();
        let late = kept(&carol).seal(&id, b"late");
        assert!(late.is_err() || matches!(bob.open(&late.unwrap()).unwrap(), Opened::Nothing));
        // Forgotten, nothing of either is left.
        bob.forget(&id).unwrap();
        assert!(matches!(bob.members(&id), Err(Error::NoGroup)));
        assert_eq!(bob.now_of(&id), id);
        assert!(bob.provider.storage.values.read().unwrap().keys().all(|k| !k.starts_with(MOVED) && !k.starts_with(MOVED_FROM)));
    }

    #[test]
    fn a_newcomer_to_a_moved_group_knows_it_by_its_first_id() {
        let (mut alice, mut bob, _carol, id, bob_package, carol_package) = moving();
        let welcome = alice.move_to(&id, &[&bob_package, &carol_package], true).unwrap();
        bob.join_moved(&id, &welcome).unwrap();
        let mut dave = Member::new(b"dave").unwrap();
        let (commit, to_dave) = alice.add(&id, &[&dave.key_package_pq().unwrap()]).unwrap();
        assert_eq!(bob.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        assert_eq!(dave.join_as(&id, &to_dave, false).unwrap(), id);
        let mut dave = kept(&dave);
        assert!(dave.pq(&id).unwrap());
        let said = bob.seal(&id, b"welcome").unwrap();
        assert_eq!(dave.group_in(&said).unwrap(), id);
        assert!(matches!(dave.open(&said).unwrap(), Opened::Message { group, text, .. } if group == id && text == b"welcome"));
        let back = dave.seal(&id, b"thanks").unwrap();
        assert!(matches!(alice.open(&back).unwrap(), Opened::Message { group, text, .. } if group == id && text == b"thanks"));
        // Nor with a group of that id here already.
        let mut eve = Member::new(b"eve").unwrap();
        let (_, to_eve) = alice.add(&id, &[&eve.key_package_pq().unwrap()]).unwrap();
        let mine = eve.create().unwrap();
        eve.set_moved(&mine, None);
        assert!(matches!(eve.join_as(&mine, &to_eve, false), Err(Error::NotMoving)));
        // A group made so joins by its own id, as before.
        let small = alice.create_pq().unwrap();
        let mut fred = Member::new(b"fred").unwrap();
        let (_, to_fred) = alice.add(&small, &[&fred.key_package_pq().unwrap()]).unwrap();
        assert_eq!(fred.join_as(&small, &to_fred, false).unwrap(), small);
        // A private group is not taken for a public one.
        let mut gus = Member::new(b"gus").unwrap();
        let (_, to_gus) = alice.add(&small, &[&gus.key_package_pq().unwrap()]).unwrap();
        assert!(matches!(gus.join_as(&small, &to_gus, true), Err(Error::NotMoving)));
    }

    #[test]
    fn a_member_left_in_the_classic_group_is_put_in_the_moved_one_after_its_members_changed() {
        let (mut alice, mut bob, mut carol, id, bob_package, carol_package) = moving();
        // Dave joined the classic group, and the commit never reached Carol: the welcome that
        // moves the group, with Dave in it, never fits her classic group.
        let mut dave = Member::new(b"dave").unwrap();
        let (commit, to_dave) = alice.add(&id, &[&dave.key_package().unwrap()]).unwrap();
        bob.open(&commit).unwrap();
        dave.join(&to_dave).unwrap();
        let dave_package = dave.key_package_pq().unwrap();
        let welcome = alice.move_to(&id, &[&bob_package, &carol_package, &dave_package], true).unwrap();
        bob.join_moved(&id, &welcome).unwrap();
        assert!(matches!(kept(&carol).join_moved(&id, &welcome), Err(Error::NotMoving)));
        // Carol asks with a post-quantum key package from the classic group; the admin renews her leaf with it.
        let package = carol.renewal_moved(&id, b"carol").unwrap();
        let leaf = alice.members(&id).unwrap().0.iter().find(|m| m.about == b"carol").map(|m| m.leaf).unwrap();
        let (_, to_carol) = alice.renew(&id, leaf, &package).unwrap();
        carol.join_moved(&id, &to_carol).unwrap();
        let mut carol = kept(&carol);
        assert!(carol.pq(&id).unwrap());
        assert_eq!(carol.members(&id).unwrap().0.len(), 4);
        let said = alice.seal(&id, b"you are in").unwrap();
        assert!(matches!(carol.open(&said).unwrap(), Opened::Message { text, .. } if text == b"you are in"));
        // Its key package is used: the same welcome is not taken again.
        assert!(carol.provider.storage.values.read().unwrap().keys().all(|k| !k.starts_with(RENEWING_MOVED)));
        // None from the admin.
        assert!(alice.renewal_moved(&id, b"alice").is_err());
    }

    #[test]
    fn a_member_that_took_the_moving_welcome_after_asking_to_be_put_in_is_put_in_anew() {
        let (mut alice, mut bob, mut carol, id, bob_package, carol_package) = moving();
        let welcome = alice.move_to(&id, &[&bob_package, &carol_package], true).unwrap();
        carol.join_moved(&id, &welcome).unwrap();
        // Bob asks to be put in, then the moving welcome fits after all and he takes it.
        let package = bob.renewal_moved(&id, b"bob").unwrap();
        bob.join_moved(&id, &welcome).unwrap();
        // The admin, who heard his ask, puts him in anew: he waits for that welcome, and takes it.
        let (commit, again) = alice.renew(&id, 1, &package).unwrap();
        assert_eq!(bob.open(&commit).unwrap(), Opened::Renewing { group: id.clone() });
        assert_eq!(carol.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        bob.rejoin(&id, &again).unwrap();
        let mut bob = kept(&bob);
        assert!(bob.pq(&id).unwrap());
        let said = carol.seal(&id, b"still here").unwrap();
        assert!(matches!(bob.open(&said).unwrap(), Opened::Message { text, .. } if text == b"still here"));
        assert!(bob.provider.storage.values.read().unwrap().keys().all(|k| !k.starts_with(RENEWING_MOVED) && !k.starts_with(RENEWING)));
    }

    #[test]
    fn the_classic_group_left_behind_takes_no_commit() {
        let (mut alice, mut bob, _carol, id, bob_package, carol_package) = moving();
        // A commit the admin made in the classic group before it moved, come late.
        let (mut old_alice, _) = (kept(&alice), ());
        let stale = old_alice.self_update(&id, None).unwrap();
        let welcome = alice.move_to(&id, &[&bob_package, &carol_package], true).unwrap();
        bob.join_moved(&id, &welcome).unwrap();
        assert_eq!(bob.open(&stale).unwrap(), Opened::Nothing);
        assert!(bob.pq(&id).unwrap());
    }

    #[test]
    fn a_group_moves_only_with_every_member_and_from_its_admin() {
        let (mut alice, mut bob, mut carol, id, bob_package, carol_package) = moving();
        // Not without Carol, not with Bob twice, not with a classic key package, not by Bob.
        assert!(matches!(alice.move_to(&id, &[&bob_package], true), Err(Error::NotTheMember)));
        assert!(matches!(alice.move_to(&id, &[&bob_package, &bob_package], true), Err(Error::NotTheMember)));
        let classic = carol.key_package().unwrap();
        assert!(matches!(alice.move_to(&id, &[&bob_package, &classic], true), Err(Error::NotTheMember)));
        assert!(matches!(bob.move_to(&id, &[&carol_package], true), Err(Error::NotAdmin)));
        // Nor a stranger in Carol's place.
        let mallory = Member::new(b"carol").unwrap();
        assert!(matches!(alice.move_to(&id, &[&bob_package, &mallory.key_package_pq().unwrap()], true), Err(Error::NotTheMember)));

        // Bob's own group, with Carol and a stranger: Carol does not take it as Alice's moving.
        let stranger = Member::new(b"x").unwrap();
        let other = bob.create_pq().unwrap();
        let (_, not_alices) = bob.add(&other, &[&carol.key_package_pq().unwrap(), &stranger.key_package_pq().unwrap()]).unwrap();
        assert!(matches!(carol.join_moved(&id, &not_alices), Err(Error::NotMoving)));

        // Moved once, it does not move again; a welcome taken once is not taken again.
        let welcome = alice.move_to(&id, &[&bob_package, &carol_package], true).unwrap();
        assert!(matches!(alice.move_to(&id, &[&bob_package, &carol_package], true), Err(Error::NotMoving)));
        carol.join_moved(&id, &welcome).unwrap();
        assert!(carol.join_moved(&id, &welcome).is_err());
        let _ = stranger.key_package().unwrap();
    }

    #[test]
    fn what_came_from_before_the_move_says_the_leaf_its_member_has_now() {
        let mut alice = Member::new(b"alice").unwrap();
        let bob = Member::new(b"bob").unwrap();
        let carol = Member::new(b"carol").unwrap();
        let id = alice.create().unwrap();
        let (_, welcome) = alice.add(&id, &[&bob.key_package().unwrap(), &carol.key_package().unwrap()]).unwrap();
        let mut carol = kept(&carol);
        carol.join(&welcome).unwrap();
        // Bob leaves a gap at leaf 1: Carol is at 2 in the classic group, at 1 in the new one.
        let commit = alice.remove(&id, &[1]).unwrap();
        carol.open(&commit).unwrap();
        let before = carol.seal(&id, b"from leaf 2").unwrap();
        let welcome = alice.move_to(&id, &[&carol.key_package_pq().unwrap()], true).unwrap();
        assert_eq!(alice.open(&before).unwrap(), Opened::Message { group: id.clone(), sender: 1, about: b"carol".to_vec(), text: b"from leaf 2".to_vec() });
        carol.join_moved(&id, &welcome).unwrap();
        assert_eq!(carol.members(&id).unwrap().1, 1);
        // Taken out, nothing of the group is left with her, the classic one neither.
        let commit = alice.remove(&id, &[1]).unwrap();
        assert_eq!(carol.open(&commit).unwrap(), Opened::Removed { group: id.clone() });
        assert!(carol.load(&id).is_err());
        assert_eq!(carol.now_of(&id), id);
    }

    #[test]
    fn a_moved_group_keeps_through_bytes() {
        let (mut alice, mut bob, _carol, id, bob_package, carol_package) = moving();
        let welcome = alice.move_to(&id, &[&bob_package, &carol_package], true).unwrap();
        bob.join_moved(&id, &welcome).unwrap();
        let (mut alice, mut bob) = (kept(&alice), kept(&bob));
        let text = alice.seal(&id, b"kept").unwrap();
        assert!(matches!(bob.open(&text).unwrap(), Opened::Message { group, .. } if group == id));
        assert!(alice.pq(&id).unwrap() && bob.pq(&id).unwrap());
    }

    #[test]
    fn a_post_quantum_group_moves_back_to_a_classic_one_that_holds_more() {
        // From a classic group, moved, then back: the app knows it by its first id all along.
        let (mut alice, mut bob, mut carol, id, bob_package, carol_package) = moving();
        let welcome = alice.move_to(&id, &[&bob_package, &carol_package], true).unwrap();
        bob.join_moved(&id, &welcome).unwrap();
        carol.join_moved(&id, &welcome).unwrap();
        let first = carol.now_of(&id);
        let before = carol.seal(&id, b"while post-quantum").unwrap();
        // Not with post-quantum key packages, nor as the kind it is.
        assert!(matches!(alice.move_to(&id, &[&bob.key_package_pq().unwrap(), &carol.key_package_pq().unwrap()], false), Err(Error::NotTheMember)));
        assert!(matches!(alice.move_to(&id, &[&bob.key_package_pq().unwrap(), &carol.key_package_pq().unwrap()], true), Err(Error::NotMoving)));
        let welcome = alice.move_to(&id, &[&bob.key_package().unwrap(), &carol.key_package().unwrap()], false).unwrap();
        let (mut alice, mut bob) = (kept(&alice), kept(&bob));
        assert!(!alice.pq(&id).unwrap());
        bob.join_moved(&id, &welcome).unwrap();
        // What Carol wrote before she moved opens; the first classic group is gone.
        for member in [&mut alice, &mut bob] {
            assert!(matches!(member.open(&before).unwrap(), Opened::Message { group, text, .. } if group == id && text == b"while post-quantum"));
            assert!(member.load(&id).is_err() && member.load(&first).is_ok());
        }
        // Carol never got the welcome: put in with the key package she gives from where she is.
        let package = carol.renewal_moved(&id, b"carol").unwrap();
        let (commit, to_carol) = alice.renew(&id, 2, &package).unwrap();
        bob.open(&commit).unwrap();
        carol.join_moved(&id, &to_carol).unwrap();
        // A newcomer, with a classic key package.
        let mut dave = Member::new(b"dave").unwrap();
        let (commit, to_dave) = alice.add(&id, &[&dave.key_package().unwrap()]).unwrap();
        for member in [&mut bob, &mut carol] {
            assert_eq!(member.open(&commit).unwrap(), Opened::Changed { group: id.clone() });
        }
        dave.join_as(&id, &to_dave, false).unwrap();
        let mut dave = kept(&dave);
        let said = dave.seal(&id, b"in").unwrap();
        for member in [&mut alice, &mut bob, &mut carol] {
            assert!(matches!(member.open(&said).unwrap(), Opened::Message { group, text, .. } if group == id && text == b"in"));
        }
        // Settled, then forgotten: nothing of any of the three is left.
        for mut member in [bob, carol, dave] {
            member.settle(&id).unwrap();
            assert!(member.load(&first).is_err());
            assert!(member.members(&id).is_ok());
            member.forget(&id).unwrap();
            assert!(member.provider.storage.values.read().unwrap().keys().all(|k| ![MOVED, MOVED_FROM, MOVED_LAST].iter().any(|kind| k.starts_with(kind))));
        }
    }

    #[test]
    fn a_public_group_is_post_quantum_and_moves_to_a_classic_one_with_its_rules_and_its_keeper() {
        let mut alice = Member::new(b"a").unwrap();
        let key = alice.new_signer().unwrap();
        let id = alice.create_public(&key, b"alice", b"first", true).unwrap();
        assert!(alice.pq(&id).unwrap());
        let mut bob = Member::new(b"b").unwrap();
        let mut carol = Member::new(b"c").unwrap();
        let (bob_key, carol_key) = (bob.new_signer().unwrap(), carol.new_signer().unwrap());
        // A classic key package does not go in.
        assert!(alice.commit(&id, &[&bob.key_package_as(&bob_key, b"bob", false).unwrap()], &[], None).is_err());
        let packages = [bob.key_package_as(&bob_key, b"bob", true).unwrap(), carol.key_package_as(&carol_key, b"carol", true).unwrap()];
        let (_, welcome) = alice.commit(&id, &[&packages[0], &packages[1]], &[], None).unwrap();
        assert!(matches!(kept(&bob).join_as(&id, &welcome, false), Err(Error::NotMoving)));
        bob.join_as(&id, &welcome, true).unwrap();
        carol.join_as(&id, &welcome, true).unwrap();
        // Its keys are made new, and it is handed to Bob.
        let package = carol.renewal(&id, b"carol").unwrap();
        let (commit, again) = alice.renew(&id, 2, &package).unwrap();
        bob.open(&commit).unwrap();
        assert_eq!(carol.open(&commit).unwrap(), Opened::Renewing { group: id.clone() });
        carol.rejoin(&id, &again).unwrap();
        let (commit, _) = alice.commit(&id, &[], &[], Some((1, b"second"))).unwrap();
        for member in [&mut bob, &mut carol] {
            member.open(&commit).unwrap();
        }
        // Only Bob moves it now, each signing with the key made for the group.
        let of = |member: &Member, key: &[u8], about: &[u8]| member.key_package_as(key, about, false).unwrap();
        let (to_alice, to_carol) = (of(&alice, &key, b"alice"), of(&carol, &carol_key, b"carol"));
        assert!(matches!(alice.move_to(&id, &[&of(&bob, &bob_key, b"bob"), &to_carol], false), Err(Error::NotAdmin)));
        assert!(matches!(bob.move_to(&id, &[&to_alice, &carol.key_package().unwrap()], false), Err(Error::NotTheMember)));
        let welcome = bob.move_to(&id, &[&to_carol, &to_alice], false).unwrap();
        let (mut alice, mut bob, mut carol) = (kept(&alice), kept(&bob), kept(&carol));
        for member in [&mut alice, &mut carol] {
            member.join_moved(&id, &welcome).unwrap();
        }
        for member in [&alice, &bob, &carol] {
            assert!(!member.pq(&id).unwrap());
            let rules = member.rules(&id).unwrap();
            assert_eq!((rules.keeper, rules.rules), (ADMIN, b"second".to_vec()));
            assert_eq!(member.members(&id).unwrap().0.iter().map(|m| m.about.clone()).collect::<Vec<_>>(), [b"bob".to_vec(), b"alice".to_vec(), b"carol".to_vec()]);
        }
        // Settled, the key made for the group still signs there; someone new joins by its first id.
        for member in [&mut alice, &mut bob, &mut carol] {
            member.settle(&id).unwrap();
        }
        let mut dave = Member::new(b"d").unwrap();
        let (_, package) = asking(&mut dave, b"dave");
        let (commit, to_dave) = bob.commit(&id, &[&package], &[], None).unwrap();
        for member in [&mut alice, &mut carol] {
            member.open(&commit).unwrap();
        }
        dave.join_as(&id, &to_dave, true).unwrap();
        let said = carol.seal(&id, b"many now").unwrap();
        for member in [&mut alice, &mut bob, &mut dave] {
            assert!(matches!(member.open(&said).unwrap(), Opened::Message { group, text, .. } if group == id && text == b"many now"));
        }
        // Taken out, neither the group nor the key made for it is left.
        let commit = bob.commit(&id, &[], &[2], None).unwrap().0;
        assert_eq!(carol.open(&commit).unwrap(), Opened::Removed { group: id.clone() });
        assert!(carol.signer_kept(&carol_key).is_err());
    }

    #[test]
    fn a_post_quantum_public_group_of_the_most_members_fits_its_commits_in_one_message() {
        let about = |n: usize| format!("{{\"id\":\"{}\",\"sender\":\"{}\",\"relay\":\"wss://relay.example.org/erevos\",\"relayKey\":\"{}\",\"seal\":\"{}\",\"name\":\"Member number {n:>20}\"}}", "a".repeat(64), "b".repeat(48), "c".repeat(43), "d".repeat(43));
        let mut alice = Member::new(b"a").unwrap();
        let key = alice.new_signer().unwrap();
        let id = alice.create_public(&key, about(0).as_bytes(), &[b'r'; 4000], true).unwrap();
        let mut packages = Vec::new();
        for n in 1..MOST_PQ_MEMBERS {
            let mut member = Member::new(b"m").unwrap();
            let key = member.new_signer().unwrap();
            packages.push(member.key_package_as(&key, about(n).as_bytes(), true).unwrap());
        }
        let last = packages.pop().unwrap();
        alice.commit(&id, &packages.iter().map(Vec::as_slice).collect::<Vec<_>>(), &[], None).unwrap();
        // One comes and one goes, with the longest rules anew, in one commit.
        let (commit, welcome) = alice.commit(&id, &[&last], &[1], Some((ADMIN, &[b's'; 4000]))).unwrap();
        assert!(commit.len() < 62_000, "{} bytes", commit.len());
        assert!(welcome.len() < 150_000, "{} bytes", welcome.len());
    }

    #[test]
    fn a_post_quantum_group_of_the_most_members_fits_its_commits_in_one_message() {
        let mut alice = Member::new(&[b'a'; 400]).unwrap();
        let id = alice.create_pq().unwrap();
        let members: Vec<Member> = (1..MOST_PQ_MEMBERS).map(|_| Member::new(&[b'm'; 400]).unwrap()).collect();
        let packages: Vec<Vec<u8>> = members.iter().map(|m| m.key_package_pq().unwrap()).collect();
        let refs: Vec<&[u8]> = packages.iter().map(|p| p.as_slice()).collect();
        // All at once, as a group moving: that commit goes to no one, only its welcome.
        let (_, moved) = alice.add(&id, &refs).unwrap();
        let remove = alice.remove(&id, &[(MOST_PQ_MEMBERS - 1) as u32]).unwrap();
        let update = alice.self_update(&id, None).unwrap();
        let newcomer = Member::new(&[b'n'; 400]).unwrap();
        let (again, welcome) = alice.add(&id, &[&newcomer.key_package_pq().unwrap()]).unwrap();
        // The relay takes 64 KiB a message: room for its sealing, and the moving welcome's line.
        let renewing = members[3].key_package_pq().unwrap();
        for sent in [&remove, &update, &again] {
            assert!(sent.len() < 60_000, "{}", sent.len());
        }
        // Its welcomes go in pieces, four of 45 000 bytes at most.
        for sent in [&moved, &welcome] {
            assert!(sent.len() < 150_000, "{}", sent.len());
        }
        assert!(renewing.len() < 4_000);
    }

    #[test]
    fn a_damaged_length_is_refused_not_wrapped() {
        let bytes = [0xff, 0xff, 0xff, 0xff, 1, 2, 3];
        let mut rest: &[u8] = &bytes;
        assert!(take(&mut rest).is_err());
    }
}
