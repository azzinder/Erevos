// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Their messages stand off the wallpaper (#176) and the bar's coloured frame is thinner (#177).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { theirsGround, theirsTile, THEIRS_GROUND_ALPHA } from '../theme/bubbles';
import { contrast } from '../theme/colors';
import { BAR_EDGE } from '../lib/bottom-bar';

test('their bubbles are nearly solid over a see-through surface, their own colour kept (#176)', () => {
  assert.equal(THEIRS_GROUND_ALPHA, 0.92);
  assert.equal(theirsGround('rgba(255, 255, 255, 0.4)'), 'rgba(255, 255, 255, 0.92)');
  assert.equal(theirsGround('rgba(30, 32, 42, 0.5)'), 'rgba(30, 32, 42, 0.92)');
  // A solid surface stays as it is.
  assert.equal(theirsGround('#F2F2F2'), '#F2F2F2');
  assert.equal(theirsGround('rgba(10, 10, 10, 0.95)'), 'rgba(10, 10, 10, 0.95)');
  const bubbles = readFileSync(new URL('../theme/bubbles.ts', import.meta.url), 'utf8');
  assert.match(bubbles, /backgroundColor: theirsGround\(colors\.surfaceAlt\), borderRadius: corner, \.\.\.theirsEdge\(colors\)/);
});

test('their bubbles are tiles like ours, in a solid colour of their own that the words read on (#176)', () => {
  const looks: [string, string][] = [
    ['#ECE8F4', '#7C5CFF'],
    ['#1A1A1A', '#7C5CFF'],
    ['#FFFFFF', '#00A884'],
    ['#111111', '#E0457B'],
    ['#F5F5F5', '#FFB300'],
  ];
  for (const [text, primary] of looks) {
    const tile = theirsTile({ text, primary, surfaceAlt: 'rgba(0, 0, 0, 0.3)' });
    assert.ok(tile && /^#[0-9A-F]{6}$/.test(tile), `${text} ${primary}`);
    assert.ok(contrast(text, tile) >= 4.5, `${text} on ${tile}`);
    assert.notEqual(tile, primary);
  }
  // A colour we cannot step leaves the glass ground.
  assert.equal(theirsTile({ text: 'rgba(0, 0, 0, 0.9)', primary: '#7C5CFF', surfaceAlt: '#000000' }), null);
  const bubbles = readFileSync(new URL('../theme/bubbles.ts', import.meta.url), 'utf8');
  assert.match(bubbles, /backgroundColor: tile, borderRadius: corner, \.\.\.theirsGloss\(tile, colors\.text, colors\)/);
});

test('the bar at the foot has a thin coloured frame (#177)', () => {
  assert.ok(BAR_EDGE < 1.5 && BAR_EDGE > 0);
  const bar = readFileSync(new URL('../components/bottom-bar.tsx', import.meta.url), 'utf8');
  assert.match(bar, /padding: BAR_EDGE,\n\s+borderRadius: radius\.lg \+ 6\.5 \+ BAR_EDGE,/);
});
