// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Voice messages one after the other (lib/voice-now.ts), the recording left behind in its chat
// (lib/voice-kept.ts), and the small touches of a chat: long words folded, photos whole, the double
// tap's reaction, the computer's keys. With what breaks them: a sound that is gone or cannot be
// played, one stopped while it was being read, the space locked in between, a tap twice.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { player } from './voice-memory';
import { DESK_KEYS, deskKey, stepIn } from '../lib/desk-keys';
import { FOLD_LINES_OVER, FOLD_OVER, foldsWords } from '../lib/long-words';
import { samePane } from '../lib/pane-paths';
import { PHOTO_TALL, PHOTO_WIDE, photoBox } from '../lib/photo-box';
import { endsDouble, loadQuickReaction, quickReaction, readQuick, saveQuickReaction } from '../lib/quick-reaction';
import { forgetHeard, heardTurn, keepHeard, takeHeard } from '../lib/voice-kept';
import { pauseVoice, playRun, seekVoice, speedVoice, stopVoice, voiceNow, voiceRun, type VoiceOne } from '../lib/voice-now';

const CHAT = { chat: 'contact:a', name: 'Anna', hidden: false };
const one = (n: number, load: VoiceOne['load'] = async () => new Uint8Array([n])): VoiceOne => ({ tag: `t${n}`, ms: n * 1000, load });
// What the last sound's end started has had its turn.
const sound = () => player.now;
const settled = () => new Promise((resolve) => setImmediate(resolve));

beforeEach(() => {
  player.refuse = false;
  stopVoice();
});

test('voice messages of a run play one after the other, then nothing plays', async () => {
  assert.equal(await playRun(CHAT, [one(1), one(2)], 500), true);
  assert.equal(voiceNow()?.tag, 't1');
  assert.equal(player.now?.from, 500);
  player.now?.onTime?.(1400);
  assert.equal(voiceNow()?.played, 1000);
  player.now?.end(false, true);
  await settled();
  assert.equal(voiceNow()?.tag, 't2');
  assert.equal(player.now?.from, 0, 'the next one starts from its start');
  player.now?.end(false, true);
  await settled();
  assert.equal(voiceNow(), null);
  assert.equal(player.now, null);
});

test('stopped by hand, or failing, the next one does not follow', async () => {
  await playRun(CHAT, [one(1), one(2)]);
  stopVoice();
  await settled();
  assert.equal(player.now, null);
  await playRun(CHAT, [one(1), one(2)]);
  sound()?.end(true, false);
  await settled();
  assert.equal(voiceNow(), null);
  assert.equal(player.now, null);
});

test('one that is gone: said for the one tapped, silent for the ones after it', async () => {
  assert.equal(await playRun(CHAT, [one(1, async () => null), one(2)]), false);
  assert.equal(voiceNow(), null);
  await playRun(CHAT, [one(1), one(2, async () => null), one(3)]);
  player.now?.end(false, true);
  await settled();
  assert.equal(voiceNow(), null);
});

test('a sound that cannot be read or played leaves nothing playing', async () => {
  await assert.rejects(playRun(CHAT, [one(1, () => Promise.reject(new Error('locked')))]));
  assert.equal(voiceNow(), null);
  player.refuse = true;
  await playRun(CHAT, [one(1), one(2)]);
  await settled();
  assert.equal(voiceNow(), null);
});

test('stopped while its sound was being read (the space locked), it never starts', async () => {
  let give: (audio: Uint8Array) => void = () => undefined;
  const starting = playRun(CHAT, [one(1, () => new Promise((resolve) => (give = resolve)))]);
  stopVoice();
  give(new Uint8Array([1]));
  await starting;
  assert.equal(player.now, null);
  assert.equal(voiceNow(), null);
});

test('another tapped takes its place, and the first run does not come back', async () => {
  await playRun(CHAT, [one(1), one(2)]);
  await playRun({ ...CHAT, chat: 'contact:b' }, [one(3)]);
  await settled();
  assert.equal(voiceNow()?.chat, 'contact:b');
  assert.equal(voiceNow()?.tag, 't3');
});

test('pause, another point and the speed, which stays for the next one', async () => {
  await playRun(CHAT, [one(9), one(8)]);
  pauseVoice(true);
  assert.equal(player.now?.paused, true);
  assert.equal(voiceNow()?.paused, true);
  pauseVoice(false);
  seekVoice(4200);
  assert.equal(player.now?.from, 4200);
  speedVoice();
  const rate = voiceNow()!.rate;
  assert.notEqual(rate, 1);
  player.now?.end(false, true);
  await settled();
  assert.equal(player.now?.rate, rate);
  while (voiceNow()!.rate !== 1) speedVoice();
});

