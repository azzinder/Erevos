// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Whether the screens move (#139): one answer for every effect. Motion effects on in Appearance
// (the look's `motion`) and the phone not asking for reduced motion (lib/reduce-motion.ts); while that
// is not known yet, nothing moves. With them off, everything is where it ends at once.

/** Whether effects run: chosen on, and the phone does not ask for less (reduce: null while unknown). */
export function moves(chosen: boolean, reduce: boolean | null): boolean {
  return chosen && reduce === false;
}

/** How long a step of an effect takes, once the effects are on: 0 when they are off. */
export function stepTime(on: boolean, ms: number): number {
  return on ? ms : 0;
}

/** The delay of the `i`th of a list of cards rising one after another (70 ms apart, the first eight only). */
export function riseDelay(i: number): number {
  return Math.min(i, 8) * 70;
}
