// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { PhoneTime } from '../modules/erevos-device';
import { hasTime, seriesOf, type Again } from './note-again';
import { dayOf } from './agenda';
import { everyOf, ruleOf, timesOf, type CalendarTime } from './ics-calendar';
import { MORNING, type NoteEvent } from './note-event';
import type { Every } from './note-repeat';

// What was found in another calendar (lib/other-calendars.ts), as the Agenda shows it, and as notes
// when it is brought in once (his word of 12-31: a copy, no doubles, nothing written back). A repeat
// a note can say comes in as one note that comes again; any other, as its times in the year ahead,
// each a note. Self-contained on purpose, so it can run under plain Node for checks.

/** One time of an event of another calendar: `of`, the same however it is changed there. `rule`: its repeat, from the phone. */
export type Found = Omit<CalendarTime, 'id'> & { of: string; from: { name: string; color: string }; rule?: string };

const MINUTE = 60_000;

/** A whole day's midnight in UTC, as the phone keeps it, as this phone's own midnight. */
const ownDay = (utc: number): number => {
  const d = new Date(utc);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).getTime();
};

/** The times Android gave, those from `from` until `to`. */
export function phoneFound(times: readonly PhoneTime[], calendars: ReadonlyMap<string, { name: string; color: string }>, from: number, to: number): Found[] {
  return times.flatMap((time): Found[] => {
    const calendar = calendars.get(time.calendar);
    if (!calendar) return [];
    const start = time.allDay ? ownDay(time.begin) : time.begin;
    const end = time.allDay ? ownDay(time.end) : time.end;
    const long = time.allDay ? Math.max(1, Math.round((time.end - time.begin) / 86_400_000)) * 1440 : Math.max(0, Math.round((time.end - time.begin) / MINUTE));
    if (start >= to || (long > 0 ? end <= from : start < from)) return [];
    // A changed time of a repeat keeps the time it was, so it is known as the same.
    const turn = time.was ?? (time.rule ? time.begin : '');
    return [{ of: `phone|${time.calendar}|${time.series}|${turn}`, title: time.title.replace(/\s+/g, ' ').trim().slice(0, 200), place: time.place.replace(/\s+/g, ' ').trim().slice(0, 200), start, long, allDay: time.allDay, from: { name: calendar.name, color: calendar.color }, ...(time.rule ? { rule: time.rule } : {}) }];
  });
}

/** An event to keep as a note: `ev.i` says what it was brought in from. */
export type BroughtIn = { text: string; due: number; every?: Every; ev: NoteEvent };

/** The most notes one import makes. */
export const MOST_BROUGHT = 500;
/** How far ahead times are brought in one by one. */
export const AHEAD_DAYS = 365;

/** The note of one time: reminding `before` minutes before, or not at all (null). A whole day, in its morning. */
export function noteOfTime(one: Pick<CalendarTime, 'title' | 'place' | 'start' | 'long' | 'allDay'>, before: number | null, i: string, untitled: string, every?: Every): BroughtIn {
  const b = one.allDay ? -MORNING : (before ?? 0);
  return {
    text: one.title || untitled,
    due: one.start - b * MINUTE,
    ...(every ? { every } : {}),
    ev: { b, ...(one.long > 0 ? { l: Math.min(one.long, 28 * 1440) } : {}), ...(one.allDay ? { a: true as const } : {}), ...(one.place ? { p: one.place } : {}), ...(before === null ? { q: true as const } : {}), i },
  };
}

/** A short mark of an origin: the same for the same event at each import, telling nothing by itself. */
export type Mark = (of: string) => string;

/**
 * The notes `found` (a year of times from now) makes. Of a repeat, the times that a note coming
 * again would have are compared with those the calendar really has, so one with a day left out or
 * moved is never brought in as if it had none.
 */
export function broughtIn(found: readonly Found[], before: number | null, mark: Mark, untitled: string, now: number, plain: (series: string) => Every | null = () => null): { notes: BroughtIn[]; more: number } {
  const series = new Map<string, Found[]>();
  for (const one of found) {
    if (one.start + one.long * MINUTE <= now) continue;
    const key = one.of.slice(0, one.of.lastIndexOf('|'));
    series.set(key, [...(series.get(key) ?? []), one]);
  }
  const notes: BroughtIn[] = [];
  for (const [key, times] of series) {
    const sorted = [...times].sort((a, b) => a.start - b.start);
    const every = sorted.length > 1 || sorted[0].rule ? (plain(key) ?? phoneEvery(sorted, now)) : null;
    if (every) notes.push(noteOfTime(sorted[0], before, mark(key), untitled, every));
    else for (const one of sorted) notes.push(noteOfTime(one, before, mark(one.of), untitled));
  }
  notes.sort((a, b) => a.due - b.due);
  return { notes: notes.slice(0, MOST_BROUGHT), more: Math.max(0, notes.length - MOST_BROUGHT) };
}

// A repeat of the phone's calendars a note can say: when the rule alone, from its next time on,
// gives just the times Android gave, all of one name, place and length.
function phoneEvery(times: readonly Found[], now: number): Every | null {
  const [first] = times;
  if (!first.rule || times.some((one) => one.rule !== first.rule || one.title !== first.title || one.place !== first.place || one.long !== first.long)) return null;
  const rule = ruleOf(first.rule);
  if (!rule) return null;
  const d = new Date(first.start);
  const event = { uid: '', title: '', place: '', wall: { y: d.getFullYear(), mo: d.getMonth(), d: d.getDate(), h: d.getHours(), mi: d.getMinutes(), s: 0 }, zone: 'phone' as const, allDay: first.allDay, long: 0, rule, out: [] };
  const every = everyOf(event);
  if (!every) return null;
  const until = dayOf(now, AHEAD_DAYS);
  const said = timesOf(event, first.start, until);
  const real = times.map((one) => one.start).filter((at) => at < until);
  return said.length === real.length && said.every((at, n) => at === real[n]) ? every : null;
}

/** What an import adds and changes among the notes kept: one brought in before is changed when its calendar changed it, never doubled. */
export function importPlan(kept: readonly { id: string; text: string; due?: number; every?: Every; again?: Again; ev?: NoteEvent }[], came: readonly BroughtIn[]): { add: BroughtIn[]; change: { id: string; to: BroughtIn }[]; same: number } {
  const had = new Map(kept.flatMap((note) => (note.ev?.i ? [[note.ev.i, note] as const] : [])));
  const add: BroughtIn[] = [];
  const change: { id: string; to: BroughtIn }[] = [];
  let same = 0;
  for (const one of came) {
    const note = had.get(one.ev.i!);
    if (!note) {
      add.push(one);
      had.set(one.ev.i!, { id: '', ...one });
      continue;
    }
    const start = (x: { due?: number; ev?: NoteEvent }) => (x.due ?? 0) + (x.ev?.b ?? 0) * MINUTE;
    // One that comes again waits at whichever of its times is next, a time left out here none the less the calendar's.
    const series = one.every ? seriesOf(note) : null;
    const equal = note.text === one.text && (series ? hasTime(series, start(one)) : start(note) === start(one)) && !note.again?.d && !note.again?.w && note.ev?.l === one.ev.l && note.ev?.p === one.ev.p && JSON.stringify(note.every) === JSON.stringify(one.every);
    if (equal || !note.id) same++;
    else change.push({ id: note.id, to: one });
  }
  return { add, change, same };
}
