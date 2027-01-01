// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { currentSpace } from '../lock/keys';
import { SLOTS } from '../lock/slots';
import { countBusy, takeBusy, type Busy, type BusyKind } from './busy';
import { decryptText, encryptText, randomBytes, utf8Encode } from './crypto';
import { readFile, writeFile } from './files';
import type { StoreKey } from './store-key';

// The log for testing (Settings → For testing → Log for testing, app/debug-log.tsx): when turned
// on, what Erevos does and the errors it meets, written down so the owner can send them to whoever
// looks into a fault. Off unless turned on. It never holds what a message or a file says, nor names,
// numbers, addresses, keys or links: only what was done (a kind of thing, a count, an outcome) and
// errors, their messages with anything that looks like an address, a name with a dot, a number or a
// key taken out (cleanError). What it notes is said by code (`note`), never by what came in.
//
// It is the open space's own: turned on in a space, kept in that space's value of FILE, sealed with
// its key; each space writes its value as it opens, so the file is there, the same size, whether or
// not any space ever kept a log. So it says nothing outside that space's password, not even whether
// it is on. It notes only while its space is open, and what a chat does only while no hidden chats are,
// so neither another space nor hidden chats leave a trace in it. What is older than KEEP_MS goes, and all of it goes when it
// is turned off. No backup holds it.

/** One thing noted: when (ms), its area, what happened, and what more is said (only short words and numbers). */
export type LogEntry = [at: number, area: string, what: string, more?: string];

type LogData = { on: boolean; e: LogEntry[] };

const EMPTY: LogData = { on: false, e: [] };

export const FILE = 'erevos-log';
// How much each space's value holds, padded to it whatever it holds.
const SIZE = 96 * 1024;
/** How long a note is kept. */
export const KEEP_MS = 24 * 60 * 60 * 1000;
/** How many notes are kept at most: the oldest go first. */
export const MOST = 1000;
// How long a note waits before the log is written, so many at once are written once.
const WRITE_AFTER_MS = 3000;

const WORD = /^[a-z0-9][a-z0-9-]{0,39}$/;

function checkedEntry(value: unknown): LogEntry | null {
  if (!Array.isArray(value) || value.length < 3 || value.length > 4) return null;
  const [at, area, what, more] = value as unknown[];
  if (!Number.isSafeInteger(at) || typeof area !== 'string' || !WORD.test(area) || typeof what !== 'string' || !WORD.test(what)) return null;
  if (more !== undefined && (typeof more !== 'string' || more.length > 400)) return null;
  return more === undefined ? [at as number, area, what] : [at as number, area, what, more];
}

function checked(value: unknown): LogData {
  const v = value as Partial<LogData> | null;
  if (!v || typeof v !== 'object') return { ...EMPTY };
  const e = Array.isArray(v.e) ? v.e.map(checkedEntry).filter((x): x is LogEntry => x !== null) : [];
  return { on: v.on === true, e };
}

// FILE holds one value per space, at least SLOTS, each SIZE characters of JSON sealed with that
// space's key, the unused ones with random keys, as lock/space-data.ts does: so the file, the same
// size whether any space keeps a log or none, says nothing of which do. It is not among what a
// backup holds (lock/backup.ts), so the log never leaves the phone but by Share.

/** `data` with its oldest notes taken out until it fits in SIZE. */
function fitted(data: LogData): LogData {
  let kept = data;
  while (utf8Encode(JSON.stringify(kept)).length > SIZE && kept.e.length > 0) kept = { ...kept, e: kept.e.slice(Math.max(1, Math.ceil(kept.e.length / 10))) };
  return kept;
}

function sealed(key: StoreKey, data: LogData): string {
  const json = JSON.stringify(fitted(data));
  return encryptText(key, json + ' '.repeat(Math.max(0, SIZE - utf8Encode(json).length)));
}

const fake = () => sealed(randomBytes(32), EMPTY);

