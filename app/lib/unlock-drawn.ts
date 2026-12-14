// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// For the log for testing (#220): how many times the home screen was drawn, and for how long in
// all, from the moment a password or a fingerprint opened the space that waited behind the
// password screen. Numbers only. Nothing is counted outside that moment.

let counting: { round: number; draws: number; ms: number } | null = null;
let rounds = 0;

/**
 * The space behind the password screen was just opened: the home screen's drawings are counted
 * from now. Says which opening this is, for unlockCounted.
 */
export function unlockCounts(): number {
  rounds += 1;
  counting = { round: rounds, draws: 0, ms: 0 };
  return rounds;
}

/** The home screen was drawn once, and it took this long (ms). */
export function homeDrew(ms: number): void {
  if (!counting) return;
  counting.draws += 1;
  counting.ms += Math.max(0, ms);
}

/** How many times it was drawn since the space opened, and for how long in all (ms). */
export function homeDraws(): { draws: number; ms: number } {
  return counting ? { draws: counting.draws, ms: Math.round(counting.ms) } : { draws: 0, ms: 0 };
}

/**
 * Opening `round` was counted long enough. Ends the counting only while it is still that opening's:
 * locked and opened again meanwhile, the next opening counts its own, and this one's time coming
 * must not end it, or it would say that nothing was drawn (FABLE! ν1). Whether it was still its own.
 */
export function unlockCounted(round: number): boolean {
  if (counting?.round !== round) return false;
  counting = null;
  return true;
}
