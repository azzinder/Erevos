// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A screen being recorded during a call (lib/screen-recording.ts): the phone that can tell says so
// to the other side, only to an Erevos that takes it, and both call screens show it.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, mock, test } from 'node:test';

import { Call, currentCall, RECORDING_AGAIN_MS, type Rtc } from '../lib/call';
import { KEEPS_EREVOS } from '../lib/edition-keeps';
import { decodeCall, type CallSignal } from '../lib/call-signal';
import { decodeGroupCall, type GroupCallSignal } from '../lib/group-call-signal';
import { closeGroupCall, endGroupCall, groupCallSignal, shownGroupCall, startGroupCall, type GroupCallPlace } from '../lib/group-calls';
import { LinkedCalls } from '../lib/linked-calls';
import { fakeRtc, FakeStream, FakeTrack } from './fake-rtc';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const settle = () => new Promise((resolve) => setTimeout(resolve, 30));
const ID = '0123456789abcdef';
const TURN = { urls: ['turn:relay.example.org:3478'], username: '1', credential: 'c' };

afterEach(() => {
  currentCall()?.hangUp();
  const shown = shownGroupCall();
  endGroupCall();
  if (shown) closeGroupCall(shown.call);
});

// A stand-in for WebRTC on a phone that tells whether its screen is being recorded: `record` says it.
function recordingRtc(can = true) {
  const made = fakeRtc();
  let told: ((recorded: boolean) => void) | null = null;
  let stopped = 0;
  const rtc: Rtc = {
    ...made.rtc,
    recording: can
      ? (each) => {
          told = each;
          each(false);
          return () => {
            stopped += 1;
            told = null;
          };
        }
      : () => null,
  };
  return { ...made, rtc, record: (on: boolean) => told?.(on), watching: () => told !== null, stopped: () => stopped };
}

function events() {
  const sent: CallSignal[] = [];
  let changes = 0;
  return { sent, changes: () => changes, events: { onChange: () => void (changes += 1), send: async (signal: CallSignal) => void sent.push(signal) } };
}

const connected = () => new FakeStream([new FakeTrack('audio')]);

test('its signals: `rec` in an offer or answer, and `recording` on or off', () => {
  assert.deepEqual(decodeCall({ id: ID, kind: 'recording', on: true }), { id: ID, kind: 'recording', on: true });
  assert.deepEqual(decodeCall({ id: ID, kind: 'recording', on: false }), { id: ID, kind: 'recording', on: false });
  assert.equal(decodeCall({ id: ID, kind: 'recording', on: 'yes' }), null);
  assert.equal(decodeCall({ id: ID, kind: 'recording' }), null);
  const offer = decodeCall({ id: ID, kind: 'offer', video: false, sdp: 'v=0', at: 5, reoffer: true, rec: true });
  assert.ok(offer?.kind === 'offer' && offer.rec === true);
  const answer = decodeCall({ id: ID, kind: 'answer', sdp: 'v=0', rec: 1 });
  assert.ok(answer?.kind === 'answer' && !('rec' in answer));
  // In a group, with `here`; one from before reads it as ever.
  assert.deepEqual(decodeGroupCall({ id: ID, kind: 'here', video: true, rec: true }), { id: ID, kind: 'here', video: true, rec: true });
  assert.deepEqual(decodeGroupCall({ id: ID, kind: 'here', video: false, rec: 'x' }), { id: ID, kind: 'here', video: false });
});

