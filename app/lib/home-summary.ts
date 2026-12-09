// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { mark } from './i18n';
import type { InboxRow } from './inbox';
import { isDue, isWaiting, type Note } from '../lock/myself-data';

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