async function values(count: number): Promise<string[]> {
  let list: string[] = [];
  try {
    const raw = await readFile(FILE);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) list = parsed.map((v) => (typeof v === 'string' ? v : fake()));
  } catch {
    // A damaged file: it starts again.
  }
  while (list.length < Math.max(SLOTS, count)) list.push(fake());
  return list;
}

// Writes go one after another, each on what the one before left.
let writes: Promise<unknown> = Promise.resolve();

const store = {
  /** The space's log, or null when its value is not this key's (none written yet). */
  async load(space: number, key: StoreKey): Promise<LogData | null> {
    await writes.catch(() => undefined);
    const list = await values(space + 1);
    try {
      return checked(JSON.parse(decryptText(key, list[space])));
    } catch {
      return null;
    }
  },
  save(space: number, key: StoreKey, data: LogData): Promise<void> {
    const run = writes
      .catch(() => undefined)
      .then(async () => {
        const list = await values(space + 1);
        list[space] = sealed(key, data);
        await writeFile(FILE, JSON.stringify(list));
      });
    writes = run;
    return run;
  },
};

/** What may be said beside a note: numbers, yes or no, and short lowercase words (a kind, an outcome), nothing else. */
export type LogMore = Record<string, number | boolean | string | null | undefined>;

/** `more` as a note keeps it: a word that is not short, lowercase letters, digits and dashes becomes "?". */
export function moreText(more: LogMore | undefined): string | undefined {
  if (!more) return undefined;
  const parts: string[] = [];
  for (const [name, value] of Object.entries(more)) {
    if (!WORD.test(name) || value === undefined) continue;
    let said: string;
    if (value === null) said = '-';
    else if (typeof value === 'boolean') said = value ? 'yes' : 'no';
    else if (typeof value === 'number') said = Number.isFinite(value) ? String(Math.round(value * 1000) / 1000) : '?';
    else said = WORD.test(value) ? value : '?';
    parts.push(`${name}=${said}`);
  }
  return parts.length ? parts.join(' ').slice(0, 400) : undefined;
}

/**
 * An error's message as a note keeps it: its name, then only its words of small ASCII letters and
 * numbers of at most three digits (never two numbers in a row), with a capital only for the first
 * word; every other word (a name, a word of another language, an address, a link, a key, a longer
 * number) becomes "…". At most 160 characters. Errors of servers and of Android are not ours, so
 * nothing in them is trusted to say nothing.
 */
export function cleanError(error: unknown): string {
  const name = error instanceof Error && /^[A-Za-z]{1,40}$/.test(error.name) ? error.name : 'Error';
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const words: string[] = [];
  let number = false;
  for (const [index, raw] of message.split(/\s+/).filter(Boolean).entries()) {
    const found = /^(.*?)([,.;:!?)]*)$/.exec(raw)!;
    const [, word, after] = found;
    const plain = /^[a-z]{1,30}$/.test(word) || (index === 0 && /^[A-Z][a-z]{1,29}$/.test(word));
    const count: boolean = /^\d{1,3}$/.test(word) && !number;
    const said = plain || count ? `${word}${after.slice(0, 1)}` : '…';
    // A number after a number, even with a word taken out between, is never kept.
    if (count) number = true;
    else if (plain) number = false;
    if (said === '…' && words[words.length - 1] === '…') continue;
    words.push(said);
  }
  const cleaned = words.join(' ').slice(0, 160);
  return cleaned ? `${name}: ${cleaned}` : name;
}

// The open space's log while it is open: its key, whether it is on, and its notes.
let open: { of: object; space: number; key: StoreKey; on: boolean; entries: LogEntry[]; ready: boolean; early: LogEntry[] } | null = null;
// How many hidden chats are open: while any is, nothing is noted.
let hiddenOpen = 0;
// Whether any were open at some time since the stall watcher's last look (stallCauses).
let hiddenSince = false;
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function current(): { space: number; key: StoreKey } | null {
  try {
    return currentSpace();
  } catch {
    return null;
  }
}

