// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A sketch with a finger, sent as a picture (#189, lib/sketch.ts, components/sketch-sheet.tsx).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { TILE_COLORS } from '../lib/composer-quick';
import { onSquare, pointCount, SKETCH_INKS, SKETCH_MOST_POINTS, SKETCH_SIDE, SKETCH_STEP, SKETCH_WIDTHS, sketchName, sketchSvg, strokePath, withPoint, type Stroke } from '../lib/sketch';

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

test('every ink reads on the white ground, 3:1 at least', () => {
  for (const ink of SKETCH_INKS) assert.ok(1.05 / (luminance(ink) + 0.05) >= 3, ink);
  assert.ok(TILE_COLORS.sketch);
});

test('a place on the screen lands on the square, held inside it', () => {
  assert.deepEqual(onSquare(150, 300, 300), [500, 1000]);
  assert.deepEqual(onSquare(-20, 900, 300), [0, SKETCH_SIDE]);
});

test('a point too near the last is not kept, nor any past the most', () => {
  let stroke: Stroke = { ink: SKETCH_INKS[0], width: SKETCH_WIDTHS[1], points: [] };
  stroke = withPoint(stroke, 10, 10);
  assert.equal(withPoint(stroke, 10 + SKETCH_STEP / 2, 10), stroke);
  stroke = withPoint(stroke, 40, 10);
  assert.equal(pointCount([stroke]), 2);
  assert.equal(withPoint(stroke, 90, 90, SKETCH_MOST_POINTS - 2), stroke);
});

test('a dot is drawn, a line goes through its points', () => {
  assert.equal(strokePath([5, 6]), 'M5 6L5.1 6');
  assert.equal(strokePath([1, 2, 3, 4, 5, 6]), 'M1 2L3 4L5 6');
  assert.equal(strokePath([]), '');
});

test('the SVG holds a white ground and only the known inks and widths', () => {
  const svg = sketchSvg([
    { ink: SKETCH_INKS[1], width: SKETCH_WIDTHS[2], points: [0, 0, 100, 100] },
    { ink: '"/><script>', width: 999, points: [1, 1, 2, 2] },
  ]);
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="#FFFFFF"\/>/);
  assert.doesNotMatch(svg, /script|999/);
  assert.equal((svg.match(/<path /g) ?? []).length, 2);
  assert.equal(sketchName(new Date(2026, 11, 12, 7, 5, 9)), 'sketch-20261212-070509.png');
});

test('Sketch is under + in a chat and in a group, and sends as a photo', () => {
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  const group = readFileSync(new URL('../components/group-media.tsx', import.meta.url), 'utf8');
  for (const file of [chat, group]) {
    assert.match(file, /key: 'sketch', title: t\('Sketch'\), icon: 'sketch'/);
    assert.match(file, /<SketchSheet /);
  }
  assert.match(chat, /sendAttachment\('photo', async \(\) => \(\{ name: sketchName\(new Date\(\)\), mime: 'image\/png'/);
  // A window of its own, not the scrolling sheet, which would take the strokes for a scroll.
  const sheet = readFileSync(new URL('../components/sketch-sheet.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(sheet, /<Sheet\b/);
});
