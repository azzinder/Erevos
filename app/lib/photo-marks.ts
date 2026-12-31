// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What is done to a photo before it goes (components/photo-edit.tsx): cut to a part of it, drawn
// on, and covered where a face or a name shows. Kept as numbers from 0 to 1 of the upright photo,
// so they are the same on the screen and on the photo itself, which is drawn anew once
// (lib/photo-edit.ts). A cover is one solid colour, never a blur: a blur can be undone in part.

export type Box = { x: number; y: number; w: number; h: number };
export type Line = { ink: string; width: number; points: number[] };
export type Marks = { cut: Box; covers: Box[]; lines: Line[] };

export const WHOLE_PHOTO: Box = { x: 0, y: 0, w: 1, h: 1 };
export const NO_MARKS: Marks = { cut: WHOLE_PHOTO, covers: [], lines: [] };

/** The colour of a cover. */
export const COVER_INK = '#000000';
/** The least side of what is cut out, and of a cover. */
export const LEAST_CUT = 0.08;
export const LEAST_COVER = 0.02;
/** The widths a line can have, of the photo's longer side. */
export const LINE_WIDTHS: readonly number[] = [0.006, 0.014, 0.03];
/** The most points the lines of a photo hold, together, and the most covers. */
export const MOST_POINTS = 20_000;
export const MOST_COVERS = 60;
const STEP = 0.003;

const inside = (v: number) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));

export const changed = (marks: Marks): boolean => marks.covers.length > 0 || marks.lines.length > 0 || isCut(marks);
export const isCut = ({ cut }: Marks): boolean => cut.x > 0 || cut.y > 0 || cut.w < 1 || cut.h < 1;

/** The box between two corners, held inside the photo, no smaller than `least`. */
export function boxOf(x1: number, y1: number, x2: number, y2: number, least: number): Box {
  const [left, right] = [inside(Math.min(x1, x2)), inside(Math.max(x1, x2))];
  const [top, foot] = [inside(Math.min(y1, y2)), inside(Math.max(y1, y2))];
  const w = Math.max(least, right - left);
  const h = Math.max(least, foot - top);
  return { x: Math.min(left, 1 - w), y: Math.min(top, 1 - h), w, h };
}

/** Which part of the cut's frame a finger took: a corner, or the frame itself, to move. */
export type Grip = 'tl' | 'tr' | 'bl' | 'br' | 'move';

/** The grip nearest to (x, y), a corner within `reach`, or the whole frame; null outside it. */
export function gripAt(cut: Box, x: number, y: number, reach: { x: number; y: number }): Grip | null {
  const corners: [Grip, number, number][] = [
    ['tl', cut.x, cut.y],
    ['tr', cut.x + cut.w, cut.y],
    ['bl', cut.x, cut.y + cut.h],
    ['br', cut.x + cut.w, cut.y + cut.h],
  ];
  let best: Grip | null = null;
  let near = Infinity;
  for (const [grip, cx, cy] of corners) {
    const far = Math.hypot((x - cx) / reach.x, (y - cy) / reach.y);
    if (far <= 1 && far < near) [best, near] = [grip, far];
  }
  if (best) return best;
  return x >= cut.x && x <= cut.x + cut.w && y >= cut.y && y <= cut.y + cut.h ? 'move' : null;
}

/** The frame with `grip` moved by (dx, dy) from where it was. */
export function moveGrip(cut: Box, grip: Grip, dx: number, dy: number): Box {
  if (grip === 'move') return { ...cut, x: Math.min(1 - cut.w, Math.max(0, cut.x + dx)), y: Math.min(1 - cut.h, Math.max(0, cut.y + dy)) };
  const right = cut.x + cut.w;
  const foot = cut.y + cut.h;
  // The corner across stays where it is, so the frame stops at its least size instead of turning over.
  const x1 = grip[1] === 'l' ? Math.min(right - LEAST_CUT, inside(cut.x + dx)) : cut.x;
  const x2 = grip[1] === 'r' ? Math.max(cut.x + LEAST_CUT, inside(right + dx)) : right;
  const y1 = grip[0] === 't' ? Math.min(foot - LEAST_CUT, inside(cut.y + dy)) : cut.y;
  const y2 = grip[0] === 'b' ? Math.max(cut.y + LEAST_CUT, inside(foot + dy)) : foot;
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

/** The line with a point more, or itself when the point is too near the last, or the photo holds enough (`held`). */
export function linePoint(line: Line, x: number, y: number, held = 0): Line {
  const n = line.points.length;
  if (held + n / 2 >= MOST_POINTS) return line;
  if (n >= 2 && Math.hypot(x - line.points[n - 2], y - line.points[n - 1]) < STEP) return line;
  return { ...line, points: [...line.points, inside(x), inside(y)] };
}

export const pointsOf = (lines: readonly Line[]): number => lines.reduce((n, line) => n + line.points.length / 2, 0);

/** A face as a phone finds it, as its cover: from over the hair to under the chin, a little wider. */
export function coverOfFace(face: { x: number; y: number; eyes: number }, w: number, h: number): Box {
  // The eyes are about two fifths of a face's width apart.
  const wide = (face.eyes * 2.9) / w;
  const tall = (face.eyes * 3.9) / h;
  return boxOf(face.x / w - wide / 2, face.y / h - tall * 0.45, face.x / w + wide / 2, face.y / h + tall * 0.55, LEAST_COVER);
}

/** What of a box shows in the cut, as pixels of a photo `w` by `h`, whole ones: a cover reaches out to them, never short. */
export function pixelsOf(box: Box, w: number, h: number): { x: number; y: number; w: number; h: number } {
  const x = Math.floor(box.x * w);
  const y = Math.floor(box.y * h);
  return { x, y, w: Math.max(1, Math.min(w, Math.ceil((box.x + box.w) * w)) - x), h: Math.max(1, Math.min(h, Math.ceil((box.y + box.h) * h)) - y) };
}
