// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A call's recording (#288, lib/call-record.ts, lib/call-tape.ts): never without the other side's yes,
// said on both screens while it goes on, stopped by either; its sound the call's own Opus frames, both
// directions in one Ogg file; kept encrypted, whatever goes wrong on the way.

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterEach, mock, test } from 'node:test';

import { Call, currentCall, type Rtc } from '../lib/call';
import { isTaped, shownLine } from '../lib/call-lines';
import { CallRecording, KEEP_WAIT_MS, MOST_TAPE_ASKS, PIECE_MS, TAPE_AGAIN_MS, TAPE_ASK_MS, TAPE_SEEN_MS, TAPE_TAKE_MS, TAPE_WAIT_MS, type TapeHand } from '../lib/call-record';
import { decodeCall, type CallSignal } from '../lib/call-signal';
import { setCore, type Core } from '../lib/core';
import { randomBytes } from '../lib/crypto';
import { onSpaceCallLine, spaceCalls } from '../lib/space-calls';
import { forgetSpaceChats, spaceChats } from '../lib/space-chats';
import { setCurrentSpace } from '../lock/keys';
import { CallTape, HOLD_MS, SLOT_MS, type Taped } from '../lib/call-tape';
import { callLineMessage, closeCall, endCall, keepTaped, shownCall, startCall, tapeKeeping, type CallPlace } from '../lib/calls';
import { canForward } from '../lib/forward';
import { LinkedCalls } from '../lib/linked-calls';
import { messageLine } from '../lib/message-line';
import { findKind } from '../lib/message-search';
import { opusSamples, readOgg } from '../lib/ogg-opus';
import { loadClip } from '../lock/voice-clips';
import type { Message } from '../lock/history';
import { fakeRtc, FakeStream, FakeTrack } from './fake-rtc';
import { blobs, files } from './files-memory';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const coreReady = existsSync(built);
if (coreReady) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
}

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const ID = '0123456789abcdef';
const HALF = 'ab'.repeat(32);
const TURN = { urls: ['turn:relay.example.org:3478'], username: '1', credential: 'c' };
const settle = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));
/** Lets promises go on while the timers are held. */
const turns = async () => {
  for (let i = 0; i < 40; i++) await Promise.resolve();
};

afterEach(() => {
  mock.timers.reset();
  currentCall()?.hangUp();
});

// --- the sound ---

type Frame = [side: number, when: number, packet: Uint8Array];
function chunk(now: number, frames: Frame[] = []): Uint8Array {
  const out = new Uint8Array(4 + frames.reduce((n, [, , p]) => n + 7 + p.length, 0));
  const view = new DataView(out.buffer);
  view.setUint32(0, now, true);
  let at = 4;
  for (const [side, when, packet] of frames) {
    out[at] = side;
    view.setUint32(at + 1, when, true);
    view.setUint16(at + 5, packet.length, true);
    out.set(packet, at + 7);
    at += 7 + packet.length;
  }
  return out;
}

/** 20 ms of one mono stream, `n` its mark. */
const packet = (n: number, size = 40) => Uint8Array.from({ length: size }, (_, i) => (i === 0 ? 0x78 : (n + i) & 0xff));

/** The two streams of a packet of the file: ours, whose length is said, then theirs. */
function streams(two: Uint8Array): [Uint8Array, Uint8Array] {
  const first = two[1]!;
  const long = first >= 252;
  const length = long ? two[2]! * 4 + first : first;
  const from = long ? 3 : 2;
  return [Uint8Array.of(two[0]!, ...two.subarray(from, from + length)), two.subarray(from + length)];
}

const SILENT = [0xf8, 0xff, 0xfe];
const said = (taped: Taped | null) => readOgg(taped!.audio)!.packets.map((p) => streams(p).map((s) => (String([...s]) === String(SILENT) ? null : s)));
const tape = () => new CallTape(() => 7);

