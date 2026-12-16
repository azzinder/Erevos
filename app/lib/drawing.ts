// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { fromBase64, toBase64 } from './crypto';
import { SKETCH_GROUND, SKETCH_INKS, SKETCH_STEP, strokePath, type Stroke } from './sketch';

// A drawing kept as a note (#231 phase Δ): the finger sketch of #189 grown into a page that stays a
// drawing, changed again whenever wanted, not only a picture. Its strokes go in the note itself
// (Note.d), packed small: each stroke its ink and pen, then its points, the first as it is and each
// next one as how far it moved, in whole units of the page. So it goes to the account's other
// devices and into a backup as the note's words do, encrypted. Handwriting is the same drawing with
// the finest pen; nothing reads it into words (that would want a service outside, or a large model).

/** The page's size in units, whatever it shows at: upright, as a sheet of paper. */
export const DRAW_W = 1000;
export const DRAW_H = 1400;

/** The pens: for handwriting, fine, middle, broad; in units of the page. */
export const DRAW_WIDTHS: readonly number[] = [3, 6, 14, 30];

/** The inks: the sketch's (lib/sketch.ts), each at least 3:1 on the white page. */
export const DRAW_INKS: readonly string[] = SKETCH_INKS;

/** At most so many points, and so many strokes, in a drawing: it stays small enough to go everywhere a note goes. */
export const DRAW_MOST_POINTS = 20_000;
export const DRAW_MOST_STROKES = 2000;

/** How far around the finger the eraser takes strokes, in units. */
export const ERASE_REACH = 18;

/** The longest a drawing is, packed (Note.d): DRAW_MOST_POINTS and DRAW_MOST_STROKES at their widest fit. */
export const MAX_DRAWING = 128_000;

/** The form of the packing, its first byte. */
const FORM = 1;

/** How many points the strokes hold. */
export function drawnPoints(strokes: readonly Stroke[]): number {
  return strokes.reduce((n, stroke) => n + stroke.points.length / 2, 0);
}

/** A place on the screen, where the page shows `shown` points across, as one on the page, held inside it, in whole units. */
export function onPage(x: number, y: number, shown: number): [number, number] {
  const k = shown > 0 ? DRAW_W / shown : 0;
  const keep = (v: number, most: number) => Math.round(Math.min(most, Math.max(0, Number.isFinite(v) ? v * k : 0)));
  return [keep(x, DRAW_W), keep(y, DRAW_H)];
}

/**
 * The stroke with the point (x, y) added, or the same stroke when the point is too near the last one,
 * or the drawing already holds DRAW_MOST_POINTS (`held`, the points of the strokes before it).
 */
export function drawPoint(stroke: Stroke, x: number, y: number, held = 0): Stroke {
  const n = stroke.points.length;
  if (held + n / 2 >= DRAW_MOST_POINTS) return stroke;
  if (n >= 2 && Math.hypot(x - stroke.points[n - 2], y - stroke.points[n - 1]) < SKETCH_STEP) return stroke;
  return { ...stroke, points: [...stroke.points, x, y] };
}

/** How near the point (x, y) comes to the line from (ax, ay) to (bx, by). */
function reach(x: number, y: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const long = dx * dx + dy * dy;
  const k = long > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / long)) : 0;
  return Math.hypot(x - (ax + k * dx), y - (ay + k * dy));
}

/** Whether the stroke passes within the eraser's reach of (x, y), its own width counted. */
export function touches(stroke: Stroke, x: number, y: number, within = ERASE_REACH): boolean {
  const p = stroke.points;
  const near = within + stroke.width / 2;
  if (p.length === 2) return Math.hypot(x - p[0], y - p[1]) <= near;
  for (let i = 2; i < p.length; i += 2) if (reach(x, y, p[i - 2], p[i - 1], p[i], p[i + 1]) <= near) return true;
  return false;
}

/** The strokes without those the eraser touches at (x, y): the same array when none is. */
export function erase(strokes: readonly Stroke[], x: number, y: number, within = ERASE_REACH): readonly Stroke[] {
  const left = strokes.filter((stroke) => !touches(stroke, x, y, within));
  return left.length === strokes.length ? strokes : left;
}

// Numbers as varints: seven bits a byte, the lowest first; one that moved back as an odd number (zigzag).
function putNumber(out: number[], n: number): void {
  let v = n;
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v = Math.floor(v / 128);
  }
  out.push(v);
}
const zigzag = (n: number) => (n < 0 ? -2 * n - 1 : 2 * n);
const unzigzag = (n: number) => (n % 2 === 1 ? -(n + 1) / 2 : n / 2);

