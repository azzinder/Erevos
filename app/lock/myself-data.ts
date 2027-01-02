// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { randomBytes, toHex } from '../lib/crypto';
import { t } from '../lib/i18n';
import { baseOf, mergeLines } from '../lib/note-merge';
import { isPacked } from '../lib/drawing';
import { checkedNotePin, type NotePin } from '../lib/note-pin';
import { checkedCalendars, type Calendars } from '../lib/calendar-links';
import { checkedEvent, type NoteEvent } from '../lib/note-event';
import { checkedAgain, mended, seriesOf, settle, type Again } from '../lib/note-again';
import { isNoteColor, type NoteColor } from '../lib/note-card';
import { isEvery, type Every } from '../lib/note-repeat';

import { deleteChunks, isFileRef, type FileRef } from './attachment-files';
import { sealedFile, type Holder } from './sealed-file';
import { deleteClip, isVoiceRef, type VoiceRef } from './voice-clips';
import { checkedLook, type Look } from '../theme/look';
import type { StoreKey } from '../lib/store-key';

// Chat with myself (app/myself.tsx, lib/myself.ts): notes, photos, files and voice messages that go
// to no one, and reminders, each space's own. Kept in FILE, one sealed value for each space and each
// of its hidden places (sealed-file.ts), so nothing tells whether one holds any, nor how many. A
// photo's or file's chunks, and a voice message's sound, are each in files of their own, sealed
// with a key only the note holds (attachment-files.ts, voice-clips.ts), as a chat's are. The notes
// and their voice messages go with the rest of the phone into a backup (backup.ts), sealed as they
// are, photos and files not, as with chats. A space's notes also go to the account's linked devices
// (lib/devices.ts), through their conversations with the phone and with each other, as nothing else
// of the space does: each change carries a stamp (`v`), and of two the later stays; a note deleted
// leaves its stamp (`gone`), so a change from before does not bring it back. A hidden place's notes
// go nowhere, as no device is linked to one.

/**
 * A note: when it was written, its words, and a photo, a file or a voice message with them. `due`:
 * when it reminds; `told` once that time came while the space was open, or it was read after.
 * `every`: it reminds again, so once seen it moves to its next time instead of being told
 * (lib/note-repeat.ts). `again`, only beside it: on which days, until when and without which of its
 * times, and its first day (lib/note-again.ts).
 */
export type Note = {
  id: string;
  at: number;
  text: string;
  file?: FileRef;
  voice?: VoiceRef;
  due?: number;
  every?: Every;
  again?: Again;
  told?: true;
  /** The folder it is in (Chat with myself's folders), by its name; none: only under All. */
  folder?: string;
  /** When it was last changed, by this device's count (`last`); one from before has none, and counts as written (`at`). */
  v?: number;
  /** It was last changed here, not by another of the account's devices: so it goes to them. */
  o?: true;
  /** When its words were last changed after it was written (#231), shown beside its time. */
  e?: number;
  /** Its words locked with a PIN of its own (lib/note-pin.ts): `text` is then empty. */
  pin?: NotePin;
  /**
   * The fingerprints of the words it had before, the latest first (lib/note-merge.ts baseOf): they go
   * with it, so a device holding any of them knows the change came after its words; one that changed
   * them too since joins the two. None while locked.
   */
  a?: string[];
  /** The salt of the PIN it was last locked with and that was taken off (lib/note-pin.ts): a lock goes only by a change that knew of it. */
  u?: string;
  /** Its words joined from two devices' changes to the same lines: both versions are in it, until it is changed. */
  k?: true;
  /**
   * With `k`, on the device that joined them only: the fingerprints (lib/note-merge.ts baseOf) of
   * the two versions joined, ours then theirs, kept among its versions (`history`), to show side by
   * side. Gone with `k`.
   */
  kv?: [string, string];
  /** A drawing (#231 phase Δ, lib/drawing.ts): its strokes, packed; its words, if any, say what it is. */
  d?: string;
  /**
   * The fingerprints of the drawings it had before (lib/note-merge.ts baseOf), the latest first, as
   * `a` for words: a device holding any of them knows the drawing came after its own; one that drew
   * on it too since keeps both.
   */
  da?: string[];
  /** What makes it an event of the Agenda (lib/note-event.ts), only beside `due`; one that came wrong is left out, the note staying. */
  ev?: NoteEvent;
  /** Set apart at the top of the year it was written (#311, lib/timeline.ts): at most MAX_APART of a year are made so. */
  hl?: true;
  /** Its card's colour (lib/note-card.ts), one of its NOTE_COLORS. */
  c?: NoteColor;
  /** Pinned: when, so the one pinned last is first (pinnedNotes). Not `pin`, which is its lock. */
  top?: number;
};

/** A note in the bin: as it was, when it went there, and the earlier versions of its words. */
export type Binned = { note: Note; at: number; versions?: NoteVersion[] };

/** An earlier version of a note's words, and until when it was so (#231). */
export type NoteVersion = { at: number; text: string };

/** Whose notes: a space's or one of its hidden places', as its key opens it. */
export type NotesPlace = { holder: Holder; space: number; key: StoreKey };

/** A note deleted, when (`v`, as a note's), and whether here (`o`); `x`: out of the bin too, on every device. */
type Gone = { v: number; o?: true; x?: true };

/** `last`: the latest stamp known here, kept so each change here is stamped after all of them. */
// `look`: the chat's own look here (theme/look.ts), on this device only; missing while it takes the space's.
// `folders`: the folders made here, in their order, empty ones too; a note's folder that is not
// among them (one that came from another device) shows after them.
// `calendars`: the other calendars the Agenda shows here (lib/other-calendars.ts), on this device only.
// `agenda`: how the Agenda was last looked at here, on this device only.
// `history`: the earlier versions of the notes' words, by note, on this device only, the latest last;
// never of a note locked with a PIN.
// `bin`: the notes deleted in the last BIN_FOR_MS, here or on another of the account's devices, each
// with its photo, file or voice message still kept, the latest last. Each device has its own.
// `form`: how the notes show here, on this device only; cards unless it says so.
// `widget`: the note put on the phone's home screen (lib/note-widget.ts), on this device only.
type NotesData = { bin?: Binned[]; form?: 'chat'; widget?: string; notes: Note[]; gone?: Record<string, Gone>; last?: number; look?: Look; folders?: string[]; history?: Record<string, NoteVersion[]>; calendars?: Calendars; agenda?: AgendaView };

/** How the Agenda shows: a list by day, three days or a week in a grid, or a month. */
export type AgendaView = (typeof AGENDA_VIEWS)[number];
const AGENDA_VIEWS = ['list', 'days', 'week', 'month'] as const;
const isAgendaView = (value: unknown): value is AgendaView => AGENDA_VIEWS.includes(value as AgendaView);

export const FILE = 'erevos-myself';
const BLOCK = 16 * 1024;

/** The most notes a space, or a hidden place, keeps, and the longest a note's words are. */
export const MAX_NOTES = 5000;
export const MAX_NOTE_TEXT = 8000;
/** The most notes remembered as deleted, the latest. */
export const MAX_GONE = 2000;
/** The most folders, and the longest a folder's name is. */
export const MAX_FOLDERS = 50;
export const MAX_FOLDER_NAME = 40;
/** The most notes set apart at the top of a year. */
export const MAX_APART = 3;
/** The most earlier versions kept of a note, for how long, and of all the notes together. */
export const MAX_VERSIONS = 20;
export const VERSIONS_FOR_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_VERSIONS_ALL = 400;
export const MAX_VERSIONS_LETTERS = 300_000;
/** How long a deleted note stays in the bin, and the most there, the latest. */
export const BIN_FOR_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_BIN = 500;
/** The most the drawings in the bin hold together: past it the oldest go sooner, never the one just deleted. */
export const MAX_DRAWN_BIN = 2_000_000;
/** The most a place's drawings hold together, packed (lib/drawing.ts): the notes are read and written whole. */
export const MAX_DRAWN_ALL = 6_000_000;

