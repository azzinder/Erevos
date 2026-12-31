// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What makes a note of Chat with myself an event of the Agenda (lock/myself-data.ts, Note.ev): how
// long before it starts its reminder comes, how long it lasts, whether it takes the whole day, and
// where it is. Its reminder's time (`due`) is what every Erevos knows of it, so on a device from
// before the Agenda it is still a note that reminds. `i`: what it was brought in from, so the same
// calendar brought in again makes no second one. `c` and `m`: the chat it was agreed in, and the
// mark all of its messages carry. `h`, `w`, `f`: the message it holds by, who proposed it first and
// whether their changes follow, as the messages can disappear before it. `o`, in a hidden place only: the note that shows it
// in the open Agenda, as busy or under a name of the owner's own. `q`: it does not remind.
// Self-contained on purpose, so it can run under plain Node for checks.

export type NoteEvent = {
  /** The minutes from its reminder to its start; below nothing for a whole day, reminded in its morning. */
  b: number;
  /** How long it lasts, minutes. */
  l?: number;
  /** The whole day. */
  a?: true;
  /** Where. */
  p?: string;
  /** What it was brought in from: a mark of the calendar's own, never a name. */
  i?: string;
  /** The chat it was agreed in, as history knows it (`contact:…`, `group:…`). */
  c?: string;
  /** Which appointment: the mark all of its messages carry. */
  m?: string;
  /** The tag of the message it holds by. */
  h?: string;
  /** Who proposed it first, as the chat names them; '' for this side. */
  w?: string;
  /** The changes of who proposed it follow by themselves. */
  f?: true;
  /** In a hidden place: the open space's note that shows it there. */
  o?: string;
  /** It does not remind. */
  q?: true;
};

const MINUTE = 60_000;
/** A reminder comes at most this long before (four weeks), and this long into a whole day. */
export const MOST_BEFORE = 28 * 24 * 60;
const MOST_INTO = 24 * 60;
/** How long an event lasts at most (four weeks), and when nothing is said. */
export const MOST_LONG = 28 * 24 * 60;
export const USUAL_LONG = 60;
export const MOST_PLACE = 200;
const MOST_FROM = 120;
/** When a whole day's reminder comes: nine in the morning, as minutes into the day. */
export const MORNING = 9 * 60;

const whole = (n: unknown, least: number, most: number): n is number => typeof n === 'number' && Number.isInteger(n) && n >= least && n <= most;
const line = (value: unknown, most: number): string =>
  typeof value === 'string'
    ? [...value.replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, most).join('').trim()
    : '';

/** An event's fields as they may be read or come from another device: only what is right of them; null when there is no event. */
export function checkedEvent(value: unknown): NoteEvent | null {
  const v = value as Partial<Record<keyof NoteEvent, unknown>> | null | undefined;
  if (!v || typeof v !== 'object' || !whole(v.b, -MOST_INTO, MOST_BEFORE)) return null;
  const place = line(v.p, MOST_PLACE);
  const text = (x: unknown, most: number): x is string => typeof x === 'string' && x !== '' && x.length <= most;
  return {
    b: v.b,
    ...(whole(v.l, 1, MOST_LONG) ? { l: v.l } : {}),
    ...(v.a === true ? { a: true as const } : {}),
    ...(place ? { p: place } : {}),
    ...(text(v.i, MOST_FROM) ? { i: v.i } : {}),
    ...(text(v.c, 200) ? { c: v.c } : {}),
    ...(text(v.m, 64) ? { m: v.m } : {}),
    ...(text(v.h, 64) ? { h: v.h } : {}),
    ...(typeof v.w === 'string' && v.w.length <= 200 ? { w: v.w } : {}),
    ...(v.f === true ? { f: true as const } : {}),
    ...(typeof v.o === 'string' && /^[0-9a-f]{16}$/.test(v.o) ? { o: v.o } : {}),
    ...(v.q === true ? { q: true as const } : {}),
  };
}

type Timed = { due?: number; ev?: NoteEvent };

/** When a note's event starts: its reminder's time and what comes after it; a plain reminder, at its time. */
export const startOf = (note: Timed): number => (note.due ?? 0) + (note.ev?.b ?? 0) * MINUTE;

/** The reminder's time of an event that starts at `start`. */
export const dueOf = (start: number, ev: Pick<NoteEvent, 'b'>): number => start - ev.b * MINUTE;

/** How long it lasts, minutes: a plain reminder, nothing; a whole day, one at least. */
export const longOf = (note: Timed): number => (note.ev ? (note.ev.a ? Math.max(note.ev.l ?? 0, 24 * 60) : (note.ev.l ?? USUAL_LONG)) : 0);
