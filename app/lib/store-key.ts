// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';

// The storage keys: what a space and its hidden chats seal their files with. On Android they are
// kept in the Erevos core (crates/erevos-ffi/src/file_keys.rs, docs/vault.md), and the app holds a
// KeptKey for each, which says only which one: lib/crypto.ts has the core seal and open with it,
// and what is made from a key is made there. In a browser and on a computer the core's memory is in
// the page itself, so nothing would be gained: there a storage key stays its 32 bytes, as before.
// So what takes a storage key takes a StoreKey, either one, and never reads its bytes: what needs
// them for the system's own keeping (the keystore, a fingerprint's key) asks for keyBytes.

/** The core's calls for storage keys, each at once but those that make a password's key. A key is told by its number (4 bytes). */
export type FileKeys = {
  fileKeyAdd(key: Uint8Array): Uint8Array;
  fileKeyNew(nothing: Uint8Array): Uint8Array;
  fileKeyOut(number: Uint8Array): Uint8Array;
  fileKeyKeep(number: Uint8Array): Uint8Array;
  fileKeySeal(number: Uint8Array, data: Uint8Array): Uint8Array;
  fileKeyOpen(number: Uint8Array, sealed: Uint8Array): Uint8Array;
  fileKeyHash(number: Uint8Array, label: Uint8Array): Uint8Array;
  fileKeyFrom(number: Uint8Array, label: Uint8Array): Uint8Array;
  fileKeyHkdf(number: Uint8Array, info: Uint8Array): Uint8Array;
  fileKeySlotOpen(k: Uint8Array, salt: Uint8Array, cost: Uint8Array, check: Uint8Array, sealed: Uint8Array): Promise<Uint8Array>;
  fileKeySlotSeal(number: Uint8Array, k: Uint8Array, salt: Uint8Array, cost: Uint8Array): Promise<Uint8Array>;
  fileKeyListOpen(number: Uint8Array, sealed: Uint8Array, count: Uint8Array): Uint8Array;
  fileKeyListSeal(number: Uint8Array, numbers: Uint8Array): Uint8Array;
  fileKeysClose(nothing: Uint8Array): Uint8Array;
  fileKeysWipe(nothing: Uint8Array): Uint8Array;
};

/** Their names, every one of which a core has, or it keeps no storage keys. */
export const FILE_KEY_CALLS = [
  'fileKeyAdd',
  'fileKeyNew',
  'fileKeyOut',
  'fileKeyKeep',
  'fileKeySeal',
  'fileKeyOpen',
  'fileKeyHash',
  'fileKeyFrom',
  'fileKeyHkdf',
  'fileKeySlotOpen',
  'fileKeySlotSeal',
  'fileKeyListOpen',
  'fileKeyListSeal',
  'fileKeysClose',
  'fileKeysWipe',
] as const satisfies readonly (keyof FileKeys)[];

/** A storage key kept in the core: its number there. Two of the same key are the same object. */
export class KeptKey {
  readonly number: Uint8Array;
  /** The number as text, for a map's key: tells nothing of the key. */
  readonly name: string;

  constructor(number: Uint8Array, name: string) {
    this.number = number;
    this.name = name;
  }
}

/** A storage key: kept in the core, or its 32 bytes where the core keeps none. */
export type StoreKey = Uint8Array | KeptKey;

/**
 * The core let go of the key: its space closed a while ago. Never said as a wrong key (DecryptError),
 * so nothing that key sealed is taken for damaged, or for another's.
 */
export class KeyGoneError extends Error {
  constructor() {
    super('That space closed.');
    this.name = 'KeyGoneError';
  }
}

/**
 * For a catch that takes what does not open for another key's, or for damaged: throws again when it
 * is only that the core let go of the key, so nothing is then taken for empty, missing or left over.
 */
export function notGone(error: unknown): void {
  if (error instanceof KeyGoneError) throw error;
}

/** The password was right, and what its slot holds does not open: damaged. */
export class SlotDamagedError extends Error {}

// What the core says of these (crates/erevos-ffi/src/file_keys.rs GONE and SHUT).
const GONE = /that storage key is gone/;
const SHUT = /that does not open with this key/;
const NOTHING = new Uint8Array(0);