/** A new drawing, or a drawing changed, would pass MAX_DRAWN_ALL. */
export class TooMuchDrawnError extends Error {
  constructor() {
    super(t('Your drawings fill all the room there is. Delete some to make room.'));
  }
}

/** How much the drawings of `notes` hold, packed, but the one `but`. */
const drawnAll = (notes: readonly Note[], but?: string) => notes.reduce((n, note) => n + (note.id !== but && note.d ? note.d.length : 0), 0);

/** A folder's name as kept: one line, trimmed, at most MAX_FOLDER_NAME characters; '' for none. */
export function folderName(name: unknown): string {
  if (typeof name !== 'string') return '';
  // Control and direction marks out, as in a contact's name.
  const line = name.replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ');
  return [...line.replace(/\s+/g, ' ').trim()].slice(0, MAX_FOLDER_NAME).join('').trim();
}

/** The folders of `notes` with those kept (`kept`): the kept in their order, then the others, by name. */
export function foldersOf(notes: readonly Note[], kept: readonly string[] = []): string[] {
  const out = [...new Set(kept.map(folderName).filter(Boolean))];
  const others = [...new Set(notes.map((note) => note.folder ?? '').filter((name) => name && !out.includes(name)))].sort((a, b) => a.localeCompare(b));
  return [...out, ...others].slice(0, MAX_FOLDERS);
}

const ID = /^[0-9a-f]{16}$/;
export const newNoteId = () => toHex(randomBytes(8));

export class TooManyNotesError extends Error {
  constructor() {
    super(t('You have {n} notes, the most there can be. Delete some to make room.', { n: MAX_NOTES }));
  }
}

const time = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;

function isNote(value: unknown): value is Note {
  const v = value as Partial<Note> | null;
  return (
    typeof v?.id === 'string' &&
    ID.test(v.id) &&
    time(v.at) &&
    typeof v.text === 'string' &&
    v.text.length <= MAX_NOTE_TEXT &&
    (v.file === undefined || isFileRef(v.file)) &&
    (v.voice === undefined || isVoiceRef(v.voice)) &&
    (v.due === undefined || time(v.due)) &&
    (v.every === undefined || isEvery(v.every)) &&
    (v.told === undefined || v.told === true) &&
    (v.folder === undefined || (typeof v.folder === 'string' && folderName(v.folder) === v.folder && v.folder !== '')) &&
    (v.v === undefined || time(v.v)) &&
    (v.o === undefined || v.o === true) &&
    (v.e === undefined || time(v.e)) &&
    (v.pin === undefined || (checkedNotePin(v.pin) !== null && v.text === '')) &&
    (v.a === undefined || isAncestry(v.a)) &&
    (v.u === undefined || (typeof v.u === 'string' && v.u.length <= 64)) &&
    (v.k === undefined || v.k === true) &&
    (v.kv === undefined || (Array.isArray(v.kv) && v.kv.length === 2 && v.kv.every((x) => typeof x === 'string' && /^[0-9a-f]{16}$/.test(x)))) &&
    (v.d === undefined || (isPacked(v.d) && !v.file && !v.voice && !v.pin)) &&
    (v.da === undefined || isAncestry(v.da)) &&
    (v.hl === undefined || v.hl === true) &&
    (v.top === undefined || time(v.top))
  );
}

/** Only a note's own fields, those it has. */
function clean({ id, at, text, file, voice, due, every, again, told, folder, v, o, e, pin, a, u, k, kv, d, da, ev, hl, c, top }: Note): Note {
  const event = due !== undefined && ev !== undefined ? checkedEvent(ev) : null;
  const more = due !== undefined && every && again !== undefined ? checkedAgain(again) : null;
  return {
    id,
    at,
    text,
    ...(file ? { file } : {}),
    ...(voice ? { voice } : {}),
    ...(due !== undefined ? { due } : {}),
    ...(due !== undefined && every ? { every: { u: every.u, n: every.n } } : {}),
    ...(more && Object.keys(more).length > 0 ? { again: more } : {}),
    ...(told ? { told } : {}),
    ...(folder ? { folder } : {}),
    ...(v !== undefined ? { v } : {}),
    ...(o ? { o } : {}),
    ...(e !== undefined ? { e } : {}),
    ...(pin ? { pin: checkedNotePin(pin)! } : {}),
    ...(a && a.length > 0 && !pin ? { a } : {}),
    ...(u ? { u } : {}),
    ...(k ? { k, ...(kv ? { kv: [kv[0], kv[1]] as [string, string] } : {}) } : {}),
    // A drawing is a note of its own kind: never with a photo, a file, a voice message or a PIN.
    ...(d && !file && !voice && !pin ? { d, ...(da && da.length > 0 ? { da } : {}) } : {}),
    ...(event ? { ev: event } : {}),
    // Of the notes of the Timeline, which has no events.
    ...(hl && !event ? { hl } : {}),
    // Of the cards, which show no events; a colour this version does not know is left out, the note staying.
    ...(isNoteColor(c) && !event ? { c } : {}),
    ...(top !== undefined && !event ? { top } : {}),
  };
}

/** How many fingerprints of earlier words a note keeps (`a`). */
export const MAX_ANCESTRY = 16;
const isAncestry = (a: unknown): a is string[] => Array.isArray(a) && a.length <= MAX_ANCESTRY && a.every((x) => typeof x === 'string' && /^[0-9a-f]{16}$/.test(x));
/** The fingerprints of a note's words before, after `first`, the latest first, each once. */
export function ancestry(first: readonly string[], ...rest: (readonly string[] | undefined)[]): string[] {
  return [...new Set([...first, ...rest.flatMap((x) => x ?? [])])].slice(0, MAX_ANCESTRY);
}

/** A note's PIN, or the words it was locked from, changed meanwhile (on another device, or here): nothing was kept. */
export class NoteChangedError extends Error {
  constructor() {
    super(t('This note changed meanwhile. Open it again.'));
  }
}

const isVersion = (v: unknown): v is NoteVersion => {
  const x = v as Partial<NoteVersion> | null;
  return time(x?.at) && typeof x.text === 'string' && x.text.length <= MAX_NOTE_TEXT;
};

/** The versions kept: of notes that are here and not locked, at most MAX_VERSIONS each, for VERSIONS_FOR_MS, MAX_VERSIONS_ALL in all, the latest kept. */
function keptHistory(history: Record<string, NoteVersion[]> | undefined, notes: readonly Note[], now = Date.now()): Record<string, NoteVersion[]> | undefined {
  if (!history) return undefined;
  const open = new Set(notes.filter((note) => !note.pin).map((note) => note.id));
  const all: [string, NoteVersion][] = [];
  for (const [id, versions] of Object.entries(history)) {
    if (!ID.test(id) || !open.has(id) || !Array.isArray(versions)) continue;
    for (const version of versions.filter(isVersion).slice(-MAX_VERSIONS)) if (now - version.at <= VERSIONS_FOR_MS) all.push([id, { at: version.at, text: version.text }]);
  }
  // The latest, MAX_VERSIONS_ALL at most and MAX_VERSIONS_LETTERS letters in all, as the notes are read and written whole.
  const sorted = all.sort((a, b) => a[1].at - b[1].at).slice(-MAX_VERSIONS_ALL);
  let letters = 0;
  let from = sorted.length;
  while (from > 0 && letters + sorted[from - 1][1].text.length <= MAX_VERSIONS_LETTERS) letters += sorted[--from][1].text.length;
  const latest = sorted.slice(from);
  const out: Record<string, NoteVersion[]> = {};
  for (const [id, version] of latest) (out[id] ??= []).push(version);
  return Object.keys(out).length > 0 ? out : undefined;
}

/** The most earlier versions of a note said to another device with it (lib/devices.ts), the latest. */
export const MAX_VERSIONS_SAID = 5;

/**
 * `history` with the versions `came` from another device for the note `id` among its own, each words
 * once, by when, MAX_VERSIONS at most; not its words now (`now`). Null when nothing changed.
 */