/** Whether the log is on in the open space, as last read. */
export function debugLogOn(): boolean {
  const now = current();
  return !!open && open.of === now && open.ready && open.on;
}

/** The notes of the open space's log, oldest first. */
export function debugLogEntries(): LogEntry[] {
  const now = current();
  if (!open || open.of !== now || !open.on) return [];
  return fresh(open.entries);
}

/** Has `listener` called when the log changes; returns how to stop. */
export function watchDebugLog(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const told = () => listeners.forEach((listener) => listener());

const fresh = (entries: LogEntry[], now = Date.now()) => entries.filter(([at]) => at > now - KEEP_MS).slice(-MOST);

// Reads the open space's log as it opens, writing its value empty if it has none, so the file is
// there whatever space keeps a log.
function opened(): typeof open {
  const now = current();
  if (!now) {
    open = null;
    return null;
  }
  if (open?.of === now) return open;
  const was = open;
  if (was && timer) void write(was);
  const state: NonNullable<typeof open> = { of: now, space: now.space, key: now.key, on: false, entries: [], ready: false, early: lockedNotes };
  lockedNotes = [];
  open = state;
  void (async () => {
    let data: LogData = { ...EMPTY };
    try {
      const kept = await store.load(now.space, now.key);
      if (kept) data = kept;
      // Written again on every open, used or not, so the file's time says nothing of which space keeps a log.
      await store.save(now.space, now.key, data.on ? { on: true, e: fresh(data.e) } : EMPTY);
    } catch {
      // Unreadable: it starts again, off.
    }
    state.on = data.on;
    state.entries = data.on ? fresh([...data.e, ...state.early]) : [];
    state.early = [];
    state.ready = true;
    // What went past while the log was read is kept now; what is older than KEEP_MS goes.
    if (state.on && state.entries.length !== data.e.length) later(state);
    told();
  })();
  return state;
}

function later(state: NonNullable<typeof open>): void {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    void write(state);
  }, WRITE_AFTER_MS);
}

async function write(state: NonNullable<typeof open>): Promise<void> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  const data: LogData = state.on ? fitted({ on: true, e: fresh(state.entries) }) : EMPTY;
  // What does not fit goes from the screen too, as it would after a restart.
  if (state.on && data.e.length < state.entries.length) {
    state.entries = state.entries.slice(state.entries.length - data.e.length);
    told();
  }
  await store.save(state.space, state.key, data).catch(() => undefined);
}

/**
 * Whether what a chat does is noted now: no hidden chats are open. What says nothing of any chat
 * (Erevos coming to the front or going behind, a crash, a backup) is noted all the same (`always`),
 * so that what is missing does not say hidden chats were open. Asked once at the start of what
 * notes twice (a question and its answer), and given to both, so the pair stays whole; with a wait
 * between the two, where it is noted is asked with it (notePlace).
 */
export function chatsNoted(): boolean {
  return hiddenOpen === 0;
}

/**
 * Notes that `what` happened in `area` (both short lowercase words, said by code), with `more`
 * (moreText), when the open space keeps a log and, unless `noted` says otherwise (chatsNoted, or
 * true for what says nothing of a chat), no hidden chats are open. Never throws.
 */
export function note(area: string, what: string, more?: LogMore, noted = chatsNoted()): void {
  try {
    if (!noted || !WORD.test(area) || !WORD.test(what)) return;
    const state = opened();
    if (!state) return;
    const said = moreText(more);
    const entry: LogEntry = said ? [Date.now(), area, what, said] : [Date.now(), area, what];
    if (!state.ready) {
      if (state.early.length < 200) state.early.push(entry);
      return;
    }
    if (!state.on) return;
    state.entries.push(entry);
    if (state.entries.length > MOST + 200) state.entries = fresh(state.entries);
    if (area !== 'app' || what !== 'slow') last = { area, at: entry[0] };
    later(state);
    told();
  } catch {
    // The log never stands in the way of what it notes.
  }
}

