// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { dueOf, MORNING, MOST_LONG, MOST_PLACE, type NoteEvent } from './note-event';

// An appointment proposed in a chat (his word of 12-31): a poll of two answers, Yes and No, that
// says also what it is about, when and where (lib/chat-parts.ts, Poll.w). So an Erevos from before
// shows it as a question with its time in words, and its answer counts here. After Yes it goes into
// the Agenda of both, each on their own phone (lib/appointed.ts). A new time is a new proposal with
// the same `i`, and nothing moves until it too gets a Yes; only for one sent with its changes to
// follow (`f`), an event of another calendar, the sender's later change (`u`) counts by itself for
// one who said Yes. Self-contained on purpose, so it can run under plain Node for checks.

export type Appointment = {
  /** Which appointment: the same in every new time of it. */
  i: string;
  /** What it is about. */
  t: string;
  /** When it starts (ms), how long (minutes), and whether it takes the whole day. */
  at: number;
  l: number;
  a?: true;
  /** Where. */
  p?: string;
  /** When it was before this new time. */
  o?: number;
  /** Its sender's changes follow by themselves. */
  f?: true;
  /** Such a change. */
  u?: true;
};

export const MOST_ABOUT = 120;
/** The answers of an appointment's poll, by number. */
export const YES = 0;
export const NO = 1;

const line = (value: unknown, most: number): string =>
  typeof value === 'string'
    ? [...value.replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, most).join('').trim()
    : '';
const time = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n > 0 && n < 1e14;

/** An appointment as it may come or be read, or null. A whole day is said as its date too (`d`), so another time zone does not move it to the day before. */
export function checkedAppointment(value: unknown): Appointment | null {
  const v = value as Partial<Record<keyof Appointment | 'd', unknown>> | null | undefined;
  if (!v || typeof v !== 'object' || typeof v.i !== 'string' || !/^[0-9a-f]{12}$/.test(v.i) || !time(v.at)) return null;
  const t = line(v.t, MOST_ABOUT);
  if (!t || typeof v.l !== 'number' || !Number.isInteger(v.l) || v.l < 0 || v.l > MOST_LONG) return null;
  const p = line(v.p, MOST_PLACE);
  const day = v.a === true && typeof v.d === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.d) : null;
  const at = day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])).getTime() : v.at;
  return {
    i: v.i,
    t,
    at,
    l: v.l,
    ...(v.a === true ? { a: true as const } : {}),
    ...(p ? { p } : {}),
    ...(time(v.o) ? { o: v.o } : {}),
    ...(v.f === true ? { f: true as const } : {}),
    ...(v.u === true ? { u: true as const } : {}),
  };
}

