// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { device } from '../modules/erevos-device';
import { t } from './i18n';
import { isPage, jpegParts, pageSize, pagesPdf, WHOLE_PAGE, type Corners } from './paper-pages';
import { fileChosen, type ChosenPhoto } from './pick-photo';

// A paper photographed made into a page (modules/erevos-device PaperPage.kt), and the pages into a
// PDF (lib/paper-pages.ts), on the phone, with nothing of Google's and nothing sent anywhere. The
// photos and the pages are Erevos's own copies in its cache, deleted once it went or was closed.

export const CAN_SCAN = Platform.OS === 'android' && !!device?.paperPage;

/** How a page looks: whitened in black and white, whitened with its colours, or as the photo. */
export type PageLook = 'white' | 'colour' | 'photo';

/** Where the paper is in the photo, or a frame a little inside it, for the owner to move. */
export async function findCorners(photo: ChosenPhoto): Promise<{ corners: Corners; found: boolean }> {
  const corners = await device?.paperCorners?.(photo.uri).catch(() => null);
  return corners && isPage(corners) ? { corners, found: true } : { corners: [0.06, 0.06, 0.94, 0.06, 0.94, 0.94, 0.06, 0.94], found: false };
}

/** The page between the corners, drawn. Throws when it could not be. */
export async function drawPage(photo: ChosenPhoto, corners: Corners, look: PageLook): Promise<ChosenPhoto> {
  const { w, h } = pageSize(corners, photo.w, photo.h);
  const made = await device?.paperPage?.(photo.uri, [...(isPage(corners) ? corners : WHOLE_PAGE)], w, h, look).catch(() => null);
  if (!made) throw new Error(t('The photo could not be read.'));
  return fileChosen(made.uri, made.w, made.h, 'image/jpeg');
}

/** The pages as one PDF; each is drawn, read and let go of before the next, so a long document does not fill the memory. */
export async function scanPdf(pages: readonly { photo: ChosenPhoto; corners: Corners; look: PageLook }[]): Promise<Uint8Array> {
  const read = [];
  for (const { photo, corners, look } of pages) {
    const page = await drawPage(photo, corners, look);
    try {
      const jpeg = await new File(page.uri).bytes();
      read.push({ jpeg, w: page.w, h: page.h, grey: jpegParts(jpeg) === 1 });
    } finally {
      page.drop();
    }
  }
  return pagesPdf(read);
}

/** What the document is called: the day only. */
export function scanName(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `scan-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.pdf`;
}