/**
 * Where a note would go now: the open space, and whether what a chat does is noted in it
 * (chatsNoted). Asked once at the start of what notes more than once with a wait between, and given
 * to each note (noteAt): so the pair stays whole whatever opens meanwhile, and what began in one
 * space never ends in another's log.
 */
export type NotePlace = { of: { space: number } | null; noted: boolean };

export function notePlace(): NotePlace {
  return { of: current(), noted: chatsNoted() };
}

/**
 * Notes as note does, where `place` was asked (notePlace): in that space's log while it is still
 * the one open, noted as it was then; nowhere once another space, or none, is open.
 */
export function noteAt(place: NotePlace, area: string, what: string, more?: LogMore): void {
  if (!place.noted || !place.of || current() !== place.of) return;
  note(area, what, more, true);
}

// Notes made on the password screen, with no space open (noteWhileLocked), for the next space opened.
let lockedNotes: LogEntry[] = [];
/** How many notes made with no space open wait for the next one at most. */
export const LOCKED_MOST = 20;

/**
 * Notes, as note does, what happened on the password screen with no space open (only the lock's
 * own outcomes, which every space shows the same, as unlocking with a fingerprint or face): kept in
 * memory, at most LOCKED_MOST, and noted in the next space opened if it keeps a log. With a space
 * open, it is note.
 */
export function noteWhileLocked(area: string, what: string, more?: LogMore): void {
  try {
    if (!WORD.test(area) || !WORD.test(what)) return;
    if (current()) {
      note(area, what, more, true);
      return;
    }
    const said = moreText(more);
    lockedNotes.push(said ? [Date.now(), area, what, said] : [Date.now(), area, what]);
    if (lockedNotes.length > LOCKED_MOST) lockedNotes = lockedNotes.slice(-LOCKED_MOST);
  } catch {
    // As note.
  }
}

/** Notes made with no space open, waiting (for the checks). */
export function lockedNotesWaiting(): number {
  return lockedNotes.length;
}

// The area that noted last, and when: said beside a stall, as a hint of what was running.
let last: { area: string; at: number } | null = null;

/** How often the stall watcher looks (lib/debug-log-run.ts), and from how late a look is a stall (#146). */
export const STALL_EVERY_MS = 250;
export const STALL_MS = 500;

/**
 * How long Erevos's own work held everything up, as a look that should have come `every` ms after
 * the one before came at `now`: the lateness, when it is STALL_MS or more; else 0.
 */
export function stallOf(before: number, now: number, every = STALL_EVERY_MS): number {
  const late = now - before - every;
  return late >= STALL_MS ? Math.round(late) : 0;
}

/**
 * What kept Erevos busy since the last look (lib/busy.ts), for noteStall: nothing when hidden chats
 * were open at any time since, so a stall then is all `other`, as one that nothing counted explains.
 * Asked at every look, so each says only what ran since the one before.
 */
export function stallCauses(): Busy {
  const causes = takeBusy();
  const hidden = hiddenSince || hiddenOpen > 0;
  hiddenSince = hiddenOpen > 0;
  return hidden ? {} : causes;
}

/** Stalls no further apart than this are one line, with how many and the longest. */
export const STALL_TOGETHER_MS = 5000;
const CAUSES: readonly BusyKind[] = ['crypto', 'store', 'data', 'draw'];
/** What took less of a stall than this is in its `other`. */
const CAUSE_MS = 20;

// The last stall noted, while its line is the last of the log: the next one close to it goes in it.
let stalls: { entry: LogEntry; n: number; most: number; all: number; began: number; ended: number; near: LogMore; causes: Busy } | null = null;

