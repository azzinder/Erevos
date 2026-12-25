// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Spare } from '../lock/e2e-data';
import { currentSpace } from '../lock/keys';
import { loadHiddenData, loadSpaceData, MORE_SPARES, updateHiddenData, updateSpaceData, type Queue, type SpaceData, type SpareRelay } from '../lock/space-data';
import type { SpareCode } from './contact-code';
import type { E2E } from './e2e';
import { toBase64Url } from './e2e';
import { CouponWaitError, couponStep, wantsCoupon } from './coupons';
import { lookNow } from './look-now';
import { dropPair, onlyTor, takePair } from './pair';
import { createQueue, fromHex, isQueueNotFound, receiveMessage, relayHeard, relayKey, RelayTokenError, toHex, waitForMessage, type Relay } from './relay';
import { briefLook } from './sleep-look';
import { ensureTor } from './tor';
import type { StoreKey } from './store-key';

// The space's backup relay, as Briar's Mailbox: a second relay (one at home, on a Raspberry Pi or
// an old computer, say) with a queue of its own. The contact link and every message say that
// queue beside the main one (lib/contact-code.ts, lib/e2e.ts), so a contact writes there while
// the main relay cannot be reached, and sends to contacts go through it when ours cannot
// (lib/space-chats.ts). The chat screen, or the receiver beside the other screens, takes what
// came there with each look. Each hidden place (lock/hidden.ts) can have one of its own, kept
// sealed with that place's key and never the space's: one relay seeing both queues would tie them
// together. A hidden place's is looked at only while it is open, as its key is in memory only then.
// A space can have up to MORE_SPARES more (SpaceData.spare.more), a list of home relays: each has a
// queue of its own, the contact link and messages say each after the first (Spare.more), a contact
// tries them in order, and each is looked at. Sends of this phone go through the first one ready
// when its own relay cannot be reached. An Erevos before the list reads only the first.
//
// A home relay may be reached only through Tor (SpareRelay.tor), files too, whatever the space's
// way, so it never sees this phone's address: Tor starts for it alone when the space's way is off.
// With no token typed, such a relay gives one for a coupon the space's relay signs blind
// (lib/coupons.ts), so neither relay can tell whose it is. Two spaces can then each use the
// other's relay as their home relay, and no relay ties them together.
//
// One taken by itself from the relay's pair (lib/pair.ts) goes as the space goes: straight in SPEED
// and ANONYMOUS, only through Tor in INVISIBLE, whichever it was when it was taken (homeTorOf).

// Messages taken from each backup queue in one look, at most.
const BATCH = 50;

type Ready = { url: string; relay: Relay; queue: Queue; said: Spare; auto: boolean };

/** Where a backup relay's settings are kept: the open space's, or a hidden place's. `of` stands for
 *  whose they are while they are open. `space`: the open space's own, which may take its relay's
 *  pair as its home relay (lib/pair.ts); never a hidden place's. */
export type SpareStore = { of: object; load: () => Promise<SpaceData>; update: (patch: Partial<SpaceData>) => Promise<void>; space?: boolean };

/** The open space's: this one's still when another opened while its home relay was asked, never that one's. */
export function spaceSpare(): SpareStore {
  const of = currentSpace();
  return { of, load: () => loadSpaceData(of.space, of.key), update: (patch) => updateSpaceData(of.space, of.key, patch), space: true };
}

/** A hidden place's, while it is open with its key. */
export function hiddenSpare(space: number, pocket: number, key: StoreKey): SpareStore {
  return { of: key, load: () => loadHiddenData(space, pocket, key), update: (patch) => updateHiddenData(space, pocket, key, patch) };
}

// The home relays ready this run, by store, then by place in the list (0 the first, 1.. its `more`).
const ready = new Map<object, Map<number, Ready>>();

/** Each home relay of what is kept, the first and then the others, in order. */
export function homeRelays(spare: SpareRelay): SpareRelay[] {
  const { more, ...first } = spare;
  return [first, ...(more ?? []).filter((one) => one.url.trim())];
}

// What is kept, with the home relay at `at` changed.
function withAt(spare: SpareRelay, at: number, next: SpareRelay): SpareRelay {
  const list = homeRelays(spare);
  list[at] = next;
  const [first, ...more] = list;
  return more.length > 0 ? { ...first, more } : first;
}

function readyIn(store: SpareStore): Ready[] {
  const known = ready.get(store.of);
  return known ? [...known.entries()].sort(([a], [b]) => a - b).map(([, one]) => one) : [];
}

