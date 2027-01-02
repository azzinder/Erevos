// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { cleanImage } from './photo';
import { t } from './i18n';
import { MAX_PICTURE } from './wall-items';

// A channel's picture goes inside messages (lib/wall-items.ts), so it is a small square JPEG: drawn
// again at a lower quality until it is small enough (lib/pick-avatar.ts).

export const SMALL_SIDE = 128;
const QUALITIES = [0.85, 0.75, 0.6, 0.45, 0.3];
// Bytes: base64 makes four letters of three.
const MOST = Math.floor(MAX_PICTURE / 4) * 3;

export async function fitSmall(draw: (quality: number) => Promise<Uint8Array>): Promise<Uint8Array> {
  for (const quality of QUALITIES) {
    const drawn = await draw(quality);
    const bytes = cleanImage(drawn) ?? drawn;
    if (bytes.length <= MOST) return bytes;
  }
  throw new Error(t('This photo cannot be made small enough. Choose another one.'));
}
