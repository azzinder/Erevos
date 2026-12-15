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
export function drawnTo(index: number, count: number, after = AFTER_ROWS): number {
  const to = index + 1 + after;
  return to >= count ? count : to;
}

/** About as short as a row can be (px): one line of a message. */
export const ROW_LEAST = 36;

/**
 * How many rows after a row far away are drawn with it: as many as fill what shows under where the
 * row goes (`place`: 0 at its bottom, 1 at its top), were each as short as a row can be, so the row
 * can go there at once, in a tall window too; AFTER_ROWS at least. `seen` is how much of the list shows.
 */
export function afterRows(seen: number, place: number): number {
  return Math.max(AFTER_ROWS, Math.ceil((Math.max(0, seen) * Math.min(1, Math.max(0, place))) / ROW_LEAST));
}

/** And how many rows the list lays out at once then: that row among them, and a few before it. */
export function jumpRows(after: number): number {
  return Math.max(FIRST_ROWS, after + 1 + AFTER_ROWS);
}

/**
 * Drawn short of its end: whether more of the rows after the last drawn are to be drawn now. Read
 * within a screen and a half of the last row drawn, they are, so there is always more to scroll to;
 * and so are they while what is drawn does not fill what shows (`offset` is 0 then), where nothing
 * could be scrolled at all. `seen` is how much of the list shows, 0 while that is not known.
 */
export function wantsMore(offset: number, seen: number): boolean {
  return seen > 0 && offset < seen * 1.5;
}

/** How far from its end the list can be at most, as tall as it is: what it is held to as it grows shorter. */
export function heldOffset(offset: number, seen: number, height: number): number {
  return Math.max(0, Math.min(offset, height - seen));
}

/**
 * How often the list says where it is scrolled, in ms. On a phone, every frame: React Native lets go
 * of a scroll said sooner after the last one than this (ReactScrollViewHelper.emitScrollEvent holds
 * back while `throttle >= max(17, ms since the last)`), which 16 never is. One let go is not said
 * again: a scroll the list does itself with no animation (back to its end as its rows are laid out,
 * after ↓ in a list drawn short of it) has no last word of its own, so the list went on believing it
 * was where keeping its place had just put it, and ↓ stayed though it was at its end (FABLE! φ6).
 * In a browser every scroll is said in the end, and what is in sight is read from the page each time.
 */
export const SCROLL_SAID_PHONE = 16;
export const SCROLL_SAID_WEB = 100;

/**
 * Where the list is read once rows asked for after the last drawn have come, on a phone, before it
 * says so itself. It keeps what is read in place as they come (maintainVisibleContentPosition) by
 * scrolling as far as they are tall (`grew`), and says so in a scroll event that comes after its new
 * size, or not at all when one was said just before (its throttle). Until then it is that much
 * further from its end than was last said: counted so here, or the rows after those would be asked
 * for at once, drawn and thrown away (FABLE! ν6). Held to its length, as any place is (heldOffset).
 */
export function offsetAfterMore(offset: number, grew: number, seen: number, height: number): number {
  return heldOffset(offset + Math.max(0, grew), seen, height);
}

/**
 * Whether rows asked for after the last drawn are still to be counted as they come (offsetAfterMore),
 * once the list says it was scrolled: only while it is as tall as when they were asked for (`asked`).
 * A scroll said with its new height says where they left it, and nothing more is to be counted; one
 * said before they came (a finger moving it the while) says nothing of them, and they were counted
 * then as not to be, and the rows after those asked for at once (FABLE! ν8).
 */
export function stillComes(comes: boolean, asked: number, height: number): boolean {
  return comes && Math.abs(height - asked) < 0.5;
}

/**
 * Whether the thread goes to its end because one of ours is now its newest: only when that is new
 * and the thread grew with it (written here, or come from another device of ours). Not when the
 * newest became ours as a later one of theirs was deleted or went by its timer, nor as earlier
 * messages came above with ours still the newest: read higher up, the thread stays (FABLE! σ2).
 */
export function oursCame<K>(was: { newest: K | null; count: number }, now: { newest: K | null; count: number }): boolean {
  return now.newest !== null && now.newest !== was.newest && now.count > was.count;
}

/** Scrolled near the last row drawn (`to`, not all of `count`): drawn up to here now. */
export function drawnMore(to: number, count: number): number {
  return Math.min(count, to + MORE_ROWS);
}

/** On the web, at most this many rows from the last drawn are laid out at once as more are drawn. */
export const KEPT_MOST = 240;
/** And this many past the first row in sight, which may be one that only just shows. */
export const KEPT_PAST = 4;

/**
 * On the web the list lays out its first rows (from the last drawn) and those it had by their place
 * in it, not by which they are: with more rows drawn after the last, the rows in sight would be taken
 * away and drawn again a moment later (blank meanwhile, and what is read could not be kept in place),
 * where the chat's start is near. So with them the list is told to lay out this many rows at once:
 * from the last drawn now (`to`, not included) back to the first in sight (`seenFrom`, among the
 * rows oldest first; under 0 when not known), never fewer than it opens with.
 */
export function keptRows(to: number, seenFrom: number): number {
  if (seenFrom < 0) return FIRST_ROWS;
  return Math.max(FIRST_ROWS, Math.min(KEPT_MOST, to - seenFrom + KEPT_PAST));
}

/** A step of the arrow keys on the web, in px; Page Up, Page Down and Space go this part of what shows. */
export const KEY_LINE = 40;
export const KEY_PAGE = 0.9;

/**
 * On the web a list drawn from its end up (turned over) scrolls the wrong way with the keys: the
 * browser knows nothing of the turn. What a key does there instead: how far up, towards the earlier
 * messages, the list goes (px; under 0 is down), 'start' and 'end' for Home and End, null for any
 * other key, and for these with Shift but Space. `seen` is how much of the list shows.
 */
export function keyStep(key: string, shift: boolean, seen: number): number | 'start' | 'end' | null {
  // With Shift the arrows, Page Up and Down, Home and End choose text: left to the browser.
  if (shift && key !== ' ') return null;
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
