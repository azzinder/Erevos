// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { GroupMessage } from '../lock/group-data';
import { newTag, WAITING, type History, type Message, type Parts } from '../lock/history';
import type { FileRef } from '../lock/attachment-files';
import { isTaped, shownLine } from './call-lines';
import type { E2E } from './e2e';
import { memberName, noteText, type GroupInfo } from './groups';
import { t } from './i18n';
import { wordsToSend } from './link-clean';
import { mentionsIn } from './mentions';
import { AskFirst, type PcChat, type PcLine, type PcSource } from './pc-chats';
import { readContact } from './read-all';
import { isOnce } from './see-once';

// The open space's chats as a page on a computer may have them (lib/pc-chats.ts): its contacts and
// its groups, and nothing else of the phone. Left out, and never said to be: hidden chats, which are
// not among the space's (lib/space-chats.ts) and are not looked for here; a chat locked with its own
// PIN or whose screenshots are blocked; and a message request, until it is accepted. What came to be
// seen or heard once says only that, and is opened on the phone alone. Voice messages and files say
// what they are. Read at each look, from what the phone's own screens show at that moment.

const CONTACT = 'contact:';
const GROUP = 'group:';
/** How long what was made of the messages holds, should nothing change, milliseconds: some show only once their time comes (lib/later.ts). */
const HOLDS_MS = 10_000;
const LAST = 160;
const ANSWERED = 140;

type Contacts = ReturnType<E2E['contacts']>;
type AnyMessage = Partial<Parts> & { text: string; at: number; file?: FileRef; voice?: { ms: number }; ms?: number; until?: number };

export type PcSourceDeps = {
  e2e: Pick<E2E, 'contacts' | 'phones' | 'hold' | 'devicesNew'>;
  history: Pick<History, 'messages' | 'add' | 'mark'>;
  /** The space's groups; null where this build has none. */
  groups: {
    list(): GroupInfo[];
    messages(id: string): GroupMessage[];
    members(id: string): Promise<{ me: boolean; about: { id: string } | null }[]>;
    send(id: string, text: string, parts: { re?: string; named?: string[] }): Promise<void>;
    markRead(id: string): Promise<void>;
  } | null;
  /** The name a member goes by in a public group, and in a private one. */
  publicName?: (identity: string) => string | null;
  saidName?: (identity: string) => string;
  /** Sends what waits in the contacts' chats, then tells the phone's screens. */
  sendWaiting: () => Promise<unknown>;
  changed: () => void;
  readFile: (file: FileRef) => Promise<Uint8Array | null>;
  now?: () => number;
};

/** What a message is, for the page, beside its words. */
function kindOf(m: AnyMessage): Pick<PcLine, 'x' | 'h'> {
  if (m.seenOnce || isOnce(m.file)) return { x: 'once' };
  // A call's recording stays on the phone: the page says its line.
  if (isTaped(m)) return {};
  if (m.voice || (m.file && m.ms !== undefined)) return { x: 'voice' };
  if (m.file?.kind === 'photo') return { x: 'photo', ...(m.file.hidden ? { h: 1 as const } : {}) };
  if (m.file) return { x: 'file' };
  return m.text ? {} : { x: 'other' };
}

// The words of a message as the list of chats, or the start of an answered one, says them.
function short(m: AnyMessage, words: string): string {
  if (words) return words;
  switch (kindOf(m).x) {
    case 'photo':
      return t('Photo');
    case 'voice':
      return t('Voice message');
    case 'file':
      return m.file?.mime.startsWith('video/') ? t('Video') : t('File');
    default:
      return '…';
  }
}

const cut = (text: string, most: number) => {
  const line = text.replace(/\s+/g, ' ').trim();
  return line.length > most ? `${line.slice(0, most - 1)}…` : line;
};

/** The line's words: a file says its name beside them. */
const wordsOf = (m: AnyMessage, words: string) => (kindOf(m).x === 'file' && m.file ? [m.file.name, words].filter(Boolean).join('\n') : words);

