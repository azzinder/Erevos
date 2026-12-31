// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { shownLine } from './call-lines';
import type { HistoryMessage } from './chat-history';
import { t } from './i18n';
import type { InboxRow } from './inbox';
import { chatKey, networkOf, personOf } from './person-links';
import type { OtherLink } from '../lock/contacts-data';
import type { WayGuard } from './way-guard';
import type { Message } from '../lock/history';

// One chat per person (#245): the chats joined by hand to one person (lib/person-links.ts, #141)
// show in the home list as one row, the row of the chat that moved last, with the mark of its
// network on its last message; their own rows leave the list. Opened, the person's messages of
// every network show as one, each with its network's mark, and what is written goes by the
// network of their last message unless another is chosen. Only the space's own chats: a hidden
// place's are never joined, so never merged, and leave no trace here. Each chat keeps its own
// keys and its own network: nothing written on one goes on another.
//
// An edition with networks of its own adds them (addPersonWay): their messages for the one view
// and how to send on them, beside Erevos's, SMS, Matrix, XMPP and Nostr.

/** The person a row of the home list stands for: their chats, newest first, and the network of the row's last message. */
export type RowPerson = NonNullable<InboxRow['person']>;

/**
 * The home list with each person's chats as one row (the one that moved last, with the unread of
 * all and pinned if any is), their own rows left out. A row joined to no other, or locked with a
 * PIN of its own, stays as it is.
 */
export function personRows<R extends InboxRow>(rows: R[], links: readonly OtherLink[]): R[] {
  if (links.length === 0) return rows;
  const groups = new Map<string, R[]>();
  const order: (R | string)[] = [];
  for (const row of rows) {
    const key = chatKey(row);
    // A chat locked with a PIN of its own shows nothing of itself in the list, so it stays its own row.
    if (!key || row.locked) {
      order.push(row);
      continue;
    }
    const person = [...personOf([key], links)].sort()[0] ?? key;
    const group = groups.get(person);
    if (group) group.push(row);
    else {
      groups.set(person, [row]);
      order.push(person);
    }
  }
  const out: R[] = [];
  for (const entry of order) {
    if (typeof entry !== 'string') {
      out.push(entry);
      continue;
    }
    const group = groups.get(entry)!;
    if (group.length === 1) {
      out.push(group[0]);
      continue;
    }
    const newest = [...group].sort((a, b) => b.at - a.at);
    const first = newest[0];
    const named = group.find((row) => chatKey(row).startsWith('erevos:') && row.name) ?? group.find((row) => row.name) ?? first;
    out.push({
      ...first,
      name: named.name || first.name,
      ...(first.avatar || !named.avatar ? {} : { avatar: named.avatar }),
      unread: group.reduce((sum, row) => sum + row.unread, 0),
      ...(group.some((row) => row.pinned) ? { pinned: true } : {}),
      // Muted when every chat of theirs that can be is: an SMS conversation has no mute of its own here (FABLE! f3).
      ...(group.some((row) => !row.sms) && group.filter((row) => !row.sms).every((row) => row.muted) ? { muted: true } : { muted: false }),
      person: { keys: newest.map(chatKey), via: networkOf(chatKey(first)), rows: newest },
    });
  }
  return out.sort((a, b) => b.at - a.at);
}

/**
 * The chats a row stands for: one person's every chat (#245), or the row's own. What is done to the
 * row (pin, archive, mute, read, marked not read) is done to each of them, so it holds whichever of
 * their chats moves last.
 */
export function partsOf<R extends Pick<InboxRow, 'person'>>(row: R): (R | InboxRow)[] {
  return row.person?.rows ?? [row];
}

/** A message of a person's one view: which chat it is of, and that chat's network. */
export type PersonMessage = HistoryMessage & { key: string; via: string };

/** The person's chats' messages as one, oldest first; at one time, in the order of `parts`. */
export function personTimeline(parts: readonly { key: string; messages: readonly HistoryMessage[] }[]): PersonMessage[] {
  const all: PersonMessage[] = [];
  for (const { key, messages } of parts) for (const m of messages) if (!m.deleted) all.push({ ...m, key, via: networkOf(key) });
  return all.map((m, i) => [m, i] as const).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(([m]) => m);
}