/**
 * Notes a stall of `ms` (#146), `front` ms after Erevos came to the front, with the area that noted
 * last and how long before, and what it went to (`causes`, stallCauses): encryption (`crypto`), the
 * phone's storage (`store`), reading and writing kept data (`data`), drawing (`draw`), and `other`
 * for the rest. Stalls one close after the other, with nothing noted between, are one line: how many
 * (`n`), the longest (`ms`), all together (`all`), and over how long (`over`). Said the same way
 * whether hidden chats are open or not: the last area is one that was noted, while they are open
 * only what says nothing of a chat is, and what a stall went to is `other` alone then.
 */
export function noteStall(ms: number, front: number | null, now = Date.now(), causes: Busy = {}): void {
  const state = open;
  const before = stalls;
  const joined = before && state?.on && state.of === current() && state.entries[state.entries.length - 1] === before.entry && now - ms - before.ended <= STALL_TOGETHER_MS ? before : null;
  // What was counted began before the look was due: never more than the stall itself.
  let left = ms;
  const sums: Busy = { ...joined?.causes };
  for (const kind of [...CAUSES].sort((a, b) => (causes[b] ?? 0) - (causes[a] ?? 0))) {
    const took = Math.min(left, Math.round(causes[kind] ?? 0));
    if (took < CAUSE_MS) continue;
    sums[kind] = (sums[kind] ?? 0) + took;
    left -= took;
  }
  const near: LogMore = joined?.near ?? { front: front === null ? null : Math.max(0, Math.round(front)), ...(last ? { after: last.area, ago: Math.max(0, now - ms - last.at) } : {}) };
  const it = {
    n: (joined?.n ?? 0) + 1,
    most: Math.max(joined?.most ?? 0, ms),
    all: (joined?.all ?? 0) + ms,
    began: joined?.began ?? now - ms,
    ended: now,
    near,
    causes: sums,
  };
  const other = it.all - CAUSES.reduce((total, kind) => total + (sums[kind] ?? 0), 0);
  const more: LogMore = { ms: it.most, ...(it.n > 1 ? { n: it.n, all: it.all, over: it.ended - it.began } : {}), ...near };
  for (const kind of CAUSES) more[kind] = sums[kind];
  if (other >= CAUSE_MS) more.other = other;
  if (joined) {
    const entry: LogEntry = [joined.entry[0], 'app', 'slow', moreText(more)!];
    state!.entries[state!.entries.length - 1] = entry;
    stalls = { entry, ...it };
    later(state!);
    told();
    return;
  }
  note('app', 'slow', more, true);
  const entry = open?.on ? open.entries[open.entries.length - 1] : undefined;
  stalls = entry?.[1] === 'app' && entry[2] === 'slow' ? { entry, ...it } : null;
}

/**
 * Looks every STALL_EVERY_MS for a stall, and notes each with what it went to; `front` says when
 * Erevos came to the front. What kept Erevos busy is counted only meanwhile. Returns how to stop.
 */
export function lookForStalls(front: () => number | null): () => void {
  countBusy(true);
  stallCauses();
  let before = Date.now();
  const looks = setInterval(() => {
    const now = Date.now();
    const ms = stallOf(before, now);
    before = now;
    const causes = stallCauses();
    const since = front();
    if (ms) noteStall(ms, since === null ? null : now - ms - since, now, causes);
  }, STALL_EVERY_MS);
  return () => {
    clearInterval(looks);
    countBusy(false);
  };
}

/** A file's size as its notes say it (noteFile): roughly, never the size itself. */
export const roughSize = (size: number): string => (size < 100_000 ? 'to-100k' : size < 1_000_000 ? 'to-1m' : size < 10_000_000 ? 'to-10m' : size < 50_000_000 ? 'to-50m' : 'over-50m');