test('both directions in one file, each frame as it was, ours left and theirs right', () => {
  const made = tape();
  const ours = [packet(1), packet(2, 300), packet(3, 253), packet(4, 2)];
  const theirs = [packet(50, 600), packet(51)];
  assert.ok(made.add(chunk(100, [...ours.map((p, i): Frame => [0, i * 20, p]), [1, 40, theirs[0]!], [1, 60, theirs[1]!]])));
  const piece = made.cut(true);
  assert.equal(piece!.ms, 120);
  const track = readOgg(piece!.audio)!;
  // Two channels, of two streams with none coupled, the first left and the second right.
  assert.deepEqual([...track.head.subarray(8)], [1, 2, 56, 1, 0x80, 0xbb, 0, 0, 0, 0, 1, 2, 0, 0, 1]);
  assert.ok(track.packets.every((p) => opusSamples(p) === 960));
  assert.deepEqual(said(piece), [[ours[0], null], [ours[1], null], [ours[2], theirs[0]], [ours[3], theirs[1]], [null, null], [null, null]]);
});

test('a packet of three frames is three; one that is no Opus of 20 ms, or silence not sent, is silence', () => {
  const made = tape();
  // Code 3, three frames of 5 bytes.
  const three = Uint8Array.of(0x7b, 3, ...Array.from({ length: 15 }, (_, i) => i));
  made.add(chunk(200, [[0, 0, three], [1, 0, Uint8Array.of(0x60, 9, 9)], [1, 40, Uint8Array.of(0x78)]]));
  const got = said(made.cut(true));
  assert.deepEqual(got.slice(0, 3).map(([a]) => [...a!]), [[0x78, 0, 1, 2, 3, 4], [0x78, 5, 6, 7, 8, 9], [0x78, 10, 11, 12, 13, 14]]);
  assert.ok(got.every(([, b]) => b === null));
});

test('what the network held and then sent in a rush goes where it was said', () => {
  const made = tape();
  // 50 frames: 10 come on time, 20 are held for 400 ms and come at once, the rest on time.
  const came = (i: number) => (i >= 10 && i < 30 ? 600 : i * 20);
  made.add(chunk(1000, Array.from({ length: 50 }, (_, i): Frame => [1, came(i), packet(i)])));
  const got = said(made.cut(true));
  for (let i = 0; i < 50; i++) assert.equal(got[i]![1]![1], (i + 1) & 0xff, `frame ${i}`);
});

test('a silence of the network is as long in the file; a clock that runs fast does not run away', () => {
  const made = tape();
  made.add(chunk(3000, [[1, 0, packet(1)], [1, 2000, packet(2)]]));
  const got = said(made.cut(true));
  assert.equal(got.findIndex(([, b]) => b?.[1] === 3), 100);
  // Twice as many frames as fit: never placed more than half a second after they came.
  const fast = tape();
  for (let s = 0; s < 20; s++) fast.add(chunk((s + 1) * 1000, Array.from({ length: 100 }, (_, i): Frame => [0, s * 1000 + i * 10, packet(i)])));
  assert.equal(fast.cut(true)!.ms, 20_020);
});

test('pieces follow one another with nothing lost or said twice; nothing heard is no file; what cannot be read changes nothing', () => {
  const made = tape();
  const frames = Array.from({ length: 1000 }, (_, i): Frame => [0, i * 20, packet(i)]);
  made.add(chunk(10_000, frames.slice(0, 500)));
  const first = made.cut(false);
  assert.equal(first!.ms, 10_000 - HOLD_MS);
  assert.equal(made.add(chunk(20_000, frames.slice(500)).subarray(0, 900)), false);
  assert.equal(made.add(Uint8Array.of(1, 2)), false);
  assert.ok(made.add(chunk(20_000, frames.slice(500))));
  const both = [...said(first), ...said(made.cut(true))].map(([a]) => a);
  assert.deepEqual(both.slice(0, 1000), frames.map(([, , p]) => p));
  const quiet = tape();
  quiet.add(chunk(9000));
  assert.equal(quiet.cut(true), null);
  assert.equal(tape().cut(true), null);
});

// --- asking, and both sides ---