/** The backup relay to send through when the relay cannot be reached: the first home relay ready, if any. */
export function spareBackup(store: SpareStore = spaceSpare()): Relay | undefined {
  return readyIn(store)[0]?.relay;
}

/** What to say of the backup queues, once ready: the first one's sender id, relay and relay key,
 *  with the others ready after it (`more`). Null while none is. */
export function spareSaid(store: SpareStore = spaceSpare()): Spare | null {
  const [first, ...more] = readyIn(store).map((one) => one.said);
  if (!first) return null;
  return more.length > 0 ? { ...first, more } : first;
}

/** The backup queues a contact link gives, from what the chat says of them. */
export function spareCode(spare: Spare | null): SpareCode | undefined {
  if (!spare) return undefined;
  const code = (one: Spare): SpareCode => ({ senderHex: one.sender, relayUrl: one.relay, relayKey: one.relayKey || undefined });
  return spare.more?.length ? { ...code(spare), more: spare.more.map(code) } : code(spare);
}

/** Lets go of one place's backup relays, when an address changes or its hidden place closes, or,
 *  with none named, of all of them, when the space closes. */
export function forgetSpare(store?: SpareStore): void {
  if (store) ready.delete(store.of);
  else ready.clear();
}

/** Saves the first backup relay, keeping the others; `tor`, as it was unless given. A new address gets a new queue there with the next look. */
export async function setSpareRelay(url: string, token: string, store: SpareStore = spaceSpare(), tor?: boolean): Promise<void> {
  const data = await store.load();
  const kept = keptFor(data.spare, { url, token, tor: tor ?? data.spare.tor === true });
  const { more } = data.spare;
  await store.update({ spare: more?.length ? { ...kept, more } : kept });
  forgetSpare(store);
}

// A home relay as given, with what was kept for its address: its queue, and a token from a coupon
// and the coupon waiting, while no other token is typed and it is still reached through Tor. One
// from the pair, taken straight and now set to go only through Tor, starts anew there, its queue
// too: whoever runs both relays may know whose the ones before are, and would know them again.
function keptFor(was: SpareRelay | undefined, given: { url: string; token: string; tor?: boolean }): SpareRelay {
  const url = given.url.trim();
  const same = !!was && was.url.trim() === url;
  const tor = given.tor === true;
  const token = given.token.trim();
  // One Erevos set from the relay's pair stays so while no other token is typed, through Tor or not.
  const auto = same && was.auto === true && (!token || (was.coupon !== undefined && token === was.token));
  if (auto && tor && was.tor !== true) return { url, token: '', queue: null, tor: true, auto: true };
  const fromCoupon = same && (auto || (tor && was.tor === true)) && was.coupon !== undefined && (!token || token === was.token);
  return {
    url,
    token: fromCoupon ? was.token : token,
    queue: same ? was.queue : null,
    ...(tor ? { tor: true } : {}),
    ...(fromCoupon ? { coupon: was.coupon, ...(was.renew !== undefined ? { renew: was.renew } : {}) } : {}),
    ...(same && (auto || (tor && was.tor === true)) && !token && was.pending ? { pending: was.pending } : {}),
    ...(auto ? { auto: true } : {}),
  };
}

/**
 * Saves the list of home relays, the first one first: up to 1 + MORE_SPARES, each address once,
 * empty ones left out. One whose address stays keeps its queue; a new one gets a new queue there
 * with the next look.
 */
export async function setSpareRelays(list: { url: string; token: string; tor?: boolean }[], store: SpareStore = spaceSpare()): Promise<void> {
  const data = await store.load();
  const was = homeRelays(data.spare);
  const seen = new Set<string>();
  const next: SpareRelay[] = [];
  for (const one of list) {
    const url = one.url.trim();
    if (!url || seen.has(url.toLowerCase()) || next.length > MORE_SPARES) continue;
    seen.add(url.toLowerCase());
    next.push(keptFor(was.find((w) => w.url.trim() === url), one));
  }
  const [first, ...more] = next;
  await store.update({ spare: first ? (more.length > 0 ? { ...first, more } : first) : { url: '', token: '', queue: null } });
  forgetSpare(store);
}

/** Whether the home relay `one` is reached only through Tor now: set so, or one from the pair in a
 *  space that goes all through Tor (INVISIBLE). */
export const homeTorOf = (one: SpareRelay, data: Pick<SpaceData, 'tor'>): boolean => one.tor === true || (one.auto === true && onlyTor(data));

