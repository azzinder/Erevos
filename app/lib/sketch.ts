// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A sketch drawn with a finger (#189, Wire 6), sent as a picture: the strokes kept as points on a
// square of SKETCH_SIDE units, so the drawing is the same whatever the screen, written as an SVG on
// a white ground and drawn into a PNG on the phone itself (lib/sticker-image.ts svgImage). Nothing
// leaves the phone but the picture, which goes as any photo goes, encrypted.

/** How many units across the sketch's square is, whatever it shows at. */
export const SKETCH_SIDE = 1000;

/** How many pixels across the picture sent is. */
export const SKETCH_PICTURE = 1024;

/** The sketch's ground: white, so it reads the same in a light or a dark chat. */
export const SKETCH_GROUND = '#FFFFFF';

/** The inks to draw with: black first, then a few clear colours, each one at least 3:1 on the white ground. */
export const SKETCH_INKS: readonly string[] = ['#111827', '#DC2626', '#2563EB', '#15803D', '#C2410C', '#7C3AED'];

/** The pen's widths, in units of the square: fine, middle, broad. */
export const SKETCH_WIDTHS: readonly number[] = [6, 14, 30];

/** How far, in units, a finger must move before another point is kept: less is the same point again. */
export const SKETCH_STEP = 3;

/** At most so many points in a sketch, so its SVG stays small and quick to draw. */
export const SKETCH_MOST_POINTS = 20_000;

/** One stroke: its ink, its width and its points, as x, y, x, y… on the square. */
export type Stroke = { ink: string; width: number; points: number[] };

/** How many points the strokes hold. */
export function pointCount(strokes: readonly Stroke[]): number {
  return strokes.reduce((n, stroke) => n + stroke.points.length / 2, 0);
}

/** A place on the screen's square of `shown` points as one on the sketch's square, held inside it. */
export function onSquare(x: number, y: number, shown: number): [number, number] {
  const k = shown > 0 ? SKETCH_SIDE / shown : 0;
  const keep = (v: number) => Math.round(Math.min(SKETCH_SIDE, Math.max(0, v * k)) * 10) / 10;
  return [keep(x), keep(y)];
}

/**
 * The stroke with the point (x, y) added, or the same stroke when the point is too near the last one
 * or the sketch already holds SKETCH_MOST_POINTS (`held`, the points of the strokes before it).
 */
export function withPoint(stroke: Stroke, x: number, y: number, held = 0): Stroke {
  const n = stroke.points.length;
  if (held + n / 2 >= SKETCH_MOST_POINTS) return stroke;
  if (n >= 2 && Math.hypot(x - stroke.points[n - 2], y - stroke.points[n - 1]) < SKETCH_STEP) return stroke;
  return { ...stroke, points: [...stroke.points, x, y] };
}

/** A stroke's path: a line through its points; a single point, a dot as wide as the pen. */
export function strokePath(points: readonly number[]): string {
  if (points.length < 2) return '';
  const at = (i: number) => `${points[i]} ${points[i + 1]}`;
  if (points.length === 2) return `M${at(0)}L${points[0] + 0.1} ${points[1]}`;
  let path = `M${at(0)}`;
  for (let i = 2; i < points.length; i += 2) path += `L${at(i)}`;
  return path;
}

/** Whether `ink` is one of the sketch's inks, so nothing else is written into the SVG. */
function knownInk(ink: string): string {
  return SKETCH_INKS.includes(ink) ? ink : SKETCH_INKS[0];
}

/** Whether `width` is one of the pen's widths. */
function knownWidth(width: number): number {
  return SKETCH_WIDTHS.includes(width) ? width : SKETCH_WIDTHS[0];
}

/** The sketch as an SVG on its white ground, ready to be drawn into a picture. */
export function sketchSvg(strokes: readonly Stroke[]): string {
  const paths = strokes
    .filter((stroke) => stroke.points.length >= 2)
    .map((stroke) => `<path d="${strokePath(stroke.points)}" stroke="${knownInk(stroke.ink)}" stroke-width="${knownWidth(stroke.width)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SKETCH_SIDE} ${SKETCH_SIDE}"><rect width="${SKETCH_SIDE}" height="${SKETCH_SIDE}" fill="${SKETCH_GROUND}"/>${paths}</svg>`;
}

/** The picture's name when it is sent: the day and time it was drawn. */
export function sketchName(at: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `sketch-${at.getFullYear()}${two(at.getMonth() + 1)}${two(at.getDate())}-${two(at.getHours())}${two(at.getMinutes())}${two(at.getSeconds())}.png`;
}
