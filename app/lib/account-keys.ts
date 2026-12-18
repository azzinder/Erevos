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
 * Today it holds the bytes, as the chat did before.
 */
import * as core from './core';
import { ownPacketKey } from './sealed-packet';

export interface AccountKeys {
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
  /** The key the contact with `identity` (hex) seals their packets to it with (lib/sealed-packet.ts). */
  packetKey(identity: string): Uint8Array;
}

/** The account's keys from its secret's bytes, as the chat kept them (E2EData.account). */
export function accountKeys(account: Uint8Array): AccountKeys {
  return {
    start: (bundle, plaintext) => core.startConversation(account, bundle, plaintext),
    accept: (packet, prekeys = []) => core.acceptConversation(account, packet, prekeys),
    sign: (context, message) => core.accountSign(account, context, message),
    signPq: (context, message) => core.accountSignPq(account, context, message),
    bind: () => core.accountBind(account),
    pqKey: () => core.accountPqKey(account),
    newPrekeys: () => core.newPrekeys(account),
    packetKey: (identity) => ownPacketKey(account, identity),
  };
}
