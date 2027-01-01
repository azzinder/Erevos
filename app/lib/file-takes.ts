// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { FileRef } from '../lock/attachment-files';
import type { Holder } from '../lock/sealed-file';

// The photos and files being taken from the relay now, for the whole app and not for the screen they
// were tapped on: a chat that is left goes on taking them, and shows how far they are when it is
// opened again, where a tap never starts a second take of the same file beside the first (#307).
// Each belongs to a place: the space, or its hidden chats in one pocket. A hidden place's stop as its
// chats close, and all of them as the space closes: nothing of them stays here, what came stays
// encrypted on the phone, and the next take goes on from there. In memory only.

/** How a take ended: where the file is now, or what shows instead of it ('failed', 'gone', how far it is); neither once it is over with nothing to show. */
export type Taken = { file?: FileRef; state?: string };
/** Hears of a place's takes: how far `id` is, null once that no longer shows, with the file when it came. */
type Heard = (id: string, state: string | null, file?: FileRef) => void;
type Take = { state: string; stop: AbortController | null };

const places = new Map<string, Map<string, Take>>();
const heard = new Map<string, Set<Heard>>();
// Takes that were stopped and have not ended yet: the next of the same file waits for them.
const ending = new Map<string, Promise<void>>();

/** The name of a place here, by who holds its chats (lock/sealed-file.ts) in which space. */
export const takesPlace = ({ holder, space }: { holder: Holder; space: number }): string => `${holder}:${space}`;
/** A group's file among its place's takes, beside the files of its chats. */
export const groupTake = (group: string, file: string): string => `${GROUP_TAKE}${group}|${file}`;
export const GROUP_TAKE = 'group:';

const tell = (place: string, id: string, state: string | null, file?: FileRef) => heard.get(place)?.forEach((hear) => hear(id, state, file));

/** Whether `id` is being taken now. */
export const isTaking = (place: string, id: string): boolean => !!places.get(place)?.get(id)?.stop;

/** What shows of a place's takes now, by their ids: how far each is, or that it did not come. */
export function takesNow(place: string): Record<string, string> {
  return Object.fromEntries([...(places.get(place) ?? [])].map(([id, take]) => [id, take.state]));
}

/** Hears of a place's takes from now on, until what it returns is called. */
export function onTakes(place: string, hear: Heard): () => void {
  const all = heard.get(place) ?? new Set();
  heard.set(place, all.add(hear));
  return () => {
    all.delete(hear);
    if (all.size === 0 && heard.get(place) === all) heard.delete(place);
  };
}

/**
 * Takes `id` with `run`, which says how far it is as it goes and looks at `stop`, and never throws.
 * False, with nothing started, while it is being taken already.
 */
export function startTake(place: string, id: string, run: (say: (state: string) => void, stop: AbortSignal) => Promise<Taken>): boolean {
  if (isTaking(place, id)) return false;
  const takes = places.get(place) ?? new Map<string, Take>();
  places.set(place, takes);
  const stop = new AbortController();
  const take: Take = { state: '0%', stop };
  takes.set(id, take);
  tell(place, id, take.state);
  const key = `${place}|${id}`;
  const before = ending.get(key);
  const say = (state: string) => {
    if (stop.signal.aborted || take.state === state) return;
    take.state = state;
    tell(place, id, state);
  };
  const run1 = (async () => {
    await before;
    if (stop.signal.aborted) return;
    const end = await run(say, stop.signal).catch((): Taken => ({ state: 'failed' }));
    if (stop.signal.aborted) return;
    take.stop = null;
    if (end.state) take.state = end.state;
    else takes.delete(id);
    tell(place, id, end.state ?? null, end.file);
  })();
  ending.set(key, run1);
  void run1.finally(() => {
    if (ending.get(key) === run1) ending.delete(key);
  });
  return true;
}

/** Stops a place's takes, or every place's, and lets go of what is known of them: its chats close. */
export function stopTakes(place?: string): void {
  for (const [name, takes] of [...places]) {
    if (place !== undefined && name !== place) continue;
    places.delete(name);
    for (const take of takes.values()) take.stop?.abort();
  }
}
