// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Calls whose frames are encrypted once more with a key agreed in the chat (#228, lib/call-frames.ts):
// the frame as it goes, the same bytes as the Android core's (crates/erevos-ffi/src/call_frames.rs,
// its known_frame test) and the browser's worker (public/call-frames-worker.js); the keys from the
// two halves; pictures as VP8 only; and calls, with a contact and in a group, that carry the halves,
// set the keys before any frame goes, and go as before with an Erevos from before.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import vm from 'node:vm';

import { Call, currentCall, type Connection, type Rtc } from '../lib/call';
import { FRAME_OVERHEAD, frameCryptoKey, frameKeys, headOf, isFrameHalf, newFrameHalf, openFrame, sealFrame, videoIsVp8, vp8Only, type FrameKeys } from '../lib/call-frames';
import { decodeCall, type CallSignal } from '../lib/call-signal';
import { toHex } from '../lib/crypto';
import { decodeGroupCall, type GroupCallSignal } from '../lib/group-call-signal';
import { closeGroupCall, endGroupCall, groupCallSignal, shownGroupCall, startGroupCall, type GroupCallPlace } from '../lib/group-calls';
import { fakeRtc, FakeStream, FakeTrack } from './fake-rtc';

const settle = () => new Promise((resolve) => setTimeout(resolve, 30));
const bytes = (hex: string) => Uint8Array.from(hex.match(/../g)!.map((h) => parseInt(h, 16)));

// The same in crates/erevos-ffi/src/call_frames.rs (known_frame).
const KEY = Uint8Array.from({ length: 32 }, (_, i) => i);
const NONCE = new Uint8Array(12).fill(9);
const VIDEO = bytes('1002009d012a8002e001aabbcc');
const KNOWN_VIDEO = '1002009d012a8002e00119a3c4d02e4c951117d96ff4b7c01c118aeb470909090909090909090909090a';
const AUDIO = bytes('78010203');
const KNOWN_AUDIO = '78b21a0b12adc74b188ad0bf8a85bec03f5384d209090909090909090909090901';

afterEach(() => {
  currentCall()?.hangUp();
  const shown = shownGroupCall();
  endGroupCall();
  if (shown) closeGroupCall(shown.call);
});

test('a frame sealed here is the same bytes as the Android core seals', async () => {
  const key = await frameCryptoKey(KEY);
  assert.equal(toHex(await sealFrame(key, true, VIDEO, NONCE)), KNOWN_VIDEO);
  assert.equal(toHex(await sealFrame(key, false, AUDIO, NONCE)), KNOWN_AUDIO);
  assert.deepEqual(await openFrame(key, bytes(KNOWN_VIDEO)), VIDEO);
  assert.deepEqual(await openFrame(key, bytes(KNOWN_AUDIO)), AUDIO);
});

test('the head stays as it was; anything changed, cut short or with another key does not open', async () => {
  assert.equal(headOf(false, AUDIO), 1);
  assert.equal(headOf(true, VIDEO), 10);
  assert.equal(headOf(true, bytes('1102')), 2);
  assert.equal(headOf(true, bytes('11020304')), 3);
  const key = await frameCryptoKey(KEY);
  const other = await frameCryptoKey(new Uint8Array(32).fill(1));
  for (const frame of [new Uint8Array(0), AUDIO, VIDEO, new Uint8Array(3000).fill(0x10)]) {
    for (const video of [false, true]) {
      const sealed = await sealFrame(key, video, frame);
      assert.equal(sealed.length, frame.length + FRAME_OVERHEAD);
      assert.deepEqual(sealed.subarray(0, headOf(video, frame)), frame.subarray(0, headOf(video, frame)));
      assert.deepEqual(await openFrame(key, sealed), frame);
      assert.equal(await openFrame(other, sealed), null);
      assert.equal(await openFrame(key, sealed.subarray(0, sealed.length - 1)), null);
      for (const at of [0, Math.floor(sealed.length / 2), sealed.length - 1, sealed.length - 14]) {
        const bad = sealed.slice();
        bad[at] ^= 0x40;
        assert.equal(await openFrame(key, bad), null, `byte ${at} of ${sealed.length}`);
      }
    }
  }
  // Not a sealed frame at all: a frame as WebRTC sends it with no key, is never let through.
  assert.equal(await openFrame(key, VIDEO), null);
  assert.equal(await openFrame(key, new Uint8Array(FRAME_OVERHEAD - 1)), null);
});