/** What takes the sound, as the phone's core does; `fail` as it might. */
function fakeHand() {
  const state = { on: false, now: 0, starts: 0, stops: 0, fail: '' as '' | 'start' | 'take' | 'silent' | 'stop' };
  const took = () => {
    const from = state.now;
    state.now += TAPE_TAKE_MS;
    return chunk(state.now, Array.from({ length: TAPE_TAKE_MS / SLOT_MS }, (_, i): Frame => [i % 2, from + i * SLOT_MS, packet(i)]));
  };
  const hand: TapeHand = {
    start: async () => {
      state.starts += 1;
      if (state.fail === 'silent') return new Promise<boolean>(() => undefined);
      state.on = state.fail !== 'start';
      return state.on;
    },
    take: async () => {
      if (state.fail === 'silent') return new Promise<null>(() => undefined);
      return state.fail === 'take' ? null : took();
    },
    stop: async () => {
      state.on = false;
      state.stops += 1;
      if (state.fail === 'stop') return new Promise<null>(() => undefined);
      return took();
    },
  };
  return { hand, state };
}

function side({ hand, takes = true, keep }: { hand?: TapeHand; takes?: boolean; keep?: (piece: Taped) => Promise<void> } = {}) {
  const sent: CallSignal[] = [];
  const pieces: Taped[] = [];
  const it = { live: true, changes: 0 };
  const recording = new CallRecording({
    id: ID,
    say: (signal) => void sent.push(signal),
    changed: () => void (it.changes += 1),
    live: () => it.live,
    takes: () => takes,
    hand: () => hand,
    keep: keep ?? (async (piece) => void pieces.push(piece)),
  });
  return { it, recording, sent, pieces };
}

/** Two sides whose words reach each other when `pass` is called; `lose` those that do not. */
function pair(options: Parameters<typeof side>[0] = {}) {
  const a = side(options);
  const b = side();
  const at = { a: 0, b: 0 };
  const pass = async (lose: (signal: CallSignal) => boolean = () => false) => {
    for (let i = 0; i < 4; i++) {
      for (; at.a < a.sent.length; at.a++) if (!lose(a.sent[at.a]!)) b.recording.receive(decodeCall(JSON.parse(JSON.stringify(a.sent[at.a])))! as never);
      for (; at.b < b.sent.length; at.b++) if (!lose(b.sent[at.b]!)) a.recording.receive(decodeCall(JSON.parse(JSON.stringify(b.sent[at.b])))! as never);
      await turns();
    }
  };
  return { a, b, pass };
}

const clock = () => mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'], now: 1_000_000 });
/** Time goes on, in steps, as what waits on it goes on too. */
async function go(ms: number, step = TAPE_TAKE_MS) {
  for (let i = 0; i < ms; i += step) {
    mock.timers.tick(Math.min(step, ms - i));
    await turns();
  }
}

test('its signals, as they are read', () => {
  assert.deepEqual(decodeCall({ id: ID, kind: 'tape', do: 'ask', n: 1, more: 1 }), { id: ID, kind: 'tape', do: 'ask', n: 1 });
  assert.deepEqual(decodeCall({ id: ID, kind: 'tapeok', yes: false, of: 3 }), { id: ID, kind: 'tapeok', yes: false, of: 3 });
  for (const bad of [{ do: 'go', n: 1 }, { do: 'on' }, { do: 'on', n: 0 }, { n: 1 }]) assert.equal(decodeCall({ id: ID, kind: 'tape', ...bad }), null);
  for (const bad of [{ yes: 1, of: 1 }, { yes: true }, { yes: true, of: -1 }]) assert.equal(decodeCall({ id: ID, kind: 'tapeok', ...bad }), null);
  const offer = decodeCall({ id: ID, kind: 'offer', video: false, sdp: 'v=0', at: 5, tap: true });
  assert.ok(offer?.kind === 'offer' && offer.tap === true);
  const answer = decodeCall({ id: ID, kind: 'answer', sdp: 'v=0', tap: 'yes' });
  assert.ok(answer?.kind === 'answer' && !('tap' in answer));
});

