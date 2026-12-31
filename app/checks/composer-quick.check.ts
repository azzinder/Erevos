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

import { panelOrder, QUICK_COUNT, QUICK_ROW, quickTiles, quickOrder, tileColor, TILE_COLORS, TILE_COLUMNS } from '../lib/composer-quick';
import { contrast } from '../theme/colors';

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
  assert.match(bar, /away\.start\(\(\{ finished \}\) => \{\n\s+if \(!finished\) return;\n(\s+\/\/.*\n)*\s+glide\(\);\n\s+showFace\(panelOpen\);/);
  assert.match(bar, /flip\.setValue\(-way\);/);
  // A card about the level line through its middle, fading edge on.
  assert.match(bar, /transform: \[\{ perspective: 900 \}, \{ rotateX: turn \}\], opacity: fade/);
  // #169: coloured tiles with their names under them, four to a row, rising in one after another;
  // the field stays in view under them.
  assert.match(bar, /quickOrder\(quick\.current\)\.map\(quickTile\)/);
  assert.match(bar, /backgroundColor: ground,/);
  assert.match(bar, /<Rise index=\{index\} on=\{moving\}>/);
  assert.doesNotMatch(bar, /pointerEvents=\{swapping \? 'none'/);
  // Closed by the field taking the finger, it does not turn: the field is there at once.
  assert.match(bar, /const quiet = !panelOpen && closedByField\.current;/);
  assert.match(bar, /if \(!moving \|\| quiet\) \{/);
  assert.match(bar, /closedByField\.current = true;\n\s+onPanel\(false, true\);/);
  // A tap beside the buttons goes to the field, which closes the panel.
  assert.match(bar, /<Pressable onPress=\{\(\) => input\.current\?\.focus\(\)\} accessible=\{false\}/);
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
  assert.match(src, /\{quickRest \? \(/);
  assert.match(src, /setQuickRest\(\[\.\.\.tiles, \.\.\.ways\]\.some\(\(tile\) => !keys\.includes\(tile\.key\)\)\)/);
  assert.match(src, /const onBar = page \? null : \(quickBar\?\.onBar \?\? null\)/);
  // Out of view from the press of «+», not only once turned (#164).
  assert.match(src, /const hidePanel = !value && !holding && !more && /);
  assert.match(src, /const hidden = !page && !!quickBar\?\.hide;/);
  // Kept drawn out of view at no height, untouchable and unread (#252: it opens smoothly from there).
  assert.match(src, /pointerEvents=\{hidden \? 'none' : 'auto'\}/);
  assert.match(src, /aria-hidden=\{hidden\}/);
  // In a browser, closed, out of the Tab order too (FABLE! φ1).
  assert.match(src, /gone && Platform\.OS === 'web' \? \(\{ visibility: 'hidden' \} as object\) : null/);
  assert.match(src, /maxHeight: whole\.value > 0 \? open\.value \* whole\.value : 0/);
  assert.match(src, /tiles\.filter\(\(tile\) => !onBar\.includes\(tile\.key\)\)/);
});

test('#169: the tiles in their grid order, each in its own colour', () => {
  const one = (key: string) => ({ key, icon: key });
  assert.deepEqual(
    quickOrder({ top: [one('camera'), one('photo'), one('file')], bottom: [one('place'), one('sticker'), one('reminder')], overClose: one('later'), overMic: one('timer') }).map((tile) => tile.key),
    ['later', 'camera', 'photo', 'file', 'timer', 'place', 'sticker', 'reminder'],
  );
  assert.deepEqual(quickOrder({ top: [one('photo')], bottom: [], overClose: null, overMic: null }).map((tile) => tile.key), ['photo']);
  assert.equal(TILE_COLUMNS, 4);
  const colours = ['later', 'camera', 'photo', 'file', 'timer', 'place', 'sticker', 'reminder'].map((key) => tileColor(key, key, '#000000'));
  assert.equal(new Set(colours).size, colours.length);
  assert.equal(tileColor('odd', 'photo', '#000000'), tileColor('photo', 'photo', '#000000'));
  assert.equal(tileColor('odd', 'odd', '#123456'), '#123456');
  // A white sign on each reads (3:1 at least, FABLE! ν2).
  for (const [key, ground] of Object.entries(TILE_COLORS)) assert.ok(contrast('#ffffff', ground) >= 3, `${key} ${ground} ${contrast('#ffffff', ground).toFixed(2)}`);
  // Names on two lines, centred, all the same height.
  assert.match(read('../components/composer.tsx'), /numberOfLines=\{2\} style=\{\{ color: colors\.text, fontSize: 11\.5, lineHeight: 14, height: 28, textAlign: 'center'/);
});

test('the chat makes room for the tiles smoothly, not in one jump (#175)', async () => {
  const { GLIDE_MS, FLIP_BACK_MS } = await import('../lib/composer-quick');
  assert.equal(GLIDE_MS, FLIP_BACK_MS);
  const composer = read('../components/composer.tsx');
  assert.match(composer, /if \(moving && native\) LayoutAnimation\.configureNext\(\{ duration: GLIDE_MS, update: \{ type: LayoutAnimation\.Types\.easeInEaseOut \} \}\);/);
  // As the bar comes round.
  assert.match(composer, /glide\(\);\n\s+showFace\(panelOpen\);/);
});

test('#252: «More» opens the panel as smoothly as «Fewer» closes it, not in one jump', async () => {
  const { MORE_OPEN_MS, MORE_CLOSE_MS } = await import('../lib/composer-quick');
  assert.ok(MORE_OPEN_MS >= 300 && MORE_OPEN_MS <= 600);
  assert.ok(MORE_CLOSE_MS >= 200 && MORE_CLOSE_MS <= MORE_OPEN_MS);
  const composer = read('../components/composer.tsx');
  // The panel opens on the UI thread from no height to its own, and closes the same way, gone only once closed.
  assert.match(composer, /setRound\(\(was\) => was \+ 1\);\n(\s+\/\/.*\n)*\s+open\.value = withTiming\(1, \{ duration: MORE_OPEN_MS/);
  assert.doesNotMatch(composer, /open\.value = 0;\n\s+open\.value = withTiming/);
  assert.match(composer, /open\.value = withTiming\(0, \{ duration: MORE_CLOSE_MS[^\n]*\n\s+if \(finished\) scheduleOnRN\(setGone, true\);/);
  // Its height measured while out of view.
  assert.match(composer, /onLayout=\{\(event\) => \(whole\.value = event\.nativeEvent\.layout\.height\)\}/);
  // With the motion effects off it is simply there or gone.
  assert.match(composer, /if \(!moving\) \{\n\s+open\.value = hidden \? 0 : 1;\n\s+setGone\(hidden\);/);
  // Its tiles rise again each time it opens; no LayoutAnimation on «More», which jumped.
  assert.match(composer, /<View key=\{round\} style=\{\{ paddingHorizontal: space\.sm \}\}>/);
  assert.doesNotMatch(composer, /glide\(\);\n\s+setMore/);
});

test('the + panel shows its tiles in groups, each in its own colour (#249)', () => {
  const keys = ['photo', 'camera', 'hidden-photo', 'once-photo', 'once-voice', 'once-camera', 'file', 'collection', 'sticker', 'sketch', 'nudge', 'place', 'poll', 'card', 'reminder', 'paper', 'odd'];
  assert.deepEqual(
    panelOrder(keys.map((key) => ({ key }))).map((tile) => tile.key),
    ['photo', 'camera', 'hidden-photo', 'once-photo', 'once-camera', 'once-voice', 'file', 'collection', 'paper', 'sketch', 'sticker', 'place', 'poll', 'card', 'nudge', 'reminder', 'odd'],
  );
  // Every tile the chat's panel has gets a colour of its own, none the accent's.
  const panel = ['hidden-photo', 'once-photo', 'once-camera', 'once-voice', 'paper', 'nudge', 'card', 'file', 'collection', 'sketch', 'poll'];
  for (const key of panel) assert.ok(TILE_COLORS[key], key);
  assert.equal(new Set(panel.map((key) => TILE_COLORS[key])).size, panel.length);
  const composer = read('../components/composer.tsx');
  assert.match(composer, /const shownTiles = panelOrder\(/);
  assert.match(composer, /const ground = tileColor\(tile\.key, tile\.icon, colors\.primary\);\n\s+return \(\n\s+<View key=\{tile\.key\} style=\{\{ flex: 1 \}\}>/);
  assert.match(composer, /faceOf\(ground\)/);
});
