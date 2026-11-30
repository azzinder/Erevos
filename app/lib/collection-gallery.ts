// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { type CollectionItem } from '../lock/collection-data';
import { collectionNative } from '../modules/erevos-collection';
import { sealedRef } from './collection-play';
import { t } from './i18n';

// The phone's gallery, for the photos and videos Erevos's camera takes (Collection settings,
// Collection.cameraGallery, off until turned on; lib/camera-copies.ts): once one is in the
// Collection, a copy goes to the gallery too, decrypted from its chunks as it is written there and
// nowhere else (modules/erevos-collection Gallery.kt), a photo into Pictures/Erevos and a video
// into Movies/Erevos, as taken when it was. There it is not encrypted: any app that may see the
// phone's photos sees it, and so does wherever the gallery copies them (Google Photos, for one).
// The Collection's own stays encrypted; deleting one leaves the other. Android 10 and later, one at
// a time, in the order taken.

/** Whether this phone's gallery takes a copy of what the camera takes: Android 10 and later, in a build with it. */
export const CAN_SAVE_TO_GALLERY = !!collectionNative?.canSaveToGallery?.();

/** Why a copy did not go to the gallery. */
export class GalleryCopyError extends Error {
  constructor() {
    super(t('The copy for the phone’s gallery could not be written.'));
    this.name = 'GalleryCopyError';
  }
}

let queue: Promise<unknown> = Promise.resolve();
// Why the last copy did not go, and when ('' and 0 once one went), for the Collection's settings.
let trouble = { text: '', at: 0 };

/** Why the last copy did not go to the gallery, and when; '' once one went since. */
export const galleryTrouble = (): { text: string; at: number } => trouble;

/** Writes a copy of a photo or video of the Collection into the phone's gallery: throws GalleryCopyError when it did not go. */
export function copyToGallery(item: Pick<CollectionItem, 'file' | 'added'>): Promise<void> {
  const run = queue
    .catch(() => undefined)
    .then(async () => {
      const { name, mime } = item.file;
      if (!mime.startsWith('image/') && !mime.startsWith('video/')) return;
      try {
        if (!CAN_SAVE_TO_GALLERY || !collectionNative?.saveToGallery) throw new Error('No gallery');
        await collectionNative.saveToGallery(sealedRef(item.file), name, mime, item.added);
        trouble = { text: '', at: 0 };
      } catch {
        const error = new GalleryCopyError();
        trouble = { text: error.message, at: Date.now() };
        throw error;
      }
    });
  queue = run;
  return run;
}
