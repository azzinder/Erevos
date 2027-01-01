// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { dueOf, startOf, type NoteEvent } from './note-event';
import { moved, type Every } from './note-repeat';

// How a note that comes again (Note.every) does it more closely (Note.again): on which days of the
// week, or on which one of its weekdays in the month, until when, and without which of its times.
// Its reminder (`due`) is always that of its next time, and `f` the day of its first: so the times
// gone by stay in the Agenda, and a day lost at a short month's end comes back. An Erevos from
// before knows none of this and keeps the plain `every`; what it does not say stays as kept here
// (lock/myself-data.ts). Days are the phone's own, as numbers of year, month and day: one time a
// day at most, so a day names it, whatever becomes of its hour.
// Self-contained on purpose, so it can run under plain Node for checks.

export type Again = {
  /** The day of its first time. */
  f?: number;
  /** The last day it may come. */
  u?: number;
  /** The days it does not come: deleted, or an event of their own now. */
  x?: number[];
  /** Every n weeks: on these days of the week, 0 for Sunday; two at least. */
  d?: number[];
  /** Every n months: on the nth such weekday, -1 for the last. */
  w?: { n: number; d: number };
};

/** What is asked of a repeat, by its sheet: all but what the note itself counts. */
export type Rule = { every: Every; d?: number[]; w?: Again['w'] };

const DAY = 86_400_000;
/** The most days left out of one, the latest. */
export const MOST_OUT = 200;

const weekday = (d: unknown): d is number => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6;

/** A day as a number: 20270118. */
export function dayNumber(at: number): number {
  const d = new Date(at);
  return d.getFullYear() * 10_000 + (d.getMonth() + 1) * 100 + d.getDate();
}

/** The day of a number, at the clock time of `clock`. */
export function numberDay(day: number, clock: number): number {
  const c = new Date(clock);
  return new Date(Math.floor(day / 10_000), (Math.floor(day / 100) % 100) - 1, day % 100, c.getHours(), c.getMinutes(), c.getSeconds(), c.getMilliseconds()).getTime();
}

const isDay = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 19_700_101 && n <= 99_991_231 && dayNumber(numberDay(n, 0)) === n;

/** As it may be read or come from another device: only what is right of it; null for nothing at all. */
export function checkedAgain(value: unknown): Again | null {
  const v = value as Partial<Record<keyof Again, unknown>> | null | undefined;
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const x = Array.isArray(v.x) ? [...new Set(v.x.filter(isDay))].sort((a, b) => a - b).slice(-MOST_OUT) : [];
  const d = Array.isArray(v.d) ? [...new Set(v.d.filter(weekday))].sort((a, b) => a - b) : [];
  const w = v.w as { n?: unknown; d?: unknown } | undefined;
  return {
    ...(isDay(v.f) ? { f: v.f } : {}),
    ...(isDay(v.u) ? { u: v.u } : {}),
    ...(x.length > 0 ? { x } : {}),
    ...(d.length > 1 ? { d } : {}),
    ...(w && weekday(w.d) && (w.n === -1 || (Number.isInteger(w.n) && (w.n as number) >= 1 && (w.n as number) <= 4)) ? { w: { n: w.n as number, d: w.d } } : {}),
  };
}

/** Which of its weekdays in its month a day is: `n`, 1 to 5, and whether it is the last. */
export function nthOf(at: number): { n: number; last: boolean; d: number } {
  const d = new Date(at);
  const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return { n: Math.ceil(d.getDate() / 7), last: d.getDate() + 7 > days, d: d.getDay() };
}

/** A repeat's start, and how it comes again. */
export type Series = { start: number; every: Every; again?: Again };