function withVersionsCame(history: Record<string, NoteVersion[]> | undefined, id: string, came: readonly NoteVersion[], now: string): Record<string, NoteVersion[]> | null {
  const own = history?.[id] ?? [];
  const texts = new Set(own.map((v) => v.text));
  const fresh = came.filter((v) => isVersion(v) && v.text !== now && !texts.has(v.text) && texts.add(v.text));
  if (fresh.length === 0) return null;
  const all = [...own, ...fresh.map((v) => ({ at: v.at, text: v.text }))].sort((a, b) => a.at - b.at).slice(-MAX_VERSIONS);
  return { ...history, [id]: all };
}

/** `history` with `text`, the words a note had until now, after its others. */
function withVersion(history: Record<string, NoteVersion[]> | undefined, id: string, text: string, now = Date.now()): Record<string, NoteVersion[]> {
  const versions = history?.[id] ?? [];
  if (versions[versions.length - 1]?.text === text) return { ...history };
  return { ...history, [id]: [...versions, { at: now, text }].slice(-MAX_VERSIONS) };
}

function checkedGone(value: unknown): Record<string, Gone> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const gone = Object.entries(value as Record<string, unknown>).flatMap(([id, g]): [string, Gone][] => {
    const v = g as Partial<Gone> | null;
    return ID.test(id) && time(v?.v) ? [[id, { v: v.v, ...(v.o === true ? { o: true as const } : {}), ...(v.x === true ? { x: true as const } : {}) }]] : [];
  });
  return gone.length > 0 ? latestGone(Object.fromEntries(gone)) : undefined;
}

// The latest MAX_GONE of the notes remembered as deleted.
function latestGone(gone: Record<string, Gone>): Record<string, Gone> {
  const all = Object.entries(gone);
  return all.length <= MAX_GONE ? gone : Object.fromEntries(all.sort((a, b) => b[1].v - a[1].v).slice(0, MAX_GONE));
}

// The bin as kept; those past their time stay in it until swept (binWith), which says whose files go too.
function checkedBin(value: unknown, notes: readonly Note[]): Binned[] {
  if (!Array.isArray(value)) return [];
  const here = new Set(notes.map((note) => note.id));
  return value.flatMap((one): Binned[] => {
    const b = one as Partial<Binned> | null;
    if (!b || !isNote(b.note) || !time(b.at) || here.has(b.note.id)) return [];
    here.add(b.note.id);
    const versions = !b.note.pin && Array.isArray(b.versions) ? b.versions.filter(isVersion).slice(-MAX_VERSIONS).map(({ at, text }) => ({ at, text })) : [];
    return [{ note: clean(b.note), at: b.at, ...(versions.length > 0 ? { versions } : {}) }];
  });
}

function checked(value: unknown): NotesData {
  const v = value as { bin?: unknown; form?: unknown; widget?: unknown; notes?: unknown; gone?: unknown; last?: unknown; look?: unknown; folders?: unknown; history?: unknown; calendars?: unknown; agenda?: unknown } | null;
  const notes = Array.isArray(v?.notes) ? v.notes.filter(isNote) : [];
  const gone = checkedGone(v?.gone);
  const look = v?.look && typeof v.look === 'object' && !Array.isArray(v.look) ? checkedLook(v.look) : null;
  const folders = Array.isArray(v?.folders) ? [...new Set(v.folders.map(folderName).filter(Boolean))].slice(0, MAX_FOLDERS) : [];
  const kept = notes.slice(-MAX_NOTES).map(clean);
  const bin = checkedBin(v?.bin, kept);
  const history = v?.history && typeof v.history === 'object' && !Array.isArray(v.history) ? keptHistory(v.history as Record<string, NoteVersion[]>, kept) : undefined;
  return {
    notes: kept,
    ...(history ? { history } : {}),
    ...(gone ? { gone } : {}),
    ...(time(v?.last) ? { last: v.last } : {}),
    ...(look ? { look } : {}),
    ...(folders.length > 0 ? { folders } : {}),
    ...(v?.calendars ? { calendars: checkedCalendars(v.calendars) } : {}),
    ...(isAgendaView(v?.agenda) ? { agenda: v.agenda } : {}),
    ...(bin.length > 0 ? { bin } : {}),
    ...(v?.form === 'chat' ? { form: 'chat' as const } : {}),
    ...(typeof v?.widget === 'string' && /^[0-9a-f]{16}$/.test(v.widget) ? { widget: v.widget } : {}),
  };
}

/** When a note was last changed: its stamp, or, one from before stamps, when it was written. */
export const stampOf = (note: Note): number => note.v ?? note.at;

// The stamp of a change made here now: after every one known here, whatever the clock says.
const stampNow = (data: NotesData): number => Math.max(Date.now(), (data.last ?? 0) + 1);

const store = sealedFile({ name: FILE, empty: { notes: [] } as NotesData, checked, block: BLOCK });

/** Whether a note's reminder has come and was not seen yet: Chat with myself was not opened since. */
export const isDue = (note: Note, now = Date.now()): boolean => note.due !== undefined && !note.told && !note.ev?.q && note.due <= now;

/** Whether a note still waits to remind. */
export const isWaiting = (note: Note, now = Date.now()): boolean => note.due !== undefined && !note.told && !note.ev?.q && note.due > now;

/** What the home screen's row shows: the last note, the reminders that came, and when the next comes. */
export function notesSummary(notes: Note[], now = Date.now()): { last: Note | null; due: Note[]; next: number | null } {
  const waiting = notes.filter((note) => isWaiting(note, now)).map((note) => note.due!);
  return { last: [...notes].reverse().find((note) => !note.ev) ?? null, due: notes.filter((note) => isDue(note, now)), next: waiting.length > 0 ? Math.min(...waiting) : null };
}

// Changes to a place's notes run one after another, each on what the one before left.
const changes = new Map<string, Promise<unknown>>();

function change<T>({ holder, space }: NotesPlace, run: () => Promise<T>): Promise<T> {
  const name = `${holder}/${space}`;
  const next = (changes.get(name) ?? Promise.resolve()).catch(() => undefined).then(run);
  changes.set(name, next);
  return next;
}

/** A place's notes, the oldest first. */
export async function loadNotes({ holder, space, key }: NotesPlace): Promise<Note[]> {
  return (await store.load(holder, space, key)).notes;
}

/** The chat's own look in a place, or null while it takes the space's. */
export async function loadNotesLook({ holder, space, key }: NotesPlace): Promise<Look | null> {
  return (await store.load(holder, space, key)).look ?? null;
}

/** Gives the chat a look of its own in a place; null gives it the space's again. */
export function saveNotesLook(place: NotesPlace, look: Look | null): Promise<void> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const { look: _was, ...data } = await store.load(holder, space, key);
    // Not a change for the account's other devices: each keeps its own.
    await store.save(holder, space, key, look ? { ...data, look: checkedLook(look) } : data);
  });
}

/** The other calendars the Agenda shows in a place. */
export async function loadCalendars({ holder, space, key }: NotesPlace): Promise<Calendars> {
  return (await store.load(holder, space, key)).calendars ?? checkedCalendars(null);
}

/** Changes them, on this device only: `edit` gets them as they are now. */
export function changeCalendars(place: NotesPlace, edit: (now: Calendars) => Calendars): Promise<Calendars> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const calendars = checkedCalendars(edit(data.calendars ?? checkedCalendars(null)));
    await store.save(holder, space, key, { ...data, calendars });
    return calendars;
  });
}

/** How a place's Agenda was last looked at; the list at first. */
export async function loadAgendaView({ holder, space, key }: NotesPlace): Promise<AgendaView> {
  return (await store.load(holder, space, key)).agenda ?? 'list';
}

/** Keeps how it is looked at now, on this device only. */
export function keepAgendaView(place: NotesPlace, agenda: AgendaView): Promise<void> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    if ((data.agenda ?? 'list') !== agenda) await store.save(holder, space, key, { ...data, agenda });
  });
}