/**
 * A photo, file or voice message that goes (`up`) or comes (`down`) in a chat of `net` (erevos,
 * group, matrix, nostr, xmpp): notes `file <way>-start` now, and the function it gives notes
 * `file <way>-end`, once, with how long it took and how it went (`outcome`: ok, failed, gone), and
 * the kind of the error (`why`) when one is given: none of its words, which may hold the file's name. `size` in bytes is said roughly, or not at all
 * when it is not known (null). Never whose, in which chat, nor its name. Where it is noted is asked
 * now (notePlace); `noted` false for what is a hidden chat's or a closed space's, whatever is open.
 */
export function noteFile(net: string, way: 'up' | 'down', size: number | null, noted = true): (outcome?: string, more?: LogMore, error?: unknown) => void {
  const place = notePlace();
  const at = { ...place, noted: place.noted && noted };
  const started = Date.now();
  const about: LogMore = { net, size: size === null ? undefined : roughSize(size) };
  noteAt(at, 'file', `${way}-start`, about);
  let ended = false;
  return (outcome = 'ok', more, error) => {
    if (ended) return;
    ended = true;
    const why = error === undefined ? undefined : error instanceof Error ? error.name.toLowerCase() : 'other';
    noteAt(at, 'file', `${way}-end`, { ...about, ms: Date.now() - started, outcome, ...more, why });
  };
}

/** Runs `run`, which sends or takes a file, noted as noteFile says; what it throws goes on. */
export async function notedFile<T>(net: string, way: 'up' | 'down', size: number | null, run: () => Promise<T>, noted = true): Promise<T> {
  const end = noteFile(net, way, size, noted);
  try {
    const out = await run();
    end('ok', size === null && out instanceof Uint8Array ? { size: roughSize(out.length) } : undefined);
    return out;
  } catch (error) {
    end('failed', undefined, error);
    throw error;
  }
}

/**
 * A job that takes a while (a sync round, a copy, an engine starting): notes `job` starting in
 * `area` now, and the function it gives notes it ending, with how long it took and its outcome
 * (a short word: ok, failed, stopped). `noted` as note.
 */
export function noteJob(area: string, job: string, noted = chatsNoted()): (outcome?: string) => void {
  const started = Date.now();
  note(area, `${job}-start`.slice(0, 40), undefined, noted);
  let ended = false;
  return (outcome = 'ok') => {
    if (ended) return;
    ended = true;
    note(area, `${job}-end`.slice(0, 40), { ms: Date.now() - started, outcome }, noted);
  };
}

/** From how long a step is slow enough to note: only what is slow is noted, so the log stays small. */
export const SLOW_STEP_MS = 300;
/** The same step, slow the same way, is noted again only after this long: what comes between is counted (`again`). */
export const SLOW_AGAIN_MS = 60_000;
// When each step was last noted slow in a space, and how many slow ones since were not: by the
// open space itself, weakly, so nothing of a space is held once it is closed.
const slowLast = new WeakMap<object, Map<string, { at: number; skipped: number }>>();

/**
 * Starts timing `step` in `area` (opening Erevos or a space, a chat opening, a list made, a message
 * sent, a network connecting): the function it gives notes `<step>-slow` with how long it took
 * (`ms`) and `more` when that was SLOW_STEP_MS or more, and nothing otherwise; it gives the ms. The
 * same step slow again within SLOW_AGAIN_MS is counted, not noted.
 * Where it is noted is asked now (notePlace), so a step begun while hidden chats were open, or in
 * another space, is noted nowhere; `noted` true for one that says nothing of any chat. Ends once.
 */
