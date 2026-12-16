// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Place } from './chat-parts';

// Where the phone was last found while Erevos ran, for anything (an SOS, a place sent, an outing's
// look, lib/place.ts findPlace), and when: kept in memory only, never written, for what the panic
// password sends (lib/panic-seal.ts).

let last: { place: Place; at: number } | null = null;

/** The phone was found at `place`, at `at`. */
export function foundAt(place: Place, at: number): void {
  if (!last || at >= last.at) last = { place, at };
}

/** Where the phone was last found while Erevos ran, if no longer ago than `within` (ms). */
export function lastFoundPlace(within: number, now = Date.now()): { place: Place; at: number } | null {
  return last && now - last.at <= within ? last : null;
}

/** Forgets it: as Erevos locks. */
export function forgetFoundPlace(): void {
  last = null;
}
