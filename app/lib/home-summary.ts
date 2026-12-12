// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { mark } from './i18n';
import type { InboxRow } from './inbox';
import { isDue, isWaiting, type Note } from '../lock/myself-data';
import { mixHex } from '../theme/colors';

// The top of the home screen (#139): a greeting by the hour, what is not read yet and the next
// reminder, in two cards; the pinned chats in a row of faces.

/** Good morning before noon (from 5), good afternoon until 6 pm, good evening after. */
export function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) return mark('Good morning');
  if (hour >= 12 && hour < 18) return mark('Good afternoon');
  return mark('Good evening');
}

/** The messages not read and in how many chats, muted ones left out (as the app's number leaves them). */
export function unreadSummary(rows: readonly Pick<InboxRow, 'unread' | 'muted'>[]): { messages: number; chats: number } {
  const waiting = rows.filter((row) => row.unread > 0 && !row.muted);
  return { messages: waiting.reduce((n, row) => n + row.unread, 0), chats: waiting.length };
}

/** The reminder to show: one whose time came and is not seen yet, the latest; else the next to come. */
export function shownReminder(notes: readonly Note[], now: number): { note: Note; due: boolean } | null {
  const due = notes.filter((note) => isDue(note, now));
  if (due.length > 0) return { note: due.reduce((a, b) => (b.due! > a.due! ? b : a)), due: true };
  const waiting = notes.filter((note) => isWaiting(note, now));
  if (waiting.length === 0) return null;
  return { note: waiting.reduce((a, b) => (b.due! < a.due! ? b : a)), due: false };
}

/** The pinned rows, for the row of faces, and the list without them: only on All with no search. */
export function splitPinned<R extends { pinned?: boolean; invited?: boolean }>(rows: readonly R[], on: boolean): { faces: R[]; rest: R[] } {
  if (!on) return { faces: [], rest: [...rows] };
  return { faces: rows.filter((row) => row.pinned && !row.invited), rest: rows.filter((row) => !(row.pinned && !row.invited)) };
}

/** How small the greeting may get to stay on one line: a long name in capitals still fits (#172). */
export const GREETING_SMALLEST = 0.5;

/** The colour at a place (0 to 1) along the greeting's gradient: the text's colour until 0.1, the middle at 0.6, the accent at the end. */
export function gradientAt(from: string, mid: string, to: string, at: number): string {
  if (at <= 0.1) return from;
  if (at <= 0.6) return mixHex(from, mid, (at - 0.1) / 0.5);
  return mixHex(mid, to, Math.min(1, (at - 0.6) / 0.4));
}

// How wide a letter of the greeting is at most, as a share of its size (Inter Tight ExtraBold's
// widest Greek capitals and «ώ»; a little over, so nothing is cut).
const GREETING_LETTER = 0.66;

/** How much smaller the greeting gets each time its laid-out lines show a word broke (#193). */
export const GREETING_STEP = 0.92;

/** Whether the greeting, laid out on `laid` lines, broke a word onto a line of its own and may still get smaller (#193). */
export function greetingTooWide(laid: number, wanted: number, shown: number, least: number): boolean {
  return laid > wanted && shown > least;
}

/**
 * The greeting's first size (#183, on phones too since #193): `size`, or less so its longest line fits `room`
 * pixels; never under GREETING_SMALLEST of it. Unmeasured (`room` 0), `size`.
 */
export function webGreetingSize(words: string, size: number, room: number): number {
  if (room <= 0) return size;
  const longest = Math.max(1, ...words.split('\n').map((line) => Array.from(line).length));
  return Math.max(Math.round(size * GREETING_SMALLEST), Math.min(size, Math.floor(room / (longest * GREETING_LETTER))));
}
