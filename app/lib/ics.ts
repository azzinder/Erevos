// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { utf8Decode, utf8Encode } from './crypto';

// Calendar files (.ics, RFC 5545) as reminders (#115): the events a file holds, each with what it
// is, where, and when it reminds (its first alarm before it, or when it starts), read here on the
// phone, never sent anywhere; and one reminder written as such a file, for a contact to add to
// theirs if they want (app/chat.tsx, A reminder for them). Only what a reminder needs is read:
// the rest of a calendar (repeats, guests, its own zone rules) is left out. A time in a named zone
// (TZID) is read in that zone as the phone knows it (IANA names, and the common Windows ones
// Outlook writes), summer time too; a zone the phone does not know is taken as the phone's own
// time, and the event says so, to check the time before adding it. A date with no time (all day)
// and a time with no zone are the phone's own.

/** An event read from a calendar file. */
export type IcsEvent = { title: string; place: string; start: number; due: number; allDay: boolean; zoneUnknown?: true };

/** The most events read from one file, and the largest file read. */
export const ICS_MOST = 50;
export const ICS_BYTES = 512 * 1024;

/** Whether a file is a calendar file, by its type or its name. */
export function isIcs(file: { mime?: string; name?: string }): boolean {
  return file.mime === 'text/calendar' || /\.ics$/i.test(file.name ?? '');
}

// Lines as written, folded lines put back together.
export function unfold(text: string): string[] {
  return text.replace(/\r\n|\r/g, '\n').replace(/\n[ \t]/g, '').split('\n');
}

export const unescape = (value: string) => value.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();

// The Windows names Outlook and Exchange write for the zones most met here, as IANA names.
const WINDOWS_ZONES: Record<string, string> = {
  'GTB Standard Time': 'Europe/Athens',
  'FLE Standard Time': 'Europe/Kiev',
  'E. Europe Standard Time': 'Europe/Chisinau',
  'W. Europe Standard Time': 'Europe/Berlin',
  'Central Europe Standard Time': 'Europe/Budapest',
  'Central European Standard Time': 'Europe/Warsaw',
  'Romance Standard Time': 'Europe/Paris',
  'GMT Standard Time': 'Europe/London',
  'Greenwich Standard Time': 'Atlantic/Reykjavik',
  'Turkey Standard Time': 'Europe/Istanbul',
  'Russian Standard Time': 'Europe/Moscow',
  'Israel Standard Time': 'Asia/Jerusalem',
  'Eastern Standard Time': 'America/New_York',
  'Central Standard Time': 'America/Chicago',
  'Mountain Standard Time': 'America/Denver',
  'Pacific Standard Time': 'America/Los_Angeles',
  'AUS Eastern Standard Time': 'Australia/Sydney',
  'Tokyo Standard Time': 'Asia/Tokyo',
  'China Standard Time': 'Asia/Shanghai',
  'India Standard Time': 'Asia/Kolkata',
  UTC: 'UTC',
};

const formats = new Map<string, Intl.DateTimeFormat | null>();

// How the phone reads a zone, or null when it does not know it.
function zoneFormat(zone: string): Intl.DateTimeFormat | null {
  if (!formats.has(zone)) {
    let format: Intl.DateTimeFormat | null = null;
    try {
      format = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
      if (typeof format.formatToParts !== 'function') format = null;
    } catch {
      format = null;
    }
    formats.set(zone, format);
  }
  return formats.get(zone) ?? null;
}

// How far ahead of UTC a zone's clock is at `at`, in milliseconds.
function offsetAt(format: Intl.DateTimeFormat, at: number): number | null {
  const parts: Record<string, number> = {};
  for (const part of format.formatToParts(new Date(at))) if (part.type !== 'literal') parts[part.type] = Number(part.value);
  const { year, month, day, hour, minute, second } = parts;
  if (![year, month, day, hour, minute, second].every(Number.isFinite)) return null;
  return Date.UTC(year, month - 1, day, hour % 24, minute, second) - Math.floor(at / 1000) * 1000;
}

/**
 * The moment a clock in `zone` shows that day and time, summer time too: null when the phone does
 * not know the zone. A time that is skipped as the clocks go forward is taken an hour later, as
 * calendars do; one shown twice as they go back, the first time.
 */
export function zonedTime(zone: string, y: number, mo: number, d: number, h: number, mi: number, s: number): number | null {
  const name = zone.trim().replace(/^"(.*)"$/, '$1');
  // A name with a path before it (/mozilla.org/20070129_1/Europe/Athens): the zone at its end.
  const tail = /([A-Za-z_]+\/[A-Za-z0-9_+-]+(?:\/[A-Za-z0-9_+-]+)?)$/.exec(name)?.[1];
  const format = zoneFormat(WINDOWS_ZONES[name] ?? name) ?? (tail && tail !== name ? zoneFormat(tail) : null);
  if (!format) return null;
  try {
    const wall = Date.UTC(y, mo, d, h, mi, s);
    // The zone's offset half a day before and after: around a change of the clocks they differ.
    const before = offsetAt(format, wall - 12 * 3600_000);
    const after = offsetAt(format, wall + 12 * 3600_000);
    if (before === null || after === null) return null;
    const shows = [before, after].map((offset) => wall - offset).filter((at) => offsetAt(format, at) === wall - at);
    const at = shows.length > 0 ? Math.min(...shows) : wall - before;
    return Number.isFinite(at) ? at : null;
  } catch {
    return null;
  }
}

