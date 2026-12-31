// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { utf8Decode } from './crypto';
import { daysIn, durationOf, unescape, unfold, zonedTime } from './ics';
import type { Every } from './note-repeat';

// A whole calendar in a file or behind a share link (.ics, RFC 5545), for the Agenda
// (lib/other-calendars.ts): every event with how long it lasts, and its repeats worked out here,
// by the clock of its own zone, for the days looked at. What lib/ics.ts reads for a reminder in a
// chat stays as it was. Repeats by day, week, month and year are read with their interval, end,
// count, days of the week, of the month and months, and the days left out or moved; a repeat said
// in another way shows at its first time only, and `partly` tells so. Guests, notes and links of an
// event are not read at all. What cannot be read is left out, never guessed.

/** A day and time as a clock shows it. */
type Wall = { y: number; mo: number; d: number; h: number; mi: number; s: number };
type Zone = 'utc' | 'phone' | { name: string };

type Rule = { freq: 'd' | 'w' | 'm' | 'y'; every: number; count?: number; until?: number; days?: { n: number; day: number }[]; monthDays?: number[]; months?: number[]; at?: number[] };

export type CalendarEvent = {
  uid: string;
  title: string;
  place: string;
  wall: Wall;
  zone: Zone;
  allDay: boolean;
  /** Minutes. */
  long: number;
  rule?: Rule;
  /** Its repeats are said in a way not read here: only its first time shows. */
  partly?: true;
  /** The times left out, or moved, each as a moment. */
  out: number[];
  /** This is one time of a repeating event, changed: the time it was. */
  of?: number;
  cancelled?: true;
};

/** One time of an event: `id` the same at each reading, and `of` the same however it is moved. */
export type CalendarTime = { id: string; title: string; place: string; start: number; long: number; allDay: boolean };

/** The largest calendar read, and the most events of it. */
export const CALENDAR_BYTES = 8 * 1024 * 1024;
export const CALENDAR_MOST = 10_000;
/** The most times shown at once from one calendar. */
export const MOST_SHOWN = 3000;
const MOST_TITLE = 200;

const MINUTE = 60_000;
const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

const asUtc = (w: Wall) => Date.UTC(w.y, w.mo, w.d, w.h, w.mi, w.s);
function wallOf(utc: number): Wall {
  const d = new Date(utc);
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() };
}

/** The moment a clock in `zone` shows it; a zone the phone does not know is taken as its own. */
function momentOf(w: Wall, zone: Zone): number {
  if (zone === 'utc') return asUtc(w);
  const own = () => new Date(w.y, w.mo, w.d, w.h, w.mi, w.s).getTime();
  return zone === 'phone' ? own() : (zonedTime(zone.name, w.y, w.mo, w.d, w.h, w.mi, w.s) ?? own());
}

function readTime(value: string, zone: string | undefined): { wall: Wall; zone: Zone; allDay: boolean } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim());
  if (!m) return null;
  const wall = { y: Number(m[1]), mo: Number(m[2]) - 1, d: Number(m[3]), h: Number(m[4] ?? 0), mi: Number(m[5] ?? 0), s: Math.min(59, Number(m[6] ?? 0)) };
  if (wall.mo < 0 || wall.mo > 11 || wall.d < 1 || wall.d > daysIn(wall.y, wall.mo) || wall.h > 23 || wall.mi > 59) return null;
  const allDay = m[4] === undefined;
  return { wall, allDay, zone: allDay ? 'phone' : m[7] ? 'utc' : zone ? { name: zone } : 'phone' };
}

const numbers = (value: string, least: number, most: number): number[] | null => {
  const all = value.split(',').map(Number);
  return all.length > 0 && all.length <= 366 && all.every((n) => Number.isInteger(n) && n !== 0 && Math.abs(n) >= least && Math.abs(n) <= most) ? all : null;
};