/** Whether a place's notes show as cards here, or as a chat. */
export async function loadNotesForm({ holder, space, key }: NotesPlace): Promise<'cards' | 'chat'> {
  return (await store.load(holder, space, key)).form ?? 'cards';
}

/** Keeps how they show, on this device only. */
export function keepNotesForm(place: NotesPlace, form: 'cards' | 'chat'): Promise<void> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const { form: was, ...data } = await store.load(holder, space, key);
    if ((was ?? 'cards') !== form) await store.save(holder, space, key, form === 'chat' ? { ...data, form } : data);
  });
}

/** The note of this place that is on the phone's home screen, or null (lib/note-widget.ts). */
export async function loadNotesWidget({ holder, space, key }: NotesPlace): Promise<string | null> {
  return (await store.load(holder, space, key)).widget ?? null;
}

/** Keeps which it is, on this device only; null for none. */
export function keepNotesWidget(place: NotesPlace, id: string | null): Promise<void> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const { widget: was, ...data } = await store.load(holder, space, key);
    if ((was ?? null) !== id) await store.save(holder, space, key, id ? { ...data, widget: id } : data);
  });
}

/** Keeps a new note, last. Throws TooManyNotesError when the place has its most. */
export function addNote(place: NotesPlace, note: Note): Promise<Note> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const { notes } = data;
    if (notes.length >= MAX_NOTES) throw new TooManyNotesError();
    if (note.d && drawnAll(notes) + note.d.length > MAX_DRAWN_ALL) throw new TooMuchDrawnError();
    const v = stampNow(data);
    const text = note.text.slice(0, MAX_NOTE_TEXT);
    const kept = clean({ ...note, text, folder: folderName(note.folder) || undefined, v, o: true });
    await store.save(holder, space, key, { ...data, notes: [...notes, kept], last: v });
    written(place);
    return kept;
  });
}

/**
 * Keeps notes brought in from a file (lib/notes-files.ts), each in its place by when it was written,
 * in one change: each stamped after all known, as a change here, so they go to the other devices.
 * Their folders are made, those past MAX_FOLDERS left out (the notes in none); notes past MAX_NOTES
 * are not kept. How many were.
 */
export function addNotes(place: NotesPlace, came: readonly Note[]): Promise<number> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    let notes = [...data.notes];
    const folders = foldersOf(notes, data.folders);
    let v = stampNow(data) - 1;
    let kept = 0;
    for (const one of came) {
      if (notes.length >= MAX_NOTES) break;
      let folder = folderName(one.folder) || undefined;
      if (folder && !folders.includes(folder)) {
        if (folders.length >= MAX_FOLDERS) folder = undefined;
        else folders.push(folder);
      }
      const note = clean({ ...one, text: one.text.slice(0, MAX_NOTE_TEXT), folder, v: ++v, o: true });
      const after = notes.findIndex((n) => n.at > note.at);
      notes = after < 0 ? [...notes, note] : [...notes.slice(0, after), note, ...notes.slice(after)];
      kept++;
    }
    if (kept === 0) return 0;
    await store.save(holder, space, key, { ...data, notes, last: v, folders });
    written(place);
    return kept;
  });
}

/**
 * Keeps a note under an id of its own making (lib/agenda-notes.ts): the one kept under it changed to
 * it, or it is made. `edit` gets the note as it is, null for none, and gives what it becomes; null
 * leaves all as it is. So the same thing told twice, or by two of the account's devices, is one note.
 */
export function putNote(place: NotesPlace, id: string, edit: (now: Note | null) => Omit<Note, 'id' | 'at' | 'v' | 'o'> | null): Promise<Note | null> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const at = data.notes.findIndex((note) => note.id === id);
    const kept = at < 0 ? null : data.notes[at];
    const next = edit(kept);
    if (!next) return null;
    if (!kept && data.notes.length >= MAX_NOTES) throw new TooManyNotesError();
    const v = stampNow(data);
    const note = clean({ ...next, text: next.text.slice(0, MAX_NOTE_TEXT), ...(kept && kept.text !== next.text ? { a: ancestry([baseOf(kept.text)], kept.a) } : {}), id, at: kept?.at ?? Date.now(), v, o: true });
    await store.save(holder, space, key, { ...data, notes: kept ? data.notes.map((one) => (one === kept ? note : one)) : [...data.notes, note], last: v });
    written(place);
    return note;
  });
}

/** Changes what a note reminds at (null: no longer), marks it told, or puts it in a folder (null: in
 *  none). The note, or null when it is gone. */
export function changeNote(place: NotesPlace, id: string, { due, told, folder }: { due?: number | null; told?: boolean; folder?: string | null }): Promise<Note | null> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const { notes } = data;
    const at = notes.findIndex((note) => note.id === id);
    if (at < 0) return null;
    const v = stampNow(data);
    const note: Note = { ...notes[at], v, o: true };
    if (due === null) {
      delete note.due;
      delete note.every;
      delete note.again;
      delete note.ev;
    }
    else if (due !== undefined) {
      note.due = due;
      // Counted from its new time on.
      if (note.again) delete (note.again = { ...note.again }).f;
    }
    if (due !== undefined) delete note.told;
    if (told === true) note.told = true;
    else if (told === false) delete note.told;
    if (folder !== undefined) {
      const name = folderName(folder);
      if (name) note.folder = name;
      else delete note.folder;
    }
    const next = [...notes];
    next[at] = clean(note);
    await store.save(holder, space, key, { ...data, notes: next, last: v });
    written(place);
    return next[at];
  });
}

/** What a change to an event says anew: its words, its start's reminder, how often (`again` more closely), and its fields. */
export type EventChange = { text?: string; due?: number; every?: Every | null; again?: Again | null; ev?: NoteEvent; told?: boolean };

/**
 * Changes an event of the Agenda, in one change: what is said of it, the rest as it was. A new time
 * waits again, unless it has gone by (`told`). The note as it was and as it is, or null when it is gone.
 */
export function changeEvent(place: NotesPlace, id: string, { text, due, every, again, ev, told }: EventChange): Promise<{ was: Note; is: Note } | null> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const at = data.notes.findIndex((note) => note.id === id);
    if (at < 0) return null;
    const was = data.notes[at];
    const v = stampNow(data);
    const note: Note = { ...was, v, o: true, ...(due !== undefined ? { due } : {}), ...(ev ? { ev } : {}) };
    if (every === null) delete note.every;
    else if (every) note.every = every;
    if (again === null) delete note.again;
    else if (again) note.again = again;
    if (due !== undefined || told === false) delete note.told;
    if (told === true) note.told = true;
    const words = text?.slice(0, MAX_NOTE_TEXT);
    if (words !== undefined && words !== was.text && !was.pin) {
      note.text = words;
      note.a = ancestry([baseOf(was.text)], was.a);
    }
    const notes = [...data.notes];
    notes[at] = clean(note);
    await store.save(holder, space, key, { ...data, notes, last: v });
    written(place);
    return { was, is: notes[at] };
  });
}

/**
 * Changes a note's words (#231): to `text`, cut to MAX_NOTE_TEXT. With `edited`, it says so beside
 * its time; a box ticked in a list is not said so. The note, or null when it is gone.
 */
export function editNote(place: NotesPlace, id: string, text: string | ((was: string) => string), edited = true): Promise<Note | null> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const at = data.notes.findIndex((note) => note.id === id);
    if (at < 0) return null;
    const was = data.notes[at];
    // Words worked out from those kept, inside the change: a box ticked twice quickly never starts from an older copy.
    const words = (typeof text === 'function' ? text(was.text) : text).slice(0, MAX_NOTE_TEXT);
    // Locked meanwhile: its words are sealed, and nothing typed from those in the clear goes in.
    if (was.pin) throw new NoteChangedError();
    if (words === was.text) return was;
    const v = stampNow(data);
    const notes = [...data.notes];
    // Changed, it no longer holds two versions joined. The words before go into its history.
    const { k: _k, ...rest } = was;
    // The words it had go first among those before, so a device holding them takes these as later.
    notes[at] = clean({ ...rest, text: words, v, o: true, a: ancestry([baseOf(was.text)], was.a), ...(edited ? { e: Date.now() } : {}) });
    await store.save(holder, space, key, { ...data, notes, last: v, history: withVersion(data.history, id, was.text) });
    written(place);
    return notes[at];
  });
}