// The core lays out the C++ table by hand as one build of WebRTC reads it, and another build may read
// it another way: on 64-bit ARM phones the wrong one ended Erevos as a call connected (#264). Before
// the version here changes, look at how the new library calls a virtual function (RELATIVE there).
test('the WebRTC of the Android app is the one whose tables the core was made for', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const core = read('../../crates/erevos-ffi/src/call_frames.rs');
  const known = /org\.jitsi:webrtc (\d+\.\d+\.\d+): before it calls a virtual function/.exec(core.replace(/\s*\/\/\/ /g, ' '))?.[1];
  assert.ok(known);
  assert.match(core, /RELATIVE: bool = cfg!\(target_arch = "aarch64"\)/);
  const gradle = read('../modules/erevos-core/android/build.gradle');
  assert.equal(/compileOnly 'org\.jitsi:webrtc:([^']+)'/.exec(gradle)?.[1], known);
  assert.equal(/implementation\('org\.jitsi:webrtc'\) \{\s*version \{ strictly '([^']+)' \}/.exec(gradle)?.[1], known);
});

// The worker as a browser runs it: frames through RTCRtpScriptTransform's streams.
function worker() {
  const said: unknown[] = [];
  const self: { onrtctransform?: (event: unknown) => void; postMessage: (message: unknown) => void } = { postMessage: (message) => said.push(message) };
  vm.runInNewContext(readFileSync(new URL('../public/call-frames-worker.js', import.meta.url), 'utf8'), { self, crypto: globalThis.crypto, TransformStream, Uint8Array, Math });
  assert.deepEqual(said, ['ready']);
  return async (options: { side: 'seal' | 'open'; kind: string; key: Uint8Array }, frames: Uint8Array[]): Promise<Uint8Array[]> => {
    const out: Uint8Array[] = [];
    const readable = new ReadableStream({
      start(controller) {
        for (const data of frames) controller.enqueue({ data: data.slice().buffer });
        controller.close();
      },
    });
    const writable = new WritableStream<{ data: ArrayBuffer }>({ write: (frame) => void out.push(new Uint8Array(frame.data)) });
    self.onrtctransform!({ transformer: { readable, writable, options } });
    await settle();
    await settle();
    return out;
  };
}

test('the browser\'s worker seals and opens the same frames as the app and the Android core', async () => {
  const run = worker();
  const key = await frameCryptoKey(KEY);
  const sealed = await run({ side: 'seal', kind: 'video', key: KEY }, [VIDEO, AUDIO]);
  assert.equal(sealed.length, 2);
  assert.deepEqual(await openFrame(key, sealed[0]), VIDEO);
  assert.deepEqual(sealed[0].subarray(0, 10), VIDEO.subarray(0, 10));
  // The core's bytes open in the worker; a damaged one, or one never sealed, is dropped.
  const damaged = bytes(KNOWN_VIDEO);
  damaged[12] ^= 1;
  const opened = await run({ side: 'open', kind: 'video', key: KEY }, [bytes(KNOWN_VIDEO), damaged, VIDEO, bytes(KNOWN_AUDIO)]);
  assert.deepEqual(opened, [VIDEO, AUDIO]);
  const audio = await run({ side: 'seal', kind: 'audio', key: KEY }, [AUDIO]);
  assert.equal(audio[0][audio[0].length - 1], 1);
});

test('each direction has a key of its own, the same on both sides', () => {
  const offer = newFrameHalf();
  const answer = newFrameHalf();
  assert.ok(isFrameHalf(offer) && offer !== answer);
  const caller = frameKeys('0123456789abcdef', offer, answer, true);
  const answering = frameKeys('0123456789abcdef', offer, answer, false);
  assert.deepEqual(caller.send, answering.receive);
  assert.deepEqual(caller.receive, answering.send);
  assert.notDeepEqual(caller.send, caller.receive);
  assert.notDeepEqual(frameKeys('fedcba9876543210', offer, answer, true).send, caller.send);
  assert.equal(isFrameHalf('AB'.repeat(32)), false);
  assert.equal(isFrameHalf('ab'.repeat(31)), false);
});