/** A repeat as it is said (RRULE); null for one said in a way not read here. */
export function ruleOf(value: string, zone: Zone = 'phone'): Rule | null {
  const parts = new Map(value.trim().toUpperCase().split(';').filter(Boolean).map((part) => [part.split('=')[0], part.split('=')[1] ?? ''] as const));
  const freq = { DAILY: 'd', WEEKLY: 'w', MONTHLY: 'm', YEARLY: 'y' }[parts.get('FREQ') ?? ''] as Rule['freq'] | undefined;
  if (!freq) return null;
  const known = ['FREQ', 'INTERVAL', 'COUNT', 'UNTIL', 'BYDAY', 'BYMONTHDAY', 'BYMONTH', 'BYSETPOS', 'WKST'];
  if ([...parts.keys()].some((key) => !known.includes(key))) return null;
  const every = Number(parts.get('INTERVAL') ?? 1);
  if (!Number.isInteger(every) || every < 1 || every > 999) return null;
  const rule: Rule = { freq, every };
  if (parts.has('COUNT')) {
    const count = Number(parts.get('COUNT'));
    if (!Number.isInteger(count) || count < 1) return null;
    rule.count = count;
  }
  if (parts.has('UNTIL')) {
    const until = readTime(parts.get('UNTIL')!, undefined);
    if (!until) return null;
    // A last day with no time is that day whole.
    rule.until = until.allDay ? momentOf({ ...until.wall, h: 23, mi: 59, s: 59 }, zone) : momentOf(until.wall, until.zone);
  }
  if (parts.has('BYDAY')) {
    const days = parts.get('BYDAY')!.split(',').map((day) => {
      const m = /^([+-]?\d{1,2})?(SU|MO|TU|WE|TH|FR|SA)$/.exec(day);
      return m ? { n: Number(m[1] ?? 0), day: DAYS.indexOf(m[2]) } : null;
    });
    if (days.some((day) => !day || Math.abs(day.n) > 5)) return null;
    rule.days = days as { n: number; day: number }[];
  }
  if (parts.has('BYMONTHDAY')) {
    const days = numbers(parts.get('BYMONTHDAY')!, 1, 31);
    if (!days) return null;
    rule.monthDays = days;
  }
  if (parts.has('BYMONTH')) {
    const months = numbers(parts.get('BYMONTH')!, 1, 12);
    if (!months || months.some((n) => n < 0)) return null;
    rule.months = months.map((n) => n - 1);
  }
  if (parts.has('BYSETPOS')) {
    const at = numbers(parts.get('BYSETPOS')!, 1, 366);
    if (!at) return null;
    rule.at = at;
  }
  // Weeks that start on another day than Monday count otherwise only every second week or rarer.
  if (freq === 'w' && every > 1 && (parts.get('WKST') ?? 'MO') !== 'MO') return null;
  // The nth such day of a whole year, and the like: not read.
  if (freq === 'y' && rule.days && !rule.months) return null;
  if ((freq === 'd' || freq === 'w') && (rule.monthDays || rule.days?.some((day) => day.n !== 0))) return null;
  return rule;
}

const DAY = 86_400_000;

/** The days of one month the rule falls on. */
function inMonth(rule: Rule, y: number, mo: number, usual: number): number[] {
  const last = daysIn(y, mo);
  const first = new Date(Date.UTC(y, mo, 1)).getUTCDay();
  const byDate = rule.monthDays?.map((d) => (d > 0 ? d : last + d + 1)).filter((d) => d >= 1 && d <= last);
  const byDay = rule.days?.flatMap(({ n, day }) => {
    const all: number[] = [];
    for (let d = 1 + ((day - first + 7) % 7); d <= last; d += 7) all.push(d);
    if (n === 0) return all;
    const one = n > 0 ? all[n - 1] : all[all.length + n];
    return one === undefined ? [] : [one];
  });
  if (byDate && byDay) return byDate.filter((d) => byDay.includes(d));
  // A day the month does not have is skipped, not moved, as calendars do.
  return byDate ?? byDay ?? (usual <= last ? [usual] : []);
}

/** The days of the period `n` after the first, each as its midnight, in order. */
function periodDays(rule: Rule, first: Wall, n: number): number[] {
  const start = Date.UTC(first.y, first.mo, first.d);
  let days: number[];
  if (rule.freq === 'd') {
    const at = start + n * rule.every * DAY;
    days = !rule.days || rule.days.some((d) => d.day === new Date(at).getUTCDay()) ? [at] : [];
  } else if (rule.freq === 'w') {
    const monday = start - ((new Date(start).getUTCDay() + 6) % 7) * DAY + n * rule.every * 7 * DAY;
    days = (rule.days?.map((d) => d.day) ?? [new Date(start).getUTCDay()]).map((day) => monday + ((day + 6) % 7) * DAY);
  } else if (rule.freq === 'm') {
    const months = first.y * 12 + first.mo + n * rule.every;
    const [y, mo] = [Math.floor(months / 12), months % 12];
    days = inMonth(rule, y, mo, first.d).map((d) => Date.UTC(y, mo, d));
  } else {
    const y = first.y + n * rule.every;
    days = (rule.months ?? [first.mo]).flatMap((mo) => inMonth(rule, y, mo, first.d).map((d) => Date.UTC(y, mo, d)));
  }
  days = [...new Set(days)].sort((a, b) => a - b);
  if (rule.months && rule.freq !== 'y') days = days.filter((at) => rule.months!.includes(new Date(at).getUTCMonth()));
  if (rule.at) days = [...new Set(rule.at.map((p) => (p > 0 ? days[p - 1] : days[days.length + p])).filter((at) => at !== undefined))].sort((a, b) => a - b);
  return days.filter((at) => at >= start);
}

