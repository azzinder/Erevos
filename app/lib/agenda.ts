// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { dueOf, longOf, startOf, type NoteEvent } from './note-event';
import { movedWhole, seriesOf, timesFrom, type Again } from './note-again';
import type { Every } from './note-repeat';

// The Agenda of Chat with myself (components/agenda.tsx): what its list, its week and its month show, from the
// notes that have a time (lock/myself-data.ts) and from the phone's or a link's other calendars
// (lib/other-calendars.ts), which are only read. Days are the phone's own, as its clock shows them,
// so a week with a change of the clocks has its days whole. Self-contained on purpose, so it can
// run under plain Node for checks.

const MINUTE = 60_000;
export const DAY_MINUTES = 24 * 60;
/** Dragged, an event stops at every quarter of an hour. */
export const SNAP = 15;
/** Overlapping events stand side by side, this many at most; the rest are behind the last. */
export const MOST_LANES = 4;

/** One time of an event, as it shows: `note`, the note it is; `from`, the calendar it is read from. */
export type AgendaItem = {
  /** The same at each look: the note or event, and when. */
  key: string;
  title: string;
  start: number;
  /** Minutes; none for a plain reminder. */
  long: number;
  allDay: boolean;
  place?: string;
  note?: string;
  /** It came and was not seen yet. */
  missed?: true;
  every?: Every;
  again?: Again;
  /** The chat it was agreed in, or is proposed in. */
  chat?: string;
  /** Proposed there and not agreed yet: by us, waiting for theirs, or by them, for ours. */
  asked?: 'theirs' | 'ours';
  /** Somebody's birthday: where their contact opens, and how old they turn when it is known. */
  born?: { href: string; age: number | null };
  from?: { name: string; color: string };
  /** The event it is there (lib/other-calendars.ts). */
  of?: string;
  /** A copy brought in from a calendar (lib/agenda-notes.ts bringEvents). */
  brought?: true;
};

export type AgendaNote = { id: string; text: string; due?: number; every?: Every; again?: Again; told?: true; ev?: NoteEvent; pin?: unknown; voice?: unknown; d?: string; file?: { name?: string } };

/** The first moment of the day `at` is in, `days` later. */
export function dayOf(at: number, days = 0): number {
  const d = new Date(at);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime();
}

/** The Monday the week of `at` starts with, `weeks` later. */
export function weekOf(at: number, weeks = 0): number {
  const d = new Date(at);
  return dayOf(at, -((d.getDay() + 6) % 7) + weeks * 7);
}

/** The first day of the month `at` is in, `months` later. */
export function monthOf(at: number, months = 0): number {
  const d = new Date(at);
  return new Date(d.getFullYear(), d.getMonth() + months, 1).getTime();
}

/** Every day of the whole weeks that the month of `at` touches, from a Monday to a Sunday. */
export function monthDays(at: number): number[] {
  const first = weekOf(monthOf(at));
  const weeks = Math.ceil(daysBetween(first, monthOf(at, 1)) / 7);
  return Array.from({ length: weeks * 7 }, (_, n) => dayOf(first, n));
}

/** How many days `b` is after `a`, by the calendar: a day of 23 or 25 hours is one. */
export function daysBetween(a: number, b: number): number {
  const [x, y] = [new Date(a), new Date(b)];
  return Math.round((Date.UTC(y.getFullYear(), y.getMonth(), y.getDate()) - Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())) / 86_400_000);
}

/** The minutes into its day, as the clock shows them. */
export const minutesOf = (at: number): number => {
  const d = new Date(at);
  return d.getHours() * 60 + d.getMinutes();
};

/** Whether [start, start + long) touches [from, to); one with no length counts by its start. */
const touches = (start: number, long: number, from: number, to: number) => start < to && (long > 0 ? start + long * MINUTE > from : start >= from);

/** The most times of one repeating event looked at for one view. */
const MOST_TIMES = 1000;

/**
 * The times from `from` until `to` of the notes that have one, in order, those of one that comes
 * again each; `title` says what a note without words is.
 */
export function agendaOf(notes: readonly AgendaNote[], from: number, to: number, title: (note: AgendaNote) => string, now = Date.now()): AgendaItem[] {
  const out: AgendaItem[] = [];
  for (const note of notes) {
    if (note.due === undefined) continue;
    const start = startOf(note);
    const long = longOf(note);
    const series = seriesOf(note);
    let n = 0;
    // From its first time on, those gone by too; begun before the view, it may go on into it.
    for (const at of series ? timesFrom(series, from - long * MINUTE) : [start]) {
      if (at >= to || n++ >= MOST_TIMES) break;
      if (!touches(at, long, from, to)) continue;
      out.push({
        key: `${note.id}|${at}`,
        title: title(note),
        start: at,
        long,
        allDay: !!note.ev?.a,
        note: note.id,
        ...(note.ev?.p ? { place: note.ev.p } : {}),
        ...(at === start && !note.told && !note.ev?.q && note.due <= now ? { missed: true as const } : {}),
        ...(note.every ? { every: note.every } : {}),
        ...(note.again ? { again: note.again } : {}),
        ...(note.ev?.c ? { chat: note.ev.c } : {}),
        ...(note.ev?.i ? { brought: true as const } : {}),
      });
    }
  }
  return inOrder(out);
}

/** By when they start, whole days first, then by name, so two at once never change places. */
export const inOrder = (items: AgendaItem[]): AgendaItem[] =>
  items.sort((a, b) => a.start - b.start || Number(b.allDay) - Number(a.allDay) || a.title.localeCompare(b.title) || (a.key < b.key ? -1 : 1));

export type AgendaPart = 'missed' | 'today' | 'tomorrow' | 'week' | 'later';