/** Every time of a repeat from about `from` on, in order, without those left out. */
export function* timesFrom({ start, every, again = {} }: Series, from = -Infinity): Generator<number> {
  const base = again.f !== undefined ? numberDay(again.f, start) : start;
  const out = new Set(again.x);
  const last = again.u ?? Infinity;
  const days = { d: 1, w: 7, m: 31, y: 366 }[every.u] * every.n;
  const first = Math.max(0, Math.floor((from - base) / DAY / days) - 1);
  const b = new Date(base);
  const on = (y: number, m: number, d: number) => new Date(y, m, d, b.getHours(), b.getMinutes(), b.getSeconds(), b.getMilliseconds()).getTime();
  // A bound on a rule that comes never again, which none of those above is.
  for (let k = Number.isFinite(first) ? first : 0, empty = 0; empty < 2000; k++) {
    let times: number[];
    if (every.u === 'w' && again.d) {
      const monday = b.getDate() - ((b.getDay() + 6) % 7) + k * every.n * 7;
      times = again.d.map((d) => on(b.getFullYear(), b.getMonth(), monday + ((d + 6) % 7))).sort((x, y) => x - y);
    } else if (every.u === 'm' && again.w) {
      const month = b.getMonth() + k * every.n;
      const { n, d } = again.w;
      if (n > 0) {
        const lead = (d - new Date(b.getFullYear(), month, 1).getDay() + 7) % 7;
        times = [on(b.getFullYear(), month, 1 + lead + (n - 1) * 7)];
      } else {
        const end = new Date(b.getFullYear(), month + 1, 0);
        times = [on(b.getFullYear(), month, end.getDate() - ((end.getDay() - d + 7) % 7))];
      }
    } else times = [moved(base, every, k)];
    empty++;
    for (const at of times) {
      if (at < base) continue;
      const day = dayNumber(at);
      if (day > last) return;
      if (out.has(day)) continue;
      empty = 0;
      if (at >= from) yield at;
    }
  }
}

type Repeating = { due?: number; every?: Every; again?: Again; told?: boolean; ev?: NoteEvent };
type Settled = { due: number; every: Every; again: Again; told: boolean };

/**
 * A repeat as it is kept at `now`: waiting at its first reminder still to come, its first day
 * remembered; its last time, and told, once none is left. Null when every time of it is left out.
 */
export function settle(series: Series, ev: Pick<NoteEvent, 'b'> | undefined, now = Date.now()): Settled | null {
  const b = ev ?? { b: 0 };
  const { start, every, again = {} } = series;
  const base = again.f !== undefined ? numberDay(again.f, start) : start;
  const kept = (at: number, told: boolean): Settled => ({ due: dueOf(at, b), every, again: { ...again, ...(dayNumber(at) !== dayNumber(base) ? { f: dayNumber(base) } : {}) }, told });
  // A day before, for what the clocks may change between a reminder and its start.
  for (const at of timesFrom(series, now + Math.min(0, b.b) * 60_000 - DAY)) if (dueOf(at, b) > now) return kept(at, false);
  let last: number | null = null;
  for (const at of timesFrom(series)) {
    if (dueOf(at, b) > now) break;
    last = at;
  }
  return last === null ? null : kept(last, true);
}

/** The repeat of a note that has one. */
export const seriesOf = (note: Repeating): Series | null => (note.due !== undefined && note.every ? { start: startOf(note), every: note.every, ...(note.again ? { again: note.again } : {}) } : null);

/** Whether a repeat has a time at `at`, left out or not. */
export function hasTime(series: Series, at: number): boolean {
  for (const one of timesFrom({ ...series, again: { ...series.again, x: undefined } }, at)) return one === at;
  return false;
}

/**
 * A note as another device says it, its repeat set right: one from before this counts only its plain
 * `every`, and may leave it at a time it does not have. Counted again from there, unless the days
 * are chosen: then it waits at the next of them.
 */
export function mended<N extends Repeating>(note: N, now = Date.now()): N {
  const series = seriesOf(note);
  if (!series || !note.again) return note;
  for (const at of timesFrom(series, series.start)) {
    if (at === series.start) return note;
    break;
  }
  const { f: _f, ...rules } = note.again;
  const again = series.again?.d || series.again?.w ? note.again : rules;
  const next = settle({ ...series, again }, note.ev, now);
  return next ? { ...note, due: next.due, again: next.again, told: next.told || undefined } : note;
}

