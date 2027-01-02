// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { ALWAYS, type ChatNotify } from '../lock/chat-notify';
import { loadChatList, MAX_ARCHIVED_CHATS, MAX_CHAT_PINS, MAX_FOLDER_CHATS, MAX_FOLDER_NAME, MAX_FOLDERS, MAX_UNREAD_MARKS, saveChatList, type ChatFolder, type ChatListData, type ChatMark } from '../lock/chat-list-data';
import type { Holder } from '../lock/sealed-file';
import { cardKey, dropCard, FIRST_CARDS, type HomeCard } from './home-cards';
import type { InboxRow } from './inbox';
import type { StoreKey } from './store-key';

// The order of a list of chats, home's (app/index.tsx) or a hidden place's (app/chat.tsx), for every
// chat in it that is not an SMS conversation, whose order is the SMS's own (lib/sms-folders.ts):
// an Erevos contact's, a group's, a Matrix room's, an XMPP chat's and a Nostr one's. Pinned ones
// show at the top of the list, archived ones out of it, under Archived, until a message comes from
// them after; Matrix rooms of low priority show at its end. A Matrix room is pinned as our favourite
// (m.favourite), which our other Matrix apps show so too; the rest is kept on this phone only, sealed
// with the space's or the place's other data (lock/chat-list-data.ts), as Matrix, XMPP and NIP-17
// have no way of their own to archive a chat, nor XMPP and NIP-17 to pin one.

/** Where a list keeps its order: the open space's ('space' and the space's key), or one of its hidden
 *  places' (its holder, `pocket` and key). */
export type ChatListPlace = { holder: Holder; space: number; key: StoreKey; pocket?: number };

/** Whether an archived chat came back to the list: something came from them after it was archived.
 *  A group's row does not say whose its last message is: there a message not read yet says it. */
export function cameBack(row: Pick<InboxRow, 'identity' | 'at' | 'mine' | 'unread'>, mark: ChatMark): boolean {
  if (row.at <= mark.at) return false;
  return row.identity.startsWith('group:') ? row.unread > 0 : !row.mine;
}

/** A list arranged: the rows that show, pinned ones first and Matrix rooms of low priority last, each
 *  part in the order it had; those archived; and the archived ones a message brought back, whose
 *  marks can be forgotten. */
export type Arranged = { list: InboxRow[]; archived: InboxRow[]; back: string[] };

export function arrangeChats(rows: readonly InboxRow[], data: ChatListData): Arranged {
  const pins = new Set(data.pinned.map((mark) => mark.id));
  const marks = new Map(data.archived.map((mark) => [mark.id, mark]));
  const unreadMarks = new Map((data.unread ?? []).map((mark) => [mark.id, mark]));
  const top: InboxRow[] = [];
  const middle: InboxRow[] = [];
  const end: InboxRow[] = [];
  const archived: InboxRow[] = [];
  const back: string[] = [];
  for (const row of rows) {
    if (row.person) {
      // One person's chats as one row (#245): archived while each of them is and none came back;
      // pinned, or marked not read, if any of them is.
      // An SMS conversation among them keeps its own order (lib/sms-folders.ts): only the others count here.
      const parts = row.person.rows.filter((part) => !part.sms);
      const kept = parts.map((part) => marks.get(part.identity));
      if (parts.length > 0 && kept.every((mark, i) => mark && !cameBack(parts[i], mark))) {
        archived.push(row);
        continue;
      }
      kept.forEach((mark, i) => mark && cameBack(parts[i], mark) && back.push(mark.id));
      const pinned = !!row.pinned || parts.some((part) => pins.has(part.identity));
      const marked = parts.map((part) => unreadMarks.get(part.identity)).find((mark) => !!mark);
      const shown = { ...row, ...(pinned ? { pinned: true } : {}), ...(marked && row.unread === 0 && row.at <= marked.at ? { marked: true } : {}) };
      (pinned ? top : row.low ? end : middle).push(shown);
      continue;
    }
    const mark = row.sms ? undefined : marks.get(row.identity);
    if (mark && !cameBack(row, mark)) {
      archived.push(row);
      continue;
    }
    if (mark) back.push(mark.id);
    const pinned = row.pinned || (!row.sms && pins.has(row.identity));
    const pinnedRow = pinned && !row.pinned ? { ...row, pinned: true } : row;
    // Marked not read by hand, while nothing came after and nothing of theirs waits anyway.
    const marked = row.sms ? undefined : unreadMarks.get(row.identity);
    const shown = marked && row.unread === 0 && row.at <= marked.at ? { ...pinnedRow, marked: true } : pinnedRow;
    (pinned ? top : row.low ? end : middle).push(shown);
  }
  return { list: [...top, ...middle, ...end], archived, back };
}

