// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/**
 * What a chat does with its own account's secret, in one place (Rust core plan, piece 5): start
 * and accept conversations, sign, bind its bundle, make prekeys, and the keys it gives contacts
 * for their packets. The chat (lib/e2e.ts) holds this, not the secret's bytes, so that once the
 * core keeps the account behind a handle (pieces 1-2) only this file changes, and the account's
 * bytes no longer pass through JavaScript at each of these.
 *
 * accountKeys holds the bytes, as the chat did before, in a build without the vault;
 * vaultAccountKeys holds only the account as its place's vault sealed it, and goes through its
 * handle in the core (lib/core.ts withAccount), so the secret never comes back to JavaScript.
 */
import * as core from './core';
import { ownPacketKey } from './sealed-packet';

export interface AccountKeys {
  /** Its identity key. */
  identity(): Promise<Uint8Array>;
  /** Its signed public keys, for its contact link. */
  bundle(): Promise<Uint8Array>;
  /** Starts a conversation with the account of `bundle`: its first packet carries `plaintext`. */
  start(bundle: Uint8Array, plaintext: Uint8Array): Promise<core.Sealed>;
  /** Opens a first packet sent to this account, trying `prekeys` (newer ones) before its link's. */
  accept(packet: Uint8Array, prekeys?: Uint8Array[]): Promise<core.Opened>;
  /** Its Ed25519 signature of `message` under `context`. */
  sign(context: string, message: Uint8Array): Promise<Uint8Array>;
  /** Its ML-DSA signature of `message` under `context`. */
  signPq(context: string, message: Uint8Array): Promise<Uint8Array>;
  /** Its identity's word that its bundle's signing key is its own (core.accountBind). */
  bind(): Promise<Uint8Array>;
  /** Its ML-DSA key statement (core.accountPqKey). */
  pqKey(): Promise<Uint8Array>;
  /** Fresh prekeys signed by it: their secret, to keep, and their bundle. */
  newPrekeys(): Promise<{ secret: Uint8Array; bundle: Uint8Array }>;
  /** The key the contact with `identity` (hex, or 'endpoint') seals their packets to it with (lib/sealed-packet.ts). */
  packetKey(identity: string): Promise<Uint8Array>;
}

/** The account's keys from its secret's bytes, as the chat kept them (E2EData.account). */
export function accountKeys(account: Uint8Array): AccountKeys {
  return {
    identity: () => core.accountIdentity(account),
    bundle: () => core.accountBundle(account),
    start: (bundle, plaintext) => core.startConversation(account, bundle, plaintext),
    accept: (packet, prekeys = []) => core.acceptConversation(account, packet, prekeys),
    sign: (context, message) => core.accountSign(account, context, message),
    signPq: (context, message) => core.accountSignPq(account, context, message),
    bind: () => core.accountBind(account),
    pqKey: () => core.accountPqKey(account),
    newPrekeys: () => core.newPrekeys(account),
    packetKey: async (identity) => ownPacketKey(account, identity),
  };
}

const utf8 = (text: string) => new TextEncoder().encode(text);

/**
 * The account's keys as its place's open vault (named `vault`, lib/core.ts openVault) holds it,
 * `sealed` being the account as that vault sealed it (core.accountInVault). Conversations it starts
 * or takes come back sealed in that vault; prekeys it makes come back sealed, and those given to
 * `accept` kept as bytes from before are sealed for it first.
 */
export function vaultAccountKeys(vault: string, sealed: Uint8Array): AccountKeys {
  const use = <T>(call: (it: core.VaultCore, handle: Uint8Array) => Promise<T>) => core.withAccount(vault, sealed, call);
  return {
    identity: () => use((it, handle) => it.vaultAccountIdentity(handle)),
    bundle: () => use((it, handle) => it.vaultAccountBundle(handle)),
    start: async (bundle, plaintext) => {
      const made = core.keptNew(vault, await use((it, handle) => it.vaultConversationStart(handle, bundle, plaintext)));
      return { conversation: made.conversation, packet: made.rest };
    },
    accept: async (packet, prekeys = []) => {
      const sealedKeys = await core.prekeysInVault(vault, sealed, prekeys);
      const made = core.keptNew(
        vault,
        await use((it, handle) => (sealedKeys.length > 0 ? it.vaultConversationAcceptAny(handle, core.joinParts(sealedKeys), packet) : it.vaultConversationAccept(handle, packet))),
      );
      return { conversation: made.conversation, plaintext: made.rest };
    },
    sign: (context, message) => use((it, handle) => it.vaultAccountSign(handle, utf8(context), message)),
    signPq: (context, message) => use((it, handle) => it.vaultAccountSignPq(handle, utf8(context), message)),
    bind: () => use((it, handle) => it.vaultAccountBind(handle)),
    pqKey: () => use((it, handle) => it.vaultAccountPqKey(handle)),
    newPrekeys: async () => {
      const [secret, bundle] = core.splitParts(await use((it, handle) => it.vaultAccountPrekeys(handle)), 2);
      return { secret, bundle };
    },
    packetKey: (identity) => use((it, handle) => it.vaultAccountPacketKey(handle, utf8(identity))),
  };
}
