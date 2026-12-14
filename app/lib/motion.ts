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

/**
 * The delay of a chat's message rising as the chat opens, `order` being how many come after it: from
 * the newest up, 65 ms apart as cards rise (riseDelay), the ten newest (a screen of them) one after
 * another and any above them with the tenth, so none shows before those below it (#222, his «σκάλα
 * για όλα»; 30 ms apart, in APK 145, was a wipe more than a staircase).
 */
export function threadRiseDelay(order: number): number {
  return Math.min(Math.max(order, 0), THREAD_STAIR) * THREAD_STEP_MS;
}
export const THREAD_STAIR = 10;
export const THREAD_STEP_MS = 65;
/** How long one message takes to rise. */
export const THREAD_RISE_ONE_MS = 420;
/** How long the whole staircase takes: the last step's delay, and its rise. */
export const THREAD_RISE_MS = THREAD_STAIR * THREAD_STEP_MS + THREAD_RISE_ONE_MS;

// A rise along its own time, and how far it has come at each point (ease-out cubic): an
// interpolation in straight pieces, as the native driver has no easing inside one.
const RISE_AT = [0, 0.15, 0.3, 0.5, 0.7, 1];

/**
 * Where on the staircase's one clock (0 to 1 over THREAD_RISE_MS; components/rise.tsx useThreadRise)
 * the message `order` from the end rises (`at`), and how far it shows at each of those (`shown`, 0 to 1).
 */
export function threadRiseWindow(order: number): { at: number[]; shown: number[] } {
  const from = threadRiseDelay(order) / THREAD_RISE_MS;
  const span = THREAD_RISE_ONE_MS / THREAD_RISE_MS;
  return { at: RISE_AT.map((t) => Math.min(1, from + t * span)), shown: RISE_AT.map((t) => 1 - (1 - t) ** 3) };
}

/** The width of the actions a row swiped to the left shows (Mute and Archive, 80 each). */
export const SWIPE_ACTIONS = 160;
/** How far the finger goes to the side before a row follows it, and not the tabs or the list. */
export const SWIPE_START = 14;

/** How far a row swiped to the right goes for Read (#145 Θ1): let go past it, the chat is marked read. */
export const READ_SWIPE = 96;
/** How near the screen's left edge a swipe to the right starts to change the tab instead (#145 Θ1). */
export const TABS_EDGE = 28;

/** Whether a swipe to the right that started at `x0` is the tabs' (from the edge) rather than a row's. */
export function tabsSwipe(x0: number): boolean {
  return x0 <= TABS_EDGE;
}

/** How far a row swiped to the right follows the finger: up to READ_SWIPE, slower past it. */
export function readOffset(dx: number): number {
  if (dx <= 0) return 0;
  return dx <= READ_SWIPE ? dx : READ_SWIPE + (dx - READ_SWIPE) * 0.3;
}

/** Whether a row let go `dx` to the right, at speed `vx`, marks its chat read: past READ_SWIPE, or a quick flick past half. */
export function readSwiped(dx: number, vx: number): boolean {
  return dx >= READ_SWIPE || (vx > 0.6 && dx >= READ_SWIPE / 2);
}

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