// A description as Chrome and Android's WebRTC write one, cut short.
const CHROME = [
  'v=0',
  'o=- 1 2 IN IP4 127.0.0.1',
  's=-',
  'm=audio 9 UDP/TLS/RTP/SAVPF 111 63',
  'a=rtpmap:111 opus/48000/2',
  'a=rtpmap:63 red/48000/2',
  'a=fmtp:63 111/111',
  'm=video 9 UDP/TLS/RTP/SAVPF 96 97 102 103 45 46 98 99 116 117 118',
  'a=rtpmap:96 VP8/90000',
  'a=rtcp-fb:96 nack',
  'a=rtcp-fb:96 nack pli',
  'a=rtpmap:97 rtx/90000',
  'a=fmtp:97 apt=96',
  'a=rtpmap:102 H264/90000',
  'a=rtcp-fb:102 nack',
  'a=fmtp:102 level-asymmetry-allowed=1;packetization-mode=1;profile-level-id=42001f',
  'a=rtpmap:103 rtx/90000',
  'a=fmtp:103 apt=102',
  'a=rtpmap:45 AV1/90000',
  'a=rtpmap:46 rtx/90000',
  'a=fmtp:46 apt=45',
  'a=rtpmap:98 VP9/90000',
  'a=fmtp:98 profile-id=0',
  'a=rtpmap:99 rtx/90000',
  'a=fmtp:99 apt=98',
  'a=rtpmap:116 red/90000',
  'a=rtpmap:117 rtx/90000',
  'a=fmtp:117 apt=116',
  'a=rtpmap:118 ulpfec/90000',
  'a=candidate:1 1 udp 1 10.0.0.1 5000 typ host',
  '',
].join('\r\n');

test('pictures go as VP8 only; the sound, the addresses and the rest as they were', () => {
  const sdp = vp8Only(CHROME);
  assert.match(sdp, /^m=video 9 UDP\/TLS\/RTP\/SAVPF 96 97 116 117 118\r$/m);
  assert.doesNotMatch(sdp, /H264|AV1|VP9|apt=102|apt=45|apt=98|rtcp-fb:102/);
  assert.match(sdp, /^m=audio 9 UDP\/TLS\/RTP\/SAVPF 111 63\r$/m);
  assert.match(sdp, /a=fmtp:63 111\/111/);
  assert.match(sdp, /a=candidate:1 1 udp/);
  assert.ok(sdp.includes('\r\n') && !/[^\r]\n/.test(sdp));
  assert.equal(videoIsVp8(sdp), true);
  assert.equal(videoIsVp8(CHROME), false);
  // Sound only, or pictures turned down (port 0): nothing to say against.
  assert.equal(videoIsVp8('v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=rtpmap:111 opus/48000/2\r\n'), true);
  // No VP8 at all: left as it was.
  const h264 = 'v=0\r\nm=video 9 UDP/TLS/RTP/SAVPF 102\r\na=rtpmap:102 H264/90000\r\n';
  assert.equal(vp8Only(h264), h264);
  assert.equal(videoIsVp8(h264), false);
});

test('a call signal keeps a half that is one, and drops one that is not', () => {
  const fk2 = newFrameHalf();
  const offer = decodeCall({ id: '0123456789abcdef', kind: 'offer', video: false, sdp: 'v=0', at: 1, fk2 });
  assert.equal(offer?.kind === 'offer' && offer.fk2, fk2);
  const bad = decodeCall({ id: '0123456789abcdef', kind: 'answer', sdp: 'v=0', fk2: 'zz' });
  assert.ok(bad && !('fk2' in bad));
  const group = decodeGroupCall({ id: '0123456789abcdef', kind: 'answer', to: '11'.repeat(32), sdp: 'v=0', fk2 });
  assert.equal(group?.kind === 'answer' && group.fk2, fk2);
  assert.ok(!('fk2' in (decodeGroupCall({ id: '0123456789abcdef', kind: 'offer', to: '11'.repeat(32), sdp: 'v=0', fk2: 7 }) ?? {})));
});

// Android phones up to 3.0.1 end as a call with a half connects (#264), and theirs came as `fk`: that
// name is neither read nor sent, so a call with one of them goes as with an Erevos that has none.
test('the half of an Erevos that ends with one is not taken', () => {
  const half = newFrameHalf();
  const theirs = decodeCall({ id: '0123456789abcdef', kind: 'offer', video: false, sdp: 'v=0\r\noffer', at: Date.now(), reoffer: true, fk: half });
  assert.ok(theirs?.kind === 'offer' && !('fk' in theirs) && !('fk2' in theirs));
  const group = decodeGroupCall({ id: '0123456789abcdef', kind: 'offer', to: '11'.repeat(32), sdp: 'v=0', fk: half });
  assert.ok(group?.kind === 'offer' && !('fk' in group) && !('fk2' in group));
});

// A stand-in for WebRTC that can encrypt frames: what keys it was given, and when.
function framesRtc(can = true, works = true) {
  const made = fakeRtc();
  const given: { connection: Connection; keys: FrameKeys; described: boolean }[] = [];
  const rtc: Rtc = {
    ...made.rtc,
    framesCan: () => can,
    frames: async (connection, keys) => {
      given.push({ connection, keys: { send: keys.send.slice(), receive: keys.receive.slice() }, described: (connection as unknown as { remote: unknown }).remote !== null });
      return works;
    },
  };
  return { ...made, rtc, given };
}

