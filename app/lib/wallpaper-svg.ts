// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { withAlpha } from '../theme/colors';

// The wallpapers of many small marks (components/wallpapers.tsx), each as one picture (FABLE!
// lightness A4): the dots and the grid as a small tile repeated, the stars as one drawing of all,
// where each was hundreds of views built anew on every screen. Same places, sizes and colours.

/** Numbers from a seed, the same every time (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DOT = 28;
export const CELL = 32;

const tiled = (w: number, h: number, inner: string) =>
  `<svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="p" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${inner}</pattern></defs><rect width="100%" height="100%" fill="url(#p)"/></svg>`;

/** Dots of 3 points every DOT, every other row moved half a step, as on dotted paper. */
export function dotsXml(ink: string): string {
  const d = DOT;
  return tiled(d, d * 2, `<circle cx="${d / 4 + 1.5}" cy="${d / 2 + 1.5}" r="1.5" fill="${ink}"/><circle cx="${d / 4 + d / 2 + 1.5}" cy="${d + d / 2 + 1.5}" r="1.5" fill="${ink}"/>`);
}

/** Lines of 1 point every CELL, across and down. */
export function gridXml(ink: string): string {
  const c = CELL;
  return tiled(c, c, `<rect x="0" y="${c - 1}" width="${c}" height="1" fill="${ink}"/><rect x="${c - 1}" y="0" width="1" height="${c}" fill="${ink}"/>`);
}

/** The stars, by the same seed as ever: one in 3600 square points, some in the accent, the big ones glowing on dark. */
export function starsXml(width: number, height: number, accent: string, dark: boolean): string {
  const next = seeded(7);
  const white = dark ? '#FFFFFF' : '#000000';
  const marks: string[] = [];
  const count = Math.round((width * height) / 3600);
  for (let i = 0; i < count; i++) {
    const x = next() * width;
    const y = next() * height;
    const size = 1 + next() * next() * 2.5;
    const alpha = 0.25 + next() * 0.5;
    const tinted = next() < 0.3;
    const color = withAlpha(tinted ? accent : white, alpha * (dark ? 1 : 0.6));
    const cx = (x + size / 2).toFixed(1);
    const cy = (y + size / 2).toFixed(1);
    if (size > 2.4 && dark) marks.push(`<circle cx="${cx}" cy="${cy}" r="${(size * 1.6).toFixed(1)}" fill="${withAlpha(tinted ? accent : white, alpha * 0.25)}"/>`);
    marks.push(`<circle cx="${cx}" cy="${cy}" r="${(size / 2).toFixed(2)}" fill="${color}"/>`);
  }
  return `<svg width="${Math.round(width)}" height="${Math.round(height)}" xmlns="http://www.w3.org/2000/svg">${marks.join('')}</svg>`;
}
