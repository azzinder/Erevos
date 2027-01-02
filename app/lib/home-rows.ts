// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { ChatListData } from '../lock/chat-list-data';
import type { HomeCard } from './home-cards';
import type { InboxRow } from './inbox';
import type { Note } from './myself';

// The open space's chats and networks as the home screen has them now, for choosing the cards of its
// stack (app/home-cards.tsx), which lies over it. Only the space's: no hidden chat is ever there.

export type HomeNow = { rows: readonly InboxRow[]; /** The networks that are on, as the home screen names them. */ parts: readonly { key: string; name: string }[] };

let now: (() => HomeNow) | null = null;

/** Called by the home screen; what it gives back, when that goes (the space closes), lets go of its chats. */
export function setHomeNow(read: () => HomeNow): () => void {
  now = read;
  return () => {
    if (now === read) now = null;
  };
}

/** Null where no home screen lies under, as when the page was loaded by itself. */
export const homeNow = (): HomeNow | null => now?.() ?? null;

/** The row a chat is in: its own, or its person's (lib/person-thread.ts), where its chats show as one. */
export const rowOfChat = <R extends InboxRow>(list: readonly R[], id: string): R | undefined => list.find((row) => row.identity === id || !!row.person?.rows.some((part) => part.identity === id));

/** The cards that have something to show now. */
export function cardsThere(cards: readonly HomeCard[], { rows, parts, data, notes, modules, calls, channels, collection }: {
  rows: readonly InboxRow[];
  parts: readonly string[];
  data: Pick<ChatListData, 'folders'>;
  notes: readonly Note[] | null;
  modules: ReadonlySet<string>;
  calls: boolean;
  /** The channels' ids, none while they are not read; null where there is no wall. */
  channels: ReadonlySet<string> | null;
  /** The Collection's file ids; null while it is not read, as where it asks for its password. */
  collection: ReadonlySet<string> | null;
}): HomeCard[] {
  return cards.filter(({ kind, of = '' }) => {
    if (kind === 'net') return parts.includes(of);
    if (kind === 'chat') return !!rowOfChat(rows, of);
    if (kind === 'folder') return !!data.folders?.some((folder) => folder.name === of);
    if (kind === 'unread' || kind === 'starred') return parts.length > 0;
    if (kind === 'note') return modules.has('erevos') && !!notes?.some((note) => note.id === of);
    if (kind === 'calendar' || kind === 'myself' || kind === 'pinned' || kind === 'reminders') return modules.has('erevos');
    if (kind === 'wall') return channels !== null;
    if (kind === 'channel') return !!channels?.has(of);
    if (kind === 'missed' || kind === 'favourites') return calls;
    if (kind === 'pass') return modules.has('collection') && (collection === null || collection.has(of));
    return modules.has('collection');
  });
}
