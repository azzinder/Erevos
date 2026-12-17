// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Reach } from './road-reach';

// The DNS road that opens by itself (lib/vpn.ts): Erevos's own Soar server, ready in the app, used
// only while nothing else gets out: the server is not reached for a while, no Nostr server either,
// and the person's own VPN, if one is set, is not up. It closes again by itself: now and then it
// steps aside to see whether the usual way is open again, and opens again if it is not. Never in a
// space where anything goes through Tor, nor with "Never without the VPN": what those are for is
// that nothing goes out another way, and the road would. Self-contained (but
// for a type), so checks run it under plain Node.

/** Erevos's own Soar server (on the dojo server): the zone it answers for, and its public key. */
export const OUR_ROAD = { zone: 't.nekten.eu', key: 'bKxPM9IF3BmYboZvQpxgcqsiuZLaRApFLy1TR0CUQgA=' } as const;

/** How long nothing may be reached, at two looks or more, before the road opens. */
export const BLOCKED_AFTER_MS = 2 * 60_000;
export const BLOCKED_LOOKS = 2;
/** How long the road may take to reach the server or a Nostr server before it counts as no help. */
export const ROAD_HELPS_WITHIN_MS = 4 * 60_000;
/** After that, how long it stays closed before it may open again. */
export const ROAD_REST_MS = 30 * 60_000;
/** How long the road stays open, reaching, before it steps aside to see whether the usual way is back. */
export const ROAD_STEPS_ASIDE_MS = 20 * 60_000;
/** How often it is weighed. */
export const ROAD_LOOK_MS = 30_000;

export type RoadLook = {
  /** The switch is on, this build has the road, no space goes through Tor, no "Never without the VPN", no road of the person's own. */
  allowed: boolean;
  /** The person's own VPN is up, or starting (then it reaches, or is given its time, and the road is not for this). */
  vpnUp: boolean;
  /** The road opened by itself, and since when; null while it is closed. */
  since: number | null;
  reach: Reach;
  /** Until when it stays closed, after it was no help. */
  restUntil: number;
  now: number;
};

/** start: open the road. stay: as it is. close: it may not be open (switch off, Tor, Never without the VPN). rest: it did not help, closed for a while. aside: it helps, and steps aside to see whether the usual way is back. */
export type RoadStep = 'start' | 'stay' | 'close' | 'rest' | 'aside';

export function roadStep(look: RoadLook): RoadStep {
  const { reach, now } = look;
  if (look.since !== null) {
    if (!look.allowed) return 'close';
    const helped = reach.serverAt > look.since || reach.nostrAt > look.since;
    if (!helped) return now - look.since >= ROAD_HELPS_WITHIN_MS ? 'rest' : 'stay';
    return now - look.since >= ROAD_STEPS_ASIDE_MS ? 'aside' : 'stay';
  }
  if (!look.allowed || look.vpnUp || now < look.restUntil) return 'stay';
  const serverOut = reach.serverFailSince !== null && reach.serverFails >= BLOCKED_LOOKS && now - reach.serverFailSince >= BLOCKED_AFTER_MS;
  const nostrOut = reach.nostrOpen === 0 && now - reach.nostrAt >= BLOCKED_AFTER_MS;
  return serverOut && nostrOut ? 'start' : 'stay';
}