test('a run is the voice messages right after it, from the same person only', () => {
  const chat = ['a:v', 'a:v', 'a:text', 'a:v', 'b:v', 'a:v'];
  const run = (at: number) =>
    voiceRun(
      chat,
      at,
      (m) => m.endsWith(':v'),
      (a, b) => a[0] === b[0],
    ).length;
  assert.deepEqual([0, 1, 2, 3, 4, 5, -1, 9].map(run), [2, 1, 0, 1, 1, 1, 0, 0]);
});

test('a recording left behind waits in its own chat, once, and goes as the space locks', () => {
  const heard = { audio: new Uint8Array([1]), ms: 2000 };
  keepHeard('contact:a', heard, heardTurn());
  assert.equal(takeHeard('contact:b'), null);
  assert.equal(takeHeard('contact:a'), heard);
  assert.equal(takeHeard('contact:a'), null);
  // Locked while the recorder was still stopping: what comes after is not kept.
  const before = heardTurn();
  keepHeard('contact:b', heard, before);
  forgetHeard();
  keepHeard('contact:a', heard, before);
  assert.equal(takeHeard('contact:a'), null);
  assert.equal(takeHeard('contact:b'), null);
});

test('long words fold by letters or lines, short ones never', () => {
  assert.equal(foldsWords(''), false);
  assert.equal(foldsWords('a'.repeat(FOLD_OVER)), false);
  assert.equal(foldsWords('a'.repeat(FOLD_OVER + 1)), true);
  assert.equal(foldsWords('a\n'.repeat(FOLD_LINES_OVER - 1)), false);
  assert.equal(foldsWords('a\n'.repeat(FOLD_LINES_OVER)), true);
});

test('a photo stands whole, however tall, and one that says no size still has room', () => {
  const screenshot = photoBox(1080, 2400);
  assert.equal(screenshot.height, PHOTO_TALL);
  assert.ok(Math.abs(screenshot.width / screenshot.height - 1080 / 2400) < 0.01 && screenshot.fills);
  assert.deepEqual(photoBox(4000, 3000), { width: PHOTO_WIDE, height: 180, fills: true });
  assert.equal(photoBox(100, 10000).fills, false);
  assert.equal(photoBox(10000, 100).fills, false);
  for (const box of [photoBox(), photoBox(0, 5), photoBox(-1, 5)]) assert.ok(box.width > 0 && box.height > 0);
});

test("the double tap's reaction is kept, can be none, and anything else kept is the first", async () => {
  assert.equal(readQuick(null), '❤️');
  assert.equal(readQuick('<b>'), '❤️');
  await saveQuickReaction('');
  assert.equal(quickReaction(), '');
  assert.equal(await loadQuickReaction(), '');
  await saveQuickReaction('👍');
  assert.equal(await loadQuickReaction(), '👍');
  assert.equal(endsDouble(0, 5), false);
  assert.equal(endsDouble(1000, 1300), true);
  assert.equal(endsDouble(1000, 1301), false);
  assert.equal(endsDouble(1000, 900), false, 'the clock went back');
});

test('the keys: with Ctrl or ⌘, on a Greek keyboard too, and never what is only typed', () => {
  assert.equal(deskKey({ key: 'k', ctrlKey: true }), 'search');
  assert.equal(deskKey({ key: 'κ', metaKey: true }), 'search');
  assert.equal(deskKey({ key: 'k' }), null);
  assert.equal(deskKey({ key: 'k', ctrlKey: true, isComposing: true }), null);
  assert.equal(deskKey({ key: 'Tab', ctrlKey: true }), 'next');
  assert.equal(deskKey({ key: 'Tab', ctrlKey: true, shiftKey: true }), 'before');
  assert.equal(deskKey({ key: 'Tab' }), null);
  assert.equal(deskKey({ key: 'ArrowDown', altKey: true }), 'next');
  assert.equal(deskKey({ key: 'ArrowUp', altKey: true, ctrlKey: true }), null);
  assert.equal(deskKey({ key: '/', ctrlKey: true }), 'keys');
  assert.equal(new Set(DESK_KEYS.map((k) => k.keys)).size, DESK_KEYS.length);
});

test('the next chat goes round, and starts at an end when none is open', () => {
  assert.equal(stepIn(3, 2, 1), 0);
  assert.equal(stepIn(3, 0, -1), 2);
  assert.equal(stepIn(3, -1, 1), 0);
  assert.equal(stepIn(3, -1, -1), 2);
  assert.equal(stepIn(0, -1, 1), -1);
  assert.equal(samePane({ path: '/sms', params: { t: '1' } }, { path: '/sms', params: { t: '1' } }), true);
  assert.equal(samePane({ path: '/sms', params: { t: '1' } }, { path: '/sms', params: { t: '2' } }), false);
  assert.equal(samePane(null, null), false);
});