/**
 * The list: those missed first, then today's, tomorrow's, the rest of this week's and later ones.
 * One that ended is not in it, unless its reminder was missed; of one that comes again, only its
 * next time, so a daily one does not fill it.
 */
export function agendaList(items: readonly AgendaItem[], now = Date.now()): { part: AgendaPart; items: AgendaItem[] }[] {
  const parts: Record<AgendaPart, AgendaItem[]> = { missed: [], today: [], tomorrow: [], week: [], later: [] };
  const [tomorrow, after, nextWeek] = [dayOf(now, 1), dayOf(now, 2), weekOf(now, 1)];
  const once = new Set<string>();
  for (const item of items) {
    const over = item.start + item.long * MINUTE <= now && !(item.allDay && item.start >= dayOf(now));
    if (item.missed && item.start <= now) {
      parts.missed.push(item);
      continue;
    }
    if (over) continue;
    if (item.every && item.note) {
      if (once.has(item.note)) continue;
      once.add(item.note);
    }
    // One of another calendar that comes again: every time of this week, then only its next. Its
    // times brought in one by one are known by their name.
    const series = item.of ? item.of.slice(0, item.of.lastIndexOf('|')) : item.brought ? `|${item.title}` : null;
    if (series !== null) {
      if (item.start >= Math.max(after, nextWeek) && once.has(series)) continue;
      once.add(series);
    }
    parts[item.start < tomorrow ? 'today' : item.start < after ? 'tomorrow' : item.start < nextWeek ? 'week' : 'later'].push(item);
  }
  return (Object.keys(parts) as AgendaPart[]).filter((part) => parts[part].length > 0).map((part) => ({ part, items: parts[part] }));
}

/** An event in a day of the week's grid: its minutes from the day's start, and its place among those at once. */
export type Placed = { item: AgendaItem; top: number; bottom: number; lane: number; lanes: number };

/** The least an event is drawn as, minutes, so a plain reminder can be read and held. */
export const LEAST_DRAWN = 30;

/**
 * A day's events in its column: each from when it starts in it to when it ends, those at once side
 * by side in `lanes`. Whole days, and those of a day or longer, are not here (`wholeDays`).
 */
export function columnOf(items: readonly AgendaItem[], day: number): Placed[] {
  const next = dayOf(day, 1);
  const placed: Placed[] = [];
  const here = items
    .filter((item) => !isWhole(item) && touches(item.start, item.long, day, next))
    .map((item) => {
      const top = item.start < day ? 0 : minutesOf(item.start);
      const end = item.start + item.long * MINUTE;
      const bottom = end >= next ? DAY_MINUTES : end <= day ? 0 : minutesOf(end);
      // The hour the clocks go back shows twice: an end before its start by the clock is drawn at its length.
      const drawn = Math.min(DAY_MINUTES, Math.max(bottom, top + LEAST_DRAWN));
      return { item, top: Math.min(top, DAY_MINUTES - LEAST_DRAWN), bottom: drawn };
    })
    .sort((a, b) => a.top - b.top || b.bottom - a.bottom);
  let group: Placed[] = [];
  let ends: number[] = [];
  const close = () => {
    for (const one of group) one.lanes = ends.length;
    placed.push(...group);
    group = [];
    ends = [];
  };
  for (const { item, top, bottom } of here) {
    if (ends.length > 0 && top >= Math.max(...ends)) close();
    let lane = ends.findIndex((end) => end <= top);
    if (lane < 0) lane = ends.length < MOST_LANES ? ends.length : MOST_LANES - 1;
    ends[lane] = Math.max(ends[lane] ?? 0, bottom);
    group.push({ item, top, bottom, lane, lanes: 1 });
  }
  close();
  return placed;
}

/** Whether it goes in the row of whole days above the grid. */
export const isWhole = (item: Pick<AgendaItem, 'allDay' | 'long'>): boolean => item.allDay || item.long >= DAY_MINUTES;

/** A day's whole-day events. */
export const wholeDays = (items: readonly AgendaItem[], day: number): AgendaItem[] => items.filter((item) => isWhole(item) && touches(item.start, item.long, day, dayOf(day, 1)));

/** All a day holds, whole days first; one that goes on from the day before is in both. */
export const inDay = (items: readonly AgendaItem[], day: number): AgendaItem[] =>
  items.filter((item) => touches(item.start, item.long, day, dayOf(day, 1))).sort((a, b) => Number(isWhole(b)) - Number(isWhole(a)) || a.start - b.start || a.title.localeCompare(b.title));

/**
 * When an event dragged `days` columns and `minutes` down starts, by the clock: on a quarter of an
 * hour once its time changes, and never out of its day.
 */
export function draggedTo(start: number, days: number, minutes: number): number {
  const d = new Date(start);
  const was = minutesOf(start);
  const moved = Math.round((was + minutes) / SNAP) * SNAP;
  const at = Math.abs(minutes) < SNAP / 2 ? was : Math.max(0, Math.min(DAY_MINUTES - SNAP, moved));
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, 0, at).getTime();
}

/**
 * What a change of when an event starts makes of its note: its reminder's time. Of one that comes
 * again, moved by one of its times (`was`), all move with it (lib/note-again.ts). A reminder moved
 * to a time gone by is not told as missed.
 */
export function movedNote(note: AgendaNote, was: number, start: number, now = Date.now()): { due: number; told: boolean; again?: Again } {
  const all = movedWhole(note, was, start, note.ev, undefined, now);
  if (all) return { due: all.due, told: all.told, again: all.again };
  const due = dueOf(start, note.ev ?? { b: 0 });
  return { due, told: due <= now };
}
