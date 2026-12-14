// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What the one message list of the chats works out (components/message-list.tsx), apart from what
// it draws, so the checks can try it. The list is drawn from its newest message up (inverted), so
// its scrolling is counted from its end: 0 is the newest at the bottom, and earlier messages that
// come go above what is read without moving it.

/** How near its end (px) the list counts as at its end: a new message there shows at once. */
export const AT_END = 48;

/** How far from one of its ends the list counts as away from it: half of what shows of it. */
export const AWAY = 0.5;

/** How many times a jump to a message not yet laid out tries again, each a little later. */
export const JUMP_TRIES = 8;

/** A jump to a row this many rows or fewer from what is in sight scrolls there; a farther one draws the list around it. */
export const NEAR_ROWS = 30;

/** Drawn around a row far away: this many rows after it (newer), so it is among the first the list lays out. */
export const AFTER_ROWS = 12;

/** Read away from the end, near the last row drawn: this many more of those after it are drawn. */
export const MORE_ROWS = 40;

/** Rows laid out at first: more than the staircase rises (FIRST_LINES), so none of it is blank. */
export const FIRST_ROWS = 32;

/** Whether the list is away from its start (the oldest, at the top) and from its end (the newest). */
export function awayOf(offset: number, seen: number, height: number): { start: boolean; end: boolean } {
  const room = seen * AWAY;
  return { start: height - offset - seen > room, end: offset > room };
}

/** A row's place in the list as drawn (newest first) from its place among the rows (oldest first). */
export function drawnIndex(index: number, count: number): number {
  return count - 1 - index;
}

/**
 * Where the list goes, the first time a jump finds its row not laid out yet: as far as rows of the
 * average height laid out so far would put it. The rows come there, and the jump tries again.
 */
export function guessOffset(index: number, average: number): number {
  return Math.max(0, index * (average > 0 ? average : 80));
}

/**
 * On the web the list does not keep what is read in place when rows come at its end (a new message,
 * or more of those after a message gone to; maintainVisibleContentPosition is not there), so the
 * list does: whether it is to. Read away from the end (`offset` over AT_END) it is; at the end the
 * new message shows. Drawn short of its end (`atEnd` false), what is read stays even at the last
 * row drawn.
 */
export function keepsPlace(offset: number, atEnd: boolean): boolean {
  return !atEnd || offset > AT_END;
}

/**
 * The rows near what shows (from..to, among the rows oldest first), the nearest first: those within
 * `margin` rows of it, for what is read before it shows (photos).
 */
export function nearRows(from: number, to: number, count: number, margin: number): number[] {
  if (count <= 0 || to < from) return [];
  const first = Math.max(0, from - margin);
  const last = Math.min(count - 1, to + margin);
  const middle = (from + to) / 2;
  const rows: number[] = [];
  for (let i = first; i <= last; i++) rows.push(i);
  return rows.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle) || a - b);
}

/** Whether a row is near enough to those in sight (from..to) to scroll to it as the list is drawn. */
export function isNear(index: number, from: number, to: number): boolean {
  return to >= from && index >= from - NEAR_ROWS && index <= to + NEAR_ROWS;
}

/**
 * The list drawn around a row far from what shows: up to which row (not included) it is drawn, the
 * rows after that left out until they are scrolled to; `count` (all of them) when the row is near
 * the end anyway.
 */
export function drawnTo(index: number, count: number): number {
  const to = index + 1 + AFTER_ROWS;
  return to >= count ? count : to;
}

/** Scrolled near the last row drawn (`to`, not all of `count`): drawn up to here now. */
export function drawnMore(to: number, count: number): number {
  return Math.min(count, to + MORE_ROWS);
}

/** A step of the arrow keys on the web, in px; Page Up, Page Down and Space go this part of what shows. */
export const KEY_LINE = 40;
export const KEY_PAGE = 0.9;

/**
 * On the web a list drawn from its end up (turned over) scrolls the wrong way with the keys: the
 * browser knows nothing of the turn. What a key does there instead: how far up, towards the earlier
 * messages, the list goes (px; under 0 is down), 'start' and 'end' for Home and End, null for any
 * other key. `seen` is how much of the list shows.
 */
export function keyStep(key: string, shift: boolean, seen: number): number | 'start' | 'end' | null {
  switch (key) {
    case 'ArrowUp':
      return KEY_LINE;
    case 'ArrowDown':
      return -KEY_LINE;
    case 'PageUp':
      return seen * KEY_PAGE;
    case 'PageDown':
      return -seen * KEY_PAGE;
    case ' ':
      return (shift ? 1 : -1) * seen * KEY_PAGE;
    case 'Home':
      return 'start';
    case 'End':
      return 'end';
    default:
      return null;
  }
}
