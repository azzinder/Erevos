// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { FileRef } from '../lock/attachment-files';

// The photos and files on their way out of here, for the whole app and not for the screen they were
// sent from: each shows in its chat from the moment it is sent, with how far it is, and still does when
// the chat is left and opened again while it goes (#308). What went, or waits, then shows in its place.
// Each belongs to a place (lib/file-takes.ts takesPlace) and a chat of it. Nothing of this is kept on
// the phone: in memory only, and gone as the place's chats close, though what was going still goes.

/** One on its way: the tag it goes with, its photo as it shows here (`uri`) while it is not kept yet; with no file, the words photos went with, which answer `re`. */
export type Goes = { readonly id: number; readonly tag: string; readonly chat: string; readonly at: number; readonly file?: FileRef; readonly uri?: string; readonly text?: string; readonly re?: string };

/** A file on its way as its chat shows it: not one kept here yet, known by the tag it goes with. */
export const goesFile = (meta: Omit<FileRef, 'id' | 'key' | 'chunk' | 'count' | 'from' | 'size'>, tag: string, size = 0): FileRef => ({ ...meta, size, id: tag, key: '', chunk: 0, count: 0 });

/** What sends one says of it: how far it is, another thing of it known meanwhile, and that it ended. */
export type GoesHandle = {
  readonly goes: Goes;
  /** `done` of `count` pieces went. A file of one piece has no part to say. */
  far: (done: number, count: number) => void;
  change: (more: Partial<Pick<Goes, 'file' | 'uri' | 're'>>) => void;
  /** It shows no more here: with `kept`, the chat's own message that shows instead, if it is one a screen must be told of. */
  end: (kept?: unknown) => void;
  /** It went, and its message (with the file as it is `kept`) is about to show by itself: it stays until that does, or a moment. */
  went: (kept: unknown) => void;
};

// How long one that went waits for its message to show, milliseconds.
const WENT_SHOWS = 3000;

type Ended = (going: Goes, kept: unknown) => void;
type Place = { list: readonly Goes[]; heard: Set<() => void>; ended: Set<Ended> };

const NONE: readonly Goes[] = [];
const places = new Map<string, Place>();
const far = new Map<string, string>();
const heardFar = new Map<string, Set<() => void>>();
// Below nought, so never the number of a message a screen counted itself.
let last = 0;

function placeOf(name: string): Place {
  const place = places.get(name) ?? { list: NONE, heard: new Set(), ended: new Set() };
  places.set(name, place);
  return place;
}

function set(name: string, list: readonly Goes[]): void {
  const place = placeOf(name);
  place.list = list.length > 0 ? list : NONE;
  for (const hear of [...place.heard]) hear();
}

function sayFar(tag: string, said: string | null): void {
  if ((far.get(tag) ?? null) === said) return;
  if (said === null) far.delete(tag);
  else far.set(tag, said);
  for (const hear of [...(heardFar.get(tag) ?? [])]) hear();
}

/** Shows one on its way in `chat`, from now. */
export function startGoing(name: string, what: Omit<Goes, 'id' | 'at'> & { at?: number }): GoesHandle {
  let going: Goes = { at: Date.now(), ...what, id: --last };
  let ended = false;
  let leaving = false;
  const here = () => !ended && placeOf(name).list.some((one) => one.id === going.id);
  const tellGone = (kept: unknown) => {
    for (const hear of [...placeOf(name).ended]) hear(going, kept);
  };
  const gone = () => {
    if (ended) return;
    ended = true;
    sayFar(going.tag, null);
    if (placeOf(name).list.some((one) => one.id === going.id)) set(name, placeOf(name).list.filter((one) => one.id !== going.id));
  };
  set(name, [...placeOf(name).list, going]);
  return {
    get goes() {
      return going;
    },
    far: (done, count) => {
      if (count > 1 && here()) sayFar(going.tag, `${Math.min(100, Math.floor((done / count) * 100))}%`);
    },
    change: (more) => {
      const was = going;
      going = { ...going, ...more };
      if (!ended) set(name, placeOf(name).list.map((one) => (one.id === was.id ? going : one)));
    },
    end: (kept) => {
      if (leaving) return;
      // The one that shows instead first, so the chat is never drawn without either.
      if (!ended && kept !== undefined) tellGone(kept);
      gone();
    },
    went: (kept) => {
      if (ended || leaving) return;
      leaving = true;
      tellGone(kept);
      setTimeout(gone, WENT_SHOWS);
    },
  };
}

/** What goes now from a place, the first sent first: the same array while nothing of it changes. */
export const goesNow = (name: string): readonly Goes[] => places.get(name)?.list ?? NONE;

/** Hears that what goes from a place changed (not how far each is: onFar). */
export function onGoing(name: string, hear: () => void): () => void {
  const { heard } = placeOf(name);
  heard.add(hear);
  return () => void heard.delete(hear);
}

/** Hears of each that ended with a message of the chat to show instead: the chat may have been left and opened again since. */
export function onGone(name: string, hear: Ended): () => void {
  const { ended } = placeOf(name);
  ended.add(hear);
  return () => void ended.delete(hear);
}

/** How far the one with `tag` is ('40%'); '' while it has no part to say, or is none of these. */
export const farNow = (tag: string): string => far.get(tag) ?? '';

/** Hears how far it is, as it goes. */
export function onFar(tag: string, hear: () => void): () => void {
  const all = heardFar.get(tag) ?? new Set();
  heardFar.set(tag, all.add(hear));
  return () => {
    all.delete(hear);
    if (all.size === 0 && heardFar.get(tag) === all) heardFar.delete(tag);
  };
}

/** Lets go of what shows of a place's, or of every place's: its chats close. */
export function dropGoing(name?: string): void {
  for (const [one, place] of [...places]) {
    if (name !== undefined && one !== name) continue;
    for (const { tag } of place.list) sayFar(tag, null);
    if (place.list.length > 0) set(one, NONE);
  }
}

/**
 * A chat's messages with those on their way (`going`, as the chat shows its messages) after the last
 * that is not for later (`at` past `now`); one whose own message is there already does not show twice.
 */
export function withGoing<M extends { tag: string; at: number }>(messages: M[], going: readonly { tag: string; message: M }[], now: number): M[] {
  if (going.length === 0) return messages;
  const tags = new Set(messages.map((m) => m.tag));
  const more = going.filter((one) => !tags.has(one.tag)).map((one) => one.message);
  if (more.length === 0) return messages;
  const later = messages.findIndex((m) => m.at > now);
  return later < 0 ? [...messages, ...more] : [...messages.slice(0, later), ...more, ...messages.slice(later)];
}
