// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { currentSpace } from '../lock/keys';
import { spaceQueues } from '../lock/queues-data';
import { loadCurrentSpaceData, loadSpaceData, updateSpaceData, type Queue } from '../lock/space-data';

import { leftAt, pushedQueues } from './push-queues';
import { fromHex, isPushExpired, isQueueNotFound, pushKey, relayHome, setPush, setPushes, toHex, type PushKeys, type Relay } from './relay';
import { spaceChats } from './space-chats';
import { t } from './i18n';
import type { StoreKey } from './store-key';

// How the relay is given a space's push address, and told to forget it, whatever makes the address:
// the browser's push service for the web app (lib/web-push.web.ts), or the owner's UnifiedPush app
// on Android (lib/web-push.ts). The relay pushes to it whenever a message comes into the space's
// queue (crates/erevos-relay/src/push.rs), with the device's keys for it, so a relay that counts
// puts in each push how many messages came, encrypted for this device. Off unless turned on, per
// space, for the space's own queue, the queues its groups and public groups say (lib/queue-move.ts)
// and its contacts' own queues (lib/push-queues.ts): never for hidden chats, nor for the queue the
// contact link names (a request shows when the app opens), nor for one the space moved away from.
// The relay is given the address for them all on one connection when Erevos starts, and after that
// only for the queues it was not given it for yet, or when the device changed the address
// (healPush). One the push service no longer takes, as the relay says, is made again: the relay is
// asked as Erevos shows again, every ASK_EVERY at most. Turned off when the relay cannot be told,
// it is told while the space stays open, every little while, or when it next opens.

/** The space a registration is for: the one open when it began. */
export type Mine = { space: number; key: StoreKey };

/** A push address, with the device's keys for it when it gave them. */
export type PushSub = { endpoint: string; keys?: PushKeys };

/**
 * What a check of notifications while closed found (checkPush): whether the device lets Erevos show
 * them, whether they are on in the space, whether the device has a push address for it, and of the
 * queues that push how many the server took it for, as it answered just now. Never the address.
 */
export type PushCheck = { allowed: boolean; on: boolean; address: boolean; given: number; of: number; at: number; problem: string | null };

/** What makes the push addresses, on this device. */
export type PushDevice = {
  /** Whether notifications while closed can be on here at all. */
  available: boolean;
  /** Whether the device lets Erevos show them now. */
  allowed(): boolean;
  /** The space's push address for the relay's key `key`: made if there is none, it was made for another key, or it is `gone`. */
  subscribe(mine: Mine, key: Uint8Array, gone: boolean): Promise<PushSub>;
  /** The space's push address as the device has it now, without making one; null when it has none. */
  current(mine: Mine): Promise<PushSub | null>;
  /** Notifications are off for the space, or could not be turned on: what the device keeps for them goes, as far as it should. */
  drop(mine: Mine): Promise<void>;
};

// The open space's chats, for its contacts' queues; none when they cannot open.
const contacts = () => spaceChats().then(({ e2e }) => e2e, () => null);

// The open space, or null when none is: a registration started for one is not finished for another.
function opened(): object | null {
  try {
    return currentSpace();
  } catch {
    return null;
  }
}

// The space's queues that push on the same relay as `queue`, its own (lib/push-queues.ts), as recipient ids in hex.
async function pushed(own: Relay, queue: Queue): Promise<string[]> {
  const { space, key } = currentSpace();
  const queues = await spaceQueues(space, key).load().catch(() => null);
  return pushedQueues(queue, queues, await contacts(), own.url);
}

function spaceRelay(url: string, token: string): Relay {
  return { url: url.trim(), token: token.trim() || undefined };
}

// How long before a relay that could not be told notifications are off is told again, while its
// space stays open: the first wait, twice as long after each, and the longest.
const LEFT_AGAIN = 60_000;
const LEFT_AGAIN_MOST = 15 * 60_000;

// How often at most the relay is asked whether it still takes the address it was given in this
// run, as Erevos shows again, by relay and address. In memory only, as `given`.
const ASK_EVERY = 10 * 60_000;

