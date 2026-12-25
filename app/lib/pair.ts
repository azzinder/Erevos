// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { SpaceData, SpareRelay } from '../lock/space-data';
import { canCoupons, canTor } from './core';
import { relayPair, sameRelay, type Relay } from './relay';
import type { SpareStore } from './spare';

// The home relay a space takes by itself (SpaceData.homeOff turns it off). Its relay may name relays
// it is paired with (crates/erevos-relay coupons.rs, EREVOS_RELAY_PAIR): ones that take its coupons.
// A space with no home relay takes the first that is not its own relay as its home relay, with no
// token, so the coupon steps give it one (lib/coupons.ts) and nothing is typed. Every phone of the
// relay is told the same. Only the open space's, never a hidden place's, whose relays the space must
// not name.
//
// It is reached as the space reaches its own relay: straight in SPEED and ANONYMOUS, where the
// relays see the phone's address anyway, and only through Tor in INVISIBLE (lib/spare.ts homeTorOf),
// where neither relay can tell whose it is. With SpaceData.homeTor, only through Tor in every mode.
// So it needs Tor only then, and is there on every platform whose core makes coupons.
//
// A home relay set so (SpareRelay.auto) follows the pair: it goes for the new one when the relay
// names others, and when it became the space's own relay. One typed on the Home relay screen is the
// owner's and stays; removing the home relay there turns this off (app/home-relay.tsx). Turned off,
// the ones set so go.

/** How long what a relay said of its pair holds before it is asked again; and after a failure. */
const ASK_EVERY = 24 * 60 * 60_000;
const RETRY = 15 * 60_000;

const NONE: SpareRelay = { url: '', token: '', queue: null };

// What each space's relay last said of its pair while Erevos runs, by whose store it is: which
// relay, when, and the pair (null when it could not be asked).
const said = new WeakMap<object, { url: string; at: number; pair: string[] | null }>();

/** Whether a home relay can be taken from the relay's pair here: where the core makes coupons. */
export function pairHere(): boolean {
  return canCoupons();
}

/** Whether all of the space goes through Tor (INVISIBLE), so that nothing of it may ever go straight. */
export const onlyTor = (data: Pick<SpaceData, 'tor'>): boolean => data.tor === 'all';

/**
 * What the first home relay becomes, from what the space keeps and its relay's `pair`: the first of
 * the pair that is neither the space's relay nor already among its home relays, set by itself, and
 * only through Tor when the owner chose that; none for one set so that became the space's own relay with nothing to take instead.
 * Null to leave it as it is: turned off, the owner's own, or one of the pair still.
 */
export function pairChange(data: Pick<SpaceData, 'url' | 'homeOff' | 'homeTor' | 'stopped' | 'spare'>, pair: string[]): SpareRelay | null {
  if (data.homeOff || data.stopped > 0 || !data.url.trim()) return null;
  const first = data.spare;
  const has = !!first.url.trim();
  if (has && first.auto !== true) return null;
  const own = has && sameRelay(first.url, data.url);
  if (has && !own && pair.some((url) => sameRelay(url, first.url))) return null;
  const others = (first.more ?? []).map((one) => one.url);
  const pick = pair.find((url) => !sameRelay(url, data.url) && !others.some((other) => sameRelay(other, url)));
  if (pick) return has && sameRelay(pick, first.url) ? null : { url: pick, token: '', queue: null, ...(data.homeTor ? { tor: true } : {}), auto: true };
  // Nothing to take: one set so stays while the relay names nothing, unless it is the relay itself.
  return own ? NONE : null;
}

/**
 * One look at the pair of the space's relay, asked at most once a day while Erevos runs (`again`:
 * whatever was said): sets the first home relay as pairChange says, keeping the others. True when it
 * changed, and the home relays are then made ready again.
 */
export async function takePair(store: SpareStore, again = false, now = Date.now()): Promise<boolean> {
  if (!store.space) return false;
  const data = await store.load();
  if (data.homeOff) return dropPair(store, data);
  if (!pairHere() || ((data.homeTor || onlyTor(data)) && !canTor())) return false;
  const url = data.url.trim();
  if (data.stopped > 0 || !url || (data.spare.url.trim() && data.spare.auto !== true)) return false;
  const seen = said.get(store.of);
  let pair: string[];
  if (!again && seen && seen.url === url && now >= seen.at && now - seen.at < (seen.pair ? ASK_EVERY : RETRY)) {
    if (!seen.pair) return false;
    pair = seen.pair;
  } else {
    const relay: Relay = { url, token: data.token.trim() || undefined, ...(onlyTor(data) ? { torOnly: true } : {}) };
    try {
      pair = await relayPair(relay);
    } catch {
      said.set(store.of, { url, at: now, pair: null });
      return false;
    }
    said.set(store.of, { url, at: now, pair });
  }
  const next = pairChange(data, pair);
  if (!next) return false;
  // As it is now, should the owner have saved the Home relay screen meanwhile.
  const kept = await store.load();
  if (kept.homeOff || kept.url.trim() !== url || kept.spare.url.trim() !== data.spare.url.trim() || (kept.spare.url.trim() && kept.spare.auto !== true)) return false;
  const more = kept.spare.more ?? [];
  let spare: SpareRelay;
  if (next.url) spare = more.length > 0 ? { ...next, more } : next;
  else {
    const [head, ...rest] = more;
    spare = head ? (rest.length > 0 ? { ...head, more: rest } : head) : next;
  }
  await store.update({ spare });
  return true;
}

/**
 * The home relays set from the relay's pair (SpareRelay.auto) left out, the owner's own kept in
 * their order: what the space keeps with the switch off. True when one went.
 */
export async function dropPair(store: SpareStore, data?: Pick<SpaceData, 'spare'>): Promise<boolean> {
  const { spare } = data ?? (await store.load());
  const { more, ...first } = spare;
  const list = [first, ...(more ?? [])].filter((one) => one.url.trim());
  const kept = list.filter((one) => one.auto !== true);
  if (kept.length === list.length) return false;
  const [head, ...rest] = kept;
  await store.update({ spare: head ? (rest.length > 0 ? { ...head, more: rest } : head) : NONE });
  return true;
}