/** The strokes packed as a drawing is kept (Note.d), those past the most left out; '' for none. */
export function packDrawing(strokes: readonly Stroke[]): string {
  const out: number[] = [FORM];
  let points = 0;
  let count = 0;
  for (const stroke of strokes) {
    const p = stroke.points;
    const n = Math.floor(p.length / 2);
    if (n === 0 || count >= DRAW_MOST_STROKES || points + n > DRAW_MOST_POINTS) continue;
    const ink = DRAW_INKS.indexOf(stroke.ink);
    const width = DRAW_WIDTHS.indexOf(stroke.width);
    out.push(ink < 0 ? 0 : ink, width < 0 ? 0 : width);
    putNumber(out, n);
    let x = 0;
    let y = 0;
    for (let i = 0; i < n; i++) {
      const nx = Math.round(Math.min(DRAW_W, Math.max(0, p[2 * i])));
      const ny = Math.round(Math.min(DRAW_H, Math.max(0, p[2 * i + 1])));
      putNumber(out, zigzag(nx - x));
      putNumber(out, zigzag(ny - y));
      x = nx;
      y = ny;
    }
    points += n;
    count++;
  }
  return count === 0 ? '' : toBase64(Uint8Array.from(out));
}

/** Whether `d` is of a drawing's shape as kept, before it is read: base64, not too long. */
export const isPacked = (d: unknown): d is string => typeof d === 'string' && d.length > 0 && d.length <= MAX_DRAWING && d.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(d);

/** A drawing kept (Note.d) as its strokes, or null for one not read: of another form, cut short, or past the most. */
export function unpackDrawing(d: string): Stroke[] | null {
  if (!isPacked(d)) return null;
  const bytes = fromBase64(d);
  let i = 0;
  const number = (): number | null => {
    let v = 0;
    let k = 1;
    for (let b = 0; b < 4; b++) {
      if (i >= bytes.length) return null;
      const byte = bytes[i++];
      v += (byte & 0x7f) * k;
      if (byte < 0x80) return v;
      k *= 128;
    }
    return null;
  };
  if (bytes[i++] !== FORM) return null;
  const strokes: Stroke[] = [];
  let points = 0;
  while (i < bytes.length) {
    if (strokes.length >= DRAW_MOST_STROKES || i + 2 > bytes.length) return null;
    const ink = DRAW_INKS[bytes[i++]];
    const width = DRAW_WIDTHS[bytes[i++]];
    const n = number();
    if (ink === undefined || width === undefined || n === null || n < 1 || points + n > DRAW_MOST_POINTS) return null;
    const p: number[] = [];
    let x = 0;
    let y = 0;
    for (let j = 0; j < n; j++) {
      const dx = number();
      const dy = number();
      if (dx === null || dy === null) return null;
      x += unzigzag(dx);
      y += unzigzag(dy);
      if (x < 0 || x > DRAW_W || y < 0 || y > DRAW_H) return null;
      p.push(x, y);
    }
    points += n;
    strokes.push({ ink, width, points: p });
  }
  return strokes.length > 0 ? strokes : null;
}

/**
 * The drawing as an SVG on its white page: to go with a note out to Joplin or Markdown; with
 * `square`, on a white square the page stands in the middle of, to be made a picture (lib/sticker-image.ts svgImage draws squares).
 */
export function drawingSvg(strokes: readonly Stroke[], square = false): string {
  const paths = strokes
    .filter((stroke) => stroke.points.length >= 2)
    .map((stroke) => {
      const ink = DRAW_INKS.includes(stroke.ink) ? stroke.ink : DRAW_INKS[0];
      const width = DRAW_WIDTHS.includes(stroke.width) ? stroke.width : DRAW_WIDTHS[0];
      return `<path d="${strokePath(stroke.points)}" stroke="${ink}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    })
    .join('');
  if (square) {
    const side = (DRAW_H - DRAW_W) / 2;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-side} 0 ${DRAW_H} ${DRAW_H}"><rect x="${-side}" width="${DRAW_H}" height="${DRAW_H}" fill="${SKETCH_GROUND}"/>${paths}</svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${DRAW_W} ${DRAW_H}" width="${DRAW_W}" height="${DRAW_H}"><rect width="${DRAW_W}" height="${DRAW_H}" fill="${SKETCH_GROUND}"/>${paths}</svg>`;
}

/** A drawing's file name, as it goes out: the day it was made. */
export function drawingName(at: number, kind: 'svg' | 'png'): string {
  const d = new Date(at);
  const two = (n: number) => String(n).padStart(2, '0');
  return `drawing-${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.${kind}`;
}