test('Erevos\'s own call says it takes it, and tells the other side as its screen is recorded, from the time it connects', async () => {
  const made = recordingRtc();
  const ours = events();
  const call = Call.start({ peer: 'contact:a', video: false, relay: TURN, rtc: made.rtc, events: ours.events, frames: true });
  await settle();
  const offer = ours.sent[0];
  assert.ok(offer?.kind === 'offer' && offer.rec === true);
  // Not watched before it connects.
  assert.equal(made.watching(), false);
  call.receive({ id: call.id, kind: 'answer', sdp: 'v=0\r\nanswer', reoffer: true, rec: true });
  await settle();
  made.connections[0].connect(connected());
  assert.equal(made.watching(), true);
  assert.equal(call.toldOfRecording, true);
  // Not recorded as it connects: nothing said.
  assert.equal(ours.sent.filter((s) => s.kind === 'recording').length, 0);
  made.record(true);
  assert.equal(call.weRecord, true);
  made.record(true);
  made.record(false);
  assert.deepEqual(
    ours.sent.filter((s) => s.kind === 'recording'),
    [
      { id: call.id, kind: 'recording', on: true },
      { id: call.id, kind: 'recording', on: false },
    ],
  );
  assert.equal(call.weRecord, false);
  // Said again now and then while it goes on, so a word lost on the way is not the last (FABLE! 2 σ1); not once it ended.
  mock.timers.enable({ apis: ['setInterval'] });
  try {
    made.record(true);
    const said = () => ours.sent.filter((s) => s.kind === 'recording' && s.on).length;
    const before = said();
    mock.timers.tick(RECORDING_AGAIN_MS);
    mock.timers.tick(RECORDING_AGAIN_MS);
    assert.equal(said(), before + 2);
    made.record(false);
    mock.timers.tick(RECORDING_AGAIN_MS * 3);
    assert.equal(said(), before + 2);
  } finally {
    mock.timers.reset();
  }
  // Theirs, as their phone says.
  call.receive({ id: call.id, kind: 'recording', on: true });
  assert.equal(call.theyRecord, true);
  call.receive({ id: '1111111111111111', kind: 'recording', on: false });
  assert.equal(call.theyRecord, true);
  call.hangUp();
  assert.equal(made.stopped(), 1);
  assert.equal(made.watching(), false);
});

test('an Erevos from before is told nothing, and our screen says so; nor a call not of Erevos\'s own', async () => {
  const made = recordingRtc();
  const them = events();
  // Their offer says no `rec`: ours answers saying it takes it, and tells them nothing.
  const ringing = Call.incoming({ id: ID, kind: 'offer', video: false, sdp: 'v=0\r\noffer', at: Date.now(), reoffer: true }, { peer: 'contact:b', relay: TURN, rtc: made.rtc, events: them.events, frames: true })!;
  await ringing.answer(false);
  const answer = them.sent.find((s) => s.kind === 'answer');
  assert.ok(answer?.kind === 'answer' && answer.rec === true);
  made.connections[0].connect(connected());
  made.record(true);
  assert.equal(ringing.weRecord, true);
  assert.equal(ringing.toldOfRecording, false);
  assert.equal(them.sent.filter((s) => s.kind === 'recording').length, 0);
  ringing.hangUp();

  // XMPP's or Matrix's call: no `rec`, nothing watched.
  const other = recordingRtc();
  const ours = events();
  const call = Call.start({ peer: 'xmpp:a@b', video: false, relay: TURN, rtc: other.rtc, events: ours.events, frames: false });
  await settle();
  assert.ok(ours.sent[0]?.kind === 'offer' && !('rec' in ours.sent[0]));
  call.receive({ id: call.id, kind: 'answer', sdp: 'v=0\r\nanswer', reoffer: true });
  await settle();
  other.connections[0].connect(connected());
  assert.equal(other.watching(), false);
  call.hangUp();

  // A phone that cannot tell: nothing watched, nothing said, and the call goes on as ever.
  const cannot = recordingRtc(false);
  const said = events();
  const plain = Call.start({ peer: 'contact:a', video: false, relay: TURN, rtc: cannot.rtc, events: said.events, frames: true });
  await settle();
  plain.receive({ id: plain.id, kind: 'answer', sdp: 'v=0\r\nanswer', reoffer: true, rec: true });
  await settle();
  cannot.connections[0].connect(connected());
  assert.equal(plain.state, 'connected');
  assert.equal(plain.weRecord, false);
});

