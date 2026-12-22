// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { markStart } from './start-mark';
import { fromHex, randomBytes, toHex } from '../lib/crypto';
import { forgetFoundPlace } from '../lib/place-last';
import { reachAnew } from '../lib/road-reach';
import { closeKeys, keepKey, keyBytes, newKey, openKey, type StoreKey } from '../lib/store-key';

import { changeSlots, clearSlot, getSlot, setSlot, type SlotStore } from './slots';

// Every space has its own random 256-bit key, which seals what that space keeps on the phone
// (space-data.ts). A space that opens without a password keeps its key in the OS keystore.
// Behind a password the key is kept only sealed by that password (config.ts), so the space's
// data cannot be read without it.
//
// The keystore holds one key per password slot (slots.ts), a random one where no space opens
// without a password. A random key and a real one look the same, so only the lock config says
// which slot opens directly.
//
// On Android the key itself is only in the core while its space is open (lib/store-key.ts,
// docs/vault.md); one the keystore keeps passes through here on its way there and back.
//
// A space is the position of its password slot: 0 is the real one, 1 the space the second
// password opens, 2 the one a second password set inside that one opens, and so on.

export function newSpaceKey(): StoreKey {
  return newKey(randomBytes);
}

const HEX_KEY = /^[0-9a-f]{64}$/;

const STORE: SlotStore<string> = {
  key: 'erevos.space-keys',
  fake: () => toHex(randomBytes(32)),
  valid: (v): v is string => typeof v === 'string' && HEX_KEY.test(v),
};

/** The key in a space's slot: its key when it opens without a password (the lock config says), else a random one. */
export async function loadOpenKey(space: number): Promise<StoreKey> {
  return keepKey(fromHex(await getSlot(STORE, space)));
}

export async function saveOpenKey(space: number, key: StoreKey): Promise<void> {
  const bytes = keyBytes(key);
  const hex = toHex(bytes);
  bytes.fill(0);
  await setSlot(STORE, space, hex);
  // A space was made here: said outside the keystore (start-mark.ts).
  await markStart({ set: true });
}

/** The key leaves the keystore (it is now only sealed in its password slot): a random one takes its place. */
export async function deleteOpenKey(space: number): Promise<void> {
  await clearSlot(STORE, space);
}

/** No space opens without a password: every key leaves the keystore, whichever was left there. */
export async function deleteOpenKeys(): Promise<void> {
  await changeSlots(STORE, async () => STORE.fake());
}

let current: { space: number; key: StoreKey } | null = null;
const spaceListeners = new Set<(space: number | undefined) => void>();

/** Calls `listener` each time another space opens (its number), or the open one closes (undefined). */
export function onSpaceChange(listener: (space: number | undefined) => void): () => void {
  spaceListeners.add(listener);
  return () => spaceListeners.delete(listener);
}

/** The number of the space open now, or undefined. */
export const openSpaceNumber = (): number | undefined => current?.space;

/** The space that is open and its key, kept in memory while it is open. */
export function currentSpace(): { space: number; key: StoreKey } {
  if (!current) throw new Error('No space is open');
  return current;
}

export function setCurrentSpace(space: number | null, key?: StoreKey): void {
  // Where the phone was found stays with the space it was found in (lib/place-last.ts).
  const next = space === null || !key ? undefined : space;
  if (current?.space !== next) {
    forgetFoundPlace();
    // What its server did or did not reach was of that space, its Tor way too: not of the next (lib/road-reach.ts).
    reachAnew();
    // What is said only inside its space goes with it (a damaged page of its messages, damaged-files.ts).
    for (const listener of [...spaceListeners]) listener(next);
  }
  // The core keeps the open space's keys, and lets go of them a while after it closes (lib/store-key.ts).
  if (space === null || !key) closeKeys();
  else openKey(key);
  current = space === null || !key ? null : { space, key };
}

/** Whether a space is open now. */
export function spaceOpenNow(): boolean {
  return current !== null;
}
