// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { galleryWaiting, immichWaiting, loadCollection, openPlaces, placeIsOpen, watchCollections, type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { onDropsTaken } from './camera-drops';
import { CAN_SAVE_TO_GALLERY, copyToGallery } from './collection-gallery';
import { scheduleImmichSend } from './collection-immich';

// What Erevos's camera took, once it is in the Collection (components/erevos-camera.tsx, and what
// it took with Erevos locked as that comes in, lib/camera-drops.ts takeDrops): copies of it go
// where the place's Collection settings say, each off until turned on: to the phone's gallery
// (Collection.cameraGallery, lib/collection-gallery.ts) and to the owner's Immich server
// (CollectionImmich `send`, lib/collection-immich.ts). Either way the Collection keeps it
// encrypted as before. Of what is brought in from the gallery or the phone's files, only photos and
// videos go, to Immich only, with their own switch (CollectionImmich `imports`, lib/collection-immich.ts
// importedToImmich); nothing that came from a linked device goes.
// Each waits in its place's list until it went (Collection.galleryWaiting, CollectionImmich
// `waiting`), so none is lost when Erevos is closed, or stopped, while one is written or sent:
// what still waits goes again once the space or hidden place opens. A copy for the gallery that
// could not be written stays in the list, tried again then (galleryTrouble says why); one deleted
// from the Collection before goes no more. Should Erevos stop after copies were written, before
// the list says so (it says so every MARK_EVERY), those are written again: the gallery may then
// show them twice.

/**
 * Sends copies of `items`, just taken into the place's Collection, where its settings say: to the
 * Immich server's list first, then to the gallery's, written there one at a time. Whether the
 * gallery's copies of `items` were all written (lib/collection-gallery.ts galleryTrouble says why
 * one was not; it waits, tried again later).
 */
export async function cameraCopies(place: CollectionPlace, items: CollectionItem[]): Promise<boolean> {
  if (items.length === 0) return true;
  const c = await loadCollection(place);
  if (c.immich?.send) {
    await immichWaiting(place, items.map((i) => i.id));
    scheduleImmichSend(place);
  }
  if (!c.cameraGallery || !CAN_SAVE_TO_GALLERY) return true;
  await galleryWaiting(place, items.map((i) => i.id));
  await galleryCopies(place);
  const left = new Set((await loadCollection(place)).galleryWaiting ?? []);
  return !items.some((i) => left.has(i.id));
}

// The gallery's copies of each place are written one run at a time, so none is written twice.
const runs = new Map<string, Promise<boolean>>();
const nameOf = ({ holder, space }: CollectionPlace) => `${holder}/${space}`;

/** Writes into the gallery the copies that wait in the place's list, the oldest first, while it is open: whether all went. */
export function galleryCopies(place: CollectionPlace): Promise<boolean> {
  const name = nameOf(place);
  const run = (runs.get(name) ?? Promise.resolve(true)).catch(() => true).then(() => writeWaiting(place));
  runs.set(name, run);
  void run
    .catch(() => false)
    .then(() => {
      if (runs.get(name) === run) runs.delete(name);
    });
  return run;
}

// One run: each waiting copy written, then taken off the list; one that could not be written is
// passed over, and stays for the next run.
async function writeWaiting(place: CollectionPlace): Promise<boolean> {
  const failed = new Set<string>();
  // The Collection is read once a round, not once a copy (#146): those written are taken off the
  // list a few at a time, and a round ends when the list holds only those that failed.
  for (;;) {
    if (!CAN_SAVE_TO_GALLERY || !placeIsOpen(place)) return failed.size === 0;
    const c = await loadCollection(place);
    if (!c.cameraGallery) return true;
    const ids = (c.galleryWaiting ?? []).filter((w) => !failed.has(w));
    if (ids.length === 0) return failed.size === 0;
    const items = new Map(c.items.map((i) => [i.id, i]));
    let done: string[] = [];
    for (const id of ids) {
      if (!placeIsOpen(place)) break;
      const item = items.get(id);
      if (item) {
        try {
          await copyToGallery(item);
        } catch {
          failed.add(id);
          continue;
        }
      }
      done.push(id);
      if (done.length >= MARK_EVERY) {
        await galleryWaiting(place, done, true);
        done = [];
      }
    }
    if (done.length > 0) await galleryWaiting(place, done, true);
  }
}

// How many copies written are taken off the list at once.
const MARK_EVERY = 10;

/** The space opened: the gallery's copies still waiting in what is open are written soon. */
export function galleryOpened(): void {
  for (const place of openPlaces()) void galleryCopies(place).catch(() => undefined);
}

// What the camera took with Erevos locked, as it comes into the Collection.
onDropsTaken((place, _came, items) => {
  void cameraCopies(place, items).catch(() => undefined);
});

// A hidden place opened: its copies still waiting are written.
watchCollections((place, event) => {
  if (event === 'opened') void galleryCopies(place).catch(() => undefined);
});