/** Makes the backup queues now, where a home relay has none. Once each was tried, throws the first
 *  error of one that could not be reached. With `auto` false, the one from the relay's pair is left
 *  to the next look, which makes it ready beside it. */
export async function readySpare(store: SpareStore = spaceSpare(), auto = true): Promise<boolean> {
  const list = homeRelays((await store.load()).spare);
  let any = false;
  let failed: unknown = null;
  for (let at = 0; at < list.length; at++) {
    if (!auto && list[at].auto === true) {
      askSpareAgain(store);
      continue;
    }
    try {
      if (await prepare(store, at, list[at])) any = true;
    } catch (error) {
      failed ??= error;
    }
  }
  if (failed) throw failed;
  return any;
}

// The steps to a token from a coupon: the issuers, the coupon signed, and taken; once more should one be let go of.
const COUPON_STEPS = 4;

// The prepares under way for each store, by home relay: one at a time, so that two looks never have
// two coupons signed, nor one write over the other's.
const busy = new WeakMap<object, Map<string, Promise<Ready | null>>>();

// The backup queue on the home relay at `at`, made the first time, and what to say of it: its
// sender id, the relay and the relay's key. Null when there is no relay there.
function prepare(store: SpareStore, at: number, given: SpareRelay): Promise<Ready | null> {
  const url = given.url.trim();
  if (!url) return Promise.resolve(null);
  const mine = busy.get(store.of) ?? new Map<string, Promise<Ready | null>>();
  busy.set(store.of, mine);
  const before = mine.get(url);
  const run = (before ?? Promise.resolve(null)).catch(() => null).then(() => prepareNow(store, at, given, !!before));
  mine.set(url, run);
  const done = () => {
    if (mine.get(url) === run) mine.delete(url);
  };
  run.then(done, done);
  return run;
}

async function prepareNow(store: SpareStore, at: number, given: SpareRelay, waited: boolean): Promise<Ready | null> {
  const url = given.url.trim();
  let data = await store.load();
  // After another's turn, as that one left it.
  let spare = waited ? (homeRelays(data.spare).find((one) => one.url.trim() === url) ?? given) : given;
  const known = ready.get(store.of)?.get(at);
  const tor = homeTorOf(spare, data);
  const stands = () => !!known && known.url === url && known.queue.recipientHex === spare.queue?.recipientHex && (known.relay.token ?? '') === spare.token.trim() && !!known.relay.tor === tor;
  if (!wantsCoupon(spare) && stands()) return known!;
  if (tor) await ensureTor();
  // Through Tor the steps to a token wait for one another, so each look makes one at most; straight,
  // as one from the pair may be, they follow at once: its issuers, the coupon signed, and taken.
  const steps = tor || spare.auto !== true ? 1 : COUPON_STEPS;
  for (let i = 0; i < steps && wantsCoupon(spare); i++) {
    if (i > 0) {
      // As the space is now: turned off, or reached another way since, the next look goes on.
      data = await store.load();
      if (data.homeOff && spare.auto === true) return null;
      if (homeTorOf(spare, data) !== tor) return null;
    }
    // The space's own relay signs. In a space all through Tor, never straight, though it closed meanwhile.
    const primary: Relay | null = data.url.trim() ? { url: data.url.trim(), token: data.token.trim() || undefined, ...(onlyTor(data) ? { torOnly: true } : {}) } : null;
    const { next, waits } = await couponStep(spare, primary, undefined, undefined, tor, tor || spare.auto !== true);
    if (next) {
      // Kept after each step: cut short, the next look goes on from it, with no coupon lost.
      const from = spare;
      if (!(await keep(store, url, (one) => (sameLine(one, from) ? next : null)))) return null;
      spare = next;
    }
    if (waits && i === steps - 1 && !spare.token.trim()) throw new CouponWaitError();
    if (!waits && !next) break;
  }
  if (stands()) return known!;
  const relay: Relay = { url, token: spare.token.trim() || undefined, ...(tor ? { tor: true } : {}) };
  let queue = spare.queue;
  if (!queue) {
    const ids = await createQueue(relay);
    const made: Queue = { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) };
    queue = made;
    const from = spare;
    if (!(await keep(store, url, (one) => (sameLine(one, from) ? { ...one, queue: made } : null)))) return null;
  }
  const key = await relayKey(relay).catch(() => null);
  const next: Ready = { url, relay, queue, said: { sender: queue.senderHex, relay: url, relayKey: key ? toBase64Url(key) : '' }, auto: spare.auto === true };
  const all = ready.get(store.of) ?? new Map<number, Ready>();
  all.set(at, next);
  ready.set(store.of, all);
  return next;
}