export function pcSource({ e2e, history, groups, publicName = () => null, saidName = () => '', sendWaiting, changed, readFile, now = Date.now }: PcSourceDeps): PcSource {
  let made: { of: readonly Message[]; at: number; by: Map<string, Message[]> } | null = null;

  // The contacts' messages that show by now, by chat, made anew only once they changed.
  const messages = (): Map<string, Message[]> => {
    const all = history.messages();
    const at = now();
    if (made && made.of === all && at - made.at < HOLDS_MS) return made.by;
    const by = new Map<string, Message[]>();
    for (const m of all) {
      if (!m.peer.startsWith(CONTACT) || m.at > at || (m.until && m.until <= at)) continue;
      const list = by.get(m.peer);
      if (list) list.push(m);
      else by.set(m.peer, [m]);
    }
    made = { of: all, at, by };
    return by;
  };

  const contactsThatMay = (): Contacts => e2e.contacts().filter((c) => !c.request && !c.locked && !c.shots);
  const groupsThatMay = (): GroupInfo[] => (groups?.list() ?? []).filter((g) => g.status === 'in' && !g.locked);
  const nameIn = (contacts: Contacts) => (identity: string) => publicName(identity) ?? memberName(identity, contacts, saidName);

  const chats = (): PcChat[] => {
    const by = messages();
    const contacts = e2e.contacts();
    const name = nameIn(contacts);
    const list: PcChat[] = contactsThatMay().map((c) => {
      const mine = by.get(`${CONTACT}${c.identity}`) ?? [];
      const last = mine[mine.length - 1];
      return {
        key: `${CONTACT}${c.identity}`,
        name: c.name || t('contact {id}', { id: c.identity.slice(0, 8) }),
        group: false,
        last: last ? cut(short(last, shownLine(last.text)), LAST) : '',
        at: last?.at ?? 0,
        unread: mine.filter((m) => !m.mine && (m.mark ?? 0) < 2).length,
      };
    });
    for (const g of groupsThatMay()) {
      const words = g.last ? (g.last.note ? noteText(g.last.text, name) : `${g.last.from ? `${name(g.last.from)}: ` : ''}${short(g.last, g.last.text)}`) : '';
      list.push({ key: `${GROUP}${g.id}`, name: g.name, group: true, last: cut(words, LAST), at: g.last?.at ?? 0, unread: g.unread });
    }
    return list.sort((a, b) => b.at - a.at || a.name.localeCompare(b.name));
  };

  // Each with its id for the page: its tag, or, for a line with none, its time and which of that time it is.
  const named = <M extends { tag: string; at: number }>(list: readonly M[], mine: (m: M) => boolean): { id: string; m: M }[] => {
    const same = new Map<number, number>();
    return list.map((m) => {
      if (m.tag) return { id: `${mine(m) ? 'm' : 't'}${m.tag}`, m };
      const n = same.get(m.at) ?? 0;
      same.set(m.at, n + 1);
      return { id: `n${m.at}.${n}`, m };
    });
  };
  const contactLines = (key: string) => named(messages().get(key) ?? [], (m) => m.mine);
  const groupLines = (key: string) => named(groups?.messages(key.slice(GROUP.length)) ?? [], (m) => !m.from);

  const lines = (key: string): PcLine[] => {
    if (key.startsWith(CONTACT)) {
      const all = contactLines(key);
      const byTag = new Map(all.map(({ m }) => [m.tag, m]));
      return all.map(({ id, m }) => {
        const words = shownLine(m.text);
        const to = m.re ? byTag.get(m.re) : undefined;
        // A line of the phone's own in the chat, as a call's.
        const note = words !== m.text || m.text.startsWith('📞 ');
        return {
          m: id,
          ...(m.mine && !note ? { me: 1 as const } : {}),
          w: wordsOf(m, words),
          at: m.at,
          ...(to ? { re: cut(short(to, shownLine(to.text)), ANSWERED) } : {}),
          ...(m.mine && !note ? { s: (m.mark === WAITING ? 0 : (m.mark ?? 0) + 1) as PcLine['s'] } : {}),
          ...(m.until ? { u: m.until } : {}),
          ...(note ? { x: 'note' as const } : kindOf(m)),
          ...(m.edited ? { e: 1 as const } : {}),
        };
      });
    }
    const name = nameIn(e2e.contacts());
    const all = groupLines(key);
    const byTag = new Map(all.flatMap(({ m }) => (m.tag ? [[m.tag, m] as const] : [])));
    return all.map(({ id, m }) => {
      if (m.note) return { m: id, w: noteText(m.text, name), at: m.at, x: 'note' as const };
      const to = m.re ? byTag.get(m.re) : undefined;
      return {
        m: id,
        ...(m.from ? { by: name(m.from) } : { me: 1 as const, s: (m.sending || m.unsent ? 0 : 1) as PcLine['s'] }),
        w: wordsOf(m, m.text),
        at: m.at,
        ...(to ? { re: cut(short(to, to.text), ANSWERED) } : {}),
        ...kindOf(m),
        ...(m.edited ? { e: 1 as const } : {}),
      };
    });
  };

  const messageOf = (key: string, id: string): AnyMessage & { tag: string } | undefined => (key.startsWith(CONTACT) ? contactLines(key) : groupLines(key)).find((line) => line.id === id)?.m;

  return {
    chats,
    lines,
    send: async (key, text, answers) => {
      const words = wordsToSend(text);
      const re = answers ? messageOf(key, answers)?.tag || undefined : undefined;
      if (key.startsWith(CONTACT)) {
        const identity = key.slice(CONTACT.length);
        // Their account has a new device, which the phone asks about before it sends (app/chat.tsx).
        if (e2e.devicesNew(identity)) throw new AskFirst();
        // Kept first, waiting, and then sent as the others that wait (lib/waiting.ts): with no
        // connection it stays, marked so, and goes by itself later.
        await history.add({ peer: key, text: words, mine: true, tag: newTag(), lasts: 0, mark: WAITING, at: now(), ...(re ? { re } : {}) });
        changed();
        void sendWaiting()
          .catch(() => undefined)
          .then(changed);
        return;
      }
      if (!groups) throw new Error('No groups here.');
      const id = key.slice(GROUP.length);
      const name = nameIn(e2e.contacts());
      const members = words.includes('@') ? await groups.members(id).catch(() => []) : [];
      const mentioned = mentionsIn(words, members.flatMap((m) => (m.about && !m.me ? [{ identity: m.about.id, name: name(m.about.id) }] : [])));
      await groups.send(id, words, { ...(re ? { re } : {}), ...(mentioned.length > 0 ? { named: mentioned } : {}) });
    },
    read: async (key) => {
      if (key.startsWith(GROUP)) {
        await groups?.markRead(key.slice(GROUP.length));
        return;
      }
      const contact = e2e.contacts().find((c) => `${CONTACT}${c.identity}` === key);
      if (contact) await readContact({ e2e, history }, contact, now());
      changed();
    },
    photo: async (key, id) => {
      const m = messageOf(key, id);
      if (!m?.file || kindOf(m).x !== 'photo') return null;
      const bytes = await readFile(m.file);
      return bytes ? { mime: m.file.mime, bytes } : null;
    },
  };
}
