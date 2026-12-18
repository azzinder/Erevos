<!--
SPDX-FileCopyrightText: 2026 azzinder
SPDX-License-Identifier: AGPL-3.0-or-later
Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
-->

# The vault: secret keys kept in the core

`crates/erevos-ffi/src/vault.rs`, reached through `app/lib/core.ts` (`canVault`, `vaultCore`). Not audited.

Before the vault, the core kept nothing between calls: the app passed an account or a conversation
in as bytes (its secret keys, its ratchet) and kept the new bytes that came back. The core wipes
its own copies (zeroize), but the app's copies stay in JavaScript's memory until its garbage
collector takes them. With the vault, the secret keys of a space live in the core while the space
is open; the app holds only **handles** (numbers) and, to keep them in its files, **sealed states**
that only the core opens.

## Calls

- `vaultOpen(storageKey)` opens a vault with the space's storage key (32 bytes) and gives its number.
  `vaultClose(vault)` wipes its key and everything its handles held; `vaultCloseAll` closes them all
  (the app locking). `vaultForget(handle)` wipes one.
- Accounts: `vaultAccountNew`, `vaultAccountLoad(vault, sealed)`, and the calls of an account by its
  handle (`Bundle`, `Identity`, `Sign`, `SignPq`, `PqKey`, `Bind`, `Prekeys`, and `PacketKey`, the key it
  gives a contact for their packets, made from its bytes as `lib/sealed-packet.ts ownPacketKey` makes it). The newer prekeys come
  back sealed; `vaultConversationAcceptAny` takes them so.
- Conversations: `vaultConversationStart` / `Accept` / `AcceptAny` give a handle, the state sealed and
  the packet or plaintext; `Seal` and `Open` give the state sealed and the packet or plaintext;
  `Restored`, `Hold`, `EnablePq` the state sealed; `Pq`, `Peer` as before. `vaultConversationReseal(from,
  sealed, to)` seals a conversation's state again for another vault, as a chat moving between a space
  and its hidden chats needs.
- Bringing in what was kept before the vault, once: `vaultAccountImport`, `vaultConversationImport`
  (a handle, then the state sealed) and `vaultPrekeysImport`.
- Groups: a member's MLS state (crates/erevos-group, every group it is in) is one value that each
  group call takes and most give back changed, so it has no handle. `vaultGroup(vault, call, sealed,
  args)` opens the sealed state in the core, makes group call `call` (its name in the app, such as
  `groupSeal`) with `args` (the call's other values, joined as parts), and gives what the call gives
  with the state in it sealed again. `vaultGroupNew(vault, about)` makes a new one sealed,
  `vaultGroupImport(vault, state)` seals one kept as bytes, and `vaultGroupExport(vault, sealed)` gives
  it as bytes, only for handing the groups to another device of the account.

Every call that changes a conversation gives its new state sealed, for the app to keep in place of
the old one, as it kept the new bytes before. A packet that does not open leaves the conversation
as it was.

## Sealed states

`0xE7` (never the first byte of a state kept as bytes, which is 1, so the app tells the two
apart), a 24-byte nonce, then XChaCha20-Poly1305 of the state as `to_secret_bytes` gives it. The key
is HMAC-SHA256 of the storage key with `Erevos vault 1 seal key`, so it is never the key the app
seals its own files with. The associated data is `Erevos vault 1` and one byte for the kind of
state (`a` account, `c` conversation, `p` prekeys, `g` a member's groups), so one kind never loads as
another. A state
sealed under one storage key does not open under another.

## Where it helps less

- **Web and computer**: the core is WebAssembly, whose memory is a JavaScript array; the keys are
  out of the app's objects but not out of the page. When the core is set up again after a trap
  (`lib/core-guard.ts`), every vault is gone: the app opens them again from the sealed states.
- **Kotlin**: the Android module only passes bytes through (handles, sealed states, packets).

## How the app uses it

`lib/core.ts` keeps a vault open for each place whose chats are open (`openVault(tag, key, accounts)`,
the tag `holder:space`, from `lib/e2e.ts E2E.open`), with the place's own key. A conversation the
place's account (or its endpoint, on a linked device) starts or takes is brought into that vault
at once, and what the app keeps of it is its sealed state. `seal`, `open`, `restored`, `hold`,
`enablePq`, `pqOn` and `conversationPeer` take a sealed state (first byte `0xE7`) and go through
the vault: the handle of the state last given back is kept, and one not known is loaded in the
open vault that opens it. A state kept as bytes goes the old way, as in a build without the vault.
`E2E.open` seals once the place's conversations kept as bytes (`sealInVault`), its contacts' and
their endpoints'; `E2E.putIn` seals a chat moved in from another place again for this one's vault
(`moveToVault`). Closing the space (`app/_layout.tsx closeSpace`) closes every vault. The hidden
chats' vaults stay open while their space is, as their keys were in memory before.

`lib/core.ts` keeps neither a place's key nor its accounts' bytes: only a SHA-256 mark of each,
to find a vault open already and the accounts whose conversations go into it. The key itself is
kept only on the web, where the core set up again after a trap has lost its vaults and they are
opened anew with it (any the core still holds is closed first). A place whose conversations the
vault sealed does not open without the vault (a build without it, or the vault not opening): it
says to update Erevos rather than open with its chats not working.

The groups' MLS state goes the same way (`lib/groups.ts keepInVault`, from `lib/space-groups.ts
openGroups`, with the vault of the chats' place): one kept as bytes is sealed once as the groups
open; a new one is made in the vault; every group call in `lib/core.ts` passes a sealed state to
`vaultGroup` and one kept as bytes to the call itself. Handing the groups to another device
(`moveOut`) gives the state as bytes, as it went before, and the device that takes it (`takeIn`)
seals it in its own vault. What else the groups keep (the secret group messages to this phone are
sealed to, a public group door's secret) is still kept as bytes.

The account is kept in the vault too (step 5): `E2E.open` seals one kept as bytes once, a new
place makes it sealed, and every use (identity, bundle, signatures, prekeys, packet keys, new
conversations) goes by its handle through `lib/account-keys.ts`. A linked device's own endpoint
(step 6) is kept the same way. Conversations of linked devices' own links
(`lock/devices-data.ts`) are still kept as bytes. Backups keep the files as they are together
with the spaces' keys, so sealed states open again after a restore. An older Erevos cannot read
a sealed state: going back to one means those chats start anew.

## Steps

1. The vault in the core, with its checks (this). 2. The bridge (`lib/core.ts`, Android, web).
3. Storage form 2: each conversation kept as its sealed state, brought over once from the old form.
4. Conversations through handles in `lib/e2e.ts`. 5. The account through its handle. 6. Backups,
linked devices and moving to a new phone exported from inside the core. 7. Wiping bytes in JavaScript
where they still pass. 8. The storage key made and kept in the core. 9. Groups (OpenMLS) alike.