// Changes the home relay at `url` as `change` says, where that address is now, should the list
// have changed meanwhile. False when it is there no more, or `change` gives null to leave it.
async function keep(store: SpareStore, url: string, change: (one: SpareRelay) => SpareRelay | null): Promise<boolean> {
  const data = await store.load();
  const list = homeRelays(data.spare);
  const now = list.findIndex((one) => one.url.trim() === url);
  const next = now >= 0 ? change(list[now]) : null;
  if (!next) return false;
  await store.update({ spare: withAt(data.spare, now, next) });
  return true;
}

// Whether the home relay kept is still the one a step set out from: not set anew on its screen
// meanwhile, as to go only through Tor, which what the step took would undo.
const sameLine = (one: SpareRelay, from: SpareRelay): boolean =>
  one.token.trim() === from.token.trim() && (one.tor === true) === (from.tor === true) && one.pending?.nonce === from.pending?.nonce && one.queue?.recipientHex === from.queue?.recipientHex;

/**
 * One look at the space's backup queues: says them to contacts from now on (E2E.setSpare), and
 * hands each message that came there to `take`, as one from the main queue. Says nothing when a
 * backup relay cannot be reached: the main relay's note says enough, and it is tried again.
 * `down`: the space's own relay did not answer this look, so contacts write to these meanwhile.
 *
 * The one taken from the relay's pair (SpareRelay.auto) is every space's, so it must hold up
 * nothing: a look never waits for it. It is made ready and asked whether something came beside the
 * looks (beside), now and then, and a look reads it only once it said that something did.
 */
export async function lookAtSpare(
  e2e: Pick<E2E, 'setSpare'>,
  take: (bytes: Uint8Array) => Promise<void>,
  stop: () => boolean,
  store: SpareStore = spaceSpare(),
  down = false,
): Promise<void> {
  let data = await store.load();
  // Turned off: the one taken from the pair goes at once.
  if (store.space && data.homeOff && (await dropPair(store, data).catch(() => false))) {
    forgetSpare(store);
    data = await store.load();
  }
  const list = homeRelays(data.spare);
  // One no longer in the list, or moved in it, is let go of.
  const known = ready.get(store.of);
  if (known) for (const at of [...known.keys()]) if (at >= list.length || known.get(at)?.url !== list[at].url.trim()) known.delete(at);
  const places: (Ready | null)[] = [];
  for (let at = 0; at < list.length; at++) if (list[at].auto !== true) places.push(await prepare(store, at, list[at]).catch(() => null));
  const side = store.space ? beside(store, down, stop) : null;
  // The look of the battery mode Sleep, before the phone sleeps again: a while for it, as nothing goes on after.
  if (side?.run && briefLook()) await Promise.race([side.run, new Promise<void>((resolve) => setTimeout(resolve, SLEEP_FOR))]);
  if (side?.came) {
    side.came = false;
    const at = list.findIndex((one) => one.auto === true);
    const place = at >= 0 ? ready.get(store.of)?.get(at) : undefined;
    if (place) places.push(place);
  }
  e2e.setSpare(spareSaid(store));
  for (const place of places) {
    if (!place) continue;
    const recipient = fromHex(place.queue.recipientHex);
    for (let i = 0; i < BATCH && !stop(); i++) {
      let bytes: Uint8Array | null;
      try {
        bytes = await receiveMessage(place.relay, recipient);
      } catch (error) {
        // The backup relay lost the queue: a new one, which contacts learn from the next message.
        if (isQueueNotFound(error)) await loseQueue(store, place);
        // What waits there is read once it answers again.
        else if (side && place.auto) side.failures++;
        break;
      }
      if (!bytes) break;
      // A whole batch and maybe more: the next look goes on with it.
      if (side && place.auto && i === BATCH - 1) side.came = true;
      try {
        await take(bytes);
      } catch {
        // This one is lost, as from the main queue; the next ones still come.
      }
    }
  }
}

async function loseQueue(store: SpareStore, place: Ready): Promise<void> {
  await keep(store, place.url, (one) => (one.queue?.recipientHex === place.queue.recipientHex ? { ...one, queue: null } : one)).catch(() => undefined);
  forgetSpare(store);
}

/** How often the home relay from the pair is asked whether something came, while the space's own relay
 *  answers; and while it does not, or did not a short while ago, when contacts write there. */
