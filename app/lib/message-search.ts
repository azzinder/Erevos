// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { GroupMessage } from '../lock/group-data';
import { isTaped, shownLine } from './call-lines';
import { asChatMessage } from './group-parts';
import { t } from './i18n';
import type { FileRef } from '../lock/attachment-files';
import { splitLinks } from './links';
import { messageLine, type LineOf } from './message-line';

// Messages found again across the open space's chats: the starred ones (app/starred.tsx), and those
// a search finds, on the home screen and in a chat. A chat with a contact is named `contact:` and
// their key, as the chat screen names it (lock/history.ts); a group, `group:` and its id. Hidden
// chats are never among the home screen's: only the chat screen has their messages, while they are
// open. A search ignores case and Greek accents, as the home screen's list does (lib/inbox.ts).

/** A message as it is looked through: its chat, its tag, when, whose, and what makes its line. */
export type Findable = LineOf & { peer: string; tag: string; at: number; mine: boolean; starred?: boolean; poll?: { q: string; o: string[] }; from?: string };

/** A message found: its chat, its tag (to go to it), when, whose, and its line. */
export type Found = { peer: string; tag: string; at: number; mine: boolean; line: string; kind?: FindKind; by?: string; photo?: FileRef };

/** What a search can be narrowed to (#145 Κ): photos, links, voice messages, other files. */
export type FindKind = 'photo' | 'link' | 'voice' | 'file';
export const FIND_KINDS: FindKind[] = ['photo', 'link', 'voice', 'file'];
/** How far back: today, the last 7 days, 30 days, a year. */
export type FindWhen = 'day' | 'week' | 'month' | 'year';
export const FIND_WHENS: FindWhen[] = ['day', 'week', 'month', 'year'];
const WHEN_DAYS: Record<Exclude<FindWhen, 'day'>, number> = { week: 7, month: 30, year: 365 };

/**
 * A search's narrowing: what kind, how far back, in which chat (its peer), and by whom: '' is us,
 * else a contact's or a group member's key. All of it is looked through on this device only.
 */
export type FindFilter = { kind?: FindKind; when?: FindWhen; peer?: string; by?: string };

/** The kind a message is found as, if any: a sticker is none, a text with a web address a link. */
export function findKind(m: Findable): FindKind | undefined {
  if (m.voice && !isTaped(m)) return 'voice';
  if (m.file?.sticker || m.sticker) return undefined;
  if (m.file) return m.file.kind === 'photo' ? 'photo' : 'file';
  if (m.text && splitLinks(m.text).some((part) => !!part.url)) return 'link';
  return undefined;
}

/** Who wrote it: '' for us, the contact in their chat, the member in a group. */
export function findBy(m: Findable): string {
  if (m.mine) return '';
  return m.peer.startsWith(GROUP) ? (m.from ?? '') : m.peer.replace(/^contact:/, '');
}

/** Since when `when` reaches, before `now`: today from midnight, the others whole days back. */
export function findSince(when: FindWhen, now: number): number {
  if (when === 'day') {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    return day.getTime();
  }
  return now - WHEN_DAYS[when] * 24 * 60 * 60 * 1000;
}

const found = ({ peer, tag, at, mine, ...message }: Findable): Found => ({ peer, tag, at, mine, line: messageLine(message) });

const GROUP = 'group:';

/** A group's messages as they are looked through, its notes left out. */
export function groupFindables(id: string, messages: GroupMessage[]): Findable[] {
  return messages.filter((m) => !m.note).map((m) => ({ ...asChatMessage(m), peer: `${GROUP}${id}`, mine: !m.from }));
}

/** Where a message found opens: its chat, at it. */
export function foundAt({ peer, tag }: Found): string {
  return peer.startsWith(GROUP) ? `/group?id=${peer.slice(GROUP.length)}&at=${tag}` : `/chat?contact=${peer.replace(/^contact:/, '')}&at=${tag}`;
}

/** Whose a message found is, as its row names it: `name` is its chat's. */
export function foundName({ peer, mine }: Found, name: string): string {
  if (!mine) return name;
  return peer.startsWith(GROUP) ? t('You in {name}', { name }) : t('You to {name}', { name });
}

/** The starred messages, the latest first. */
export function starredOf(messages: Findable[]): Found[] {
  return messages
    .filter((m) => m.starred && m.tag)
    .sort((a, b) => b.at - a.at)
    .map(found);
}

const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// What a message is found by: its words, a file's name, a poll's question and options, a sticker's
// words, built in or made from a photo. A voice message and a place have none.
function wordsOf(m: Findable): string {
  if (m.voice || m.place) return '';
  if (m.file?.sticker) return messageLine(m);
  if (m.file) return m.file.name;
  if (m.poll) return [m.poll.q, ...m.poll.o].join('\n');
  if (m.sticker) return messageLine(m);
  return shownLine(m.text);
}

/**
 * The messages with `query` in them, the latest first, `most` at most: each with the line of it the
 * query is in.
 */
export function searchMessages(messages: Findable[], query: string, most = 200): Found[] {
  return findMessages(messages, query, {}, Date.now(), most);
}

/**
 * The messages with `query` in them that `filter` lets through, the latest first, `most` at most.
 * With a kind chosen the words may be left empty: then every message of that kind is found (all
 * the photos, say), each with its usual line.
 */
export function findMessages(messages: Findable[], query: string, filter: FindFilter, now: number, most = 200): Found[] {
  const q = plain(query.trim());
  if (!q && !filter.kind) return [];
  const since = filter.when ? findSince(filter.when, now) : 0;
  const hits: Found[] = [];
  for (const m of [...messages].sort((a, b) => b.at - a.at)) {
    if (hits.length >= most) break;
    if (!m.tag || m.at < since) continue;
    if (filter.peer !== undefined && m.peer !== filter.peer) continue;
    const by = findBy(m);
    if (filter.by !== undefined && by !== filter.by) continue;
    const kind = findKind(m);
    if (filter.kind && kind !== filter.kind) continue;
    const line = q
      ? wordsOf(m)
          .split('\n')
          .find((words) => plain(words).includes(q))
      : messageLine(m);
    if (line === undefined) continue;
    const photo = kind === 'photo' && m.file && 'id' in m.file ? (m.file as FileRef) : undefined;
    hits.push({ peer: m.peer, tag: m.tag, at: m.at, mine: m.mine, line: line.trim(), ...(kind ? { kind } : {}), by, ...(photo ? { photo } : {}) });
  }
  return hits;
}

/**
 * Where `query` is in `line`, to light it (#145 Κ): the words before it (no more than `room`
 * letters, cut at the front with «…»), the words found, as written, and those after. Case and Greek
 * accents are ignored as the search ignores them. Null when it is not there.
 */
export function markOf(line: string, query: string, room = 28): { before: string; hit: string; after: string } | null {
  const q = plain(query.trim());
  if (!q) return null;
  // Each letter's plain form, so a place in the plain line is a place in the line as written.
  const chars = [...line];
  let flat = '';
  const startOf: number[] = [];
  chars.forEach((c, i) => {
    const p = plain(c);
    for (let k = 0; k < p.length; k++) startOf.push(i);
    flat += p;
  });
  const at = flat.indexOf(q);
  if (at < 0) return null;
  const from = startOf[at];
  const to = startOf[at + q.length - 1] + 1;
  const before = chars.slice(0, from).join('');
  return {
    before: before.length > room ? `…${before.slice(before.length - room).trimStart()}` : before,
    hit: chars.slice(from, to).join(''),
    after: chars.slice(to).join(''),
  };
}
