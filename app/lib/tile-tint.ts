// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// One accent only (#182, from Offset): a tile that stands for the app itself, as the lock on the
// home screen, takes the tile colour nearest the look's accent, so no second accent shows beside
// it: blue under the default sky, orange under «Paper»'s #E2542F.

export type TileTint = 'green' | 'violet' | 'orange' | 'blue';

// Each tile colour's hue, as components/shortcut-tile.tsx draws it.
const HUES: Record<TileTint, number> = { orange: 32, green: 142, blue: 217, violet: 268 };

/** The hue of a #rrggbb colour, 0 to 360; null for a grey, which has none. */
export function hueOf(hex: string): number | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d < 0.08) return null;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

/** The tile colour nearest the accent `hex`; blue for a grey accent. */
export function accentTint(hex: string): TileTint {
  const hue = hueOf(hex);
  if (hue === null) return 'blue';
  const apart = (a: number) => Math.min(Math.abs(a - hue), 360 - Math.abs(a - hue));
  return (Object.keys(HUES) as TileTint[]).reduce((best, tint) => (apart(HUES[tint]) < apart(HUES[best]) ? tint : best), 'blue');
}