/**
 * Changes a drawing (#231 phase Δ): to `d`, packed (lib/drawing.ts), said to be changed. Only as
 * `from` says it still is (the drawing it was changed from): else NoteChangedError, nothing kept. The
 * note, or null when it is gone or holds no drawing. TooMuchDrawnError past MAX_DRAWN_ALL.
 */
export function setDrawing(place: NotesPlace, id: string, d: string, from: string): Promise<Note | null> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const at = data.notes.findIndex((note) => note.id === id);
    if (at < 0 || !isPacked(d)) return null;
    const was = data.notes[at];
    if (!was.d) return null;
    if (was.d !== from) throw new NoteChangedError();
    if (d === was.d) return was;
    if (drawnAll(data.notes, id) + d.length > MAX_DRAWN_ALL) throw new TooMuchDrawnError();
    const v = stampNow(data);
    const notes = [...data.notes];
    // The drawing it had goes with it, by its fingerprint, so a device holding that one takes this as later.
    notes[at] = clean({ ...was, d, da: ancestry([baseOf(was.d)], was.da), v, o: true, e: Date.now() });
    await store.save(holder, space, key, { ...data, notes, last: v });
    written(place);
    return notes[at];
  });
}

/**
 * Locks a note's words with a PIN (`pin`, the words sealed: lib/note-pin.ts), its words and its
 * history going; or, with null, takes the PIN off, the note holding `text` again. Not said to be
 * changed, unless `edited`. Only as `from` says the note still is: the words locked (`text`) or the
 * lock opened (`pin`, its salt and words sealed); else NoteChangedError, nothing kept. The note, or
 * null when it is gone, or holds a photo, a file or a voice message. Throws on a lock of the wrong
 * shape (too long), before anything changes.
 */
export function setNotePin(place: NotesPlace, id: string, pin: NotePin | null, text: string, edited: boolean, from: { text: string } | { pin: NotePin }): Promise<Note | null> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const at = data.notes.findIndex((note) => note.id === id);
    if (at < 0) return null;
    const was = data.notes[at];
    if (was.file || was.voice || was.d) return null;
    const checked = pin ? checkedNotePin(pin) : null;
    if (pin && !checked) throw new Error(t('Too long to lock with a PIN.'));
    if ('text' in from ? was.pin || was.text !== from.text : !was.pin || was.pin.s !== from.pin.s || was.pin.c !== from.pin.c) throw new NoteChangedError();
    const v = stampNow(data);
    const notes = [...data.notes];
    const { pin: _pin, k: _k, a: _a, ...rest } = was;
    const words = checked ? '' : text.slice(0, MAX_NOTE_TEXT);
    // Taken off: the salt of the lock goes with it, so a device holding the lock knows this change knew of it.
    const u = checked ? was.u : was.pin?.s;
    notes[at] = clean({ ...rest, text: words, v, o: true, ...(checked ? { pin: checked } : {}), u, ...(edited ? { e: Date.now() } : {}) });
    // Locked, nothing of its words stays in the clear: not its versions before, nor their fingerprints.
    const { [id]: _versions, ...history } = data.history ?? {};
    await store.save(holder, space, key, { ...data, notes, last: v, history: checked ? history : data.history });
    written(place);
    return notes[at];
  });
}

/** The earlier versions of a note's words, the latest last; none for one locked. */
export async function noteHistory({ holder, space, key }: NotesPlace, id: string): Promise<NoteVersion[]> {
  const data = await store.load(holder, space, key);
  return data.notes.find((note) => note.id === id)?.pin ? [] : (data.history?.[id] ?? []);
}

/** Marks the notes told, at once; those that come again move to their next time instead, and are returned. */
export function markTold(place: NotesPlace, ids: string[]): Promise<Note[]> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const { notes } = data;
    const marked = new Set(ids.filter((id) => notes.some((note) => note.id === id && !note.told)));
    if (marked.size === 0) return [];
    // Each its own stamp, so the devices told stop between two only.
    let v = stampNow(data) - 1;
    const now = Date.now();
    const next = notes.map((note): Note => {
      if (!marked.has(note.id)) return note;
      // One that comes again moves to its next time, waiting again.
      const series = seriesOf(note);
      const next = series ? settle(series, note.ev, now) : null;
      // Its last one seen, it is told as one that came once.
      if (next) return { ...note, due: next.due, again: next.again, ...(next.told ? { told: true as const } : {}), v: ++v, o: true };
      return { ...note, told: true, v: ++v, o: true };
    });
    await store.save(holder, space, key, { ...data, notes: next, last: v });
    written(place);
    return next.filter((note) => marked.has(note.id) && !note.told);
  });
}

/** Deletes a note, and its photo, file or voice message. The note, or null when it was gone. */
export function removeNote(place: NotesPlace, id: string): Promise<Note | null> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const { notes } = data;
    const gone = notes.find((note) => note.id === id);
    if (!gone) return null;
    const v = stampNow(data);
    const { [id]: _versions, ...history } = data.history ?? {};
    await store.save(holder, space, key, { ...data, notes: notes.filter((note) => note.id !== id), gone: latestGone({ ...data.gone, [id]: { v, o: true } }), last: v, history });
    written(place);
    if (gone.file) await deleteChunks(gone.file.id, gone.file.count).catch(() => undefined);
    if (gone.voice) await deleteClip(gone.voice.id).catch(() => undefined);
    return gone;
  });
}

// ---- The bin ----

/** The files of notes let go of for good. */
async function dropFiles(notes: readonly Note[]): Promise<void> {
  for (const note of notes) {
    if (note.file && !note.file.from) await deleteChunks(note.file.id, note.file.count).catch(() => undefined);
    if (note.voice) await deleteClip(note.voice.id).catch(() => undefined);
  }
}

/** `bin` with `came` last, and those it has no more room or time for. */
function binWith(bin: readonly Binned[] | undefined, came: readonly Binned[], now: number): { bin: Binned[]; out: Note[] } {
  const ids = new Set(came.map((one) => one.note.id));
  const all = [...(bin ?? []).filter((one) => !ids.has(one.note.id)), ...came];
  const keep: Binned[] = [];
  const out: Note[] = [];
  let drawn = 0;
  for (const one of [...all].reverse()) {
    const d = one.note.d?.length ?? 0;
    if (now - one.at > BIN_FOR_MS || keep.length >= MAX_BIN || (d > 0 && drawn > 0 && drawn + d > MAX_DRAWN_BIN)) out.push(one.note);
    else {
      keep.push(one);
      drawn += d;
    }
  }
  return { bin: keep.reverse(), out };
}

/**
 * Puts a note in the bin, with its photo, file or voice message and its earlier versions; the
 * account's other devices hear it is deleted, and put theirs in their own. An event has no bin: it
 * is deleted (removeNote). The note, or null when it was gone.
 */
export function binNote(place: NotesPlace, id: string, now = Date.now()): Promise<Note | null> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const note = data.notes.find((one) => one.id === id);
    if (!note || note.ev) return null;
    const v = stampNow(data);
    const { [id]: versions, ...history } = data.history ?? {};
    const { bin, out } = binWith(data.bin, [{ note, at: now, ...(versions?.length ? { versions } : {}) }], now);
    await store.save(holder, space, key, { ...data, notes: data.notes.filter((one) => one !== note), gone: latestGone({ ...data.gone, [id]: { v, o: true } }), last: v, history, bin });
    written(place);
    await dropFiles(out);
    return note;
  });
}