/** A chat's notifications muted for good (`on`), or no longer, its sounds as they were: as muting it
 *  from the list does (components/chat-actions.tsx). */
export function mutedNotify(notify: ChatNotify | null | undefined, on: boolean): ChatNotify | null {
  const { until: _was, ...rest } = notify ?? {};
  const next: ChatNotify = on ? { ...rest, until: ALWAYS } : rest;
  return Object.keys(next).length ? next : null;
}

/** Whether a chat is pinned here (not counting a Matrix room pinned as a favourite), or archived. */
export const isPinnedHere = (data: ChatListData, id: string): boolean => data.pinned.some((mark) => mark.id === id);
export const isArchived = (data: ChatListData, id: string): boolean => data.archived.some((mark) => mark.id === id);

// Changes go one after another, each on what the one before kept.
let queue: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();

/** Told when a list's order changed, so what shows it reads it again. */
export function onChatListChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** A list's order, as kept. */
export function chatListOf(place: ChatListPlace): Promise<ChatListData> {
  return queue.then(() => loadChatList(place.holder, place.space, place.key));
}

// Changes a list's order and keeps it; `edit` returns null to keep it as it was.
function change(place: ChatListPlace, edit: (data: ChatListData) => ChatListData | null): Promise<boolean> {
  const done = queue.then(async () => {
    const data = await loadChatList(place.holder, place.space, place.key);
    const next = edit(data);
    if (!next) return false;
    await saveChatList(place.holder, place.space, place.key, next);
    listeners.forEach((listener) => listener());
    return true;
  });
  queue = done.catch(() => undefined);
  return done;
}

const without = (marks: ChatMark[], id: string) => marks.filter((mark) => mark.id !== id);

/** Pins a chat at the top of the list, or takes the pin away: out of the Archive too. False, and
 *  nothing changed, when MAX_CHAT_PINS are pinned already. */
export function pinChat(place: ChatListPlace, id: string, on: boolean, now = Date.now()): Promise<boolean> {
  return change(place, (data) => {
    const others = without(data.pinned, id);
    if (on && others.length >= MAX_CHAT_PINS) return null;
    return { ...data, pinned: on ? [...others, { id, at: now }] : others, archived: on ? without(data.archived, id) : data.archived };
  });
}

/** Archives a chat, unpinned, until a message comes from them after `at`; or takes it out of the
 *  Archive. The oldest archived go past MAX_ARCHIVED_CHATS. */
export async function archiveChat(place: ChatListPlace, id: string, on: boolean, at = Date.now()): Promise<void> {
  await change(place, (data) => ({
    ...data,
    pinned: on ? without(data.pinned, id) : data.pinned,
    archived: [...without(data.archived, id), ...(on ? [{ id, at }] : [])].slice(-MAX_ARCHIVED_CHATS),
  }));
}

/** Forgets that these chats were archived: a message brought them back. */
export async function forgetArchived(place: ChatListPlace, ids: readonly string[]): Promise<void> {
  if (ids.length === 0) return;
  await change(place, (data) => (data.archived.some((mark) => ids.includes(mark.id)) ? { ...data, archived: data.archived.filter((mark) => !ids.includes(mark.id)) } : null));
}

/** Forgets all a list knows of a chat: one moved to another place leaves nothing of itself here. */
export async function dropChat(place: ChatListPlace, id: string): Promise<void> {
  const card = cardKey({ kind: 'chat', of: id });
  await change(place, (data) =>
    [data.pinned, data.archived, data.unread ?? []].some((list) => list.some((mark) => mark.id === id)) || (data.folders ?? []).some((f) => f.ids.includes(id)) || (data.home ?? []).some((c) => cardKey(c) === card)
      ? withHome(withFolders(withUnread({ ...data, pinned: without(data.pinned, id), archived: without(data.archived, id) }, without(data.unread ?? [], id)), (data.folders ?? []).map((f) => ({ ...f, ids: f.ids.filter((x) => x !== id) }))), (cards) => dropCard(cards, card))
      : null,
  );
}

// A list with its home's cards changed, where the owner chose any.
const withHome = (data: ChatListData, edit: (cards: HomeCard[]) => HomeCard[]): ChatListData => (data.home ? { ...data, home: edit(data.home) } : data);

/** The cards of the home screen as a stack (lib/home-cards.ts): those it starts with until the owner changes them. */
export const homeCardsOf = (data: ChatListData | null): readonly HomeCard[] => data?.home ?? FIRST_CARDS;

/** Changes them, from what is kept as it is done, so two changes at once both hold; `edit` returns null to leave them. */
export function changeHome(place: ChatListPlace, edit: (cards: readonly HomeCard[]) => HomeCard[] | null): Promise<boolean> {
  return change(place, (data) => {
    const home = edit(homeCardsOf(data));
    return home && { ...data, home };
  });
}