test('nothing is taken before their yes, both sides say it goes on, and what was said is kept as either stops it', async () => {
  clock();
  for (const who of ['a', 'b'] as const) {
    const { hand, state } = fakeHand();
    const { a, b, pass } = pair({ hand });
    a.recording.ask();
    await pass();
    assert.equal(a.recording.ours, 'asking');
    assert.equal(b.recording.theirs, 'asks');
    await go(10_000);
    assert.equal(state.starts, 0);
    b.recording.answer(true);
    // Said on their screen from their yes on, before our word that it began.
    assert.equal(b.recording.theirs, 'on');
    await pass();
    assert.equal(a.recording.ours, 'on');
    assert.equal(state.on, true);
    await go(20_000);
    await pass();
    if (who === 'a') a.recording.stop();
    else b.recording.answer(false);
    await pass();
    assert.equal(state.on, false);
    assert.equal(a.recording.ours, 'no');
    assert.equal(b.recording.theirs, 'no');
    assert.equal(a.recording.ended, who === 'a' ? 'here' : 'theirs');
    assert.equal(a.recording.kept, 'yes');
    assert.equal(a.pieces.length, 1);
    assert.ok(Math.abs(a.pieces[0]!.ms - 22_000) <= 40, String(a.pieces[0]!.ms));
    // It stays ended.
    const words = a.sent.length;
    await go(TAPE_AGAIN_MS * 3);
    assert.equal(a.sent.length, words);
  }
});

test('a no, no answer, or asking no more: nothing taken, and a late yes begins nothing', async () => {
  clock();
  const { hand, state } = fakeHand();
  const { a, b, pass } = pair({ hand });
  a.recording.ask();
  await pass();
  b.recording.answer(false);
  await pass();
  assert.equal(a.recording.ended, 'no');
  // Nobody at their phone: it says no by itself there, sooner than it is waited for here.
  assert.ok(TAPE_ASK_MS < TAPE_WAIT_MS);
  a.recording.ask();
  await pass();
  await go(TAPE_ASK_MS);
  assert.equal(b.recording.theirs, 'no');
  await pass();
  assert.equal(a.recording.ours, 'no');
  // Taken back here as their yes is on its way: they are told it is not recorded.
  a.recording.ask();
  await pass();
  b.recording.answer(true);
  a.recording.stop();
  await pass();
  assert.equal(a.recording.ours, 'no');
  assert.equal(b.recording.theirs, 'no');
  assert.equal(state.starts, 0);
  assert.deepEqual(a.pieces, []);
  // No more asking after so many.
  assert.equal(MOST_TAPE_ASKS, 3);
  assert.equal(a.recording.canAsk, false);
  const words = a.sent.length;
  a.recording.ask();
  assert.equal(a.sent.length, words);
});

test('the server is silent: words lost on the way leave nobody recorded without being told', async () => {
  clock();
  const { hand, state } = fakeHand();
  // Their answer never comes: given up here, and their screen, which said yes, is told.
  const one = pair({ hand });
  one.a.recording.ask();
  await one.pass();
  one.b.recording.answer(true);
  await one.pass((s) => s.kind === 'tapeok');
  await go(TAPE_WAIT_MS);
  assert.equal(one.a.recording.ended, 'unanswered');
  await one.pass();
  assert.equal(one.b.recording.theirs, 'no');
  assert.equal(state.starts, 0);
  // Our word that it began is lost: their screen says it from their yes all the same.
  const two = pair({ hand });
  two.a.recording.ask();
  await two.pass();
  two.b.recording.answer(true);
  await two.pass((s) => s.kind === 'tape');
  assert.equal(two.b.recording.theirs, 'on');
  // Their stop is lost: our next word that it goes on shows it there again, and they say no again by themselves.
  two.b.recording.answer(false);
  await two.pass((s) => s.kind === 'tapeok');
  assert.equal(two.b.recording.theirs, 'no');
  assert.equal(two.a.recording.ours, 'on');
  await go(TAPE_AGAIN_MS);
  await two.pass();
  assert.equal(two.a.recording.ours, 'no');
  assert.equal(two.a.recording.ended, 'theirs');
  assert.equal(two.b.recording.theirs, 'no');
  assert.equal(state.on, false);
});