// A DATE or DATE-TIME: UTC with Z, in its zone with TZID, else the phone's own time.
/** How many days month `mo` (0 to 11) of year `y` has. */
export function daysIn(y: number, mo: number): number {
  return new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
}

function timeOf(value: string, zone?: string): { at: number; allDay: boolean; zoneUnknown?: true } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim());
  if (!m) return null;
  const [y, mo, d, h, mi, s, z] = [Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] ?? 0), Number(m[5] ?? 0), Number(m[6] ?? 0), m[7]];
  // A day the calendar does not have (month 00, 30 February, 29 February in a year not leap) is
  // refused, not carried by Date into another day (AI-assisted security review 12-13, ICS-02).
  if (mo < 0 || mo > 11 || d < 1 || d > daysIn(y, mo) || h > 23 || mi > 59 || s > 60) return null;
  const allDay = m[4] === undefined;
  const phone = () => new Date(y, mo, d, h, mi, s).getTime();
  let at: number;
  let zoneUnknown = false;
  if (z) at = Date.UTC(y, mo, d, h, mi, s);
  else if (zone && !allDay) {
    const zoned = zonedTime(zone, y, mo, d, h, mi, s);
    zoneUnknown = zoned === null;
    at = zoned ?? phone();
  } else at = phone();
  return Number.isFinite(at) ? { at, allDay, ...(zoneUnknown ? { zoneUnknown: true as const } : {}) } : null;
}

// A TRIGGER's duration, such as -PT15M or -P1D: milliseconds, before (negative) or after.
export function durationOf(value: string): number | null {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value.trim());
  if (!m) return null;
  const ms = ((Number(m[2] ?? 0) * 7 + Number(m[3] ?? 0)) * 24 * 3600 + Number(m[4] ?? 0) * 3600 + Number(m[5] ?? 0) * 60 + Number(m[6] ?? 0)) * 1000;
  return m[1] === '-' ? -ms : ms;
}

/** The events of a calendar file, those with a start, in order; none when it is not one. */
export function readIcs(bytes: Uint8Array): IcsEvent[] {
  if (bytes.length > ICS_BYTES) return [];
  let text: string;
  try {
    text = utf8Decode(bytes);
  } catch {
    return [];
  }
  const events: IcsEvent[] = [];
  let event: { title: string; place: string; start?: { at: number; allDay: boolean; zoneUnknown?: true }; before?: number } | null = null;
  let alarm = false;
  for (const line of unfold(text)) {
    const colon = line.indexOf(':');
    if (colon < 0) continue;
    const [name, ...params] = line.slice(0, colon).split(';');
    const key = name.toUpperCase();
    const value = line.slice(colon + 1);
    if (key === 'BEGIN' && value.trim().toUpperCase() === 'VEVENT') event = { title: '', place: '' };
    else if (key === 'BEGIN' && value.trim().toUpperCase() === 'VALARM') alarm = true;
    else if (key === 'END' && value.trim().toUpperCase() === 'VALARM') alarm = false;
    else if (key === 'END' && value.trim().toUpperCase() === 'VEVENT') {
      if (event?.start) {
        const due = event.start.at + (event.before !== undefined && event.before <= 0 ? event.before : 0);
        events.push({ title: event.title.slice(0, 200), place: event.place.slice(0, 200), start: event.start.at, due, allDay: event.start.allDay, ...(event.start.zoneUnknown ? { zoneUnknown: true as const } : {}) });
        if (events.length >= ICS_MOST) break;
      }
      event = null;
    } else if (event && !alarm && key === 'SUMMARY') event.title = unescape(value);
    else if (event && !alarm && key === 'LOCATION') event.place = unescape(value);
    else if (event && !alarm && key === 'DTSTART') {
      const tzid = params.find((p) => /^TZID=/i.test(p))?.slice(5);
      event.start = timeOf(value, tzid) ?? undefined;
    }
    else if (event && alarm && key === 'TRIGGER' && !params.some((p) => /^RELATED=END$/i.test(p))) {
      const before = durationOf(value);
      // The earliest alarm before it.
      if (before !== null && (event.before === undefined || before < event.before)) event.before = before;
    }
  }
  return events.sort((a, b) => a.start - b.start);
}

/** When an event reminds, from `now`: its alarm, or its start once the alarm has gone by; null when it has started. */
export function icsDue(event: IcsEvent, now: number): number | null {
  return event.due > now ? event.due : event.start > now ? event.start : null;
}

/** What a reminder of an event says: its title, and where. */
export function icsNoteText(event: IcsEvent): string {
  return [event.title || '—', event.place].filter(Boolean).join('\n');
}

const escape = (value: string) => value.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
const stamp = (at: number) => new Date(at).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** One reminder as a calendar file: what, and when, for a contact to add if they want. */
export function writeIcs(title: string, at: number, uid: string, now = Date.now()): Uint8Array {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Erevos//Reminder//EN', 'BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(at)}`, `SUMMARY:${escape(title.slice(0, 200))}`, 'END:VEVENT', 'END:VCALENDAR'];
  return utf8Encode(lines.join('\r\n') + '\r\n');
}
