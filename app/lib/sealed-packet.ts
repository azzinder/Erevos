// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { hkdf } from '@noble/hashes/hkdf.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { decryptBytes, encryptBytes, sameBytes, utf8Encode } from './crypto';

// A conversation's packets sealed once more for the relay. A packet of the double ratchet carries
// its header in the clear (crates/erevos-core/src/ratchet.rs): the ratchet key and the counters.
// Every contact of a space writes to the same queue, so the relay could tell those packets apart
// by their ratchet key, and the phone, not knowing whose a packet is, tries it in every contact's
// conversations. So each phone gives each contact a key of its own for the packets they send it,
// inside the chat (`pk` in a message), and once a contact has it, it seals every packet to the
// phone with it:
//
//   [1, 4], a mark of 16 bytes, then the packet sealed with AES-256-GCM (its nonce first).
//
// The mark is an HMAC of the nonce, so the phone finds whose packet it is with one HMAC a contact,
// and opens it in that contact's conversations only. To the relay every sealed packet is random
// bytes, apart from its size. First packets, which start a conversation, are never sealed.
//
// The key a phone gives a contact is drawn from its account's keys and the contact's identity, so
// it is the same after a backup is restored, and the contact's copy stays good.
//
// What contacts send the endpoints of an account's device list (docs/multi-device.md) is sealed the
// same way, with the key the list gives with where each reads until that endpoint gives one of its
// own. That key too is each contact's own: the phone keeps one key for each entry (`seed`: a
// device's, which it said, or a random one for a place that fills the list) and gives each contact
// the key drawn from it and their identity (`entryKey`), so no contact, nor a relay that works with
// one, opens what another seals for that endpoint. A device finds whose a packet is with one HMAC a
// contact, as the phone does.
//
// One thing goes sealed so that is no packet of a conversation: a phone's newest prekeys, given to a
// contact outside any conversation once none of theirs opens here any more (lib/e2e.ts
// startAgainBroken, keysOffers), so they can start a new one with prekeys this phone still keeps:
//
//   [0, 1], when the prekeys were made and when this was said (each 8 bytes, ms, big-endian), the
//   identity's word that the bundle's signing key is its own (64 bytes), then the bundle.
//
// A bundle is signed by the signing key it carries, and says which identity it is of; only that
// identity's own word (XEdDSA with the identity key, crates/erevos-core bind.rs) says the signing key
// is its own. With it the prekeys are the contact's whoever holds the seal's key, so the seal adds
// nothing to that: it keeps the relay from telling it from a message, and says whose it is with
// one HMAC, as with any packet. No packet of a conversation starts with a zero (its version is 1),
// so an Erevos from before takes it for one of theirs that opens in none, and does nothing.

export const SEALED_PACKET = [1, 4];
const MARK = 16;
const NONCE = 12;
// GCM's tag.
const TAG = 16;
/** How much longer a packet is sealed than as it was. */
export const SEALED_OVERHEAD = 2 + MARK + NONCE + TAG;

export type PacketKeys = { mark: Uint8Array; seal: Uint8Array };

/** The keys a packet key gives: one for the mark, one for the seal. */
export function packetKeys(key: Uint8Array): PacketKeys {
  return {
    mark: hkdf(sha256, key, undefined, utf8Encode('erevos packet mark'), 32),
    seal: hkdf(sha256, key, undefined, utf8Encode('erevos packet seal'), 32),
  };
}

export function isSealedPacket(packet: Uint8Array): boolean {
  return packet.length > 2 + MARK + NONCE + TAG && packet[0] === SEALED_PACKET[0] && packet[1] === SEALED_PACKET[1];
}

/** `packet` sealed for the phone that gave this key. */
export function sealPacket(keys: PacketKeys, packet: Uint8Array): Uint8Array {
  const sealed = encryptBytes(keys.seal, packet);
  const mark = hmac(sha256, keys.mark, sealed.subarray(0, NONCE)).subarray(0, MARK);
  const out = new Uint8Array(2 + MARK + sealed.length);
  out.set(SEALED_PACKET);
  out.set(mark, 2);
  out.set(sealed, 2 + MARK);
  return out;
}

/** Whether a sealed packet was sealed with these keys: one HMAC, nothing opened. */
export function sealedWith(keys: PacketKeys, packet: Uint8Array): boolean {
  const nonce = packet.subarray(2 + MARK, 2 + MARK + NONCE);
  return sameBytes(hmac(sha256, keys.mark, nonce).subarray(0, MARK), packet.subarray(2, 2 + MARK));
}

/** The packet inside, or null when these keys do not open it. */
export function openPacket(keys: PacketKeys, packet: Uint8Array): Uint8Array | null {
  try {
    return decryptBytes(keys.seal, packet.subarray(2 + MARK));
  } catch {
    return null;
  }
}

const KEYS_PACKET = [0, 1];
const KEYS_BIND = 64;
const KEYS_HEAD = 2 + 8 + 8 + KEYS_BIND;

function putTime(out: Uint8Array, at: number, ms: number): void {
  const view = new DataView(out.buffer, out.byteOffset + at, 8);
  view.setUint32(0, Math.floor(ms / 2 ** 32));
  view.setUint32(4, ms >>> 0);
}

function timeAt(packet: Uint8Array, at: number): number {
  const view = new DataView(packet.buffer, packet.byteOffset + at, 8);
  return view.getUint32(0) * 2 ** 32 + view.getUint32(4);
}

/**
 * A phone's prekeys (`bundle`), made at `made` (ms, 0 for its link's own) and said at `at` (ms), as
 * they go inside a seal, with its identity's word that the bundle's signing key is its own (`bind`,
 * 64 bytes, lib/core.ts accountBind).
 */
export function keysPacket(bundle: Uint8Array, made: number, at: number, bind: Uint8Array): Uint8Array {
  if (bind.length !== KEYS_BIND) throw new Error('No word of whose the prekeys are');
  const out = new Uint8Array(KEYS_HEAD + bundle.length);
  out.set(KEYS_PACKET);
  putTime(out, 2, Math.max(0, Math.floor(made)));
  putTime(out, 10, Math.max(0, Math.floor(at)));
  out.set(bind, 18);
  out.set(bundle, KEYS_HEAD);
  return out;
}

/** What `keysPacket` put together, or null when what a seal held is none. */
export function readKeysPacket(packet: Uint8Array): { bundle: Uint8Array; made: number; at: number; bind: Uint8Array } | null {
  if (packet.length <= KEYS_HEAD || packet[0] !== KEYS_PACKET[0] || packet[1] !== KEYS_PACKET[1]) return null;
  return { bundle: packet.subarray(KEYS_HEAD), made: timeAt(packet, 2), at: timeAt(packet, 10), bind: packet.subarray(18, KEYS_HEAD) };
}

/** The key this account gives the contact with `identity` (hex) for the packets they send it. */
export function ownPacketKey(account: Uint8Array, identity: string): Uint8Array {
  return hmac(sha256, account, utf8Encode(`erevos packet key v1 ${identity}`));
}

/** The key a device list's entry whose kept key is `seed` gives the contact with `identity` (hex) for the packets they send that endpoint. */
export function entryKey(seed: Uint8Array, identity: string): Uint8Array {
  return hmac(sha256, seed, utf8Encode(`erevos entry key v1 ${identity}`));
}