test('done twice: the same words again, late or out of order, change nothing', async () => {
  clock();
  const { hand, state } = fakeHand();
  const { a, b, pass } = pair({ hand });
  a.recording.ask();
  a.recording.ask();
  assert.equal(a.sent.length, 1);
  await pass();
  b.recording.answer(true);
  b.recording.answer(true);
  assert.equal(b.sent.length, 1);
  await pass();
  a.recording.receive(b.sent[0] as never);
  await turns();
  assert.equal(state.starts, 1);
  // The asking again, after the yes: not asked anew.
  b.recording.receive(a.sent[0] as never);
  assert.equal(b.recording.theirs, 'on');
  a.recording.stop();
  a.recording.stop();
  await pass();
  assert.equal(a.pieces.length, 1);
  assert.equal(state.stops, 1);
  // A yes to the first asking is none to the second.
  a.recording.ask();
  a.recording.receive(b.sent[0] as never);
  await turns();
  assert.equal(a.recording.ours, 'asking');
  assert.equal(state.starts, 1);
});

test('a finger that was on its way to something else is no yes: it counts once their asking was there to be read', async () => {
  clock();
  const { hand, state } = fakeHand();
  const { a, b, pass } = pair({ hand });
  a.recording.ask();
  await pass();
  b.recording.agree();
  await go(TAPE_SEEN_MS - 100, 100);
  b.recording.agree();
  assert.deepEqual([b.recording.theirs, b.sent.length], ['asks', 0]);
  const drawn = b.it.changes;
  await go(100, 100);
  assert.ok(b.recording.seen && b.it.changes > drawn);
  // Withdrawn and asked anew: it is to be read anew.
  a.recording.stop();
  a.recording.ask();
  await pass();
  b.recording.agree();
  assert.equal(b.sent.length, 0);
  await go(TAPE_SEEN_MS, 100);
  b.recording.agree();
  await pass();
  assert.deepEqual([a.recording.ours, b.recording.theirs, state.starts], ['on', 'on', 1]);
  assert.match(read('components/call-screen.tsx'), /onPress=\{\(\) => call\.recording\.agree\(\)\}/);
  assert.doesNotMatch(read('components/call-screen.tsx'), /recording\.answer\(true\)/);
});

test('one who records with no yes is said on the screen all the same, and told no', () => {
  const { recording, sent } = side();
  recording.receive({ id: ID, kind: 'tape', do: 'on', n: 5 });
  assert.equal(recording.theirs, 'on');
  assert.deepEqual(sent, [{ id: ID, kind: 'tapeok', yes: false, of: 0 }]);
});

test('interrupted: the call ends, before it began and while it goes on; what was said is kept', async () => {
  clock();
  const { hand, state } = fakeHand();
  const asked = pair({ hand });
  asked.a.recording.ask();
  await asked.pass();
  asked.a.recording.drop();
  asked.b.recording.drop();
  assert.equal(asked.a.recording.ours, 'no');
  assert.equal(asked.b.recording.theirs, 'no');
  asked.b.recording.answer(true);
  asked.a.recording.receive({ id: ID, kind: 'tapeok', yes: true, of: 1 });
  await turns();
  assert.equal(state.starts, 0);
  const on = pair({ hand });
  on.a.recording.ask();
  await on.pass();
  on.b.recording.answer(true);
  await on.pass();
  await go(10_000);
  const words = on.a.sent.length;
  on.a.recording.drop();
  assert.equal(on.a.recording.busy, true);
  await turns();
  assert.equal(on.a.recording.busy, false);
  assert.equal(on.a.pieces.length, 1);
  assert.equal(on.a.sent.length, words);
  assert.equal(state.on, false);
});

test('the core or the worker fails: at the start, on the way, or by never answering', async () => {
  clock();
  for (const fail of ['start', 'silent'] as const) {
    const { hand, state } = fakeHand();
    state.fail = fail;
    const { a, b, pass } = pair({ hand });
    a.recording.ask();
    await pass();
    b.recording.answer(true);
    await pass();
    await go(6_000);
    await pass();
    assert.equal(a.recording.ended, 'failed', fail);
    assert.equal(b.recording.theirs, 'no', fail);
    assert.equal(state.stops, 1, fail);
  }
  for (const fail of ['take', 'silent', 'stop'] as const) {
    const { hand, state } = fakeHand();
    const { a, b, pass } = pair({ hand });
    a.recording.ask();
    await pass();
    b.recording.answer(true);
    await pass();
    await go(10_000);
    state.fail = fail;
    if (fail === 'stop') a.recording.stop();
    await go(40_000, 1_000);
    await pass();
    assert.equal(a.recording.ours, 'no', fail);
    assert.equal(b.recording.theirs, 'no', fail);
    // What was taken until then is not lost with it.
    assert.equal(a.recording.kept, 'yes', fail);
    assert.ok(a.pieces[0]!.ms >= 9_900, `${fail} ${a.pieces[0]!.ms}`);
    assert.equal(a.recording.busy, false, fail);
  }
});

