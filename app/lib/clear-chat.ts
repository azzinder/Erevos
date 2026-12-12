// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The chat in Clear view as a thread (Κ7 2, 3): the time in a column at the left, a line down the
// thread with a dot for each message, full for ours and empty for theirs, and for a message that
// disappears, how long it still has, in words and as a bar that empties.

/** The least the column of times is: 66 dp, 58 on a narrow phone. */
const TIME_LEAST = { narrow: 58, wide: 66 };
/** The most it grows to, so the words keep their room: 84 dp on a narrow phone, 104 on a wide one. */
const TIME_MOST = { narrow: 84, wide: 104 };
/** The time's letters before any scale (the label's 14), and how many of them wide «15:12» is in tabular figures. */
const TIME_LETTER = 14;
const TIME_LETTERS = 2.7;

/**
 * How wide the column of times is. `scale` is how much the letters grow: Clear view's own text size
 * times the phone's font scale. The column follows the letters, so «15:12» stays on one line, from
 * its least width to its most; past the most the time shrinks to fit (one line, in the screen).
 */
export function timeColumn(windowWidth: number, scale = 1): number {
  const side = windowWidth <= 360 ? 'narrow' : 'wide';
  const letters = Math.ceil(TIME_LETTER * TIME_LETTERS * Math.max(1, scale));
  return Math.min(TIME_MOST[side], Math.max(TIME_LEAST[side], letters));
}

/** How wide the thread's dot is, and how thick its line. */
export const THREAD_DOT = 19;
export const THREAD_LINE = 2;

/**
 * How many seconds a message still has at `now`, never under 0. `still` (less motion asked): rounded
 * up to tens, so the words change every ten seconds and nothing moves in between.
 */
export function secondsLeft(until: number, now: number, still: boolean): number {
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  return still ? Math.ceil(left / 10) * 10 : left;
}

/** How much of its time a message still has, 0 to 1, for the bar; null when its whole time is not known. */
export function partLeft(until: number, lasts: number | undefined, now: number): number | null {
  if (!lasts || lasts <= 0) return null;
  return Math.min(1, Math.max(0, (until - now) / (lasts * 1000)));
}

/** How often the words are read again, ms: each second in the last minute, else every ten; every ten when still. */
export function vanishTick(left: number, still: boolean): number {
  return !still && left <= 60 ? 1000 : 10_000;
}
