// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { immichWaiting, loadCollection, type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { onDropsTaken } from './camera-drops';
import { CAN_SAVE_TO_GALLERY, copyToGallery } from './collection-gallery';
import { scheduleImmichSend } from './collection-immich';

// What Erevos's camera took, once it is in the Collection (components/erevos-camera.tsx, and what
// it took with Erevos locked as that comes in, lib/camera-drops.ts takeDrops): copies of it go
// where the place's Collection settings say, each off until turned on: to the phone's gallery
// (Collection.cameraGallery, lib/collection-gallery.ts) and to the owner's Immich server
// (CollectionImmich `send`, lib/collection-immich.ts). Either way the Collection keeps it
// encrypted as before. Nothing else of the Collection goes: not a file brought in from the phone,
// nor one that came from a linked device.

/**
 * Sends copies of `items`, just taken into the place's Collection, where its settings say: to the
 * Immich server's list first, then to the gallery one at a time. Whether every copy asked for the
 * gallery went (lib/collection-gallery.ts galleryTrouble says why one did not).
 */
export async function cameraCopies(place: CollectionPlace, items: CollectionItem[]): Promise<boolean> {
  if (items.length === 0) return true;
  const c = await loadCollection(place);
  if (c.immich?.send) {
    await immichWaiting(place, items.map((i) => i.id));
    scheduleImmichSend(place);
  }
  if (!c.cameraGallery || !CAN_SAVE_TO_GALLERY) return true;
  let whole = true;
  for (const item of items) {
    try {
      await copyToGallery(item);
    } catch {
      whole = false;
    }
  }
  return whole;
}

// What the camera took with Erevos locked, as it comes into the Collection.
onDropsTaken((place, _came, items) => {
  void cameraCopies(place, items).catch(() => undefined);
});