function events() {
  const sent: CallSignal[] = [];
  return { sent, events: { onChange: () => undefined, send: async (signal: CallSignal) => void sent.push(signal) } };
}

const TURN = { urls: ['turn:relay.example.org:3478'], username: '1', credential: 'c' };

test('two new Erevos agree a frame key in their call signals, and set it before any frame goes', async () => {
  const caller = framesRtc();
  const ours = events();
  const call = Call.start({ peer: 'contact:a', video: true, relay: TURN, rtc: caller.rtc, events: ours.events, frames: true });
  await settle();
  const offer = ours.sent[0];
  assert.ok(offer?.kind === 'offer' && isFrameHalf(offer.fk2));
  assert.equal(call.postQuantum, null);
  call.hangUp();

  // Their phone, answering an offer whose pictures are VP8 only, as a new Erevos sends.
  const theirs = framesRtc();
  const them = events();
  const half = newFrameHalf();
  const ringing = Call.incoming({ id: '0123456789abcdef', kind: 'offer', video: false, sdp: vp8Only(CHROME), at: Date.now(), reoffer: true, fk2: half }, { peer: 'contact:b', relay: TURN, rtc: theirs.rtc, events: them.events, frames: true })!;
  await ringing.answer(false);
  const answer = them.sent.find((s) => s.kind === 'answer');
  assert.ok(answer?.kind === 'answer' && isFrameHalf(answer.fk2));
  // Set once their offer was, and again after our answer; before the answer went.
  assert.ok(theirs.given.length >= 2 && theirs.given[0].described);
  const keys = frameKeys('0123456789abcdef', half, answer.fk2!, false);
  assert.deepEqual(theirs.given[0].keys, keys);
  assert.equal(ringing.postQuantum, true);
  ringing.hangUp();
});

test('the caller sets the keys from their answer before their description', async () => {
  const caller = framesRtc();
  const ours = events();
  const call = Call.start({ peer: 'contact:a', video: false, relay: TURN, rtc: caller.rtc, events: ours.events, frames: true });
  await settle();
  const offer = ours.sent[0];
  assert.ok(offer?.kind === 'offer' && offer.fk2);
  const fk2 = newFrameHalf();
  call.receive({ id: call.id, kind: 'answer', sdp: 'v=0\r\nanswer', reoffer: true, fk2 });
  await settle();
  assert.equal(caller.given[0].described, false);
  assert.deepEqual(caller.given[0].keys, frameKeys(call.id, offer.fk2!, fk2, true));
  assert.equal(caller.connections[0].remote?.sdp, 'v=0\r\nanswer');
  assert.equal(call.postQuantum, true);
});

test('with an Erevos from before, the call goes as it always did, and says it is not post-quantum', async () => {
  const caller = framesRtc();
  const ours = events();
  const call = Call.start({ peer: 'contact:a', video: false, relay: TURN, rtc: caller.rtc, events: ours.events, frames: true });
  await settle();
  call.receive({ id: call.id, kind: 'answer', sdp: 'v=0\r\nanswer', reoffer: true });
  assert.equal(caller.connections[0].remote?.sdp, 'v=0\r\nanswer');
  await settle();
  assert.equal(caller.given.length, 0);
  assert.equal(call.postQuantum, false);
  call.hangUp();

  // Their offer with no half: our answer says none either.
  const theirs = framesRtc();
  const them = events();
  const ringing = Call.incoming({ id: '0123456789abcdef', kind: 'offer', video: false, sdp: 'v=0\r\noffer', at: Date.now(), reoffer: true }, { peer: 'contact:b', relay: TURN, rtc: theirs.rtc, events: them.events, frames: true })!;
  await ringing.answer(false);
  const answer = them.sent.find((s) => s.kind === 'answer');
  assert.ok(answer && !('fk2' in answer));
  assert.equal(theirs.given.length, 0);
});

test('no half where the phone cannot, in a call not of Erevos\'s own, or for pictures not VP8', async () => {
  for (const [can, frames] of [[false, true], [true, false]] as const) {
    const made = framesRtc(can);
    const ours = events();
    const call = Call.start({ peer: 'contact:a', video: true, relay: TURN, rtc: made.rtc, events: ours.events, frames });
    await settle();
    assert.ok(ours.sent[0]?.kind === 'offer' && !('fk2' in ours.sent[0]));
    assert.equal(call.postQuantum, frames ? null : null);
    call.hangUp();
  }
  const theirs = framesRtc();
  const them = events();
  const ringing = Call.incoming({ id: '0123456789abcdef', kind: 'offer', video: true, sdp: CHROME, at: Date.now(), reoffer: true, fk2: newFrameHalf() }, { peer: 'contact:b', relay: TURN, rtc: theirs.rtc, events: them.events, frames: true })!;
  await ringing.answer(false);
  const answer = them.sent.find((s) => s.kind === 'answer');
  assert.ok(answer && !('fk2' in answer));
  assert.equal(theirs.given.length, 0);
});