test('a long call is kept in pieces; a phone with no room stops it and says so; and what hangs lets go of the lock', async () => {
  clock();
  const { hand } = fakeHand();
  const long = pair({ hand });
  long.a.recording.ask();
  await long.pass();
  long.b.recording.answer(true);
  await long.pass();
  await go(PIECE_MS + 60_000);
  assert.equal(long.a.pieces.length, 1);
  long.a.recording.stop();
  await turns();
  assert.equal(long.a.pieces.length, 2);
  const whole = long.a.pieces.reduce((n, p) => n + p.ms, 0);
  assert.ok(Math.abs(whole - (PIECE_MS + 62_000)) <= 40, String(whole));

  const full = pair({ hand: fakeHand().hand, keep: () => Promise.reject(new Error('No space left on device')) });
  full.a.recording.ask();
  await full.pass();
  full.b.recording.answer(true);
  await full.pass();
  await go(PIECE_MS + 20_000);
  await full.pass();
  assert.equal(full.a.recording.ours, 'no');
  assert.equal(full.a.recording.kept, 'failed');
  assert.equal(full.b.recording.theirs, 'no');

  const hung = pair({ hand: fakeHand().hand, keep: () => new Promise(() => undefined) });
  hung.a.recording.ask();
  await hung.pass();
  hung.b.recording.answer(true);
  await hung.pass();
  await go(10_000);
  hung.a.recording.drop();
  await turns();
  assert.equal(hung.a.recording.busy, true);
  const changes = hung.a.it.changes;
  await go(KEEP_WAIT_MS);
  assert.equal(hung.a.recording.busy, false);
  assert.ok(hung.a.it.changes > changes);
});

// --- in a call ---

function tapingRtc(hand: TapeHand) {
  const made = fakeRtc();
  const rtc: Rtc = { ...made.rtc, framesCan: () => true, frames: async () => true, tape: () => hand };
  return { ...made, rtc };
}

test('in a call: only Erevos\'s own, sealed once more, whose other side says it can be asked, and with somewhere to keep it', async () => {
  const { hand, state } = fakeHand();
  for (const [what, answer, frames, keeps] of [
    ['asked', { tap: true, fk2: HALF }, true, true],
    ['an Erevos from before', { fk2: HALF }, true, true],
    ['frames not sealed once more', { tap: true }, true, true],
    ['XMPP', { tap: true }, false, true],
    ['nowhere to keep it', { tap: true, fk2: HALF }, true, false],
  ] as const) {
    const made = tapingRtc(hand);
    const sent: CallSignal[] = [];
    const pieces: Taped[] = [];
    const call = Call.start({ peer: 'contact:a', video: false, relay: TURN, rtc: made.rtc, frames, events: { onChange: () => undefined, send: async (s) => void sent.push(s), ...(keeps ? { keep: async (p: Taped) => void pieces.push(p) } : {}) } });
    await settle();
    assert.equal((sent[0] as { tap?: true }).tap, frames ? true : undefined, what);
    assert.equal(call.recording.canAsk, false, what);
    call.receive({ id: call.id, kind: 'answer', sdp: 'v=0\r\nanswer', ...answer });
    await settle();
    made.connections[0]!.connect(new FakeStream([new FakeTrack('audio')]));
    assert.equal(call.recording.canAsk, what === 'asked', what);
    assert.equal(call.recording.tooOld, what === 'an Erevos from before' || what === 'frames not sealed once more', what);
    call.recording.ask();
    assert.equal(sent.some((s) => s.kind === 'tape'), what === 'asked', what);
    if (what === 'asked') {
      call.receive({ id: call.id, kind: 'tapeok', yes: true, of: 1 });
      await settle();
      assert.equal(call.recording.ours, 'on');
      // They hang up: the last of it is taken after, and kept.
      call.receive({ id: call.id, kind: 'end', reason: 'hangup' });
      await settle();
      assert.equal(pieces.length, 1);
      assert.equal(state.on, false);
    }
    call.hangUp();
  }
});