test('a computer\'s call through the phone: its recording word goes on to the contact as its other signals', () => {
  const calls = new LinkedCalls();
  const c = 'aa'.repeat(32);
  calls.device('d1', c, { id: ID, kind: 'offer', video: false, sdp: 'v=0', at: Date.now(), rec: true }, false);
  assert.deepEqual(calls.device('d1', c, { id: ID, kind: 'recording', on: true }, false), [{ to: 'contact', c, signal: { id: ID, kind: 'recording', on: true } }]);
  assert.deepEqual(calls.device('d2', c, { id: ID, kind: 'recording', on: true }, false), []);
});

const GROUP = 'ab'.repeat(16);
const ME = '11'.repeat(32);
const BOB = '22'.repeat(32);

function groupPlace(frames = true) {
  const sent: GroupCallSignal[] = [];
  const calls: GroupCallPlace = { send: async (_group, signal) => void sent.push(signal), callRelay: async () => null, me: async () => ME, line: () => undefined, frames };
  return { calls, sent };
}

test('in a group: said at once with `here`, and with each `here` while it goes on; the members\' shown by who', async () => {
  const { calls, sent } = groupPlace();
  const made = recordingRtc();
  const call = await startGroupCall(calls, GROUP, false, null, made.rtc);
  assert.equal(made.watching(), true);
  made.record(true);
  assert.deepEqual(sent.at(-1), { id: call.id, kind: 'here', video: false, rec: true });
  assert.equal(call.weRecord, true);
  made.record(false);
  assert.deepEqual(sent.at(-1), { id: call.id, kind: 'here', video: false });
  // Bob's, once he is in the call.
  await groupCallSignal(calls, GROUP, BOB, { id: call.id, kind: 'join' }, made.rtc);
  await settle();
  await groupCallSignal(calls, GROUP, BOB, { id: call.id, kind: 'here', video: false, rec: true }, made.rtc);
  assert.deepEqual(call.recorders(), [BOB]);
  await groupCallSignal(calls, GROUP, BOB, { id: call.id, kind: 'here', video: false }, made.rtc);
  assert.deepEqual(call.recorders(), []);
  await groupCallSignal(calls, GROUP, BOB, { id: call.id, kind: 'here', video: false, rec: true }, made.rtc);
  await groupCallSignal(calls, GROUP, BOB, { id: call.id, kind: 'leave' }, made.rtc);
  assert.deepEqual(call.recorders(), []);
  call.hangUp();
  assert.equal(made.stopped(), 1);

  // A group of another way (XMPP's): not watched.
  const other = groupPlace(false);
  const plain = recordingRtc();
  const again = await startGroupCall(other.calls, GROUP, false, null, plain.rtc);
  assert.equal(plain.watching(), false);
  again.hangUp();
});

test('Android 15\'s own word, asked of no one, and both call screens show it', () => {
  // Of the other person's app: «Erevos» in Erevos+ and Lite too (FABLE! 2 φ1).
  assert.ok(KEEPS_EREVOS.has('Your screen is being recorded. Their Erevos is too old to be told.'));
  assert.ok(KEEPS_EREVOS.has('Your screen is being recorded: the others are told, where their Erevos is new enough.'));
  const kotlin = read('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/ScreenRecording.kt');
  assert.match(kotlin, /addScreenRecordingCallback\(activity\.mainExecutor, each\)/);
  assert.match(kotlin, /removeScreenRecordingCallback\(each\)/);
  assert.match(kotlin, /SDK_INT >= Build\.VERSION_CODES\.VANILLA_ICE_CREAM/);
  assert.match(read('modules/erevos-device/android/src/main/AndroidManifest.xml'), /android\.permission\.DETECT_SCREEN_RECORDING/);
  assert.match(read('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/ErevosDeviceModule.kt'), /"onScreenRecording"/);
  assert.match(read('lib/webrtc.ts'), /recording: watchScreenRecording/);
  assert.doesNotMatch(read('lib/webrtc.web.ts'), /recording/);
  assert.match(read('components/call-screen.tsx'), /<RecordingNotice said=\{recordingSays\(call\)\} \/>/);
  assert.match(read('components/group-call-screen.tsx'), /<RecordingNotice said=\{groupRecordingSays\(call, name\)\} \/>/);
});
