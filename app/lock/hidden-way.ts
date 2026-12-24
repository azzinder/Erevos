// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { fromBase64, randomBytes, sameBytes, toHex, utf8Encode } from '../lib/crypto';
import { easyPattern, isPattern, patternText } from '../lib/pattern';
import { keyHash, keyHkdf, type StoreKey } from '../lib/store-key';

import { isSlot, ITER, SamePasswordError, sealSlot, trySlot, unusedSlot, type Slot } from './config';
import type { HiddenPlace } from './hidden';
import { POCKETS } from './sealed-file';
import { clearSlot, fillSlots, getSlot, setSlot, SLOTS, type SlotStore } from './slots';
import { assertNotLockedOut, countedCheck, oneCheckAtATime, recordWrongPassword, WAY_TRIES } from './tries';

// The way into hidden chats from the lock screen (lock/gate.tsx), with no password: a pattern
// drawn, or, for who hears the screen read and cannot draw one, a PIN given for the lock screen.
// It opens only the hidden chats it was set in; their space stays locked (app/_layout.tsx).
// Another one, set in the lock settings (app/security.tsx), opens the space itself: it is kept, tried
// and counted together with theirs, as one pocket more (SPACE_WAY).
//
// It is kept as the hidden chats' own PINs are (hidden.ts): a password slot per space and pocket,
// in 'erevos.hidden-way' (the first pocket) or 'erevos.hidden-way.<p>', there from the first start
// and random until one is set, sealing the hidden chats' key. The lock screen offers a pattern in
// every Erevos, and each one drawn is tried on every pocket of the space behind the lock, so
// neither what is kept, nor the time, nor what the screen says shows whether one is set.
//
// A pattern has far fewer forms than a good PIN. So its slot is not made from the pattern alone
// but with a value made from the space's key too: a copy of what the phone keeps gives nothing to
// guess at without that key, which only the space's password opens. For the same reason a pattern
// works only while the space goes on behind the lock, its key in memory as it always is then: not
// after Erevos starts anew, until the password or the fingerprint opened it once.
//
// The PIN that opens hidden chats from the search does not work on the lock screen by itself: it
// was set to stand behind the space's password. One for the lock screen is given on its own.
//
// Its wrong tries are counted apart (tries.ts WAY_TRIES), so they never make the password wait. No
// backup holds any of this, and a restore clears it (backup.ts): it is set again on each phone.

/** What opens the hidden chats at the lock: a pattern, or a PIN typed with a screen reader on. */
export type WayKind = 'pattern' | 'pin';

/** The least a PIN for the lock screen is long. */
export const WAY_PIN_LEAST = 6;

const WAY = 'erevos.hidden-way';
/** In place of a pocket: what opens the space itself, not hidden chats. Its slot seals the space's key. */
export const SPACE_WAY = POCKETS;
/** The keystore entries: one per pocket and one for the space itself, each with a slot for every space. */
export const WAY_KEYS: string[] = Array.from({ length: POCKETS + 1 }, (_, pocket) => (pocket ? `${WAY}.${pocket}` : WAY));

const stores: SlotStore<Slot>[] = WAY_KEYS.map((key) => ({ key, fake: () => unusedSlot(ITER), valid: isSlot }));

const SPACE_INFO = 'erevos hidden way v1';
const MARK_INFO = 'erevos hidden way mark v1:';

/** Every space up to `count` (and SLOTS) has a slot for each pocket, used or not. */
export async function prepareWays(count = SLOTS): Promise<void> {
  for (const store of stores) await fillSlots(store, count);
}

// What a slot is made from: the pattern or PIN, and a value only the space's key gives.
function secretOf(spaceKey: StoreKey, kind: WayKind, text: string): string {
  const own = keyHkdf(spaceKey, utf8Encode(SPACE_INFO));
  const secret = `${toHex(own)}:${kind}:${text}`;
  own.fill(0);
  return secret;
}

// A slot's salt says, only to who holds the hidden chats' key, what was set in it: half of it is
// random, the other half made from that key, the kind and the first half. To anyone else it is as
// random as an unused slot's.
const HALF = 8;
const markOf = (kind: WayKind, half: Uint8Array, hiddenKey: StoreKey) => keyHash(utf8Encode(`${MARK_INFO}${kind}:${toHex(half)}:`), hiddenKey).slice(0, HALF);