export const AUTO_EVERY = 5 * 60_000;
export const AUTO_DOWN_EVERY = 15_000;
const DOWN_FOR = 10 * 60_000;
/** After it could not be made ready or asked, how long until the next try, twice as long each time. */
const AUTO_RETRY = 60_000;
const AUTO_RETRY_MOST = 2 * 60 * 60_000;
// The most the look of the battery mode Sleep waits for it.
const SLEEP_FOR = 10_000;

// What goes on beside the looks for the home relay from the pair: the ask under way, when the next
// may start, how many failed in a row, whether something waits there, and when the space's own
// relay last did not answer.
type Beside = { run: Promise<void> | null; asked: number; failures: number; came: boolean; down: number };
const besides = new WeakMap<object, Beside>();

// Asks it when it is time, one ask at a time.
function beside(store: SpareStore, down: boolean, stop: () => boolean, now = Date.now()): Beside {
  const side = besides.get(store.of) ?? { run: null, asked: 0, failures: 0, came: false, down: 0 };
  besides.set(store.of, side);
  if (down) side.down = now;
  const isDown = side.down > 0 && now >= side.down && now - side.down < DOWN_FOR;
  const every = side.failures > 0 ? Math.min(AUTO_RETRY * 2 ** (side.failures - 1), isDown ? AUTO_RETRY : AUTO_RETRY_MOST) : isDown ? AUTO_DOWN_EVERY : AUTO_EVERY;
  if (side.run || stop() || (side.asked > 0 && now >= side.asked && now - side.asked < every)) return side;
  side.asked = now;
  const run: Promise<void> = askAuto(store)
    .then((came) => {
      side.failures = 0;
      if (!came) return;
      side.came = true;
      // The look that waits at the space's own relay goes on, to read it.
      lookNow();
    })
    .catch(() => {
      side.failures++;
    })
    .finally(() => {
      if (side.run === run) side.run = null;
    });
  side.run = run;
  return side;
}

/** Asks the home relay from the pair again with the next look: it was turned on, or its settings changed. */
export function askSpareAgain(store: SpareStore): void {
  const side = besides.get(store.of);
  if (side) Object.assign(side, { asked: 0, failures: 0 });
}

/** Waits until what goes on beside the looks for `store` ended: for the checks. */
export async function besideDone(store: SpareStore): Promise<void> {
  await besides.get(store.of)?.run;
}

// Takes the home relay from the pair, makes it ready, and asks whether something came there.
// The looks may stop meanwhile, as when a chat opens: it goes on, for those after them.
async function askAuto(store: SpareStore): Promise<boolean> {
  // The space's relay may name the home relay to take (lib/pair.ts).
  if (await takePair(store)) forgetSpare(store);
  const list = homeRelays((await store.load()).spare);
  const at = list.findIndex((one) => one.auto === true);
  if (at < 0) return false;
  let place: Ready | null;
  try {
    place = await prepare(store, at, list[at]);
    if (!place) return false;
    return await waitForMessage(place.relay, fromHex(place.queue.recipientHex), 0);
  } catch (error) {
    // Its token comes later, as it should (lib/coupons.ts): not a failure.
    if (error instanceof CouponWaitError) return false;
    const was = ready.get(store.of)?.get(at);
    if (was && isQueueNotFound(error)) await loseQueue(store, was);
    // It no longer takes the token, as when its operator took the line out: another with a new coupon.
    // The queue stays: it is reached with any token there.
    if (error instanceof RelayTokenError && error.sure) {
      await keep(store, list[at].url.trim(), (one) => (one.auto === true && one.token === list[at].token ? { url: one.url, token: '', queue: one.queue, ...(one.tor ? { tor: true } : {}), auto: true } : one)).catch(() => undefined);
      forgetSpare(store);
    }
    throw error;
  }
}

/** Whether the relay at `url` could not be reached a short while ago, and has not answered since. */
export function silentNow(url: string, now = Date.now()): boolean {
  const { answered, failed } = relayHeard(url);
  return failed > answered && now - failed < AUTO_EVERY;
}

/** `sends` with the backup relay as it is now: the same object while nothing changed, so a home relay
 *  that came, went or is reached another way is followed by the looks that keep `sends`. */
export function withBackup(sends: Relay, backup: Relay | undefined): Relay {
  const was = sends.backup;
  if (!backup && !was) return sends;
  if (backup && was && was.url === backup.url && (was.token ?? '') === (backup.token ?? '') && !!was.tor === !!backup.tor) return sends;
  const { backup: _was, ...rest } = sends;
  return backup ? { ...rest, backup: { ...backup, via: sends.via } } : rest;
}
