// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { collectionNative } from '../modules/erevos-collection';
import { t } from './i18n';
import { loadModules, moduleOn, onModulesChange } from './modules';

/**
 * Tells Android the words of the screen that shows while a large shared file is encrypted
 * (ShareActivity.kt), in the language Erevos is in, as that screen comes before any space opens.
 */
export function tellShareTexts(): void {
  try {
    collectionNative?.setShareTexts?.({
      encrypting: t('Encrypting it for Erevos…'),
      cleaning: t('Removing the place and the phone from the video…'),
      cancel: t('Cancel'),
      reviewKeep: t('Keep in Erevos, encrypted'),
      reviewClose: t('Close'),
      reviewFailed: t('Erevos could not keep this photo or video. It is still in the gallery.'),
    });
  } catch {
    // A build without it shows its own words.
  }
}

/**
 * Lets other camera apps show what they just took with Erevos (ReviewActivity.kt, #230) while the
 * Collection is on, and only then: turned off with it, so the phone offers Erevos for no camera.
 * Follows the modules as they change; what it returns stops following.
 */
export function followReviewOn(): () => void {
  const tell = () => {
    try {
      collectionNative?.setReviewOn?.(moduleOn('collection'));
    } catch {
      // A build without it has no such screen.
    }
  };
  tell();
  void loadModules()
    .then(tell)
    .catch(() => undefined);
  return onModulesChange(tell);
}