function saltFor(kind: WayKind, hiddenKey: StoreKey): Uint8Array {
  const half = randomBytes(HALF);
  const salt = new Uint8Array(HALF * 2);
  salt.set(half);
  salt.set(markOf(kind, half, hiddenKey), HALF);
  return salt;
}

/** Tries it on every pocket of the space and on the space itself, all of them every time, so it takes as long whatever opens. */
async function tryWays(space: number, spaceKey: StoreKey, kind: WayKind, text: string): Promise<HiddenPlace | null> {
  const secret = secretOf(spaceKey, kind, text);
  let found: HiddenPlace | null = null;
  for (let pocket = 0; pocket < stores.length; pocket++) {
    const key = await trySlot(await getSlot(stores[pocket], space), secret);
    if (key && !found) found = { key, pocket };
  }
  return found;
}

/**
 * What was drawn, or typed, on the lock screen in front of `space`: the hidden chats it opens, or
 * the space itself (`pocket` SPACE_WAY), or null. Counted (WAY_TRIES): throws LockedOutError
 * while it must wait, alike whether any is set.
 * `places`: false while Erevos's own chats are off (lib/modules.ts), when hidden chats open nowhere.
 */
export function openWay(space: number, spaceKey: StoreKey, kind: WayKind, text: string, places = true, now = Date.now()): Promise<HiddenPlace | null> {
  return countedCheck(
    WAY_TRIES,
    now,
    async () => {
      const place = await tryWays(space, spaceKey, kind, text);
      return places || place?.pocket === SPACE_WAY ? place : null;
    },
    (place) => !!place,
  );
}

/** openWay for a pattern, by its dots. */
export const openPattern = (space: number, spaceKey: StoreKey, path: readonly number[], places = true, now = Date.now()) =>
  openWay(space, spaceKey, 'pattern', patternText(path), places, now);

/** One that is too short, or too easy, to be set. The screens say so before. */
export class WeakWayError extends Error {
  constructor() {
    super('weakWay');
  }
}

/**
 * Sets what opens the open hidden chats `place` at the lock, or the space (`pocket` SPACE_WAY, with
 * its own key), in place of any set before. It must open nothing else there (SamePasswordError): as
 * that is told, it counts as a wrong try, or the pattern of another place could be found by guessing here.
 */
export function setWay(space: number, spaceKey: StoreKey, place: HiddenPlace, kind: WayKind, text: string, now = Date.now()): Promise<void> {
  return oneCheckAtATime(async () => {
    if (kind === 'pin' && [...text].length < WAY_PIN_LEAST) throw new WeakWayError();
    await assertNotLockedOut(now, WAY_TRIES);
    const other = await tryWays(space, spaceKey, kind, text);
    if (other && other.pocket !== place.pocket) {
      await recordWrongPassword(now, WAY_TRIES);
      throw new SamePasswordError();
    }
    await setSlot(stores[place.pocket], space, await sealSlot(secretOf(spaceKey, kind, text), place.key, ITER, saltFor(kind, place.key)));
  });
}

/** setWay for a pattern, by its dots. */
export async function setPattern(space: number, spaceKey: StoreKey, place: HiddenPlace, path: readonly number[], now = Date.now()): Promise<void> {
  if (!isPattern(path) || easyPattern(path)) throw new WeakWayError();
  await setWay(space, spaceKey, place, 'pattern', patternText(path), now);
}

/** Nothing opens the hidden chats in a space's `pocket`, or the space (SPACE_WAY), at the lock any more. */
export async function removeWay(space: number, pocket: number): Promise<void> {
  await clearSlot(stores[pocket], space);
}

/** What is set for the open hidden chats `place`, or for the space (SPACE_WAY), or null: told only to who holds their key. */
export async function wayOf(space: number, place: HiddenPlace): Promise<WayKind | null> {
  const salt = fromBase64((await getSlot(stores[place.pocket], space)).salt);
  if (salt.length !== HALF * 2) return null;
  const half = salt.slice(0, HALF);
  for (const kind of ['pattern', 'pin'] as const) if (sameBytes(markOf(kind, half, place.key), salt.slice(HALF))) return kind;
  return null;
}