/** The repeat without its time of the day `was` is in; null when it was its only one. */
export function withoutTime(note: Repeating, was: number, now = Date.now()): Settled | null {
  const series = seriesOf(note);
  if (!series) return null;
  return settle({ ...series, again: { ...series.again, x: [...(series.again?.x ?? []), dayNumber(was)] } }, note.ev, now);
}

/** The repeat up to the time before `was`; null when `was` is its first. */
export function endedBefore(note: Repeating, was: number, now = Date.now()): Settled | null {
  const series = seriesOf(note);
  if (!series) return null;
  const d = new Date(was);
  return settle({ ...series, again: { ...series.again, u: dayNumber(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12).getTime()) } }, note.ev, now);
}

/** The day of a repeat's `count`th time, for one that ends after so many. */
export function dayOfCount(series: Series, count: number): number {
  let n = 0;
  let day = dayNumber(series.start);
  for (const at of timesFrom({ ...series, again: { ...series.again, u: undefined } })) {
    day = dayNumber(at);
    if (++n >= count) break;
  }
  return day;
}

const plusDays = (day: number, by: number): number => {
  const d = new Date(numberDay(day, 0));
  return dayNumber(new Date(d.getFullYear(), d.getMonth(), d.getDate() + by, 12).getTime());
};
const between = (a: number, b: number): number => {
  const [x, y] = [new Date(a), new Date(b)];
  return Math.round((Date.UTC(y.getFullYear(), y.getMonth(), y.getDate()) - Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())) / DAY);
};

// The nth weekday of the month a day is in.
function inMonth(day: number, w: NonNullable<Again['w']>): number {
  const first = numberDay(Math.floor(day / 100) * 100 + 1, 0);
  for (const at of timesFrom({ start: first, every: { u: 'm', n: 1 }, again: { w } })) return dayNumber(at);
  return day;
}

/**
 * Every time of a repeat moved as its time `was` moves to `start`: by as many days and to that
 * hour. On chosen weekdays only that one moves; on a month's nth weekday, it is the nth such one
 * the new day is. Its end moves with it, unless `u` gives it anew (null: none).
 */
export function movedWhole(note: Repeating, was: number, start: number, ev: Pick<NoteEvent, 'b'> | undefined, u: number | null | undefined, now = Date.now()): Settled | null {
  const series = seriesOf(note);
  if (!series) return null;
  const by = between(was, start);
  const { f, u: until, x, d, w } = series.again ?? {};
  const first = f ?? dayNumber(series.start);
  const plain = !(series.every.u === 'w' && d) && !(series.every.u === 'm' && w);
  const [from, to] = [new Date(was).getDay(), new Date(start).getDay()];
  const nth = nthOf(start);
  const rule = w ? { n: (w.n === -1 && nth.last) || nth.n > 4 ? -1 : nth.n, d: nth.d } : undefined;
  const end = u === undefined ? (until === undefined ? undefined : by > 0 || plain ? plusDays(until, by) : until) : (u ?? undefined);
  const again: Again = {
    // Later, chosen days begin no later than they did: another of them may come before the one moved.
    f: plain || by < 0 ? plusDays(first, by) : first,
    ...(end !== undefined ? { u: end } : {}),
    ...(x ? { x: x.map((day) => (plain || (d && new Date(numberDay(day, 0)).getDay() === from) ? plusDays(day, by) : rule && !d ? inMonth(day, rule) : day)) } : {}),
    ...(d ? { d: [...new Set(d.map((one) => (one === from ? to : one)))].sort((a, b) => a - b) } : {}),
    ...(rule ? { w: rule } : {}),
  };
  return settle({ start, every: series.every, again }, ev, now);
}