/**
 * An Erevos contact's messages for the one view: those of `identity` that show by `now` (not gone,
 * not sent for later); a file or a voice message as its kind and name, a seen-once file not named.
 */
export function erevosHistory(messages: readonly Message[], identity: string, now: number): HistoryMessage[] {
  const peer = `contact:${identity}`;
  const out: HistoryMessage[] = [];
  for (const m of messages) {
    if (m.peer !== peer || (m.until && m.until <= now) || m.at > now) continue;
    const file = m.file && !m.file.hidden ? m.file : null;
    out.push({
      id: m.tag,
      at: m.at,
      mine: m.mine,
      text: m.text,
      ...(m.voice ? { files: [{ kind: 'sound' as const, name: '', voice: true as const, ms: m.voice.ms }] } : {}),
      ...(file ? { files: [{ kind: file.kind, name: file.once ? '' : file.name, size: file.size }] } : {}),
    });
  }
  return out.sort((a, b) => a.at - b.at);
}

// The networks whose chats keep lines of Erevos's own, in English (lib/call-lines.ts), and show them
// in the app's language. In the others the same words are what someone wrote.
const KEEPS_LINES: ReadonlySet<string> = new Set(['erevos', 'matrix', 'xmpp']);

/** What the one view says of a message, as its own chat does: its words, or what it is when it has none. */
export function personWords(m: PersonMessage): string {
  if (m.text) return KEEPS_LINES.has(m.via) ? shownLine(m.text) : m.text;
  const file = m.files?.[0];
  if (file) return file.voice ? t('Voice message') : file.name || t('A file');
  return m.call ? t('A call') : '';
}

/**
 * The chat what is written goes by, unless another is chosen: the one of their last message; with
 * none of theirs, the one of the last message at all; with none, the first of `keys`.
 */
export function defaultWay(timeline: readonly PersonMessage[], keys: readonly string[]): string {
  const can = (m: PersonMessage) => keys.includes(m.key);
  for (let i = timeline.length - 1; i >= 0; i--) if (!timeline[i].mine && can(timeline[i])) return timeline[i].key;
  for (let i = timeline.length - 1; i >= 0; i--) if (can(timeline[i])) return timeline[i].key;
  return keys[0] ?? '';
}

/** How the one view reaches a network's chats: their messages, a wake on change, sending text, and opening the chat itself. */
export type PersonWay = {
  /** The network's name as shown (Erevos, SMS, Matrix…). */
  name: string;
  history: (key: string) => Promise<HistoryMessage[]>;
  onChange?: (again: () => void) => () => void;
  /** Whether the chat `key` is locked with a PIN of its own: then the one view leaves it out, its messages and its way. */
  locked: (key: string) => boolean;
  /** Whether the network is on here now (Modules): off, its chats are left out. Absent: always. */
  on?: () => boolean;
  /** Sends `text` in the chat `key`, as that chat sends a text; absent where only its own chat can. */
  send?: (key: string, text: string) => Promise<void>;
  /** Opens the chat itself, with `draft` in its field when given. */
  open: (key: string, draft?: string) => void;
  /** How the chat `key` keeps its messages, for the contact's card (lib/way-guard.ts); absent or null when not known. */
  guard?: (key: string) => WayGuard | null;
};

const ways = new Map<string, PersonWay>();

/** Adds (or replaces) how the one view reaches `network`'s chats. Returns how to take it away. */
export function addPersonWay(network: string, way: PersonWay): () => void {
  ways.set(network, way);
  return () => {
    if (ways.get(network) === way) ways.delete(network);
  };
}

/** How the one view reaches `network`'s chats, if it does. */
export const personWay = (network: string): PersonWay | null => ways.get(network) ?? null;

/**
 * The chats of the one view, of `person` (all their names for joins): those whose network is
 * reached and on here, never one locked with a PIN of its own; `given` first.
 */
export function viewKeys(given: string, person: Iterable<string>, way: (network: string) => PersonWay | null = personWay): string[] {
  const shown = (key: string) => {
    const it = way(networkOf(key));
    return !!it && (it.on?.() ?? true) && !it.locked(key);
  };
  const rest = [...person].filter((key) => key !== given).sort();
  return [given, ...rest].filter(shown);
}