let keys: FileKeys | null = null;
const kept = new Map<string, KeptKey>();

/** Has storage keys kept in the core from now on (null: in the app, as bytes). */
export function setFileKeys(next: FileKeys | null): void {
  keys = next;
  kept.clear();
}

/** Whether storage keys are kept in the core. */
export const keepsKeys = (): boolean => keys !== null;

/** Runs a call of the core's with the key of a KeptKey; KeyGoneError when it is not there any more. */
function asked<T>(run: (keys: FileKeys) => T): T {
  if (!keys) throw new KeyGoneError();
  try {
    return run(keys);
  } catch (error) {
    if (error instanceof Error && GONE.test(error.message)) throw new KeyGoneError();
    throw error;
  }
}

// What a call gave, its own array: a native module's may be a view.
const own = (bytes: Uint8Array) => (bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));

function keptOf(number: Uint8Array): KeptKey {
  const bytes = own(number).slice();
  if (bytes.length !== 4) throw new Error('not a key of the core');
  const name = `kept:${new DataView(bytes.buffer, bytes.byteOffset).getUint32(0)}`;
  const known = kept.get(name);
  if (known) return known;
  const key = new KeptKey(bytes, name);
  kept.set(name, key);
  return key;
}

/** Has the core keep a storage key read as bytes, which are wiped here: they must be the caller's own. */
export function keepKey(bytes: Uint8Array): StoreKey {
  if (!keys) return bytes;
  const key = keptOf(asked((it) => it.fileKeyAdd(bytes)));
  bytes.fill(0);
  return key;
}

/** The key as the core keeps it, where it does: what the core seals a key into takes only such ones. Its bytes stay as they are. */
export const asKept = (key: StoreKey): StoreKey => (keys && !(key instanceof KeptKey) ? keepKey(key.slice()) : key);

/** A new storage key, random: made in the core where it keeps them, else from `random`. */
export function newKey(random: (length: number) => Uint8Array): StoreKey {
  return keys ? keptOf(asked((it) => it.fileKeyNew(NOTHING))) : random(32);
}

/** The key's bytes, a copy to wipe after: only for the system's own keeping (the keystore, a fingerprint's key). */
export function keyBytes(key: StoreKey): Uint8Array {
  return key instanceof KeptKey ? own(asked((it) => it.fileKeyOut(key.number))) : key.slice();
}

/** Whether two storage keys are the same one. */
export function sameKey(a: StoreKey, b: StoreKey): boolean {
  if (a instanceof KeptKey && b instanceof KeptKey) return a.name === b.name;
  const [x, y] = [a, b].map((key) => (key instanceof KeptKey ? keyBytes(key) : key));
  let diff = x.length ^ y.length;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ (y[i] ?? 0);
  if (a instanceof KeptKey) x.fill(0);
  if (b instanceof KeptKey) y.fill(0);
  return diff === 0;
}