test('kept in its chat: the sound sealed in a file of its own, its line beside the call\'s, and the lock waits for it', async () => {
  const { hand } = fakeHand();
  const made = tapingRtc(hand);
  const sent: CallSignal[] = [];
  const lines: Message[] = [];
  let let_: () => void = () => undefined;
  const written = new Promise<void>((resolve) => (let_ = resolve));
  const place: CallPlace = {
    frames: true,
    send: async (_who, signal) => void sent.push(signal),
    callRelay: async () => TURN,
    line: (peer, mine, text) => void lines.push(callLineMessage(peer, mine, text, 0)),
    name: () => 'Anna',
    keep: (peer, mine) => async (piece) => {
      await written;
      await keepTaped(peer, mine, piece, 60, async (line) => void lines.push(line));
    },
  };
  const call = startCall(place, 'contact:aa', false, TURN, made.rtc);
  await settle();
  call.receive({ id: call.id, kind: 'answer', sdp: 'v=0\r\nanswer', tap: true, fk2: HALF });
  await settle();
  made.connections[0]!.connect(new FakeStream([new FakeTrack('audio')]));
  call.recording.ask();
  call.receive({ id: call.id, kind: 'tapeok', yes: true, of: 1 });
  await settle();
  assert.equal(tapeKeeping(), false);
  endCall();
  // The screen may close, and another call come: it still counts.
  closeCall(call);
  assert.equal(shownCall(), null);
  assert.equal(tapeKeeping(), true);
  let_();
  await settle();
  assert.equal(tapeKeeping(), false);
  const kept = lines.find((m) => m.voice)!;
  assert.equal(kept.text, '📞 Call recording, 0:02');
  assert.equal(kept.until, kept.at + 60_000);
  assert.ok(isTaped(kept));
  assert.equal(readOgg((await loadClip(kept.voice!))!)!.head[9], 2);
  assert.equal(messageLine(kept), '📞 Call recording, 0:02');
  // Not passed on, and not among the voice messages.
  assert.equal(canForward(kept), false);
  assert.notEqual(findKind({ ...kept, peer: 'contact:aa' } as never), 'voice');
});

test('a hidden contact\'s call answered with its hidden chats closed cannot be recorded: there is nowhere to keep it', async () => {
  for (const nameless of [false, true]) {
    const { hand, state } = fakeHand();
    const made = tapingRtc(hand);
    const sent: CallSignal[] = [];
    let asked = 0;
    const place: CallPlace = {
      frames: true,
      nameless,
      send: async (_who, signal) => void sent.push(signal),
      callRelay: async () => TURN,
      line: () => undefined,
      name: () => '',
      keep: () => {
        asked += 1;
        return async () => undefined;
      },
    };
    const call = startCall(place, 'contact:aa', false, TURN, made.rtc);
    await settle();
    call.receive({ id: call.id, kind: 'answer', sdp: 'v=0\r\nanswer', tap: true, fk2: HALF });
    await settle();
    made.connections[0]!.connect(new FakeStream([new FakeTrack('audio')]));
    call.recording.ask();
    call.receive({ id: call.id, kind: 'tapeok', yes: true, of: 1 });
    await settle();
    assert.deepEqual([asked, call.recording.ours, state.starts], nameless ? [0, 'no', 0] : [1, 'on', 1]);
    endCall();
    closeCall(call);
    await settle();
  }
});