test('keys that could not be set end the call, rather than send what the other side cannot open', async () => {
  const theirs = framesRtc(true, false);
  const them = events();
  const ringing = Call.incoming({ id: '0123456789abcdef', kind: 'offer', video: false, sdp: 'v=0\r\noffer', at: Date.now(), reoffer: true, fk2: newFrameHalf() }, { peer: 'contact:b', relay: TURN, rtc: theirs.rtc, events: them.events, frames: true })!;
  await ringing.answer(false);
  assert.equal(ringing.state, 'ended');
  assert.equal(ringing.ended?.reason, 'failed');
  assert.ok(!them.sent.some((s) => s.kind === 'answer'));
});

const GROUP = 'ab'.repeat(16);
const ME = '11'.repeat(32);
const BOB = '22'.repeat(32);

function groupPlace(frames = true) {
  const sent: GroupCallSignal[] = [];
  const calls: GroupCallPlace = {
    send: async (_group, signal) => void sent.push(signal),
    callRelay: async () => null,
    me: async () => ME,
    line: () => undefined,
    frames,
  };
  return { calls, sent };
}

test('in a group call each connection agrees a frame key of its own', async () => {
  const { calls, sent } = groupPlace();
  const made = framesRtc();
  const call = await startGroupCall(calls, GROUP, false, null, made.rtc);
  await groupCallSignal(calls, GROUP, BOB, { id: call.id, kind: 'join' }, made.rtc);
  await settle();
  const offer = sent.find((s) => s.kind === 'offer');
  assert.ok(offer?.kind === 'offer' && isFrameHalf(offer.fk2));
  assert.equal(call.framesAll, false);
  // Not said before it is known: the group's kind, or how the one still connecting goes.
  assert.equal(call.postQuantumIn(undefined), null);
  assert.equal(call.postQuantumIn(true), null);
  assert.equal(call.postQuantumIn(false), false);
  const fk2 = newFrameHalf();
  await groupCallSignal(calls, GROUP, BOB, { id: call.id, kind: 'answer', to: ME, sdp: 'v=0\r\nbob', fk2 }, made.rtc);
  await settle();
  assert.equal(made.given[0].described, false);
  assert.deepEqual(made.given[0].keys, frameKeys(`${call.id} ${ME} ${BOB}`, offer.fk2!, fk2, true));
  made.connections[0].connect(new FakeStream([new FakeTrack('audio')]));
  assert.equal(call.framesAll, true);
  assert.equal(call.postQuantumIn(true), true);
  assert.equal(call.postQuantumIn(false), false);
  assert.equal(call.peers()[0].frames, true);
  call.hangUp();
});

test('a group member answering an offer with a half answers with its own; one from before, as before', async () => {
  const { calls, sent } = groupPlace();
  const made = framesRtc();
  const call = await startGroupCall(calls, GROUP, false, null, made.rtc);
  const fk2 = newFrameHalf();
  await groupCallSignal(calls, GROUP, BOB, { id: call.id, kind: 'offer', to: ME, sdp: 'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n', fk2 }, made.rtc);
  await settle();
  const answer = sent.find((s) => s.kind === 'answer');
  assert.ok(answer?.kind === 'answer' && isFrameHalf(answer.fk2));
  assert.deepEqual(made.given[0].keys, frameKeys(`${call.id} ${BOB} ${ME}`, fk2, answer.fk2!, false));
  assert.equal(call.peers()[0].frames, true);
  call.hangUp();

  // A group of another way (XMPP's): no halves.
  const other = groupPlace(false);
  const plain = framesRtc();
  const again = await startGroupCall(other.calls, GROUP, false, null, plain.rtc);
  await groupCallSignal(other.calls, GROUP, BOB, { id: again.id, kind: 'join' }, plain.rtc);
  await settle();
  const offer = other.sent.find((s) => s.kind === 'offer');
  assert.ok(offer && !('fk2' in offer));
  assert.equal(again.framesAll, null);
  // In a post-quantum group too, a connection without them is not: said once it is made.
  assert.equal(again.postQuantumIn(true), null);
  plain.connections[0].connect(new FakeStream([new FakeTrack('audio')]));
  assert.equal(again.postQuantumIn(true), false);
});
