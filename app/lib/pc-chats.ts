// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { toBase64 } from './crypto';

// What the page of «On a computer for a while» (pwa/pc/) is shown and may ask, over the connection
// of lib/pc-link.ts. The page knows only the chats its owner ticked, each by a number made for this
// time alone, never by who it is; it asks for a chat's lines, for a photo in them, and to send. What
// may show is asked of the phone anew at every look (PcSource.chats): a chat that was given a PIN,
// had its screenshots blocked or was deleted meanwhile leaves the page at once, and nothing more is
// taken for it. That there is anything else on the phone is never said: a chat the page asks for
// that is not among its own is answered with nothing.
//
// To the page:   chats {ro, list}   the chats, whole, each time one changes
//                lines {i, lines, more}   the lines of the open chat, whole
//                put {i, lines} / gone {i, m}   lines of it that came or changed, and that went
//                photo {i, m, k, n, mime, d}   part k of n of a photo, in base64; n 0: it is not to be had
//                sent {q, ok, why}   how a message went · pong · bye {why}
// From the page: open {i} · older {i} · seen {i} · photo {i, m, k} · send {i, q, text, re} · act · ping · stop

/** How many lines of a chat show at first, and how many more each time older ones are asked for. */
export const LINES = 40;
/** The most lines of a chat the page is given. */
export const MOST_LINES = 1000;
/** The longest message the page may send, characters. */
export const MOST_TEXT = 4000;
/** The biggest photo that goes to the page, bytes, and the characters of base64 in each part. */
export const MOST_PHOTO = 12_000_000;
export const PHOTO_PART = 48_000;
/** The most messages the page may send in a minute. */
export const MOST_A_MINUTE = 20;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** A chat that may show: `key` is the phone's own name for it, and never leaves the phone. */
export type PcChat = { key: string; name: string; group: boolean; last: string; at: number; unread: number };

/** A line of a chat, as the page shows it: `m` its id, `me` ours, `w` its words, `by` who wrote it
 *  in a group, `re` the start of the one it answers, `s` how far ours came (0 waits, 1 went, 2 came,
 *  3 read), `u` when it goes, `x` what else it is, `h` a photo to show only once tapped. */
export type PcLine = {
  m: string;
  me?: 1;
  w: string;
  at: number;
  by?: string;
  re?: string;
  s?: 0 | 1 | 2 | 3;
  u?: number;
  x?: 'photo' | 'voice' | 'file' | 'once' | 'other' | 'note';
  h?: 1;
  e?: 1;
};

/** Why a message did not go: `gone`: the chat no longer shows; `ro`: read only; `ask`: the phone has
 *  something to ask first, in the chat itself; `slow`: too many at once; `failed`. */
export type PcRefusal = 'gone' | 'ro' | 'ask' | 'slow' | 'failed';

/** Thrown by PcSource.send where the phone asks something before it sends in that chat. */
export class AskFirst extends Error {}

/** The phone's chats, as the page's are taken from them. `chats` says only those that may show now. */
export type PcSource = {
  chats: () => PcChat[];
  lines: (key: string) => PcLine[];
  send: (key: string, text: string, answers?: string) => Promise<void>;
  read: (key: string) => Promise<void>;
  photo: (key: string, m: string) => Promise<{ mime: string; bytes: Uint8Array } | null>;
};

export type PcDesk = {
  /** Takes a message of the page's. */
  came: (message: Record<string, unknown>) => void;
  /** Looks at the chats again, and tells the page what changed. */
  look: () => void;
  readOnly: (on: boolean) => void;
  /** Nothing more is told or taken. */
  close: () => void;
  /** The names of the chats that showed, and how many messages the page sent. */
  sum: () => { opened: string[]; sent: number };
};

type Told = { ids: string[]; lines: Map<string, string>; more: boolean };

const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 80;