test('its space closed since, and another open: what was said is kept in neither, and leaves no file', { skip: !coreReady && 'build the core first' }, async () => {
  files.clear();
  blobs.clear();
  const clips = () => [...files.keys(), ...blobs.keys()].filter((name) => name.includes('erevos-voice-')).length;
  const piece: Taped = { audio: Uint8Array.of(1, 2, 3), ms: 5000 };
  const shown: Message[] = [];
  const stop = onSpaceCallLine((line) => void shown.push(line));
  try {
    setCurrentSpace(0, randomBytes(32));
    const first = (await spaceChats()).history;
    const keep = spaceCalls.keep!('contact:aa', true);
    await keep(piece);
    assert.equal(shown.length, 1);
    assert.equal(first.messages().filter((m) => m.voice).length, 1);
    assert.equal(clips(), 1);
    forgetSpaceChats();
    setCurrentSpace(1, randomBytes(32));
    const second = (await spaceChats()).history;
    await assert.rejects(keep(piece), /Its chats closed/);
    assert.equal(shown.length, 1);
    assert.equal(second.messages().length, 0);
    assert.equal(clips(), 1);
  } finally {
    stop();
    forgetSpaceChats();
    setCurrentSpace(null);
  }
});

test('one that is not kept leaves no file, and the chat says there was one', async () => {
  const lines: Message[] = [];
  let clip = '';
  await assert.rejects(
    keepTaped('contact:aa', true, { audio: Uint8Array.of(1, 2, 3), ms: 5000 }, 0, async (line) => {
      if (line.voice) {
        clip = line.voice.id;
        assert.ok(await loadClip(line.voice));
        lines.push(line);
        throw new Error('No space left on device');
      }
      lines.push(line);
    }),
    /No space/,
  );
  assert.ok(clip);
  assert.equal(await loadClip(lines[0]!.voice!), null);
  assert.equal(lines[1]!.text, '📞 Call recording, not kept');
  assert.equal(shownLine(lines[1]!.text), '📞 Call recording, not kept');
  assert.equal(isTaped(lines[1]!), false);
});

test('a linked computer in the call asks and answers too; none that is not in it', () => {
  const calls = new LinkedCalls();
  calls.device('pc', 'c', { id: ID, kind: 'offer', video: false, sdp: 'v=0', at: 1 }, false, 1);
  const ask: CallSignal = { id: ID, kind: 'tape', do: 'ask', n: 1 };
  assert.deepEqual(calls.device('pc', 'c', ask, false, 2), [{ to: 'contact', c: 'c', signal: ask }]);
  assert.deepEqual(calls.device('other', 'c', ask, false, 2), []);
  const no: CallSignal = { id: ID, kind: 'tapeok', yes: false, of: 1 };
  assert.deepEqual(calls.contact('c', no, ['pc'], false, 3), [{ to: 'devices', c: 'c', ids: ['pc'], signal: no }]);
});

test('the call screen says it the whole time, and the lock waits where it must', () => {
  const screen = read('components/call-screen.tsx');
  assert.match(screen, /<RecordingNotice said=\{tapeSays\(call, now\)\} \/>/);
  assert.match(screen, /recording\.theirs === 'on' \? <Round title=\{t\('Stop their recording'\)\}/);
  assert.match(read('app/_layout.tsx'), /relockAfterCall\.current \|\| currentCall\(\) \|\| tapeKeeping\(\)/);
  assert.equal(read('app/chat.tsx').match(/\|\| tapeKeeping\(\)/g)?.length, 2);
  // It is a voice message's file, so backups hold it, and every text that says where it stays says so.
  assert.match(read('lock/backup.ts'), /name\.startsWith\(ATTACHMENT\) \|\| name\.startsWith\(VOICE\)/);
  assert.match(read('components/call-record.tsx'), /into your backups/);
  assert.match(screen, /on their device and in their backups/);
  // On a linked device only its line goes, and it is not written out.
  assert.match(read('lib/devices.ts'), /if \(m\.voice && !isTaped\(m\)\)/);
  assert.match(read('app/chat.tsx'), /canWriteOut\(\) && !isTaped\(message\)/);
  // The core copies the sound before it is sealed and after it opened, only of the connection taped.
  const core = read('../crates/erevos-ffi/src/call_frames.rs');
  assert.match(core, /call_tape::heard\(\(\*this\)\.connection, false, frame\)/);
  assert.match(core, /call_tape::heard\(\(\*this\)\.connection, true, &out\[\.\.n\]\)/);
});
