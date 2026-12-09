// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { InboxRow } from './inbox';

// A strip over the screen inside Erevos (#145 Ο) when a message comes in another chat than the one
// open: who, a line of it and Reply, which opens that chat. Only for the open space's own chats and
// groups (lib/background.ts says when), never a hidden one's; its words only where the list shows
// them too (not a chat locked with a PIN, nor a message that disappears).

/** The rows of the open space's list, as the home screen last drew them (app/index.tsx). */
let rowsNow: () => readonly InboxRow[] = () => [];
const listeners = new Set<(where: string) => void>();

export function setNoticeRows(rows: () => readonly InboxRow[]): () => void {
  rowsNow = rows;
  return () => {
    if (rowsNow === rows) rowsNow = () => [];
  };
}

/** Tells the strip a message came in `where` (screenOfChat or screenOfGroup). */
export function noticeInApp(where: string): void {
  listeners.forEach((listener) => listener(where));
}

export function onInAppNotice(listener: (where: string) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Whether a message in `where` gets the strip: Erevos shows, a chat is open, another one, and `where` is a chat or group of the open space. */
export const inAppWanted = (shown: boolean, where: string, chat: string, onScreen: string | null): boolean =>
  shown && !!onScreen && where === chat && onScreen !== where && (where.startsWith('chat:') || where.startsWith('group:'));

/** The list's row of a chat (`chat:` and the contact's key, the row's identity) or group (`group:` and its id, as the row's). */
export function rowOf(where: string, rows: readonly InboxRow[] = rowsNow()): InboxRow | null {
  const identity = where.startsWith('chat:') ? where.slice(5) : where;
  return rows.find((row) => row.identity === identity) ?? null;
}

/** What the strip says of the message: its line as the list shows it, or nothing where the list keeps it to itself. */
export const noticeLine = (row: InboxRow | null): string => (!row || row.locked || row.fades || row.mine ? '' : row.last);
