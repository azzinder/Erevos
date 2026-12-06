// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { MapOffer } from './map-list';

// The maps an outing needs (Outing.maps, chosen by its leader), on a member's phone: fetched by
// themselves once the member is in, on Wi-Fi only, a few minutes later by chance (so the members'
// phones do not all ask the server at once, which would show it who goes together), and only up to
// AUTO_MOST in all; on mobile data, or more than that, the outing's card asks, with the size. The
// leader chose the place, so fetching it says nothing of where the member is. A hidden place
// fetches nothing. The fetching itself is lib/maps.ts's.

/** How much an outing's maps may take when fetched by themselves; more is asked. */
export const AUTO_MOST = 200 * 1024 * 1024;
/** The wait before they start: up to this, by chance. */
export const AUTO_WAIT_MOST = 5 * 60_000;

/** Where an outing's maps are on this phone: all kept, some fetching, or missing (and how much). */
export type OutingMapsState =
  | { kind: 'ready' }
  | { kind: 'fetching'; got: number; of: number }
  // `have` of the `need` maps are on the phone, when some are and some are not.
  | { kind: 'missing'; size: number; offers: MapOffer[]; why: 'data' | 'large' | 'room' | 'none' | 'hidden'; have?: number; need?: number };

/** Which of `needed` are not kept: all must be, for the outing's maps to be ready. */
export function stillMissing(needed: string[], kept: Set<string>): string[] {
  return [...new Set(needed)].filter((id) => !kept.has(id));
}

/**
 * Which of an outing's maps go by themselves now: those not kept, offered by the server, if on
 * Wi-Fi, all of them together within AUTO_MOST and the room free; else why not, for the card.
 * `unlisted` counts those the server does not offer now: with any, the maps are not ready even once
 * the others came.
 */
export function autoPlan(
  needed: string[],
  kept: Set<string>,
  offers: MapOffer[],
  now: { wifi: boolean; free: number | null; hidden: boolean },
): { go: MapOffer[]; unlisted?: number } | { missing: MapOffer[]; size: number; why: 'data' | 'large' | 'room' | 'none' | 'hidden' } | { ready: true } {
  const want = stillMissing(needed, kept);
  if (want.length === 0) return { ready: true };
  const found = want.map((id) => offers.find((o) => o.id === id)).filter((o): o is MapOffer => !!o);
  const size = found.reduce((sum, o) => sum + o.size, 0);
  if (now.hidden) return { missing: found, size, why: 'hidden' };
  if (found.length === 0) return { missing: [], size: 0, why: 'none' };
  if (now.free !== null && size > now.free) return { missing: found, size, why: 'room' };
  if (size > AUTO_MOST) return { missing: found, size, why: 'large' };
  if (!now.wifi) return { missing: found, size, why: 'data' };
  const unlisted = want.length - found.length;
  return unlisted > 0 ? { go: found, unlisted } : { go: found };
}

/** A wait before the maps start, by chance, up to AUTO_WAIT_MOST. */
export function autoWait(random: number): number {
  return Math.floor(30_000 + random * (AUTO_WAIT_MOST - 30_000));
}