/** A text that tells this key from others, for a map or a comparison kept in memory only: a kept key's says nothing of it. */
export function keyName(key: StoreKey): string {
  return key instanceof KeptKey ? key.name : Array.from(key, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** A copy for something that goes on after the caller lets go of its own (dropKey). A kept key has none. */
export const copyKey = (key: StoreKey): StoreKey => (key instanceof KeptKey ? key : key.slice());

/** Wipes a copy (copyKey). A kept key goes with its space (closeKeys). */
export function dropKey(key: StoreKey): void {
  if (!(key instanceof KeptKey)) key.fill(0);
}

/** SHA-256 of `label` and the key after it. */
export function keyHash(label: Uint8Array, key: StoreKey): Uint8Array {
  if (key instanceof KeptKey) return own(asked((it) => it.fileKeyHash(key.number, label)));
  const joined = new Uint8Array(label.length + key.length);
  joined.set(label);
  joined.set(key, label.length);
  const hash = sha256(joined);
  joined.fill(0);
  return hash;
}

/** A storage key made from another: keyHash, kept as `key` is. */
export function keyFrom(label: Uint8Array, key: StoreKey): StoreKey {
  return key instanceof KeptKey ? keptOf(asked((it) => it.fileKeyFrom(key.number, label))) : keyHash(label, key);
}

/** HKDF-SHA256 of the key, with no salt and `info`: 32 bytes. */
export function keyHkdf(key: StoreKey, info: Uint8Array): Uint8Array {
  return key instanceof KeptKey ? own(asked((it) => it.fileKeyHkdf(key.number, info))) : hkdf(sha256, key, undefined, info, 32);
}

/** Seals with a kept key: the nonce, then AES-256-GCM's (lib/crypto.ts encryptBytes). */
export const keptSeal = (key: KeptKey, data: Uint8Array): Uint8Array => own(asked((it) => it.fileKeySeal(key.number, data)));

/** Opens what keptSeal, or encryptBytes with the same key as bytes, sealed. */
export const keptOpen = (key: KeptKey, sealed: Uint8Array): Uint8Array => own(asked((it) => it.fileKeyOpen(key.number, sealed)));

const number4 = (n: number) => {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, n);
  return out;
};

/** The `count` keys of a list sealed with a kept key (lock/hidden-keep.ts), a random one where it holds none. */
export function keptList(key: KeptKey, sealed: Uint8Array, count: number): StoreKey[] {
  const numbers = own(asked((it) => it.fileKeyListOpen(key.number, sealed, number4(count))));
  return Array.from({ length: numbers.length / 4 }, (_, i) => keptOf(numbers.subarray(4 * i, 4 * i + 4)));
}

/** A list of kept keys, sealed with a kept key. */
export function sealKeptList(key: KeptKey, list: KeptKey[]): Uint8Array {
  const numbers = new Uint8Array(4 * list.length);
  list.forEach((one, i) => numbers.set(one.number, 4 * i));
  return own(asked((it) => it.fileKeyListSeal(key.number, numbers)));
}

/** What a password's slot (lock/config.ts) is made of or opened with: K, and Argon2id's salt and cost for A. */
export type SlotMake = { k: Uint8Array; salt: Uint8Array; cost: Uint8Array };

/**
 * The key a password slot holds, opened in the core, or null when K is not its password's;
 * SlotDamagedError when it is and the slot does not open. Only where the core keeps keys (keepsKeys).
 */
export async function openKeptSlot({ k, salt, cost }: SlotMake, check: Uint8Array, sealed: Uint8Array): Promise<KeptKey | null> {
  if (!keys) throw new KeyGoneError();
  let number: Uint8Array;
  try {
    number = own(await keys.fileKeySlotOpen(k, salt, cost, check, sealed));
  } catch (error) {
    if (error instanceof Error && SHUT.test(error.message)) throw new SlotDamagedError();
    throw error;
  }
  return number.length ? keptOf(number) : null;
}

/** A slot for a kept key, made in the core: its check, then its key as sealed. */
export async function sealKeptSlot(key: KeptKey, { k, salt, cost }: SlotMake): Promise<{ check: Uint8Array; sealed: Uint8Array }> {
  if (!keys) throw new KeyGoneError();
  let made: Uint8Array;
  try {
    made = own(await keys.fileKeySlotSeal(key.number, k, salt, cost));
  } catch (error) {
    if (error instanceof Error && GONE.test(error.message)) throw new KeyGoneError();
    throw error;
  }
  return { check: made.slice(0, 32), sealed: made.slice(32) };
}

/** A space opens with this key: the core keeps it, and those of its places, until closeKeys. */
export function openKey(key: StoreKey): void {
  if (key instanceof KeptKey) asked((it) => it.fileKeyKeep(key.number));
}

/**
 * The space closed: the core wipes its keys, and its places', each once nothing used it for a couple
 * of minutes, so what was being saved as it closed still is.
 */
export function closeKeys(): void {
  try {
    keys?.fileKeysClose(NOTHING);
  } catch {
    // The core did not answer: nothing more can be asked of it.
  }
}

/** Every storage key goes from the core at once: Erevos is wiping itself. */
export function wipeKeys(): void {
  try {
    keys?.fileKeysWipe(NOTHING);
  } catch {
    // The process ends right after.
  }
}