const PERIOD_DAYS = { d: 1, w: 7, m: 28, y: 365 } as const;
/** The most periods looked through for one event, so none keeps the phone. */
const MOST_PERIODS = 20_000;

/** The times an event starts from `from` until `to`, those left out not among them. */
export function timesOf(event: CalendarEvent, from: number, to: number): number[] {
  const { wall, zone, rule, long } = event;
  const early = from - long * MINUTE;
  const fits = (at: number) => at < to && (long > 0 ? at + long * MINUTE > from : at >= from);
  if (!rule) {
    const at = momentOf(wall, zone);
    return fits(at) && !event.out.includes(at) ? [at] : [];
  }
  const out = new Set(event.out);
  const times: number[] = [];
  const clock = wall.h * 3600_000 + wall.mi * MINUTE + wall.s * 1000;
  // With no count to keep, the periods long gone by are stepped over at once.
  const longest = rule.freq === 'y' ? 366 : rule.freq === 'm' ? 31 : PERIOD_DAYS[rule.freq];
  let n = rule.count === undefined ? Math.max(0, Math.floor((early - 2 * DAY - asUtc(wall)) / (longest * rule.every * DAY)) - 1) : 0;
  let counted = 0;
  for (let looked = 0; looked < MOST_PERIODS && times.length < MOST_SHOWN; looked++, n++) {
    if (Date.UTC(wall.y, wall.mo, wall.d) + n * rule.every * PERIOD_DAYS[rule.freq] * DAY - 40 * DAY > to) break;
    for (const day of periodDays(rule, wall, n)) {
      if (rule.count !== undefined && ++counted > rule.count) return times;
      // Far from what is looked at, its zone is not asked.
      if (day + clock < early - 2 * DAY && rule.until === undefined) continue;
      if (day + clock > to + 2 * DAY) return times;
      if (day + clock < early - 2 * DAY) continue;
      const at = momentOf(wallOf(day + clock), zone);
      if (rule.until !== undefined && at > rule.until) return times;
      if (fits(at) && !out.has(at)) times.push(at);
    }
  }
  return times;
}