/** Whether the Collection's cards on home show what is in them though it asks for a password. */
export function setHomeShows(place: ChatListPlace, on: boolean): Promise<boolean> {
  return change(place, ({ homeShows: _was, ...data }) => (on ? { ...data, homeShows: true } : data));
}

// A list with these marks of chats not read, left out when there are none.
const withUnread = (data: ChatListData, unread: ChatMark[]): ChatListData => {
  const { unread: _was, ...rest } = data;
  return unread.length > 0 ? { ...rest, unread: unread.slice(-MAX_UNREAD_MARKS) } : rest;
};

/** Whether a chat is marked not read by hand here. */
export const isMarkedUnread = (data: ChatListData, id: string): boolean => (data.unread ?? []).some((mark) => mark.id === id);

/**
 * Marks a chat not read by hand (`on`), its last message being at `at`, or takes the mark away, as
 * opening it from the list does (#145): only on this phone, its messages and their marks as they
 * were, so the other side is never told. Nothing changes when there is nothing to change.
 */
export async function markUnread(place: ChatListPlace, id: string, on: boolean, at = Date.now()): Promise<void> {
  await change(place, (data) => {
    const was = data.unread ?? [];
    if (!on && !was.some((mark) => mark.id === id)) return null;
    return withUnread(data, [...without(was, id), ...(on ? [{ id, at }] : [])]);
  });
}

// A list with these folders, left out when there are none.
const withFolders = (data: ChatListData, folders: ChatFolder[]): ChatListData => {
  const { folders: _was, ...rest } = data;
  return folders.length > 0 ? { ...rest, folders } : rest;
};

/** A folder's name as kept: trimmed, at most MAX_FOLDER_NAME letters; empty when there is none. */
export const folderName = (name: string): string => name.trim().replace(/\s+/g, ' ').slice(0, MAX_FOLDER_NAME);

/** The chats of folder `index` that show in `rows`, or every row when there is no such folder. */
export function inFolder<R extends { identity: string }>(rows: R[], data: ChatListData | null, index: number | null): R[] {
  const folder = index === null ? undefined : data?.folders?.[index];
  if (!folder) return rows;
  const ids = new Set(folder.ids);
  // One person's row (#245) is in a folder that has any chat of theirs.
  return rows.filter((row) => ids.has(row.identity) || !!(row as { person?: { rows: { identity: string }[] } }).person?.rows.some((part) => ids.has(part.identity)));
}

/**
 * Makes a folder of chats (#188), with `first` in it when given. False, and nothing changed, with no
 * name, a name another folder has, or MAX_FOLDERS already.
 */
export function makeFolder(place: ChatListPlace, name: string, first?: string): Promise<boolean> {
  const shown = folderName(name);
  return change(place, (data) => {
    const now = data.folders ?? [];
    if (!shown || now.length >= MAX_FOLDERS || now.some((f) => f.name.toLowerCase() === shown.toLowerCase())) return null;
    return withFolders(data, [...now, { name: shown, ids: first ? [first] : [] }]);
  });
}

/** Names folder `index` anew. False with no name, or a name another folder has. */
export function renameFolder(place: ChatListPlace, index: number, name: string): Promise<boolean> {
  const shown = folderName(name);
  return change(place, (data) => {
    const now = data.folders ?? [];
    if (!shown || !now[index] || now.some((f, i) => i !== index && f.name.toLowerCase() === shown.toLowerCase())) return null;
    const was = now[index].name;
    return withHome(withFolders(data, now.map((f, i) => (i === index ? { ...f, name: shown } : f))), (cards) => cards.map((c) => (c.kind === 'folder' && c.of === was ? { ...c, of: shown } : c)));
  });
}

/** Deletes folder `index`: its chats stay as they were, only out of it. */
export function deleteFolder(place: ChatListPlace, index: number): Promise<boolean> {
  return change(place, (data) => {
    const now = data.folders ?? [];
    if (!now[index]) return null;
    return withHome(withFolders(data, now.filter((_f, i) => i !== index)), (cards) => dropCard(cards, cardKey({ kind: 'folder', of: now[index].name })));
  });
}

/** Puts a chat in folder `index` (`on`), or takes it out. */
export function putInFolder(place: ChatListPlace, index: number, id: string, on: boolean): Promise<boolean> {
  return change(place, (data) => {
    const now = data.folders ?? [];
    const folder = now[index];
    if (!folder || folder.ids.includes(id) === on) return null;
    const ids = on ? [...folder.ids, id].slice(-MAX_FOLDER_CHATS) : folder.ids.filter((x) => x !== id);
    return withFolders(data, now.map((f, i) => (i === index ? { ...f, ids } : f)));
  });
}
