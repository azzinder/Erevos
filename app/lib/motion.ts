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

/** The width of the actions a row swiped to the left shows (Mute and Archive, 80 each). */
export const SWIPE_ACTIONS = 160;
/** How far the finger goes to the side before a row follows it, and not the tabs or the list. */
export const SWIPE_START = 14;

/**
 * Whether a row swiped `dx` to the side (left is negative), at speed `vx`, stays open on its
 * actions when the finger lets go: past half of them, or a quick flick to the left.
 */
export function swipeOpens(dx: number, vx: number, wasOpen: boolean): boolean {
  const at = (wasOpen ? -SWIPE_ACTIONS : 0) + dx;
  if (vx < -0.5) return true;
  if (vx > 0.5) return false;
  return at < -SWIPE_ACTIONS / 2;
}

/** How far a row follows the finger: to the left as far as its actions and a little more, slower past them. */
export function swipeOffset(dx: number, wasOpen: boolean): number {
  const at = (wasOpen ? -SWIPE_ACTIONS : 0) + dx;
  if (at > 0) return 0;
  if (at < -SWIPE_ACTIONS) return -SWIPE_ACTIONS + (at + SWIPE_ACTIONS) * 0.3;
  return at;
}

/**
 * How a screen comes in (#139 Ε5): with the effects on, from the right, and the bar's own screens
 * (Calls, Contacts, Collection, Devices) by fading in place of the one before, as tabs do; off, at once.
 */
export function screenAnimation(on: boolean, name: string): 'slide_from_right' | 'fade' | 'none' {
  if (!on) return 'none';
  return BAR_SCREENS.has(name) ? 'fade' : 'slide_from_right';
}
const BAR_SCREENS = new Set(['phone', 'contacts', 'collection', 'devices']);