/**
 * The notes in the bin, the one deleted last first; those past their time are deleted for good. Run
 * also with the bin never looked at, as its space or hidden chats open (lib/note-bin-sweep.ts).
 */
export function loadBin(place: NotesPlace, now = Date.now()): Promise<Binned[]> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    if (!data.bin) return [];
    const { bin, out } = binWith(data.bin, [], now);
    if (out.length > 0) {
      await store.save(holder, space, key, { ...data, bin });
      await dropFiles(out);
    }
    return [...bin].reverse();
  });
}

/**
 * Brings a note back from the bin, in its place by when it was written, here and on the account's
 * other devices. Its reminder, if its time went by in the bin, does not come now: one that comes
 * again waits for its next time. Null when it is not there; throws when there is no room.
 */
export function restoreNote(place: NotesPlace, id: string, now = Date.now()): Promise<Note | null> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const one = data.bin?.find((b) => b.note.id === id);
    if (!one) return null;
    if (data.notes.length >= MAX_NOTES) throw new TooManyNotesError();
    if (one.note.d && drawnAll(data.notes) + one.note.d.length > MAX_DRAWN_ALL) throw new TooMuchDrawnError();
    const v = stampNow(data);
    let back: Note = { ...one.note, v, o: true };
    if (isDue(back, now)) {
      const series = seriesOf(back);
      const next = series ? settle(series, back.ev, now) : null;
      back = next ? { ...back, due: next.due, again: next.again, ...(next.told ? { told: true as const } : {}) } : { ...back, told: true };
    }
    back = clean(back);
    const after = data.notes.findIndex((n) => n.at > back.at);
    const notes = after < 0 ? [...data.notes, back] : [...data.notes.slice(0, after), back, ...data.notes.slice(after)];
    const { [id]: _gone, ...gone } = data.gone ?? {};
    await store.save(holder, space, key, { ...data, notes, gone, last: v, bin: data.bin!.filter((b) => b !== one), ...(one.versions ? { history: { ...data.history, [id]: one.versions } } : {}) });
    written(place);
    return back;
  });
}

/** Deletes notes in the bin for good, `ids` or all: here, and from the bins of the account's other devices. */
export function emptyBin(place: NotesPlace, ids?: readonly string[]): Promise<void> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const out = (data.bin ?? []).filter((b) => !ids || ids.includes(b.note.id));
    if (out.length === 0) return;
    // Each deletion said again, later than the first, so a device that heard that one hears this too.
    let v = stampNow(data) - 1;
    const gone = { ...data.gone };
    for (const { note } of out) gone[note.id] = { v: ++v, o: true, x: true };
    await store.save(holder, space, key, { ...data, gone: latestGone(gone), last: v, bin: data.bin!.filter((b) => !out.includes(b)) });
    written(place);
    await dropFiles(out.map((b) => b.note));
  });
}

/** Gives a note's card a colour (null: none), pins it, or takes its pin off. The note, or null when it is gone or is an event. */
export function setNoteCard(place: NotesPlace, id: string, { color, pinned }: { color?: NoteColor | null; pinned?: boolean }, now = Date.now()): Promise<Note | null> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const kept = data.notes.find((note) => note.id === id);
    if (!kept || kept.ev) return null;
    const c = color === undefined ? kept.c : (color ?? undefined);
    const top = pinned === undefined || pinned === (kept.top !== undefined) ? kept.top : pinned ? now : undefined;
    if (c === kept.c && top === kept.top) return kept;
    const v = stampNow(data);
    const note = clean({ ...kept, c, top, v, o: true });
    await store.save(holder, space, key, { ...data, notes: data.notes.map((one) => (one === kept ? note : one)), last: v });
    written(place);
    return note;
  });
}

/** The pinned notes of `notes`, the one pinned last first. */
export function pinnedNotes(notes: readonly Note[]): Note[] {
  return notes.filter((note) => note.top !== undefined && !note.ev).sort((a, b) => b.top! - a.top! || (a.id < b.id ? -1 : 1));
}

/** A year has MAX_APART notes set apart already: nothing was kept. */
export class TooManyApartError extends Error {
  constructor(year: number) {
    super(t('{year} has {n} notes set apart already. Take one of them off first.', { year, n: MAX_APART }));
  }
}

/**
 * Sets a note apart at the top of the year it was written, or no longer. Two devices that each set
 * some apart while away from each other can have more than MAX_APART between them: all stay, and no
 * other is added until there is room. Null when the note is gone, or is an event.
 */
export function setNoteApart(place: NotesPlace, id: string, apart: boolean): Promise<Note | null> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const kept = data.notes.find((note) => note.id === id);
    if (!kept || kept.ev) return null;
    if (Boolean(kept.hl) === apart) return kept;
    const year = new Date(kept.at).getFullYear();
    if (apart && data.notes.filter((note) => note.hl && new Date(note.at).getFullYear() === year).length >= MAX_APART) throw new TooManyApartError(year);
    const v = stampNow(data);
    const { hl: _hl, ...rest } = kept;
    const note = clean({ ...rest, ...(apart ? { hl: true as const } : {}), v, o: true });
    await store.save(holder, space, key, { ...data, notes: data.notes.map((one) => (one === kept ? note : one)), last: v });
    written(place);
    return note;
  });
}

/** A place's folders: those made here, in their order, then those only its notes name. */
export async function loadFolders({ holder, space, key }: NotesPlace): Promise<string[]> {
  const data = await store.load(holder, space, key);
  return foldersOf(data.notes, data.folders);
}

/** Makes a folder, last; its name as kept, or '' when it has none. Throws when there are MAX_FOLDERS. */
export function addFolder(place: NotesPlace, name: string): Promise<string> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const kept = folderName(name);
    if (!kept) return '';
    const all = foldersOf(data.notes, data.folders);
    if (all.includes(kept)) return kept;
    if (all.length >= MAX_FOLDERS) throw new Error(t('You have {n} folders, the most there can be.', { n: MAX_FOLDERS }));
    // Not a change for the other devices: a folder goes to them with the first note in it.
    await store.save(holder, space, key, { ...data, folders: [...all, kept] });
    return kept;
  });
}

/**
 * Renames the folder `from` (`to`), or, with `to` null, removes it: its notes stay, in no folder.
 * Each note it held changes, for the account's other devices too. Renamed onto another folder's
 * name, the two are one.
 */
export function changeFolder(place: NotesPlace, from: string, to: string | null): Promise<void> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const name = to === null ? '' : folderName(to);
    if (to !== null && (!name || name === from)) return;
    const all = foldersOf(data.notes, data.folders);
    const folders = name ? [...new Set(all.map((f) => (f === from ? name : f)))] : all.filter((f) => f !== from);
    let v = stampNow(data) - 1;
    let moved = false;
    const notes = data.notes.map((note): Note => {
      if (note.folder !== from) return note;
      moved = true;
      const { folder: _folder, ...rest } = note;
      return clean({ ...rest, ...(name ? { folder: name } : {}), v: ++v, o: true });
    });
    await store.save(holder, space, key, { ...data, notes, folders, ...(moved ? { last: v } : {}) });
    if (moved) written(place);
  });
}

// ---- With the account's linked devices (lib/devices.ts) ----

const writers = new Set<(place: NotesPlace) => void>();
const comers = new Set<(place: NotesPlace, changed: Note[], gone: string[]) => void>();

/** Calls `listener` after a change made here to a place's notes, for it to go to the account's other devices. */
export function onNotesWritten(listener: (place: NotesPlace) => void): () => void {
  writers.add(listener);
  return () => void writers.delete(listener);
}

/** Calls `listener` after notes came from another of the account's devices: those that came or changed, and those deleted. */
export function onNotesCame(listener: (place: NotesPlace, changed: Note[], gone: string[]) => void): () => void {
  comers.add(listener);
  return () => void comers.delete(listener);
}

function written(place: NotesPlace): void {
  for (const listener of [...writers]) listener(place);
}

function tellCame(place: NotesPlace, changed: Note[], gone: string[]): void {
  for (const listener of [...comers]) listener(place, changed, gone);
}