/** The relay's side of notifications while closed, for the push addresses `device` makes. */
export function pushFlow(device: PushDevice) {
  // The queues the relay took this device's push address for since Erevos started, by relay and
  // address with its keys: each is given it again only once Erevos starts again, or the address
  // changes. In memory only, as the ids open the queues on the relay's /read path.
  const given = new Map<string, Set<string>>();
  // One registration at a time: the receiver's, a move's and a tap's come close together.
  let line: Promise<unknown> = Promise.resolve();
  let leftTimer: ReturnType<typeof setTimeout> | undefined;
  const asked = new Map<string, number>();
  // When a queue that pushes was last found not given the address, by relay and address (healPush).
  const missed = new Map<string, number>();

  function inLine<T>(run: () => Promise<T>): Promise<T> {
    const next = line.then(run, run);
    line = next.catch(() => undefined);
    return next;
  }

  function givenAt(own: Relay, endpoint: string, keys: PushKeys | undefined): Set<string> {
    const at = `${relayHome(own.url)}\n${endpoint}\n${keys ? toHex(keys.p256dh) + toHex(keys.auth) : ''}`;
    let set = given.get(at);
    if (!set) given.set(at, (set = new Set()));
    return set;
  }

  // The relay no longer pushes for these: they are given the address again should they push again.
  function taken(queues: string[]): void {
    for (const set of given.values()) for (const r of queues) set.delete(r);
  }

  // Gives the relay the device's push address, made for the relay's key, for each of `queues` it
  // was not given it for yet. The first `needed` (the space's own queue, when notifications are
  // being turned on) must take it, before any other is asked; of the others, one the relay no
  // longer has (a contact's it lost, one made ahead that ran out unused) is left out, and the rest
  // still take it. Those it could not be given are asked again the next time (keepPush). When the
  // relay says the push service no longer takes the address, the device makes a new one, and they
  // are given it, once. The address is the space's own, `mine`'s.
  async function register(own: Relay, queues: string[], mine: Mine, needed = 0): Promise<string | null> {
    const key = await pushKey(own);
    if (!key) return t('Your server does not send notifications. It needs a newer version, set up with a push key.');
    if (await give(own, queues, needed, await device.subscribe(mine, key, false))) await give(own, queues, needed, await device.subscribe(mine, key, true), true);
    return null;
  }

  // Gives the relay the address `sub` as register says: true when the relay said it is gone.
  async function give(own: Relay, queues: string[], needed: number, sub: PushSub, again = false): Promise<boolean> {
    const done = givenAt(own, sub.endpoint, sub.keys);
    for (const r of queues.slice(0, needed)) {
      try {
        await setPush(own, fromHex(r), sub.endpoint, sub.keys);
      } catch (error) {
        if (!again && isPushExpired(error)) return true;
        throw error;
      }
      done.add(r);
    }
    const rest = queues.slice(needed).filter((r) => !done.has(r));
    // Out of reach: asked again at the next showing, not ASK_EVERY later (healPush's missed).
    const answers = await setPushes(own, rest.map(fromHex), sub.endpoint, sub.keys).catch(() => {
      missed.delete(`${relayHome(own.url)}\n${sub.endpoint}`);
      return [];
    });
    answers.forEach((error, i) => {
      if (!error) done.add(rest[i]);
    });
    return answers.some(isPushExpired);
  }

  // Whether notifications are on for the open space, and allowed.
  async function pushOn(): Promise<boolean> {
    if (!device.available || !device.allowed()) return false;
    return (await loadCurrentSpaceData().catch(() => null))?.push === true;
  }

  /** Turns notifications on for the open space, once the device is ready for them. Says what went wrong, or null. */
  async function turnOn(): Promise<string | null> {
    // This space's, as tapped: the line may be held a while, and another space open by then.
    const { space, key } = currentSpace();
    const at = opened();
    const data = await loadSpaceData(space, key);
    if (!data.url.trim() || !data.ownQueue) return t('Set up the server first, under Server.');
    const own = spaceRelay(data.url, data.token);
    const queue = data.ownQueue;
    try {
      const queues = await pushed(own, queue);
      const problem = await inLine(() => register(own, queues, { space, key }, 1));
      if (problem) return problem;
    } catch (error) {
      // Not on: the device keeps nothing for it.
      if (!data.push) await inLine(() => device.drop({ space, key })).catch(() => undefined);
      return t('Notifications could not be turned on: {reason}', { reason: error instanceof Error ? error.message : String(error) });
    }
    await updateSpaceData(space, key, { push: true, pushLeft: false });
    // Queues made ahead meanwhile were not given it, as notifications were not on yet.
    if (opened() === at) await keepPush(own, queue);
    return null;
  }

  // The open space's queues the relay may push for: those that push, and its contacts' that may
  // still have the address. Null when they cannot be worked out, the chats among them: without its
  // contacts' queues the relay would keep pushing for them.
  function mayPush(own: Relay, queue: Queue): Promise<string[] | null> {
    return Promise.all([pushed(own, queue), spaceChats()]).then(
      ([pushing, { e2e }]) => [...new Set([...pushing, ...leftAt(e2e, own.url)])],
      () => null,
    );
  }

  // The relay forgets the push address of `queues`: true once it did for each, or has no such queue.
  async function unregister(own: Relay, queues: string[]): Promise<boolean> {
    taken(queues);
    const answers = await setPushes(own, queues.map(fromHex), '');
    return answers.every((error) => !error || isQueueNotFound(error));
  }

  /** Turns notifications off for the open space: the relay forgets the push address of its queues,
   *  and of its contacts' queues that may still have it. Until it did, the space keeps `pushLeft`,
   *  and the relay is told again (tellLeft). */
  async function turnOff(): Promise<void> {
    const { space, key } = currentSpace();
    const at = opened();
    const data = await loadSpaceData(space, key);
    const relayed = Boolean(data.url.trim() && data.ownQueue);
    // Kept until the relay is told, so a turn-off cut short (Erevos closed meanwhile) is told when
    // the space next opens.
    await updateSpaceData(space, key, { push: false, pushLeft: relayed });
    await inLine(() => device.drop({ space, key })).catch(() => undefined);
    if (!data.url.trim() || !data.ownQueue) return;
    const own = spaceRelay(data.url, data.token);
    const queue = data.ownQueue;
    // Worked out now, for this space, as for turning them on; the own queue alone if they cannot be.
    const queues = await mayPush(own, queue);
    const told = await inLine(() => unregister(own, queues ?? [queue.recipientHex])).catch(() => false);
    const left = !told || !queues;
    await updateSpaceData(space, key, { pushLeft: left });
    if (left && at) tellLater(own, queue, at, LEFT_AGAIN);
  }

  function tellLater(own: Relay, queue: Queue, at: object, wait: number): void {
    clearTimeout(leftTimer);
    leftTimer = setTimeout(() => {
      if (opened() === at) void tellLeft(own, queue, Math.min(wait * 2, LEFT_AGAIN_MOST));
    }, wait);
  }

  // Turned off while the relay could not be told: it is told now, unless they were turned on again,
  // and while the space stays open, again a while later until it is.
  async function tellLeft(own: Relay, queue: Queue, wait = LEFT_AGAIN): Promise<void> {
    const at = opened();
    if (!device.available || !at) return;
    // This space's, as asked: another may be open once the relay answers.
    const { space, key } = currentSpace();
    const left = () => loadSpaceData(space, key).then((data) => !data.push && data.pushLeft, () => false);
    if (!(await left())) return;
    const queues = await mayPush(own, queue);
    const told = await inLine(async () => {
      // Another space open, or turned on again: nothing to tell now.
      if (opened() !== at || !(await left())) return true;
      if (!queues || !(await unregister(own, queues))) return false;
      await updateSpaceData(space, key, { pushLeft: false });
      return true;
    }).catch(() => false);
    if (!told && opened() === at) tellLater(own, queue, at, wait);
  }

  /** Gives the relay the push address when the space opens or its queues change, if notifications
   *  are on, for each queue that pushes and was not given it yet: a device may change the address,
   *  and a new queue has none. If they are off and the relay was not told yet, it is told. */
  async function keepPush(own: Relay, queue: Queue): Promise<void> {
    const at = opened();
    if (!(await pushOn())) return opened() === at ? tellLeft(own, queue) : undefined;
    const mine = currentSpace();
    await inLine(async () => {
      const queues = await pushed(own, queue);
      // Not if notifications were turned off, or another space opened, while it waited its turn.
      if (opened() === at && (await pushOn())) await register(own, queues, mine);
    }).catch(() => undefined);
  }

  /** Gives the relay the push address for queues made ahead for contacts (lib/queue-move.ts), if
   *  notifications are on, so a contact given one before the space opens again wakes the closed app. */
  async function addPush(own: Relay, queues: string[]): Promise<void> {
    const at = opened();
    if (queues.length === 0 || !(await pushOn())) return;
    const mine = currentSpace();
    await inLine(async () => {
      if (opened() === at && (await pushOn())) await register(own, queues, mine);
    }).catch(() => undefined);
    // A new address made meanwhile goes to the space's other queues too.
    await healPush();
  }

  /** Gives the relay the push address again (keepPush), if notifications are on, when the device's
   *  is not the one the space's own queue was given in this run (a device may change it, or drop
   *  it), when a queue that pushes was not given it (the relay could not be reached for it; every
   *  ASK_EVERY at most while it stays so), or when
   *  the device says it changed (`changed`). Else, every ASK_EVERY at most once the relay answered, it gives
   *  it for the own queue alone: a relay whose push service said the address is gone, which only
   *  the relay hears of, then says so (lib/relay.ts isPushExpired), and the device makes a new one
   *  for every queue. */
  async function healPush(changed = false): Promise<void> {
    // The space it is for: another may open while it waits its turn.
    const space = opened();
    if (!space || !(await pushOn())) return;
    const data = await loadCurrentSpaceData().catch(() => null);
    if (!data?.url.trim() || !data.ownQueue) return;
    const own = spaceRelay(data.url, data.token);
    const queue = data.ownQueue;
    const mine = currentSpace();
    // Looked at after a registration under way, which may give it.
    const stale = await inLine(async () => {
      if (changed) given.clear();
      // The space's own, or none yet: keepPush then makes it.
      const sub = changed ? null : await device.current(mine);
      if (!sub) return true;
      const done = givenAt(own, sub.endpoint, sub.keys);
      if (!done.has(queue.recipientHex)) return true;
      // A contact's or a group's queue the relay could not be given it for when the rest took it
      // (register leaves it for the next time): keepPush gives it now, the others not again.
      // Every ASK_EVERY at most: a queue the relay keeps refusing is not asked for at every showing.
      const asking = `${relayHome(own.url)}\n${sub.endpoint}`;
      if (opened() !== space) return false;
      const all = await pushed(own, queue).catch(() => null);
      if (all?.some((r) => !done.has(r)) && Date.now() - (missed.get(asking) ?? 0) >= ASK_EVERY) {
        missed.set(asking, Date.now());
        return true;
      }
      if (Date.now() - (asked.get(asking) ?? 0) < ASK_EVERY) return false;
      // Counted only once the relay answered: a network that failed is asked again the next time.
      const gone = await setPush(own, fromHex(queue.recipientHex), sub.endpoint, sub.keys).then(
        () => false,
        (error) => (isPushExpired(error) ? true : null),
      );
      if (gone === null) return false;
      asked.set(asking, Date.now());
      // Every queue is given the new address: the relay dropped this one from them all.
      if (gone) done.clear();
      return gone;
    }).catch(() => false);
    if (stale && opened() === space) await keepPush(own, queue);
  }

  /** Notifications Check (PUSH-04): gives the server the push address again for every queue that
   *  pushes, as if never given in this run, and says how many took it. Null when no space is open. */
  async function checkPush(): Promise<PushCheck | null> {
    const at = opened();
    if (!at) return null;
    const data = await loadCurrentSpaceData().catch(() => null);
    const allowed = device.available && device.allowed();
    const none = { allowed, on: data?.push === true, address: false, given: 0, of: 0, at: Date.now(), problem: null };
    if (!data?.push || !allowed || !data.url.trim() || !data.ownQueue) return none;
    const own = spaceRelay(data.url, data.token);
    const queue = data.ownQueue;
    const mine = currentSpace();
    return inLine(async () => {
      if (opened() !== at) return none;
      const queues = await pushed(own, queue);
      const before = await device.current(mine);
      if (before) givenAt(own, before.endpoint, before.keys).clear();
      let problem: string | null;
      try {
        problem = await register(own, queues, mine);
      } catch (error) {
        problem = error instanceof Error ? error.message : String(error);
      }
      const sub = await device.current(mine);
      const done = sub ? givenAt(own, sub.endpoint, sub.keys) : new Set<string>();
      return { allowed, on: true, address: sub !== null, given: queues.filter((r) => done.has(r)).length, of: queues.length, at: Date.now(), problem };
    }).catch((error) => ({ ...none, on: true, problem: error instanceof Error ? error.message : String(error) }));
  }

  /** The relay forgets the push address of a queue the space or a contact moved away from, so what comes there never wakes the closed app. */
  async function dropPush(own: Relay, queue: Queue): Promise<void> {
    if (!device.available) return;
    // Not when the relay was never given the address, nor told to forget it and not yet told.
    const data = await loadCurrentSpaceData().catch(() => null);
    if (data && !data.push && !data.pushLeft) return;
    taken([queue.recipientHex]);
    await setPush(own, fromHex(queue.recipientHex), '').catch(() => undefined);
  }

  return { pushOn, turnOn, turnOff, keepPush, addPush, healPush, dropPush, checkPush };
}
