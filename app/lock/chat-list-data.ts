// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { checkedCards, type HomeCard } from '../lib/home-cards';
import { sealedFile, type Holder } from './sealed-file';
import type { StoreKey } from '../lib/store-key';

// The order a space gives its chats in the list (lib/chat-list.ts), apart from its SMS, whose own
// order lock/sms-data.ts keeps: the chats pinned at the top, and those archived, out of the list
// until a message comes from them after. Every chat of the list is named by its row's identity
// (lib/inbox.ts): a contact's, `group:` and a group's id, `matrix:`, `xmpp:` or `nostr:` and who.
// Sealed in FILE like the space's contacts (sealed-file.ts), one value for the space and one for
// each of its hidden places, which keep their own: on this phone only, never sent anywhere, and
// held by backups (lock/backup.ts). A chat moved out of a place takes nothing of it along: its
// marks there are dropped as it goes (app/chat.tsx), so nothing left behind names it.

/** A chat, by its row's identity, pinned or archived at `at`. */
export type ChatMark = { id: string; at: number };

export type ChatListData = {
  /** Chats at the top of the list, the first pinned first. */
  pinned: ChatMark[];
  /** Chats out of the list, until a message comes from them after `at`. */
  archived: ChatMark[];
  /** Chats marked not read by hand, a swipe on home (#145): their last message was at `at`; the
   *  mark lasts until the chat is opened from the list or a message comes after. Only here: the
   *  other side is never told. Left out while empty, so what older Erevos kept reads the same. */
  unread?: ChatMark[];
  /** Folders the owner made for chats (#188, an idea seen in Wire): each a name and the chats in it,
   *  in the order they were put in. A chat may be in more than one. Only here, never sent. Left out
   *  while there are none. */
  folders?: ChatFolder[];
  /** The cards of the home screen as a stack (lib/home-cards.ts), once the owner changed them: here, as
   *  they name chats. The space's own list only. None: those it starts with; empty: all taken away. */
  home?: HomeCard[];
  /** Whether the Collection's cards there show what is in them where the Collection asks for a
   *  password: the owner's choice, off until made. */
  homeShows?: true;
};

/** A folder of chats: its name, as typed, and its chats by their row's identity. */
export type ChatFolder = { name: string; ids: string[] };

export const EMPTY_CHAT_LIST: ChatListData = { pinned: [], archived: [] };

export const FILE = 'erevos-chat-list';
const BLOCK = 4 * 1024;
/** The chats that can be pinned here at once (a Matrix room our favourite is pinned besides), and those kept archived. */
export const MAX_CHAT_PINS = 10;
export const MAX_ARCHIVED_CHATS = 500;
/** The chats kept marked not read by hand at once, the oldest marks going first. */
export const MAX_UNREAD_MARKS = 100;
/** The folders a list keeps, the chats each holds, and how long a folder's name may be. */
export const MAX_FOLDERS = 12;
export const MAX_FOLDER_CHATS = 500;
export const MAX_FOLDER_NAME = 32;

const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 600;
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

function marks(value: unknown, max: number): ChatMark[] {
  const seen = new Set<string>();
  const list: ChatMark[] = [];
  for (const item of Array.isArray(value) ? value : []) {
    const m = (item ?? {}) as Record<string, unknown>;
    if (!isId(m.id) || !isTime(m.at) || seen.has(m.id)) continue;
    seen.add(m.id);
    list.push({ id: m.id, at: m.at });
  }
  return list.slice(-max);
}

function folders(value: unknown): ChatFolder[] {
  const list: ChatFolder[] = [];
  for (const item of Array.isArray(value) ? value : []) {
    const f = (item ?? {}) as Record<string, unknown>;
    const name = typeof f.name === 'string' ? f.name.trim().slice(0, MAX_FOLDER_NAME) : '';
    if (!name) continue;
    const ids = [...new Set((Array.isArray(f.ids) ? f.ids : []).filter(isId))].slice(-MAX_FOLDER_CHATS);
    list.push({ name, ids });
  }
  return list.slice(0, MAX_FOLDERS);
}

/** What was kept, anything of the wrong shape left out. */
export function checkedChatList(value: unknown): ChatListData {
  const v = (value ?? {}) as Partial<Record<keyof ChatListData, unknown>>;
  const unread = marks(v.unread, MAX_UNREAD_MARKS);
  const kept = folders(v.folders);
  const home = checkedCards(v.home);
  return { pinned: marks(v.pinned, MAX_CHAT_PINS), archived: marks(v.archived, MAX_ARCHIVED_CHATS), ...(unread.length > 0 ? { unread } : {}), ...(kept.length > 0 ? { folders: kept } : {}), ...(home ? { home } : {}), ...(v.homeShows === true ? { homeShows: true as const } : {}) };
}

const store = sealedFile({ name: FILE, empty: EMPTY_CHAT_LIST, checked: checkedChatList, block: BLOCK });

/** The order of a space's chats (`holder` 'space'), or of one of its hidden places'. */
export function loadChatList(holder: Holder, space: number, key: StoreKey): Promise<ChatListData> {
  return store.load(holder, space, key);
}

export function saveChatList(holder: Holder, space: number, key: StoreKey, data: ChatListData): Promise<void> {
  return store.save(holder, space, key, checkedChatList(data));
}