/** The chats of `picked`, shown to a page that `tell` reaches; `id` makes each a name for this time alone. */
export function pcDesk(source: PcSource, picked: readonly string[], { tell, id, readOnly = false, changed = () => undefined, now = Date.now }: { tell: (message: object) => void; id: () => string; readOnly?: boolean; changed?: () => void; now?: () => number }): PcDesk {
  const idOf = new Map<string, string>(picked.map((key) => [key, id()]));
  const keyOf = new Map<string, string>([...idOf].map(([key, i]) => [i, key]));
  const names = new Map<string, string>();
  const answers = new Map<string, { ok: boolean; why?: PcRefusal } | null>();
  let ro = readOnly;
  let over = false;
  let list = '';
  let open: { key: string; i: string; most: number; told: Told | null } | null = null;
  let photo: { of: string; mime: string; data: string } | null = null;
  let reading = 0;
  let sent = 0;
  let times: number[] = [];

  // Those of the picked that may show now.
  const shown = () => source.chats().filter((chat) => idOf.has(chat.key));
  const mayShow = (i: unknown): string | null => {
    const key = isId(i) ? keyOf.get(i) : undefined;
    return key !== undefined && source.chats().some((chat) => chat.key === key) ? key : null;
  };

  const tellLines = () => {
    if (!open) return;
    const all = source.lines(open.key);
    const was = open.told;
    // From the oldest one told, so none leaves the top as new ones come.
    const first = was && was.ids.length > 0 ? all.findIndex((line) => line.m === was.ids[0]) : -1;
    if (first >= 0) open.most = Math.min(MOST_LINES, Math.max(open.most, all.length - first));
    const some = all.slice(-open.most);
    const more = all.length > some.length && open.most < MOST_LINES;
    const lines = new Map(some.map((line) => [line.m, JSON.stringify(line)]));
    const ids = [...lines.keys()];
    open.told = { ids, lines, more };
    // Whole at first, when older ones came before those told, and when their order changed.
    const kept = was?.ids.filter((m) => lines.has(m)) ?? [];
    if (!was || was.more !== more || kept.some((m, at) => ids[at] !== m)) {
      tell({ t: 'lines', i: open.i, lines: some, more });
      return;
    }
    const gone = was.ids.filter((m) => !lines.has(m));
    if (gone.length > 0) tell({ t: 'gone', i: open.i, m: gone });
    const put = some.filter((line) => was.lines.get(line.m) !== lines.get(line.m));
    if (put.length > 0) tell({ t: 'put', i: open.i, lines: put });
  };

  const look = () => {
    if (over) return;
    const chats = shown();
    for (const chat of chats) names.set(chat.key, chat.name);
    if (open && !chats.some((chat) => chat.key === open?.key)) {
      open = null;
      photo = null;
    }
    const text = JSON.stringify({ t: 'chats', ro, list: chats.map(({ key, name, group, last, at, unread }) => ({ i: idOf.get(key), n: name, ...(group ? { g: 1 } : {}), l: last, a: at, u: unread })) });
    if (text !== list) {
      list = text;
      tell(JSON.parse(text) as object);
    }
    tellLines();
  };

  const send = async (key: string, q: string, text: string, re?: string) => {
    let said: { ok: boolean; why?: PcRefusal };
    try {
      await source.send(key, text, re);
      sent += 1;
      said = { ok: true };
    } catch (error) {
      said = { ok: false, why: error instanceof AskFirst ? 'ask' : 'failed' };
    }
    answers.set(q, said);
    if (over) return;
    tell({ t: 'sent', q, ...said });
    changed();
    look();
  };

  const asked = (message: Record<string, unknown>) => {
    const { q, text, re } = message;
    if (!isId(q) || typeof text !== 'string') return;
    // Asked twice, as after a silence, it goes once, and is answered again.
    if (answers.has(q)) {
      const said = answers.get(q);
      if (said) tell({ t: 'sent', q, ...said });
      return;
    }
    const refuse = (why: PcRefusal) => tell({ t: 'sent', q, ok: false, why });
    const key = mayShow(message.i);
    if (!key) return refuse('gone');
    if (ro) return refuse('ro');
    const words = text.trim();
    if (!words || words.length > MOST_TEXT) return refuse('failed');
    const at = now();
    times = times.filter((time) => at - time < 60_000);
    if (times.length >= MOST_A_MINUTE) return refuse('slow');
    times.push(at);
    answers.set(q, null);
    void send(key, q, words, isId(re) ? re : undefined);
  };

  // One photo at a time is kept here, for the parts asked for one after another.
  const showPhoto = async (message: Record<string, unknown>) => {
    const { i, m, k } = message;
    const key = mayShow(i);
    if (!isId(m) || typeof k !== 'number' || !Number.isSafeInteger(k) || k < 0) return;
    const none = () => tell({ t: 'photo', i, m, k, n: 0 });
    if (!key || open?.key !== key || !source.lines(key).some((line) => line.m === m && line.x === 'photo')) return none();
    const of = `${key} ${m}`;
    if (photo?.of !== of) {
      const turn = ++reading;
      const got = await source.photo(key, m).catch(() => null);
      if (over) return;
      if (!got || !PHOTO_TYPES.includes(got.mime) || got.bytes.length === 0 || got.bytes.length > MOST_PHOTO) return none();
      // The chat may have left the page while the photo was read.
      if (!mayShow(i)) return none();
      if (turn === reading || photo === null) photo = { of, mime: got.mime, data: toBase64(got.bytes) };
      if (photo.of !== of) return none();
    }
    const n = Math.ceil(photo.data.length / PHOTO_PART);
    if (k >= n) return none();
    tell({ t: 'photo', i, m, k, n, mime: photo.mime, d: photo.data.slice(k * PHOTO_PART, (k + 1) * PHOTO_PART) });
  };

  return {
    came: (message) => {
      if (over) return;
      switch (message.t) {
        case 'open': {
          const key = mayShow(message.i);
          photo = null;
          open = key ? { key, i: message.i as string, most: LINES, told: null } : null;
          return look();
        }
        case 'older':
          if (!open || open.i !== message.i) return;
          open.most = Math.min(MOST_LINES, open.most + LINES);
          return tellLines();
        case 'seen': {
          const key = mayShow(message.i);
          if (!key || open?.key !== key) return;
          if (source.chats().some((chat) => chat.key === key && chat.unread > 0)) void source.read(key).then(look, () => undefined);
          return;
        }
        case 'photo':
          return void showPhoto(message);
        case 'send':
          return asked(message);
      }
    },
    look,
    readOnly: (on) => {
      ro = on;
      look();
    },
    close: () => {
      over = true;
      open = null;
      photo = null;
    },
    sum: () => ({ opened: [...names.values()], sent }),
  };
}