export function slowStep(area: string, step: string, noted?: boolean): (more?: LogMore) => number {
  const place = noted === undefined ? notePlace() : { of: current(), noted };
  const started = Date.now();
  let ended = false;
  return (more) => {
    const ms = Date.now() - started;
    if (ended) return ms;
    ended = true;
    // Slow or not, it is counted for the minute's note of how fast things go (measured).
    measured(area, more?.kind && typeof more.kind === 'string' ? `${step}-${more.kind}` : step, ms, place);
    if (ms < SLOW_STEP_MS || !place.noted || !place.of || current() !== place.of) return ms;
    // A network trying again and again, slow each time, is one line a minute (`again`: how many
    // between), counted in the same space only: one not noted counts nowhere.
    const key = `${area} ${step} ${more?.outcome ?? ''} ${more?.kind ?? ''}`;
    let held = slowLast.get(place.of);
    if (!held) slowLast.set(place.of, (held = new Map()));
    const last = held.get(key);
    const now = Date.now();
    if (last && now - last.at < SLOW_AGAIN_MS) {
      last.skipped += 1;
      return ms;
    }
    held.set(key, { at: now, skipped: 0 });
    noteAt(place, area, `${step}-slow`.slice(0, 40), { ms, ...more, ...(last?.skipped ? { again: last.skipped } : {}) });
    return ms;
  };
}

/** Runs `run`, as slowStep times it: the outcome noted beside a slow one, ok or failed. */
export async function timedStep<T>(area: string, step: string, run: () => Promise<T>, noted?: boolean): Promise<T> {
  const end = slowStep(area, step, noted);
  try {
    const out = await run();
    end({ outcome: 'ok' });
    return out;
  } catch (error) {
    end({ outcome: 'failed' });
    throw error;
  }
}

/** How often what was measured is noted: once in this long, for what ran in it. */
export const SPEED_EVERY_MS = 60_000;
// The most times kept of one thing between two notes: what is beyond is counted, not kept.
const SPEED_MOST = 500;
// What was measured since the last note, in the space it was measured in: the times of each thing,
// and whether its note says how many there were (`counted`).
let speed: { place: NotePlace; times: Map<string, { ms: number[]; n: number; counted: boolean }>; timer: ReturnType<typeof setTimeout> | null } | null = null;
// What else is said with the minute's notes (the relay's connections, lib/relay.ts): asked as they are written.
let speedExtra: (() => LogMore | null) | null = null;

/** Has `extra` asked with each minute's notes of how fast things go, and noted as `speed lines` when it says something. */
export function setSpeedExtra(extra: (() => LogMore | null) | null): void {
  speedExtra = extra;
}

/**
 * Counts that `step` in `area` took `ms` (a message sent, a photo taken, the server's answer), for
 * the log to say how fast Erevos is on this phone and network and not only where it was slow:
 * once every SPEED_EVERY_MS, for each thing that ran, one note `speed <area>-<step>` with how many
 * times (`n`), the middle time (`mid`), the least and the most, milliseconds. Never which chat or
 * whose, and with `counted` false not how many either, for what other spaces' or hidden chats'
 * queues may add to. Only while the log is on, in the space open now (`place`, notePlace), and not
 * while hidden chats are open; what was measured in a space is never noted in another. Never throws.
 */
export function measured(area: string, step: string, ms: number, place: NotePlace = notePlace(), counted = true): void {
  try {
    if (!place.noted || !place.of || current() !== place.of || !debugLogOn() || !Number.isFinite(ms) || ms < 0) return;
    const what = `${area}-${step}`.slice(0, 40);
    if (!WORD.test(what)) return;
    if (speed && speed.place.of !== place.of) {
      if (speed.timer) clearTimeout(speed.timer);
      speed = null;
    }
    if (!speed) speed = { place: { of: place.of, noted: true }, times: new Map(), timer: null };
    let held = speed.times.get(what);
    if (!held) speed.times.set(what, (held = { ms: [], n: 0, counted }));
    held.n += 1;
    if (held.ms.length < SPEED_MOST) held.ms.push(ms);
    if (!speed.timer) {
      speed.timer = setTimeout(speedNotesNow, SPEED_EVERY_MS);
      // It keeps no check or command line waiting for it.
      (speed.timer as { unref?: () => void }).unref?.();
    }
  } catch {
    // The log never stands in the way of what it notes.
  }
}

