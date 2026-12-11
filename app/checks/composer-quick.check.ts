// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// "+" that moves (#150, lib/composer-quick.ts, components/composer.tsx): on an empty field the field
// slides away and the panel's quickest tiles rise in its place; what is typed stays in view; with
// the motion effects off it is all at once.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { QUICK_COUNT, QUICK_ROW, quickTiles } from '../lib/composer-quick';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const tile = (key: string, icon: string) => ({ key, icon });

const keys = (places: ReturnType<typeof quickTiles<{ key: string; icon: string }>>) => ({
  top: places.top.map((t) => t.key),
  bottom: places.bottom.map((t) => t.key),
  overClose: places.overClose?.key ?? null,
  overMic: places.overMic?.key ?? null,
});

test('a video, the camera, a photo above; the place, a sticker, a reminder below; Send later over ✕, disappearing over the microphone', () => {
  // Erevos's chat: no video; its hidden and once photos look like a photo.
  const erevos = [
    tile('photo', 'photo'), tile('camera', 'camera'), tile('hidden-photo', 'photo'), tile('once-photo', 'photo'), tile('file', 'file'),
    tile('collection', 'collection'), tile('sticker', 'sticker'), tile('place', 'place'), tile('poll', 'poll'), tile('card', 'contact'), tile('reminder', 'later'),
  ];
  assert.deepEqual(keys(quickTiles(erevos)), { top: ['camera', 'photo', 'file'], bottom: ['place', 'sticker', 'reminder'], overClose: 'poll', overMic: 'collection' });
  // With its ways: Send later over ✕, a disappearing message over the microphone (his word 12-10), the reminder's clock kept.
  const ways = [tile('vanish', 'timer'), tile('talkie', 'talkie'), tile('later', 'later'), tile('safety', 'later')];
  assert.deepEqual(keys(quickTiles(erevos, ways)), { top: ['camera', 'photo', 'file'], bottom: ['place', 'sticker', 'reminder'], overClose: 'later', overMic: 'vanish' });
  // Another network's chat: a video, no Collection, no reminder.
  const xmpp = [tile('photo', 'photo'), tile('camera', 'camera'), tile('video', 'video'), tile('file', 'file'), tile('sticker', 'sticker'), tile('place', 'place'), tile('poll', 'poll'), tile('card', 'contact')];
  assert.deepEqual(keys(quickTiles(xmpp)), { top: ['video', 'camera', 'photo'], bottom: ['place', 'sticker', 'file'], overClose: 'poll', overMic: 'card' });
  // Few tiles: the rows fill first, the sides stay empty.
  assert.deepEqual(keys(quickTiles([tile('photo', 'photo'), tile('sticker', 'sticker'), tile('file', 'file')])), { top: ['photo', 'file'], bottom: ['sticker'], overClose: null, overMic: null });
  assert.deepEqual(keys(quickTiles([])), { top: [], bottom: [], overClose: null, overMic: null });
  assert.equal(QUICK_COUNT, 8);
  assert.equal(QUICK_ROW, 3);
});

test('the bar turns over like a card: its face changes only edge on, the field gives way only while empty, all at once without motion', () => {
  const bar = read('../components/composer.tsx');
  assert.match(bar, /const swapping = face && !value && quickKeys !== '';/);
  assert.match(bar, /if \(!moving \|\| quiet\) \{\n\s+flip\.setValue\(0\);\n\s+showFace\(panelOpen\);/);
  // The other face shows once the bar is edge on, then it comes back round.
  assert.match(bar, /away\.start\(\(\{ finished \}\) => \{\n\s+if \(!finished\) return;\n\s+showFace\(panelOpen\);/);
  assert.match(bar, /flip\.setValue\(-way\);/);
  // A card about the level line through its middle, fading edge on.
  assert.match(bar, /transform: \[\{ perspective: 900 \}, \{ rotateX: turn \}\], opacity: fade/);
  // Held, a button says what it is.
  assert.match(bar, /onLongPress=\{\(\) => \{\n\s+tap\(\);\n\s+setNamed\(tile\.key\);/);
  assert.match(bar, /<View pointerEvents=\{swapping \? 'none' : 'auto'\} style=\{\{ opacity: swapping \? 0 : 1 \}\}/);
  // Closed by the field taking the finger, it does not turn: the field is there at once.
  assert.match(bar, /const quiet = !panelOpen && closedByField\.current;/);
  assert.match(bar, /if \(!moving \|\| quiet\) \{/);
  assert.match(bar, /closedByField\.current = true;\n\s+onPanel\(false\);/);
  // A tap beside the buttons goes to the field, which closes the panel.
  assert.match(bar, /<Pressable\n\s+onPress=\{\(\) => input\.current\?\.focus\(\)\}\n\s+accessible=\{false\}/);
  assert.match(bar, /<QuickTiles\.Provider value=\{\{ tell: tellQuick, onBar, more, hide: hidePanel \}\}>\{panel\}<\/QuickTiles\.Provider>/);
  assert.match(bar, /quickBar\?\.tell\(tiles, ways\.map/);
  // Video tiles draw a video.
  for (const chat of ['xmpp-chat', 'nostr-chat', 'matrix-chat', 'sms']) assert.match(read(`../app/${chat}.tsx`), /key: 'video', title: t\('Video[^']*'\), icon: 'video'/, chat);
});

test('#150 v9: «+» shows the turned bar alone; «⋯» opens the rest under it, without what the bar has', () => {
  const src = readFileSync(new URL('../components/composer.tsx', import.meta.url), 'utf8');
  assert.match(src, /const onBar = swapping && !holding \?/);
  assert.match(src, /if \(!panelOpen\) setMore\(false\)/);
  assert.match(src, /setMore\(\(was\) => !was\)/);
  assert.match(src, /\{onBar && quickRest \? \(/);
  assert.match(src, /setQuickRest\(\[\.\.\.tiles, \.\.\.ways\]\.some\(\(tile\) => !keys\.includes\(tile\.key\)\)\)/);
  assert.match(src, /const onBar = page \? null : \(quickBar\?\.onBar \?\? null\)/);
  // Out of view from the press of «+», not only once turned (#164).
  assert.match(src, /const hidePanel = !value && !holding && !more && /);
  assert.match(src, /const hidden = !page && !!quickBar\?\.hide;/);
  assert.match(src, /hidden \? \{ display: 'none' as const \}/);
  assert.match(src, /tiles\.filter\(\(tile\) => !onBar\.includes\(tile\.key\)\)/);
});