/** What changed of a place's notes, for another device: notes as they are, and those deleted, with when. */
/** `versions`: of each note told, not locked, its latest earlier versions (MAX_VERSIONS_SAID), by note. */
export type NotesChanges = { notes: Note[]; gone: { id: string; v: number; x?: true }[]; versions?: Record<string, NoteVersion[]> };

/**
 * What of a place's notes goes to a device told up to the stamp `since`: with `all`, every note and
 * every one deleted (a device not told any yet); else what was changed here after it. The oldest
 * change first.
 */
export async function notesSince({ holder, space, key }: NotesPlace, since: number, all: boolean): Promise<NotesChanges> {
  const data = await store.load(holder, space, key);
  const newer = (v: number, o: boolean | undefined) => v > since && (all || o === true);
  const notes = data.notes.filter((note) => newer(stampOf(note), note.o)).sort((a, b) => stampOf(a) - stampOf(b));
  const gone = Object.entries(data.gone ?? {})
    .filter(([, g]) => newer(g.v, g.o))
    .map(([id, g]) => ({ id, v: g.v, ...(g.x ? { x: true as const } : {}) }))
    .sort((a, b) => a.v - b.v);
  // Their earlier versions go with them, so every device keeps the same (#231, from 3.x).
  const versions: Record<string, NoteVersion[]> = {};
  for (const note of notes) {
    const list = note.pin ? undefined : data.history?.[note.id];
    if (list && list.length > 0) versions[note.id] = list.slice(-MAX_VERSIONS_SAID);
  }
  return { notes, gone, ...(Object.keys(versions).length > 0 ? { versions } : {}) };
}

/** A note as another device says it: its fields, stamped (`v`), and how to make its photo, file or voice message here, asked only for one not kept yet. */
export type NoteCame = { note: Omit<Note, 'file' | 'voice' | 'o' | 'hl' | 'c'> & { v: number; hl?: boolean; c?: NoteColor | '' }; make: () => Promise<Pick<Note, 'file' | 'voice'>>; versions?: NoteVersion[] };

/**
 * Takes what another device said of a place's notes: of each note and each deletion, the later
 * change stays. A note kept here takes its words, reminder and stamp, its photo, file or voice
 * message staying as kept; one not kept is made here, unless deleted here since. Returns what came
 * or changed, and the ids of those deleted here now.
 */
/**
 * The folders made here (`kept`) once another device's changes moved notes out of some (`left`: each
 * with the folders they went to, '' for none): one emptied so goes, renamed on that device or deleted
 * there; when all its notes went to one folder not made here, that one takes its place.
 */
export function leftFolders(kept: readonly string[], notes: readonly Note[], left: ReadonlyMap<string, ReadonlySet<string>>): string[] {
  const out: string[] = [];
  for (const name of kept) {
    const went = left.get(name);
    if (!went || notes.some((note) => note.folder === name)) out.push(name);
    else if (went.size === 1) {
      const [to] = went;
      if (to && !kept.includes(to)) out.push(to);
    }
  }
  return [...new Set(out)];
}

