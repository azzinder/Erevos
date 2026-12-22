// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { decryptText, encryptText, fromHex, randomBytes, sealedText, textSealed, toHex } from '../lib/crypto';
import { secureGet, secureSet } from '../lib/secure';
import { asKept, copyKey, KeptKey, keptList, newKey, notGone, sameKey, sealKeptList, type StoreKey } from '../lib/store-key';

import { POCKETS } from './sealed-file';
import { SLOTS } from './slots';
import { opensHidden } from './space-data';

// Hidden chats that receive while they are closed (lib/place-receiver.ts): their switch, "Receive
// while closed", keeps their key with their space, in `erevos.keep.<space>`, sealed with the space's
// key: one key for each of its POCKETS pockets, the key of the hidden chats there when they receive,
// a random one of the same length otherwise. So whoever opens the space finds four keys whatever
// hidden chats it has, and cannot tell from them which pockets are set or which receive. Only the
// hidden chats' own entry tells a kept key from a random one, as it opens with it (opensHidden),
// which the open space's code tries for each pocket. A space whose entry is still sealed with a
// random key (prepareKeepEntries) gets one sealed with its own as it opens (keptPlaces), so neither
// does the entry say whether any switch was ever on.

const entry = (space: number) => `erevos.keep.${space}`;

const randomList = (): StoreKey[] => Array.from({ length: POCKETS }, () => newKey(randomBytes));

// Where the core keeps the keys, it writes and reads the list itself, so none of them is here.
function seal(key: StoreKey, list: StoreKey[]): string {
  const [by, ...kept] = [key, ...list].map(asKept);
  if (by instanceof KeptKey) return sealedText(sealKeptList(by, kept as KeptKey[]));
  return encryptText(by, JSON.stringify((kept as Uint8Array[]).map(toHex)));
}

// The space's keys, or null when its entry is missing, or sealed with another key.
async function load(space: number, key: StoreKey): Promise<StoreKey[] | null> {
  const raw = await secureGet(entry(space));
  if (!raw) return null;
  const by = asKept(key);
  if (by instanceof KeptKey) {
    try {
      return keptList(by, textSealed(raw), POCKETS);
    } catch (error) {
      notGone(error);
      return null;
    }
  }
  let kept: unknown;
  try {
    kept = JSON.parse(decryptText(by, raw));
  } catch {
    return null;
  }
  if (!Array.isArray(kept)) return null;
  return Array.from({ length: POCKETS }, (_, pocket) => {
    const hex = kept[pocket];
    return typeof hex === 'string' && /^[0-9a-f]{64}$/.test(hex) ? fromHex(hex) : randomBytes(32);
  });
}

/** Every space up to `count` (and SLOTS) has the entry, used or not: sealed with a random key until its space opens. */
export async function prepareKeepEntries(count = SLOTS): Promise<void> {
  for (let space = 0; space < Math.max(SLOTS, count); space++) {
    if (!(await secureGet(entry(space)))) await secureSet(entry(space), seal(newKey(randomBytes), randomList()));
  }
}

// Changes run one after another, each on what the one before left.
const writes = new Map<number, Promise<unknown>>();
const listeners = new Set<() => void>();

// `quiet`: no switch changed, so no one is told.
function change(space: number, key: StoreKey, update: (list: StoreKey[]) => StoreKey[], quiet = false): Promise<StoreKey[]> {
  const run = (writes.get(space) ?? Promise.resolve())
    .catch(() => undefined)
    .then(async () => {
      const list = update((await load(space, key)) ?? randomList());
      await secureSet(entry(space), seal(key, list));
      return list;
    });
  writes.set(space, run);
  return quiet ? run : run.finally(() => listeners.forEach((listener) => listener()));
}

/** Has the hidden chats in `pocket` receive while closed, with their key (`placeKey`), or no longer (null). */
export async function keepPlace(space: number, key: StoreKey, pocket: number, placeKey: StoreKey | null): Promise<void> {
  await change(space, key, (list) => list.map((kept, at) => (at === pocket ? (placeKey ? copyKey(placeKey) : newKey(randomBytes)) : kept)));
}

/** Whether the hidden chats in `pocket`, open with `placeKey`, receive while closed. */
export async function keepsPlace(space: number, key: StoreKey, pocket: number, placeKey: StoreKey): Promise<boolean> {
  const kept = (await load(space, key))?.[pocket];
  return !!kept && sameKey(kept, placeKey);
}

/**
 * The hidden chats of the open space that receive while closed: each pocket's kept key, tried on its
 * hidden chats' entry, every pocket every time. An entry still sealed with a random key is sealed
 * with the space's own first.
 */
export async function keptPlaces(space: number, key: StoreKey): Promise<{ pocket: number; key: StoreKey }[]> {
  let list = await load(space, key);
  if (!list) list = await change(space, key, (fresh) => fresh, true);
  const found: { pocket: number; key: StoreKey }[] = [];
  for (let pocket = 0; pocket < POCKETS; pocket++) if (await opensHidden(space, pocket, list[pocket])) found.push({ pocket, key: list[pocket] });
  return found;
}

/** Calls `listener` each time a pocket's switch changes. Returns how to stop. */
export function onKeptChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
