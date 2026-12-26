// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Our own small picture in a video call goes where a finger takes it (#279, lib/own-picture.ts), and
// is never lost past an edge or under the buttons.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { CORNER, keptSpot, OWN_PICTURE, type Room } from '../lib/own-picture';

const phone: Room = { width: 412, height: 915, top: 40, bottom: 330 };
const { width, height, edge } = OWN_PICTURE;

test('the picture stays where it is let go, anywhere above the buttons', () => {
  assert.deepEqual(keptSpot(CORNER, phone), CORNER);
  for (const spot of [{ x: -100, y: 0 }, { x: -33, y: 217 }, { x: -270, y: 300 }]) assert.deepEqual(keptSpot(spot, phone), spot);
});

test('dragged past any edge, it stops whole on the screen', () => {
  const far = keptSpot({ x: -5000, y: 5000 }, phone);
  // Its left edge, and its bottom one above the buttons.
  assert.equal(phone.width - edge - width + far.x, edge);
  assert.equal(phone.top + edge + far.y + height, phone.height - phone.bottom - edge);
  assert.deepEqual(keptSpot({ x: 5000, y: -5000 }, phone), CORNER);
  // Done twice, the same.
  assert.deepEqual(keptSpot(far, phone), far);
});

test('the phone turned, or more buttons: whole on the screen, and back where it was after', () => {
  const left = { x: -270, y: 340 };
  const turned: Room = { width: 915, height: 412, top: 24, bottom: 330 };
  const shown = keptSpot(left, turned);
  assert.ok(turned.top + edge + shown.y + height <= turned.height - edge);
  assert.deepEqual(keptSpot(left, phone), left);
  assert.ok(keptSpot(left, { ...phone, bottom: 420 }).y < left.y);
  // No room above the buttons: it still moves up and down, over the whole screen.
  assert.ok(keptSpot({ x: 0, y: 5000 }, turned).y > 0);
});

test('a screen not measured yet, or smaller than the picture, keeps it in the corner', () => {
  assert.deepEqual(keptSpot({ x: -50, y: 50 }, { width: 0, height: 0, top: 40, bottom: 330 }), CORNER);
  assert.deepEqual(keptSpot({ x: -50, y: 50 }, { width: 100, height: 100, top: 0, bottom: 0 }), CORNER);
});

test('the call screen draws our small picture in what moves, and keeps its place for the call', () => {
  const screen = readFileSync(new URL('../components/call-screen.tsx', import.meta.url), 'utf8');
  assert.match(screen, /const ownSpot = useRef\(CORNER\)/);
  assert.match(screen, /<OwnPicture spot=\{ownSpot\}[^>]*>\s*<CallVideo key=\{`ours-[^`]*-corner`\}/);
});