export function mergeNotes(place: NotesPlace, came: NoteCame[], deleted: { id: string; v: number; x?: true }[], now = Date.now()): Promise<{ changed: Note[]; gone: string[] }> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    let notes = [...data.notes];
    const gone = { ...data.gone };
    let last = data.last ?? 0;
    const changed: Note[] = [];
    const removed: Note[] = [];
    // Deleted there: into this device's bin too. Out of the bin there, out of this one (`purged`).
    let bin = [...(data.bin ?? [])];
    const binned: Binned[] = [];
    const purged: Note[] = [];
    // The folders notes left, by another device's change, and where they went.
    const left = new Map<string, Set<string>>();
    let history = data.history;
    // The notes whose words were joined here from both devices' changes (lib/note-merge.ts): changes made here now, which go back.
    const joined = new Set<string>();
    for (const { id, v, x } of deleted) {
      last = Math.max(last, v);
      if ((gone[id]?.v ?? -1) >= v) continue;
      gone[id] = { v, ...(x ? { x } : {}) };
      const kept = notes.find((note) => note.id === id);
      if (kept && stampOf(kept) < v) {
        notes = notes.filter((note) => note !== kept);
        removed.push(kept);
        if (x || kept.ev) purged.push(kept);
        else binned.push({ note: kept, at: now, ...(!kept.pin && history?.[id]?.length ? { versions: history[id] } : {}) });
      }
      const old = x ? bin.find((b) => b.note.id === id) : undefined;
      if (old) {
        bin = bin.filter((b) => b !== old);
        purged.push(old.note);
      }
    }
    const settled = binWith(bin, binned, now);
    bin = settled.bin;
    purged.push(...settled.out);
    for (const { note, make } of came) {
      last = Math.max(last, note.v);
      if ((gone[note.id]?.v ?? -1) >= note.v) continue;
      const at = notes.findIndex((n) => n.id === note.id);
      const kept = at >= 0 ? notes[at] : null;
      // A lock goes only by a change that knew of it (`u`, the salt of the lock taken off). Locked
      // there, and changed here later without knowing: the lock stays, the words changed here go
      // (sealed there, they were changed there too, maybe); and the other way.
      if (kept && note.pin && !kept.pin && kept.u !== note.pin.s && !kept.file && !kept.voice && !kept.d && stampOf(kept) >= note.v) {
        const { o: _o, k: _k, a: _a, ...rest } = kept;
        notes[at] = clean({ ...rest, text: '', pin: note.pin, e: note.e ?? kept.e });
        if (history?.[kept.id]) {
          const { [kept.id]: _versions, ...others } = history;
          history = others;
        }
        joined.add(kept.id);
        changed.push(notes[at]);
        continue;
      }
      if (kept && stampOf(kept) >= note.v) continue;
      // A drawing is never locked: a device from before drawings, which sees only its words, locked
      // them. The drawing stays as it is here, and goes back with that lock's salt as taken off
      // (`u`), so that device takes it unlocked again rather than keep its lock and say it back.
      if (kept?.d && note.pin) {
        notes[at] = clean({ ...kept, u: note.pin.s });
        joined.add(kept.id);
        changed.push(notes[at]);
        continue;
      }
      // No folder said at all: a device from before folders, which leaves the note where it is; '' is none.
      const folder = note.folder === undefined ? kept?.folder : folderName(note.folder) || undefined;
      // When its words were changed: as said; a device from before #231 says nothing, and leaves it as kept.
      const e = note.e ?? (kept && kept.text === note.text ? kept.e : undefined);
      // A drawing (#231 phase Δ): none said, as a device from before drawings never does, leaves it as kept.
      let drawing = note.d === undefined ? { d: kept?.d, da: kept?.da } : { d: note.d, da: note.da };
      // Said with none onto one kept here with a drawing (a device from before drawings): the drawing
      // stays, and goes back, stamped later, so a device that heard that one first takes it too.
      if (note.d === undefined && kept?.d) joined.add(kept.id);
      // Drawn again here and there: theirs taken when it came after ours (`da`), ours kept when
      // theirs is one ours came from; else, neither knowing the other, ours stays as a note of its own.
      let copy: Note | null = null;
      // Ours, as a note of its own, when the two changes are not joined (below).
      let apart: Note | null = null;
      if (kept?.d && note.d && note.d !== kept.d && kept.o && !(note.da ?? []).includes(baseOf(kept.d))) {
        if ((kept.da ?? []).includes(baseOf(note.d))) {
          drawing = { d: kept.d, da: kept.da };
          joined.add(kept.id);
        } else if (notes.length < MAX_NOTES) {
          copy = clean({ id: newNoteId(), at: kept.at, text: kept.text, d: kept.d, ...(kept.da ? { da: kept.da } : {}), ...(kept.folder ? { folder: kept.folder } : {}), ...(kept.e !== undefined ? { e: kept.e } : {}) });
        }
      }
      const words = mended({ text: note.text.slice(0, MAX_NOTE_TEXT), due: note.due, every: note.every, again: note.every ? (note.again ?? (kept?.every ? kept.again : undefined)) : undefined, told: note.told, folder, v: note.v, e, pin: note.pin, a: note.a, u: note.u ?? kept?.u, ...drawing,
        // An event's fields: none said, as a device from before the Agenda never does, leaves them as kept while it still has a time.
        ev: note.ev ?? kept?.ev,
        // Set apart or not, as said; a device from before says nothing, and leaves it as kept.
        hl: (note.hl ?? kept?.hl) || undefined,
        // Its card's colour ('' for none) and its pin (0 for none), the same.
        c: (note.c ?? kept?.c) || undefined,
        top: (note.top ?? kept?.top) || undefined });
      if (copy) {
        // Right after the one it came from; a change made here, which goes to the other devices.
        notes = [...notes.slice(0, at + 1), copy, ...notes.slice(at + 1)];
        changed.push(copy);
        joined.add(copy.id);
      }
      if (kept) {
        if (kept.folder && kept.folder !== words.folder) left.set(kept.folder, (left.get(kept.folder) ?? new Set()).add(words.folder ?? ''));
        const { o: _o, k: _k, a: _a, ...rest } = kept;
        // Locked here, and changed there by a device that did not know (a device from before #231
        // never does, and says empty words): it stays locked, with what else changed there.
        const stays = kept.pin && !note.pin && note.u !== kept.pin.s;
        const pin = stays ? kept.pin : note.pin;
        let next = clean({ ...rest, ...words, ...(stays ? { text: '', e: kept.e } : {}), pin });
        // Said back, so the device that changed it takes the lock too.
        if (stays) joined.add(kept.id);
        if (!pin && !kept.pin && kept.text !== words.text) {
          // Changed here (`o`) and there since words both know: the two changes joined, from the
          // latest words this device keeps among those the change came after; none kept, both stay.
          // Their own words count among those: words not changed there (as a device from before #231 never does) leave these.
          const after = new Set([...(note.a ?? []), baseOf(words.text)]);
          if (kept.o && !after.has(baseOf(kept.text))) {
            const base = [...(history?.[kept.id] ?? [])].reverse().find((version) => after.has(baseOf(version.text)))?.text;
            // None known, and theirs says as many words before as it can: too many changes there to tell, theirs is taken (ours stays among the versions).
            const unknown = base === undefined && (note.a?.length ?? 0) >= MAX_ANCESTRY;
            const join = base === undefined ? { text: `${kept.text}\n${words.text}`, clashed: true } : mergeLines(base, kept.text, words.text);
            const pair: [string, string] = [baseOf(kept.text), baseOf(words.text)];
            if (unknown) {
              // Theirs taken; ours stays among its versions, below.
            } else if (join && join.text.length <= MAX_NOTE_TEXT) {
              if (join.text !== words.text) {
                const both = ancestry([baseOf(words.text), baseOf(kept.text)], note.a, kept.a);
                next = clean({ ...next, text: join.text, e: Date.now(), o: true, a: both, ...(join.clashed ? { k: true as const, kv: pair } : {}) });
                joined.add(kept.id);
                // Theirs too among its versions, so the two can be shown side by side.
                if (join.clashed) history = withVersion(history, kept.id, words.text);
              }
            } else if (notes.length < MAX_NOTES) {
              // Too many lines changed to join (lib/note-merge.ts MAX_MERGE_CELLS), or joined they
              // would pass MAX_NOTE_TEXT: nothing is cut. Theirs stays this note; ours, a note of its
              // own right after it, a change made here that goes to the other devices.
              apart = clean({ id: newNoteId(), at: kept.at, text: kept.text, e: Date.now(), o: true, k: true, kv: pair, ...(kept.folder ? { folder: kept.folder } : {}) });
            }
          }
          // The words it had here stay among its versions, never lost.
          history = withVersion(history, kept.id, kept.text);
        }
        if (pin && history?.[kept.id]) {
          const { [kept.id]: _versions, ...others } = history;
          history = others;
        }
        notes[at] = next;
        changed.push(next);
        if (apart) {
          notes = [...notes.slice(0, at + 1), apart, ...notes.slice(at + 1)];
          changed.push(apart);
          joined.add(apart.id);
          // Theirs among its versions, beside its own words, to show the two side by side.
          history = withVersion(history, apart.id, words.text);
        }
        continue;
      }
      if (notes.length >= MAX_NOTES) continue;
      // Brought back there from the bin: out of this one too, its photo, file or voice message the one kept here.
      const old = bin.find((b) => b.note.id === note.id);
      if (old) {
        bin = bin.filter((b) => b !== old);
        if (old.versions && !note.pin) history = { ...history, [note.id]: old.versions };
      }
      const held = old?.note.voice ? { voice: old.note.voice } : old?.note.file && !old.note.file.from ? { file: old.note.file } : null;
      const made = clean({ id: note.id, at: note.at, ...words, ...(held ?? (await make())) } as Note);
      // In its place by when it was written.
      const after = notes.findIndex((n) => n.at > made.at);
      notes = after < 0 ? [...notes, made] : [...notes.slice(0, after), made, ...notes.slice(after)];
      changed.push(made);
    }
    // The earlier versions that came with them, among those kept here: of notes here and not locked,
    // said again or not (a device told every note once says those it has too).
    let versionsCame = false;
    for (const { note, versions } of came) {
      const here = versions?.length ? notes.find((n) => n.id === note.id) : undefined;
      if (!here || here.pin || !versions) continue;
      const next = withVersionsCame(history, here.id, versions, here.text);
      if (next) {
        history = next;
        versionsCame = true;
      }
    }
    if (changed.length === 0 && removed.length === 0 && !versionsCame && last === (data.last ?? 0) && purged.length === 0 && JSON.stringify(gone) === JSON.stringify(data.gone ?? {})) return { changed, gone: [] };
    // Each note joined here is a change made here, stamped after all known.
    for (const id of joined) {
      const at = notes.findIndex((n) => n.id === id);
      if (at < 0) continue;
      last = Math.max(Date.now(), last + 1);
      notes[at] = { ...notes[at], v: last, o: true };
      const shown = changed.findIndex((n) => n.id === id);
      if (shown >= 0) changed[shown] = notes[at];
    }
    const kept = latestGone(gone);
    const versions = keptHistory(history, notes);
    const folders = leftFolders(data.folders ?? [], notes, left);
    await store.save(holder, space, key, {
      notes,
      ...(Object.keys(kept).length > 0 ? { gone: kept } : {}),
      last,
      ...(data.look ? { look: data.look } : {}),
      ...(data.calendars ? { calendars: data.calendars } : {}),
      ...(data.agenda ? { agenda: data.agenda } : {}),
      ...(folders.length > 0 ? { folders } : {}),
      ...(versions ? { history: versions } : {}),
      ...(bin.length > 0 ? { bin } : {}),
      ...(data.form ? { form: data.form } : {}),
      ...(data.widget ? { widget: data.widget } : {}),
    });
    if (joined.size > 0) written(place);
    await dropFiles(purged);
    const ids = removed.map((note) => note.id);
    if (changed.length > 0 || ids.length > 0) tellCame(place, changed, ids);
    return { changed, gone: ids };
  });
}

/** A note's photo or file, taken from the relay (`taken`) where it waited (`ids`): kept as the note's, unless it changed meanwhile. Whether it was. */
export function setNoteFile(place: NotesPlace, id: string, ids: string, taken: FileRef): Promise<boolean> {
  return change(place, async () => {
    const { holder, space, key } = place;
    const data = await store.load(holder, space, key);
    const at = data.notes.findIndex((note) => note.id === id && note.file?.from?.ids === ids);
    if (at < 0) return false;
    const notes = [...data.notes];
    notes[at] = clean({ ...notes[at], file: taken });
    await store.save(holder, space, key, { ...data, notes });
    tellCame(place, [notes[at]], []);
    return true;
  });
}