/** The events of a calendar; null when it is not one, or is larger than CALENDAR_BYTES. */
export function readCalendar(bytes: Uint8Array): { name: string; events: CalendarEvent[] } | null {
  if (bytes.length > CALENDAR_BYTES) return null;
  let text: string;
  try {
    text = utf8Decode(bytes);
  } catch {
    return null;
  }
  if (!/^\uFEFF?\s*BEGIN:VCALENDAR/i.test(text)) return null;
  const events: CalendarEvent[] = [];
  let name = '';
  type Draft = Partial<CalendarEvent> & { out: number[]; end?: { wall: Wall; zone: Zone }; span?: number; rules?: string[]; outs: [string, string | undefined][]; ofText?: [string, string | undefined]; more?: true };
  let draft: Draft | null = null;
  // What is inside another part of an event (an alarm), or outside one, is not its own.
  const inside: string[] = [];
  let closed = false;
  for (const line of unfold(text)) {
    // A name of a parameter may hold a colon in quotes.
    const m = /^([A-Za-z0-9-]+)((?:;[A-Za-z0-9-]+=(?:"[^"]*"|[^;:"]*)(?:,(?:"[^"]*"|[^;:",]*))*)*):(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].toUpperCase();
    const value = m[3];
    const zone = /;TZID=("[^"]*"|[^;:]*)/i.exec(m[2])?.[1].replace(/^"|"$/g, '');
    if (key === 'BEGIN') {
      const part = value.trim().toUpperCase();
      inside.push(part);
      if (part === 'VEVENT') draft = { uid: '', title: '', place: '', out: [], outs: [] };
      continue;
    }
    if (key === 'END') {
      const part = inside.pop();
      if (part === 'VCALENDAR') closed = true;
      if (part === 'VEVENT' && draft) {
        const event = made(draft);
        if (event) events.push(event);
        draft = null;
        if (events.length >= CALENDAR_MOST) break;
      }
      continue;
    }
    const where = inside[inside.length - 1];
    if (where === 'VCALENDAR' && key === 'X-WR-CALNAME') name = unescape(value).replace(/\s+/g, ' ').slice(0, 60);
    if (where !== 'VEVENT' || !draft) continue;
    if (key === 'UID') draft.uid = value.trim();
    else if (key === 'SUMMARY') draft.title = unescape(value).slice(0, MOST_TITLE);
    else if (key === 'LOCATION') draft.place = unescape(value).replace(/\s+/g, ' ').slice(0, MOST_TITLE);
    else if (key === 'DTSTART') {
      const time = readTime(value, zone);
      if (time) Object.assign(draft, time);
    } else if (key === 'DTEND') draft.end = readTime(value, zone) ?? undefined;
    else if (key === 'DURATION') draft.span = (durationOf(value) ?? 0) / MINUTE;
    else if (key === 'RRULE') (draft.rules ??= []).push(value);
    else if (key === 'RDATE' || key === 'EXRULE') draft.more = true;
    else if (key === 'EXDATE') for (const one of value.split(',')) draft.outs.push([one, zone]);
    else if (key === 'RECURRENCE-ID') draft.ofText = [value, zone];
    else if (key === 'STATUS' && value.trim().toUpperCase() === 'CANCELLED') draft.cancelled = true;
  }
  // Cut short on its way: what is missing must not look deleted.
  if (!closed && events.length < CALENDAR_MOST) return null;

  function made(d: Draft): CalendarEvent | null {
    if (!d.wall || !d.zone) return null;
    const start = momentOf(d.wall, d.zone);
    const day = 24 * 60;
    let long = d.end ? (d.allDay ? Math.round((asUtc(d.end.wall) - asUtc(d.wall)) / DAY) * day : Math.round((momentOf(d.end.wall, d.end.zone) - start) / MINUTE)) : (d.span ?? 0);
    if (!Number.isFinite(long) || long < 0) long = 0;
    if (d.allDay) long = Math.max(day, long);
    const own = (text: string, zone: string | undefined): number | null => {
      const time = readTime(text, zone);
      if (!time) return null;
      // A day alone, for an event with a time: that day at its time.
      return time.allDay && !d.allDay ? momentOf({ ...time.wall, h: d.wall!.h, mi: d.wall!.mi, s: d.wall!.s }, d.zone!) : momentOf(time.wall, time.zone);
    };
    const rule = d.rules?.length === 1 ? ruleOf(d.rules[0], d.zone) : null;
    const of = d.ofText ? own(...d.ofText) : null;
    return {
      uid: d.uid || `${start}|${d.title ?? ''}`,
      title: d.title ?? '',
      place: d.place ?? '',
      wall: d.wall,
      zone: d.zone,
      allDay: !!d.allDay,
      long: Math.min(long, 366 * day),
      ...(rule ? { rule } : {}),
      ...((d.rules && !rule) || d.more ? { partly: true as const } : {}),
      out: d.outs.flatMap(([text, zone]) => own(text, zone) ?? []),
      ...(of !== null ? { of } : {}),
      ...(d.cancelled ? { cancelled: true as const } : {}),
    };
  }

  // A time of a repeating event that was moved or cancelled is not also where it was.
  const changed = new Map<string, number[]>();
  for (const event of events) if (event.of !== undefined) changed.set(event.uid, [...(changed.get(event.uid) ?? []), event.of]);
  for (const event of events) if (event.of === undefined) event.out.push(...(changed.get(event.uid) ?? []));
  return { name, events };
}

/** The times of a calendar's events from `from` until `to`, in order; those cancelled are not there. */
export function calendarTimes(events: readonly CalendarEvent[], from: number, to: number): CalendarTime[] {
  const out: CalendarTime[] = [];
  for (const event of events) {
    if (event.cancelled) continue;
    for (const start of timesOf(event, from, to)) {
      out.push({ id: `${event.uid}|${event.of ?? (event.rule ? start : '')}`, title: event.title, place: event.place, start, long: event.long, allDay: event.allDay });
      if (out.length >= MOST_SHOWN * 4) break;
    }
  }
  return out.sort((a, b) => a.start - b.start).slice(0, MOST_SHOWN);
}

/** A repeat a note can say as it is (lib/note-repeat.ts), or null: then its times are brought in one by one. */
export function everyOf(event: Pick<CalendarEvent, 'rule' | 'out' | 'wall'>): Every | null {
  const { rule, wall } = event;
  if (!rule || event.out.length > 0 || rule.count !== undefined || rule.until !== undefined || rule.at) return null;
  const day = new Date(asUtc(wall)).getUTCDay();
  const plain =
    rule.freq === 'd'
      ? !rule.days && !rule.months
      : rule.freq === 'w'
        ? !rule.months && (!rule.days || (rule.days.length === 1 && rule.days[0].day === day))
        : // A day the shortest month has: a note takes the 31st to a month's last day, a calendar skips it.
          !rule.days && wall.d <= 28 && (!rule.monthDays || (rule.monthDays.length === 1 && rule.monthDays[0] === wall.d)) && (!rule.months || (rule.freq === 'y' && rule.months.length === 1 && rule.months[0] === wall.mo));
  return plain ? { u: rule.freq, n: rule.every } : null;
}
