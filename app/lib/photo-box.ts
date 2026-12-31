// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The room a photo takes in a chat (components/attachment.tsx): whole, so a tall one, such as a
// phone's screenshot, is narrower instead of cut at the top and the foot.

export const PHOTO_WIDE = 240;
export const PHOTO_TALL = 380;
const PHOTO_LEAST = 120;

/** Its width and height as drawn, and whether it fills them: a very long or very wide one stands whole in its room, its ground beside it. */
export function photoBox(w?: number, h?: number, wide = PHOTO_WIDE, tall = PHOTO_TALL): { width: number; height: number; fills: boolean } {
  if (!w || !h || w <= 0 || h <= 0) return { width: wide, height: Math.round((wide * 3) / 4), fills: true };
  const height = (wide * h) / w;
  if (height > tall) {
    const width = (tall * w) / h;
    return { width: Math.round(Math.max(PHOTO_LEAST, width)), height: tall, fills: width >= PHOTO_LEAST };
  }
  if (height < PHOTO_LEAST) return { width: wide, height: PHOTO_LEAST, fills: false };
  return { width: wide, height: Math.round(height), fills: true };
}