/** How old a time may be and still be measured from: a message that waited longer waited for a phone, not for the network. */
export const MEASURED_WITHIN_MS = 60_000;

/**
 * Counts how long it has been since `from` (ms), as measured does, when that is a time, not ahead of
 * this clock and within MEASURED_WITHIN_MS: a message's way from their phone to this one, by its
 * sender's clock ('way', so the two clocks' difference is in it), and ours from written to their
 * phone's word that it came ('got-back').
 */
export function measuredSince(area: string, step: string, from: number | null | undefined, now = Date.now(), place?: NotePlace): void {
  if (typeof from !== 'number' || !(from > 0)) return;
  const ms = now - from;
  if (ms >= 0 && ms < MEASURED_WITHIN_MS) measured(area, step, ms, place);
}

/** Notes now what was measured since the last time (measured): as the minute ends, as Erevos goes behind, and as the log is shown or shared. */
export function speedNotesNow(): void {
  const it = speed;
  speed = null;
  if (!it) return;
  if (it.timer) clearTimeout(it.timer);
  try {
    for (const [what, { ms, n, counted }] of it.times) {
      const sorted = [...ms].sort((a, b) => a - b);
      noteAt(it.place, 'speed', what, { ...(counted ? { n } : {}), mid: Math.round(sorted[Math.floor(sorted.length / 2)]), least: Math.round(sorted[0]), most: Math.round(sorted[sorted.length - 1]) });
    }
    const extra = speedExtra?.();
    if (extra) noteAt(it.place, 'speed', 'lines', extra);
  } catch {
    // As above.
  }
}

/** Notes an error met in `area` (cleanError), as note does. */
export function noteError(area: string, error: unknown, noted = chatsNoted()): void {
  try {
    if (!noted) return;
    const state = opened();
    if (!state) return;
    const entry: LogEntry = [Date.now(), WORD.test(area) ? area : 'app', 'error', cleanError(error)];
    if (!state.ready) {
      if (state.early.length < 200) state.early.push(entry);
      return;
    }
    if (!state.on) return;
    state.entries.push(entry);
    later(state);
    told();
  } catch {
    // As note.
  }
}

/** Hidden chats opened or closed: while any is open, nothing a chat does is noted (chatsNoted). */
export function debugLogHidden(isOpen: boolean): void {
  hiddenOpen = Math.max(0, hiddenOpen + (isOpen ? 1 : -1));
  hiddenSince = true;
}

/** Turns the open space's log on (it starts empty) or off (all of it goes). */
export async function setDebugLog(on: boolean): Promise<void> {
  const now = current();
  if (!now) throw new Error('No space is open');
  const state = opened()!;
  state.on = on;
  last = null;
  state.entries = on ? [[Date.now(), 'log', 'on']] : [];
  state.early = [];
  state.ready = true;
  await write(state);
  told();
}

/** Empties the open space's log, which stays on. */
export async function clearDebugLog(): Promise<void> {
  const state = opened();
  if (!state?.on) return;
  state.entries = [];
  await write(state);
  told();
}

/** The log as text to send: one note a line, its time in UTC. */
export function debugLogText(header: string): string {
  speedNotesNow();
  const lines = debugLogEntries().map(([at, area, what, more]) => `${new Date(at).toISOString()} ${area} ${what}${more ? ` ${more}` : ''}`);
  return [header, ...lines].join('\n');
}

/** Writes the open space's log now, when it keeps one (Erevos going behind, or ending). */
export function writeDebugLogNow(): void {
  speedNotesNow();
  const state = open;
  if (state?.on && state.ready) void write(state);
}

/** The open space's log is read as the space opens (lib/debug-log-run.ts); returns how to let it go as it closes, what was noted written first. */
export function openDebugLog(): () => void {
  opened();
  return () => {
    speedNotesNow();
    const state = open;
    if (state?.ready) void write(state);
    open = null;
    last = null;
  };
}
