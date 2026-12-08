// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { utf8Decode, utf8Encode } from './crypto';

// Calendar files (.ics, RFC 5545) as reminders (#115): the events a file holds, each with what it
// is, where, and when it reminds (its first alarm before it, or when it starts), read here on the
// phone, never sent anywhere; and one reminder written as such a file, for a contact to add to
// theirs if they want (app/chat.tsx, A reminder for them). Only what a reminder needs is read:
// the rest of a calendar (repeats, guests, time zones' rules) is left out. A time in a named zone
// other than UTC is taken as the phone's own time, as most invitations are for where one is.

/** An event read from a calendar file. */
export type IcsEvent = { title: string; place: string; start: number; due: number; allDay: boolean };

/** The most events read from one file, and the largest file read. */
export const ICS_MOST = 50;
export const ICS_BYTES = 512 * 1024;

/** Whether a file is a calendar file, by its type or its name. */
export function isIcs(file: { mime?: string; name?: string }): boolean {
  return file.mime === 'text/calendar' || /\.ics$/i.test(file.name ?? '');
}

// Lines as written, folded lines put back together.
function unfold(text: string): string[] {
  return text.replace(/\r\n|\r/g, '\n').replace(/\n[ \t]/g, '').split('\n');
}

const unescape = (value: string) => value.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();

// A DATE or DATE-TIME: UTC with Z, else the phone's own time.
function timeOf(value: string): { at: number; allDay: boolean } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim());
  if (!m) return null;
  const [y, mo, d, h, mi, s, z] = [Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] ?? 0), Number(m[5] ?? 0), Number(m[6] ?? 0), m[7]];
  if (mo > 11 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 60) return null;
  const at = z ? Date.UTC(y, mo, d, h, mi, s) : new Date(y, mo, d, h, mi, s).getTime();
  return Number.isFinite(at) ? { at, allDay: m[4] === undefined } : null;
}

// A TRIGGER's duration, such as -PT15M or -P1D: milliseconds, before (negative) or after.
function durationOf(value: string): number | null {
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
  let event: { title: string; place: string; start?: { at: number; allDay: boolean }; before?: number } | null = null;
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
        events.push({ title: event.title.slice(0, 200), place: event.place.slice(0, 200), start: event.start.at, due, allDay: event.start.allDay });
        if (events.length >= ICS_MOST) break;
      }
      event = null;
    } else if (event && !alarm && key === 'SUMMARY') event.title = unescape(value);
    else if (event && !alarm && key === 'LOCATION') event.place = unescape(value);
    else if (event && !alarm && key === 'DTSTART') event.start = timeOf(value) ?? undefined;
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