/** As it is sent: a whole day with its date. */
export function saidAppointment(w: Appointment): Appointment & { d?: string } {
  if (!w.a) return w;
  const d = new Date(w.at);
  const two = (n: number) => String(n).padStart(2, '0');
  return { ...w, d: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}` };
}

/** A message with an appointment, as a contact's chat or a group keeps it: who wrote it ('' here), and who answered what. */
export type Appointed = { tag: string; at: number; from: string; w: Appointment; mine?: number[]; theirs: (number[] | undefined)[]; closed?: number };

const yes = (chose: number[] | undefined) => !!chose?.includes(YES);
const no = (chose: number[] | undefined) => !!chose?.includes(NO);

/** What the note of an appointment remembers of its messages (NoteEvent, `h`, `w` and `f`), as they can disappear from the chat before it. */
type Known = Pick<NoteEvent, 'h' | 'w' | 'f'>;

/**
 * Which of an appointment's messages holds now for this side, from all of its messages: the latest
 * that got a Yes, ours to theirs or anyone's to ours; null when none does, or its first sender
 * ended it. One that had its Yes and was then ended by its sender takes the whole out, not only the
 * new time: nobody comes to the time before it either. A change that follows counts only from who
 * proposed it first, while a Yes of ours holds. `kept`: it is in this side's Agenda already. Once the
 * message it holds by is gone from the chat, what is left there is not all: it stays as it is
 * (undefined) until a message says otherwise, and who proposed it is what the note says, never the
 * first of those left.
 */
export const agreedOf = (messages: readonly Appointed[], kept?: Known | null): Appointed | null | undefined => lastWord(messages, kept).holds;

/** `since`: when the message was written that holds, or took the whole out; the times before it are past. */
function lastWord(messages: readonly Appointed[], kept?: Known | null): { holds: Appointed | null | undefined; since: number } {
  const all = [...messages].sort((a, b) => a.at - b.at);
  const first = all[0];
  if (!first) return { holds: null, since: 0 };
  const by = kept ? kept.w : first.from;
  const follows = kept ? kept.f : first.w.f;
  if (first.closed && first.from === by) return { holds: null, since: Infinity };
  let since = 0;
  let holds: Appointed | null | undefined = kept?.h && !all.some((m) => m.tag === kept.h) ? undefined : null;
  for (const m of all) {
    const agreed = m.from === '' ? m.theirs.some(yes) : yes(m.mine);
    if (m.closed) {
      if (agreed) [holds, since] = [null, m.at];
      continue;
    }
    if (agreed) holds = m;
    else if (m.w.u && follows && m.from === by && holds !== null) {
      if (m.from === '') holds = m;
      // A No to the change takes the whole out: what it changed no longer holds either.
      else holds = no(m.mine) ? null : m;
    }
    if (holds) since = holds.at;
  }
  return { holds, since };
}

/** What a new note keeps of who proposed it: from then on only that counts. */
export function knownOf(messages: readonly Appointed[], holds: Appointed, kept?: Known | null): Known {
  if (kept) return { h: holds.tag, ...(kept.w === undefined ? {} : { w: kept.w }), ...(kept.f ? { f: true as const } : {}) };
  const first = [...messages].sort((a, b) => a.at - b.at)[0];
  return { h: holds.tag, w: first.from, ...(first.w.f ? { f: true as const } : {}) };
}

/** How each message of a chat's appointments stands: `now`, it holds; `old`, a later one took its place; `open`, it waits for an answer or got a No. */
export function standing(messages: readonly Appointed[]): Map<string, 'now' | 'old' | 'open'> {
  const chains = new Map<string, Appointed[]>();
  for (const m of messages) chains.set(m.w.i, [...(chains.get(m.w.i) ?? []), m]);
  const out = new Map<string, 'now' | 'old' | 'open'>();
  for (const chain of chains.values()) {
    const { holds, since } = lastWord(chain);
    for (const m of chain) out.set(m.tag, holds?.tag === m.tag ? 'now' : m.at < since ? 'old' : 'open');
  }
  return out;
}

/**
 * The proposals of a chat that still wait for an answer, as the Agenda shows them faint: of each
 * appointment its latest, not over, ended, agreed or refused. `ours`: it waits for our answer. In a
 * group (`many`) one No leaves it waiting for the others.
 */
export function unanswered(messages: readonly Appointed[], many = false, now = Date.now()): { w: Appointment; ours: boolean }[] {
  const stands = standing(messages);
  const latest = new Map<string, Appointed>();
  for (const m of messages) if (m.at >= (latest.get(m.w.i)?.at ?? -Infinity)) latest.set(m.w.i, m);
  return [...latest.values()].flatMap((m) => {
    if (m.closed || stands.get(m.tag) !== 'open' || m.w.at + Math.max(m.w.l, 1) * 60_000 <= now) return [];
    const ours = m.from !== '';
    if (ours ? yes(m.mine) || no(m.mine) : !many && m.theirs.some(no)) return [];
    return [{ w: m.w, ours }];
  });
}

/** The hour before it, or the morning of a whole day: when an appointment agreed reminds, until changed. */
export const REMINDS_BEFORE = 60;

/** The note an appointment agreed in `chat` makes, or changes `kept` to: a reminder chosen since, and a name of the owner's own, stay. */
export function appointedNote(chat: string, w: Appointment, kept?: { text: string; ev?: NoteEvent } | null, now = Date.now(), known: Known = {}): { text: string; due: number; told?: true; ev: NoteEvent } {
  const b = kept?.ev && !!kept.ev.a === !!w.a ? kept.ev.b : w.a ? -MORNING : REMINDS_BEFORE;
  // Agreed less than that before it: it reminds when it starts.
  const before = b > 0 && w.at - b * 60_000 <= now && w.at > now ? 0 : b;
  const ev: NoteEvent = {
    b: before,
    l: Math.max(1, w.l),
    ...(w.a ? { a: true as const } : {}),
    ...(w.p ? { p: w.p } : {}),
    c: chat,
    m: w.i,
    ...known,
    ...(kept?.ev?.o ? { o: kept.ev.o } : {}),
    ...(kept?.ev?.q ? { q: true as const } : {}),
  };
  const due = dueOf(w.at, ev);
  return { text: kept && !w.u ? kept.text : w.t, due, ...(due <= now ? { told: true as const } : {}), ev };
}

// An appointment handed to the chat about to open, to look at there before it goes: from the
// Agenda, a new time after a drag, or an event of another calendar. In memory, for a minute.
export type Draft = {
  t: string;
  at: number;
  l: number;
  a?: true;
  p?: string;
  /** A new time of this appointment, which was then. */
  i?: string;
  o?: number;
  /** The event of another calendar it is, whose changes can follow. */
  of?: string;
};
let handed: { to: string; draft: Draft; until: number } | null = null;
const listeners = new Set<() => void>();
const FRESH = 60_000;

/** Hands it to the chat of `to` (`contact:…`, `group:…`), which shows it before it sends it. */
export function handAppointment(to: string, draft: Draft, now = Date.now()): void {
  handed = { to, draft, until: now + FRESH };
  for (const listener of [...listeners]) listener();
}

/** The one handed to `to`, once. */
export function takeAppointment(to: string, now = Date.now()): Draft | null {
  if (!handed || handed.until <= now || handed.to !== to) return null;
  const { draft } = handed;
  handed = null;
  return draft;
}

/** Told when one is handed over, for a chat already open. */
export function onHanded(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

// Told as an answer, an end or a change of an appointment is kept in a chat (lock/history.ts,
// lib/groups.ts), by whoever kept it: the open chat, the receiver or a linked device.
export type Told<Place> = { place: Place; chat: string; messages: readonly Appointed[] };
let tells: ((told: Told<never>) => void) | null = null;
export function onAppointed<Place>(tell: (told: Told<Place>) => void): void {
  tells = tell as (told: Told<never>) => void;
}
export const tellAppointed = <Place>(told: Told<Place>): void => tells?.(told as Told<never>);
