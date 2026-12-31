// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What the phone does with a call and before a video goes: a call told to Android for a headset, a
// watch or a car (lib/system-call.ts), the apps that read the screen (lib/screen-readers.ts), a
// video cut (lib/video-cut.ts), and a choice kept on the phone (lib/phone-flag.ts).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { phoneFlag } from '../lib/phone-flag';
import { isStrange, sayKnown, strangers, type Reader } from '../lib/screen-readers';
import { askAnswer, onAskAnswer, systemCallKeeper, takeAnswer, type Told } from '../lib/system-call';
import { cuts, guessSize, moveEnd, sidesFor } from '../lib/video-cut';

function phone(takes = true) {
  const did: string[] = [];
  return { did, calls: { begin: (outgoing: boolean, video: boolean) => (did.push(`begin ${outgoing ? 'ours' : 'theirs'}${video ? ' video' : ''}`), takes), active: () => void did.push('active'), end: () => void did.push('end') } };
}

test('a call that rings is told once, answered once and ended once, however often it changes', () => {
  const { did, calls } = phone();
  const keeper = systemCallKeeper(calls, () => true);
  const call: Told = { state: 'incoming', video: false };
  for (const state of ['incoming', 'incoming', 'connecting', 'connected', 'connected', 'ended', 'ended']) {
    call.state = state;
    keeper.follow(call, false);
  }
  keeper.follow(null, false);
  assert.deepEqual(did, ['begin theirs', 'active', 'end']);
});

test('ours, turned off, a hidden chat, and one the phone would not take', () => {
  const ours = phone();
  systemCallKeeper(ours.calls, () => true).follow({ state: 'calling', outgoing: true, video: true }, false);
  assert.deepEqual(ours.did, ['begin ours video']);
  const off = phone();
  systemCallKeeper(off.calls, () => false).follow({ state: 'incoming', video: false }, false);
  assert.deepEqual(off.did, []);
  const hidden = phone();
  systemCallKeeper(hidden.calls, () => true).follow({ state: 'incoming', video: false }, true);
  assert.deepEqual(hidden.did, []);
  // Refused: not asked again at each change, and nothing to end.
  const refused = phone(false);
  const keeper = systemCallKeeper(refused.calls, () => true);
  const call: Told = { state: 'incoming', video: false };
  keeper.follow(call, false);
  call.state = 'connected';
  keeper.follow(call, false);
  call.state = 'ended';
  keeper.follow(call, false);
  assert.deepEqual(refused.did, ['begin theirs']);
});

test('one call after another, and the space closing in the middle of one', () => {
  const { did, calls } = phone();
  const keeper = systemCallKeeper(calls, () => true);
  keeper.follow({ state: 'incoming', video: false }, false);
  keeper.follow({ state: 'calling', outgoing: true, video: false }, false);
  keeper.end();
  keeper.end();
  assert.deepEqual(did, ['begin theirs', 'end', 'begin ours', 'end']);
});

test('an answer from a headset is taken once, for its own call, and not late', () => {
  const call = {};
  let told = 0;
  const stop = onAskAnswer(() => told++);
  askAnswer(call, 1000);
  assert.equal(told, 1);
  assert.equal(takeAnswer({}, 1001), false);
  assert.equal(takeAnswer(call, 1001), true);
  assert.equal(takeAnswer(call, 1002), false);
  askAnswer(call, 1000);
  assert.equal(takeAnswer(call, 60_000), false);
  assert.equal(takeAnswer(null), false);
  stop();
});

test('Android is told no name, no number and keeps no list of the calls', () => {
  const kt = readFileSync('modules/erevos-call/android/src/main/java/expo/modules/erevoscall/SystemCall.kt', 'utf8');
  assert.ok(!/setExtras|EXTRA_LOG_SELF_MANAGED_CALLS,/.test(kt));
  assert.match(kt, /Uri\.fromParts\("erevos", "call", null\)/);
  assert.match(kt, /setCallerDisplayName\("Erevos"/);
  const manifest = readFileSync('modules/erevos-call/android/src/main/AndroidManifest.xml', 'utf8');
  assert.match(manifest, /SystemCallService"\n\s+android:exported="true"\n\s+android:permission="android.permission.BIND_TELECOM_CONNECTION_SERVICE"/);
});

test('an app that reads the screen is said once, and again once it was off', async () => {
  const one = (id: string, more: Partial<Reader> = {}): Reader => ({ id, name: id, reads: true, system: false, tool: false, ...more });
  assert.ok(isStrange(one('com.some.app')));
  // One that says it is a help may lie: it is said too.
  assert.ok(isStrange(one('com.some.app', { tool: true })));
  assert.ok(!isStrange(one('com.google.android.marvin.talkback')));
  assert.ok(!isStrange(one('com.maker.reader', { system: true })));
  assert.ok(!isStrange(one('com.some.app', { reads: false })));
  const now = [one('com.some.app'), one('app.erevos.help')];
  assert.deepEqual((await strangers(now)).map((r) => r.id), ['com.some.app']);
  await sayKnown(now);
  assert.deepEqual(await strangers(now), []);
  assert.deepEqual((await strangers([...now, one('com.other')])).map((r) => r.id), ['com.other']);
  await sayKnown([]);
  assert.equal((await strangers(now)).length, 1);
});

test('the two ends of a cut never meet, and never leave the video', () => {
  let cut = { from: 0, to: 60_000 };
  cut = moveEnd(cut, 'from', 59_900, 60_000);
  assert.deepEqual(cut, { from: 59_000, to: 60_000 });
  cut = moveEnd(cut, 'to', -5, 60_000);
  assert.deepEqual(cut, { from: 59_000, to: 60_000 });
  cut = moveEnd(cut, 'from', NaN, 60_000);
  assert.deepEqual(cut, { from: 59_000, to: 60_000 });
  assert.deepEqual(moveEnd({ from: 0, to: 400 }, 'from', 300, 400), { from: 0, to: 400 });
});

test('a video goes as it was filmed unless asked, and only smaller sizes are offered', () => {
  assert.equal(cuts({ from: 0, to: 5000, side: 0 }, 5000), false);
  assert.equal(cuts({ from: 0, to: 4000, side: 0 }, 5000), true);
  assert.deepEqual(sidesFor(3840, 2160), [1080, 720, 480]);
  assert.deepEqual(sidesFor(1080, 1920), [720, 480]);
  assert.deepEqual(sidesFor(320, 240), []);
  const look = { ms: 60_000, w: 3840, h: 2160, size: 300_000_000, shots: [] };
  assert.equal(guessSize(look, { from: 0, to: 30_000, side: 0 }), 150_000_000);
  assert.ok(guessSize(look, { from: 0, to: 60_000, side: 720 }) < 40_000_000);
  // Never said larger than it is.
  assert.equal(guessSize({ ...look, size: 1_000_000 }, { from: 0, to: 60_000, side: 1080 }), 1_000_000);
});

test('a choice of the phone is as first until kept, and a choice made while it is read stands', async () => {
  const flag = phoneFlag('erevos.check-flag', true);
  assert.equal(flag.on(), true);
  assert.equal(await flag.load(), true);
  let told = 0;
  const stop = flag.watch(() => told++);
  await flag.save(false);
  await flag.save(false);
  assert.equal(told, 1);
  stop();
  assert.equal(await phoneFlag('erevos.check-flag', true).load(), false);
  const late = phoneFlag('erevos.check-flag', true);
  const reading = late.load();
  await late.save(true);
  await reading;
  assert.equal(late.on(), true);
});
