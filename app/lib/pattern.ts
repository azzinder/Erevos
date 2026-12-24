// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The pattern drawn on the lock screen (components/pattern-pad.tsx): which dots a finger's way
// takes, and which patterns are too easy to set. As Android's own: each dot once, and a dot that
// lies exactly between two taken one after the other is taken with them.
// Self-contained on purpose, so it can run under plain Node for checks.

/** The dots of a side of the field. */
export const PATTERN_SIDE = 4;
/** The fewest dots of a pattern: a shorter one is not even tried, nor counted as wrong. */
export const PATTERN_LEAST = 8;
/** The fewest times a pattern changes direction. */
export const PATTERN_TURNS = 5;
/** How near a dot's middle a finger takes it, in cells: the space between leaves room for diagonals. */
export const PATTERN_REACH = 0.34;
/** How far apart, in cells, the points looked at between two places the finger was told at. */
const STEP = 0.08;

const COUNT = PATTERN_SIDE * PATTERN_SIDE;
const col = (dot: number) => dot % PATTERN_SIDE;
const row = (dot: number) => Math.floor(dot / PATTERN_SIDE);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** `path` with `dot` taken after it, and with any dot exactly between it and the last one first. */
export function withDot(path: readonly number[], dot: number): readonly number[] {
  if (!Number.isInteger(dot) || dot < 0 || dot >= COUNT || path.includes(dot)) return path;
  const next = [...path];
  const last = path[path.length - 1];
  if (last !== undefined) {
    const across = col(dot) - col(last);
    const down = row(dot) - row(last);
    const steps = gcd(Math.abs(across), Math.abs(down));
    for (let i = 1; i < steps; i++) {
      const between = (row(last) + (down / steps) * i) * PATTERN_SIDE + col(last) + (across / steps) * i;
      if (!next.includes(between)) next.push(between);
    }
  }
  next.push(dot);
  return next;
}

/** A place on the field, in cells: 0 to PATTERN_SIDE each way. */
export type Spot = { x: number; y: number };

/** The dot a finger at `spot` takes, or -1. */
export function dotAt({ x, y }: Spot): number {
  const c = Math.floor(x);
  const r = Math.floor(y);
  if (!(c >= 0 && c < PATTERN_SIDE && r >= 0 && r < PATTERN_SIDE)) return -1;
  return Math.hypot(x - c - 0.5, y - r - 0.5) <= PATTERN_REACH ? r * PATTERN_SIDE + c : -1;
}

/**
 * `path` after the finger went from `from` to `to`. A fast finger is told of at few places, far
 * apart, so the straight way between them is walked too, and no dot under it is missed.
 */
export function drawnTo(path: readonly number[], from: Spot, to: Spot): readonly number[] {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  if (!Number.isFinite(far)) return path;
  const steps = Math.min(1000, Math.max(1, Math.ceil(far / STEP)));
  let next = path;
  for (let i = 1; i <= steps; i++) {
    const dot = dotAt({ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps });
    if (dot >= 0) next = withDot(next, dot);
  }
  return next;
}

/** Whether a pattern is too easy to guess to be set: no diagonal, or few changes of direction, as letters and frames have. */
export function easyPattern(path: readonly number[]): boolean {
  let turns = 0;
  let straight = true;
  let last: number | null = null;
  for (let i = 1; i < path.length; i++) {
    const across = col(path[i]) - col(path[i - 1]);
    const down = row(path[i]) - row(path[i - 1]);
    const way = Math.round(Math.atan2(down, across) * 1000);
    if (across !== 0 && down !== 0) straight = false;
    if (last !== null && way !== last) turns++;
    last = way;
  }
  return straight || turns < PATTERN_TURNS;
}

/** Whether `path` is one the field gives: at least PATTERN_LEAST dots, each one of its own. */
export function isPattern(path: readonly number[]): boolean {
  return path.length >= PATTERN_LEAST && new Set(path).size === path.length && path.every((dot) => Number.isInteger(dot) && dot >= 0 && dot < COUNT);
}

/** The pattern as the text its slot is made from (lock/hidden-way.ts). */
export const patternText = (path: readonly number[]): string => path.map((dot) => dot.toString(16)).join('');
