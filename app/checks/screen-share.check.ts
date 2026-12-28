// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A screen shown in a call (lib/call.ts shareScreen, lib/screen-share.ts): both phones of a call
// with a stand-in for WebRTC, what each says to the other, the arrow, and how it stops; and what
// goes wrong: refused, stopped twice, locked while it starts, no answer, both at once, an Erevos
// from before. What the phone itself does (ScreenShare.kt) is read here, and tried on phones.
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterEach, mock, test } from 'node:test';

import { ADD_MS, Call, currentCall, POINT_EVERY_MS, SCREEN_AGAIN_MS, SCREEN_SETTLES_MS, type OpenScreen, type Rtc, type ScreenEnd, type Track } from '../lib/call';
import type { HelpHand } from '../lib/call-help';
import { decodeCall, type CallSignal } from '../lib/call-signal';
import { LinkedCalls } from '../lib/linked-calls';
import { ASKED_FOR_MS, handheld, KEPT_OUT_AFTER_MS, namePointer, pageScreens, phoneScreens, screenScale, type Phone } from '../lib/screen-share';
import { CLOSER, partOf, pictureFrame } from '../lib/shared-view';
import { fakeRtc, FakeStream, FakeTrack } from './fake-rtc';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const settle = () => new Promise((resolve) => setTimeout(resolve, 40));
const ID = '0123456789abcdef';
const TURN = { urls: ['turn:relay.example.org:3478'], username: '1', credential: 'c' };

const made: Call[] = [];
afterEach(() => {
  for (const call of made.splice(0)) call.hangUp();
  currentCall()?.hangUp();
  mock.timers.reset();
});

/** A stand-in for a phone whose screen can be shown. `answer`: what the owner says to the system's question. */
function phone({ can = true, answer = async () => true as boolean } = {}) {
  const base = fakeRtc();
  const opened: { track: FakeTrack; closed: number; end(why: ScreenEnd): void; changed(): void }[] = [];
  const points: [number, number][] = [];
  const now = { covered: false, arrow: false };
  let told: ((recorded: boolean) => void) | null = null;
  const rtc: Rtc = {
    ...base.rtc,
    recording: (each) => {
      told = each;
      each(false);
      return () => (told = null);
    },
    screen: {
      can: () => can,
      async open({ ended, changed }): Promise<OpenScreen | null> {
        if (!(await answer())) return null;
        const track = new FakeTrack('video');
        const it = { track, closed: 0, end: ended, changed };
        opened.push(it);
        return { track, close: () => void ((it.closed += 1), track.stop()) };
      },
      covered: () => now.covered,
      arrow: () => now.arrow,
      point: (x, y) => void points.push([x, y]),
    },
  };
  // Erevos Help on it (lib/call-help.ts).
  const help = { ready: false, did: [] as string[], told: null as Parameters<HelpHand['begin']>[2] | null };
  rtc.help = {
    ready: () => help.ready,
    asks: (who) => void help.did.push(`asks ${who}`),
    asksNoMore: () => undefined,
    begin: (who, ms, each) => {
      help.did.push(`begin ${who} ${ms}`);
      help.told = each;
    },
    act: (act) => void help.did.push(act.do),
    end: () => void help.did.push('end'),
  };
  return { ...base, rtc, opened, points, now, help, record: (on: boolean) => told?.(on) };
}

const kinds = (sent: CallSignal[]) => sent.map((s) => (s.kind === 'screen' ? `screen ${s.on ? 'on' : 'off'}` : s.kind));
const video = (p: ReturnType<typeof phone>) => p.connections[0].getSenders().filter((s) => s.track?.kind === 'video' && !(s.track as FakeTrack).stopped);

/** Two phones in a connected call. `drop`: signals of ours that do not reach them; `old`: their Erevos is from before. */
async function pair({ camera = false, a = phone(), b = phone(), drop = (_: CallSignal) => false, old = false }: { camera?: boolean; a?: ReturnType<typeof phone>; b?: ReturnType<typeof phone>; drop?: (signal: CallSignal) => boolean; old?: boolean } = {}) {
  const sentA: CallSignal[] = [];
  const sentB: CallSignal[] = [];
  let ours!: Call;
  let theirs: Call | null = null;
  // As it goes in a message: words only, and read as such.
  const over = (signal: CallSignal) => decodeCall(JSON.parse(JSON.stringify(signal)))!;
  const without = (signal: CallSignal) => {
    const { scr: _, ...rest } = signal as Record<string, unknown>;
    return (old ? rest : signal) as CallSignal;
  };
  ours = Call.start({
    peer: 'contact:b', video: camera, relay: TURN, rtc: a.rtc, frames: true,
    events: { onChange: () => undefined, helper: async () => 'Nikos', send: async (s) => { sentA.push(s); if (!drop(s)) queueMicrotask(() => theirs?.receive(over(s))); } },
  });
  made.push(ours);
  await settle();
  const offer = over(sentA[0]) as Extract<CallSignal, { kind: 'offer' }>;
  // The other phone: a call of its own in the same process.
  const Free = Call as unknown as { incoming: typeof Call.incoming };
  theirs = asOther(() => Free.incoming(offer, { peer: 'contact:a', relay: TURN, rtc: b.rtc, frames: true, events: { onChange: () => undefined, send: async (s) => { sentB.push(s); queueMicrotask(() => ours.receive(over(without(s)))); } } }))!;
  made.push(theirs);
  await theirs.answer(camera);
  await settle();
  a.connections[0].connect(new FakeStream([new FakeTrack('audio'), ...(camera ? [new FakeTrack('video')] : [])]));
  b.connections[0].connect(new FakeStream([new FakeTrack('audio'), ...(camera ? [new FakeTrack('video')] : [])]));
  await settle();
  sentA.length = 0;
  sentB.length = 0;
  return { a, b, ours, theirs, sentA, sentB };
}

// One phone has one call: the second phone of the check is made while the first's is out of the way.
function asOther<T>(make: () => T): T {
  const first = currentCall();
  const state = first?.state;
  if (first) first.state = 'ended';
  try {
    return make();
  } finally {
    if (first && state) first.state = state;
  }
}

test('what is said of a shared screen is read, and nothing that is not it', () => {
  assert.deepEqual(decodeCall({ id: ID, kind: 'screen', on: true, n: 1, covered: true, arrow: true }), { id: ID, kind: 'screen', on: true, n: 1, covered: true, arrow: true });
  assert.deepEqual(decodeCall({ id: ID, kind: 'screen', on: false, n: 2, covered: 'yes' }), { id: ID, kind: 'screen', on: false, n: 2 });
  assert.deepEqual(decodeCall({ id: ID, kind: 'point', x: 0, y: 1, n: 3 }), { id: ID, kind: 'point', x: 0, y: 1, n: 3 });
  for (const bad of [{ kind: 'screen', on: true }, { kind: 'screen', n: 1 }, { kind: 'screen', on: true, n: 0 }, { kind: 'screen', on: true, n: 1.5 }, { kind: 'point', x: -0.1, y: 0, n: 1 }, { kind: 'point', x: 0.5, y: 1.01, n: 1 }, { kind: 'point', x: NaN, y: 0, n: 1 }, { kind: 'point', x: 0.5, y: '0', n: 1 }]) assert.equal(decodeCall({ id: ID, ...bad }), null);
  assert.deepEqual(decodeCall({ id: ID, kind: 'reoffer', sdp: 'v=0', scr: true }), { id: ID, kind: 'reoffer', sdp: 'v=0', scr: true });
  assert.deepEqual(decodeCall({ id: ID, kind: 'answer', sdp: 'v=0', scr: true }), { id: ID, kind: 'answer', sdp: 'v=0', scr: true });
});

test('in a call with its screen shown, one let in advance asks, taps after a yes, and all of it ends with the screen', async () => {
  const a = phone();
  a.help.ready = true;
  const { ours, theirs, sentA } = await pair({ a });
  assert.equal(theirs.help.canAsk, false);
  await ours.shareScreen();
  await settle();
  assert.equal(theirs.help.canAsk, true);
  theirs.help.ask();
  await settle();
  await ours.help.answer(5);
  await settle();
  a.help.told!.now({ left: 299_000, blocked: false, waits: false });
  await settle();
  assert.equal(theirs.help.act({ do: 'tap', x: 0.5, y: 0.5 }), true);
  await settle();
  ours.stopScreen();
  await settle();
  assert.deepEqual(a.help.did, ['asks Nikos', 'begin Nikos 300000', 'tap', 'end']);
  assert.deepEqual([theirs.help.helping, theirs.help.canAsk, ours.help.given, ours.state], [null, false, null, 'connected']);
  // Without Erevos Help, or its permission, none of it is said.
  a.help.ready = false;
  sentA.length = 0;
  await ours.shareScreen();
  await settle();
  assert.equal(theirs.help.canAsk, false);
  assert.ok(sentA.every((s) => !('help' in s)));

  // The phone locks, or the call ends, while they help.
  for (const over of [() => a.opened.at(-1)!.end('locked'), () => ours.hangUp()]) {
    if (ours.sharing === 'on') ours.stopScreen();
    await settle();
    a.help.ready = true;
    await ours.shareScreen();
    await settle();
    theirs.help.ask();
    await settle();
    await ours.help.answer(5);
    await settle();
    assert.ok(theirs.help.helping);
    a.help.did.length = 0;
    over();
    await settle();
    assert.deepEqual([a.help.did, theirs.help.helping], [['end'], null]);
  }
});

test('in a voice call the screen comes without asking, no camera turns on, and it stays a voice call after', async () => {
  const { a, b, ours, theirs, sentA, sentB } = await pair();
  assert.ok(ours.canShareScreen);
  await ours.shareScreen();
  await settle();
  assert.deepEqual([ours.sharing, theirs.theyShare, theirs.askingVideo, theirs.video, ours.video], ['on', true, false, false, false]);
  assert.deepEqual(kinds(sentA), ['reoffer', 'screen on']);
  assert.deepEqual(kinds(sentB), ['reanswer']);
  assert.ok(!b.asked.slice(1).some((m) => m.video));
  assert.equal(video(a)[0].track, a.opened[0].track);
  // Neither shares over the other, nor asks for video meanwhile.
  assert.deepEqual([theirs.canShareScreen, theirs.canAddVideo, ours.canAddVideo], [false, false, false]);

  ours.stopScreen();
  await settle();
  assert.deepEqual([ours.sharing, ours.shareEnded, theirs.theyShare, ours.state, theirs.state], ['no', 'here', false, 'connected', 'connected']);
  assert.equal(a.opened[0].track.stopped, true);
  assert.deepEqual([ours.video, theirs.video], [false, false]);

  // Again: through what sent it before, with no new description.
  sentA.length = 0;
  await ours.shareScreen();
  await settle();
  assert.deepEqual(kinds(sentA), ['screen on']);
  assert.equal(video(a)[0].track, a.opened[1].track);
  ours.stopScreen();
  await settle();

  // And video added after goes the same way: their screen shows the first picture that comes.
  // (Each description of WebRTC's own has another number; the stand-in's are all alike.)
  (theirs as unknown as { lastChange: string }).lastChange = '';
  await Promise.all([ours.addVideo(), settle().then(() => theirs.acceptVideo())]);
  await settle();
  assert.equal(ours.video, true);
  assert.equal(a.connections[0].getSenders().filter((s) => s.track?.kind === 'video').length, 1);
  assert.equal(a.connections[0].transceivers.filter((t) => t.receiver.track.kind === 'video').length, 1);
});

test('in a video call the screen goes in the camera’s place, which waits off and comes back as it was', async () => {
  const { a, ours, theirs, sentA } = await pair({ camera: true });
  const camera = a.streams[0].getVideoTracks()[0];
  await ours.shareScreen();
  await settle();
  assert.deepEqual(kinds(sentA), ['screen on']);
  assert.equal(camera.enabled, false);
  assert.equal(video(a)[0].track, a.opened[0].track);
  // The camera's buttons do not turn it on under the screen.
  ours.setCameraOff(false);
  assert.equal(camera.enabled, false);
  ours.switchCamera();
  assert.equal(camera.switched, 0);
  ours.stopScreen();
  await settle();
  assert.deepEqual([camera.enabled, video(a)[0].track === camera, theirs.theyShare], [true, true, false]);
  // Turned off before, it stays off after.
  ours.setCameraOff(true);
  await ours.shareScreen();
  ours.stopScreen();
  await settle();
  assert.equal(camera.enabled, false);
});

test('refused by its owner, nothing is said to them, and it can be asked again', async () => {
  let yes = false;
  const a = phone({ answer: async () => yes });
  const { ours, theirs, sentA } = await pair({ a });
  await ours.shareScreen();
  assert.deepEqual([ours.sharing, ours.shareEnded, sentA.length, theirs.theyShare], ['no', 'refused', 0, false]);
  yes = true;
  await ours.shareScreen();
  assert.equal(ours.sharing, 'on');
});

test('tapped twice, one screen opens; stopped twice, it stops once', async () => {
  const { a, ours, sentA } = await pair();
  await Promise.all([ours.shareScreen(), ours.shareScreen()]);
  await settle();
  assert.equal(a.opened.length, 1);
  ours.stopScreen();
  ours.stopScreen('outside');
  await settle();
  assert.equal(ours.shareEnded, 'here');
  assert.equal(kinds(sentA).filter((k) => k === 'screen off').length, 1);
});

test('locked, or stopped from its notice, while shown or while it still starts', async () => {
  const { a, ours, theirs } = await pair();
  await ours.shareScreen();
  await settle();
  a.opened[0].end('locked');
  await settle();
  assert.deepEqual([ours.sharing, ours.shareEnded, theirs.theyShare, ours.state], ['no', 'locked', false, 'connected']);

  // The system's question still open: closed as soon as it is answered.
  let answer: (yes: boolean) => void = () => undefined;
  const slow = phone({ answer: () => new Promise((resolve) => (answer = resolve)) });
  made.splice(0).forEach((call) => call.hangUp());
  const two = await pair({ a: slow });
  const asked = two.ours.shareScreen();
  assert.equal(two.ours.sharing, 'asking');
  two.ours.stopScreen();
  answer(true);
  await asked;
  assert.deepEqual([two.ours.sharing, slow.opened[0].closed > 0, two.theirs.theyShare, two.sentA.length], ['no', true, false, 0]);
});

test('no answer from them: it stops trying, says so, and the call goes on', async () => {
  const { a, ours, theirs, sentA } = await pair({ drop: (s) => s.kind === 'reoffer' });
  mock.timers.enable({ apis: ['setTimeout'] });
  const asked = ours.shareScreen();
  for (let i = 0; i < 20; i++) {
    await Promise.resolve();
    mock.timers.tick(20);
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.deepEqual(kinds(sentA), ['reoffer']);
  mock.timers.tick(ADD_MS);
  await asked;
  assert.deepEqual([ours.sharing, ours.shareEnded, ours.state, a.opened[0].track.stopped, theirs.theyShare], ['no', 'failed', 'connected', true, false]);
  assert.equal(video(a).length, 0);
});

test('stopped while it waits for their answer: nothing more is taken at once, and it is put away after', async () => {
  const { a, ours, theirs } = await pair();
  const asked = ours.shareScreen();
  while (!a.opened.length) await Promise.resolve();
  ours.stopScreen();
  await asked;
  await settle();
  assert.deepEqual([ours.sharing, a.opened[0].track.stopped, theirs.theyShare, video(a).length], ['no', true, false, 0]);
});

test('the call over while it is shown, or starts: everything of it goes, on both phones', async () => {
  const { a, ours, theirs } = await pair();
  await ours.shareScreen();
  await settle();
  theirs.hangUp();
  await settle();
  assert.deepEqual([ours.state, ours.sharing, a.opened[0].closed > 0, theirs.theyShare], ['ended', 'no', true, false]);
});

test('both at once: the caller’s goes on, the other stops', async () => {
  const { ours, theirs } = await pair({ camera: true });
  await Promise.all([ours.shareScreen(), theirs.shareScreen()]);
  await settle();
  assert.deepEqual([ours.sharing, theirs.sharing, theirs.shareEnded, theirs.theyShare, ours.theyShare], ['on', 'no', 'theirs', true, false]);
});

test('an Erevos from before is offered nothing, and says it is too old', async () => {
  const { ours, theirs } = await pair({ old: true });
  assert.deepEqual([ours.canShareScreen, ours.screenTooOld, theirs.canShareScreen], [false, true, true]);
  await ours.shareScreen();
  assert.equal(ours.sharing, 'no');
  // A phone or browser that cannot shows none of it.
  made.splice(0).forEach((call) => call.hangUp());
  const cannot = await pair({ a: phone({ can: false }) });
  assert.deepEqual([cannot.ours.canShareScreen, cannot.ours.screenTooOld, cannot.theirs.canShareScreen], [false, false, true]);
});

test('covered and the arrow are told as they change, said again now and then, and an older word is not taken', async (t) => {
  const { a, ours, theirs, sentA } = await pair();
  t.mock.timers.enable({ apis: ['setInterval'] });
  await ours.shareScreen();
  await settle();
  assert.deepEqual([theirs.theyCovered, theirs.theyTakePoints], [false, false]);
  a.now.covered = a.now.arrow = true;
  a.opened[0].changed();
  await settle();
  assert.deepEqual([theirs.theyCovered, theirs.theyTakePoints], [true, true]);
  const before = sentA.length;
  t.mock.timers.tick(SCREEN_AGAIN_MS);
  assert.equal(sentA.length, before + 1);
  theirs.receive({ id: ours.id, kind: 'screen', on: false, n: 1 });
  assert.equal(theirs.theyShare, true);
  ours.stopScreen();
  await settle();
  const after = sentA.length;
  t.mock.timers.tick(SCREEN_AGAIN_MS * 2);
  assert.equal(sentA.length, after);
});

test('the arrow: only with its permission, not over Erevos, not once it stopped, and not more often than it can be followed', async (t) => {
  const { a, ours, theirs, sentB } = await pair();
  await ours.shareScreen();
  await settle();
  theirs.pointAt(0.5, 0.5);
  assert.deepEqual(sentB.filter((s) => s.kind === 'point'), []);
  a.now.arrow = true;
  a.opened[0].changed();
  await settle();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  theirs.pointAt(0.25, 0.123456);
  theirs.pointAt(0.3, 0.3);
  theirs.pointAt(2, -1);
  t.mock.timers.tick(POINT_EVERY_MS);
  t.mock.timers.tick(POINT_EVERY_MS);
  await Promise.resolve();
  t.mock.timers.reset();
  await settle();
  assert.deepEqual(a.points, [[0.25, 0.1235], [1, 0]]);
  // One come twice is shown once.
  const [last] = sentB.filter((s) => s.kind === 'point').slice(-1);
  ours.receive(last);
  assert.equal(a.points.length, 2);
  // Covered here though they do not know yet; or stopped.
  a.now.covered = true;
  ours.receive({ id: ours.id, kind: 'point', x: 0, y: 0, n: 90 });
  a.now.covered = false;
  ours.stopScreen();
  await settle();
  ours.receive({ id: ours.id, kind: 'point', x: 0, y: 0, n: 91 });
  assert.equal(a.points.length, 2);
});

test('our own sharing is not told as a recording; one that began before is, and one still on after', async (t) => {
  const { a, ours, sentA } = await pair();
  const said = () => sentA.filter((s) => s.kind === 'recording').map((s) => s.kind === 'recording' && s.on);
  await ours.shareScreen();
  a.record(true);
  assert.deepEqual([said(), ours.weRecord], [[], false]);
  ours.stopScreen();
  await settle();
  a.record(false);
  assert.deepEqual(said(), []);
  a.record(true);
  assert.deepEqual(said(), []);
  await new Promise((resolve) => setTimeout(resolve, SCREEN_SETTLES_MS + 100));
  assert.deepEqual([said(), ours.weRecord], [[true], true]);
  await ours.shareScreen();
  assert.equal(ours.weRecord, true);
  void t;
});

test('a linked device’s words about a screen go through the phone to the contact', () => {
  const calls = new LinkedCalls();
  const c = { identity: 'a'.repeat(64) } as never;
  calls.device('d1', c, { id: ID, kind: 'offer', video: false, sdp: 'v=0', at: Date.now() } as CallSignal, false);
  for (const signal of [{ id: ID, kind: 'screen', on: true, n: 1 }, { id: ID, kind: 'point', x: 0, y: 0, n: 1 }, { id: ID, kind: 'saving', on: true }] as CallSignal[]) {
    assert.deepEqual(calls.device('d1', c, signal, false), [{ to: 'contact', c, signal }]);
    assert.deepEqual(calls.device('d2', c, signal, false), []);
  }
});

/** A stand-in for what the phone gives (ScreenShare.kt): `did` is what was asked of it, in order. */
function device({ capture = async () => ({ track: new FakeTrack('video') as Track }), prepare = true, locked = false }: { capture?: () => Promise<{ track: Track }>; prepare?: boolean; locked?: boolean } = {}) {
  const did: string[] = [];
  let stop: ((why: 'outside' | 'locked') => void) | null = null;
  const now = { front: false };
  const it: Phone = {
    capture: async (scale) => (did.push(`capture ${scale}`), capture()),
    size: () => ({ width: 1440, height: 3120 }),
    keepOut: (on) => void did.push(on ? 'kept out' : 'let in'),
    prepare: () => (did.push('prepare'), prepare),
    notice: () => void did.push('notice'),
    stop: () => void did.push('stop'),
    locked: () => locked,
    onStop: (told) => ((stop = told), () => (stop = null)),
    inFront: () => now.front,
    onFront: () => () => void did.push('front off'),
    arrowAllowed: () => true,
    arrowAt: (x, y, name) => void did.push(`arrow ${x} ${y} ${name}`),
  };
  return { it, did, now, stop: (why: 'outside' | 'locked') => stop?.(why), listening: () => stop !== null };
}

test('the phone: Erevos is kept out before Android asks, and let in only a while after it stopped, once', async (t) => {
  const d = device();
  const ends: ScreenEnd[] = [];
  const opened = (await phoneScreens(d.it).open({ ended: (why) => ends.push(why), changed: () => undefined }))!;
  assert.deepEqual(d.did, ['kept out', 'prepare', 'capture 0.5', 'notice']);
  d.stop('locked');
  assert.deepEqual(ends, ['locked']);
  d.did.length = 0;
  t.mock.timers.enable({ apis: ['setTimeout'] });
  opened.close();
  opened.close();
  assert.deepEqual(d.did, ['front off', 'stop']);
  assert.equal(d.listening(), false);
  assert.equal((opened.track as unknown as FakeTrack).stopped, true);
  t.mock.timers.tick(KEPT_OUT_AFTER_MS - 1);
  assert.equal(d.did.includes('let in'), false);
  t.mock.timers.tick(1);
  assert.equal(d.did.filter((each) => each === 'let in').length, 1);
});

test('the phone: refused is no failure; anything else is, and either leaves nothing running', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const no = device({ capture: async () => Promise.reject(Object.assign(new Error('NotAllowedError'), { name: 'Error' })) });
  assert.equal(await phoneScreens(no.it).open({ ended: () => assert.fail('told'), changed: () => undefined }), null);
  const broken = device({ capture: async () => Promise.reject(new Error('no memory')) });
  await assert.rejects(async () => phoneScreens(broken.it).open({ ended: () => assert.fail('told'), changed: () => undefined }), /no memory/);
  const unready = device({ prepare: false });
  await assert.rejects(async () => phoneScreens(unready.it).open({ ended: () => assert.fail('told'), changed: () => undefined }));
  assert.equal(unready.did.some((each) => each.startsWith('capture')), false);
  t.mock.timers.tick(KEPT_OUT_AFTER_MS);
  for (const each of [no, broken, unready]) assert.deepEqual([each.did.includes('stop'), each.did.includes('let in'), each.did.includes('notice'), each.listening()], [true, true, false, false]);
  assert.equal(phoneScreens(null).can(), false);
  assert.equal(await phoneScreens(null).open({ ended: () => undefined, changed: () => undefined }), null);
});

test('the phone: its question gone without an answer is given up in time, and a yes after that captures nothing', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let yes: (got: { track: Track }) => void = () => undefined;
  const d = device({ capture: () => new Promise((resolve) => (yes = resolve)) });
  const given = assert.rejects(async () => phoneScreens(d.it).open({ ended: () => assert.fail('told'), changed: () => undefined }), /No answer/);
  t.mock.timers.tick(ASKED_FOR_MS - 1);
  assert.equal(d.did.includes('stop'), false);
  t.mock.timers.tick(1);
  await given;
  t.mock.timers.tick(KEPT_OUT_AFTER_MS);
  assert.deepEqual([d.did.includes('stop'), d.did.includes('let in'), d.did.includes('notice'), d.listening()], [true, true, false, false]);
  let released = 0;
  const track = Object.assign(new FakeTrack('video'), { release: () => void released++ });
  yes({ track: track as unknown as Track });
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual([track.stopped, released], [true, 1]);
});

test('the name beside the arrow is the one given for this call; the picture keeps its shorter side at 720', () => {
  const d = device();
  namePointer('Anna');
  phoneScreens(d.it).point(0.5, 0.25);
  namePointer('');
  phoneScreens(d.it).point(0, 1);
  assert.deepEqual(d.did, ['arrow 0.5 0.25 Anna', 'arrow 0 1 ']);
  assert.deepEqual([screenScale({ width: 1440, height: 3120 }), screenScale({ width: 2400, height: 1080 }), screenScale({ width: 480, height: 800 }), screenScale({ width: 0, height: 0 })], [0.5, 720 / 1080, 1, 1]);
});

test('a computer: refused, broken, locked, stopped by the browser, and closed twice', async () => {
  const shown: string[] = [];
  let lock: (() => void) | null = null;
  const hears = { on: () => void shown.push('on'), off: () => void shown.push('off'), onLock: (told: () => void) => ((lock = told), () => void (lock = null)) };
  const screens = (get?: () => Promise<{ getVideoTracks(): Track[]; getTracks(): Track[] }>, can = true) => pageScreens(() => (get ? { getDisplayMedia: get } : {}), () => can, hears);
  assert.deepEqual([screens().can(), screens(async () => Promise.reject(), false).can(), screens(async () => Promise.reject()).can()], [false, false, true]);
  const nothing = { ended: () => assert.fail('told'), changed: () => undefined };
  assert.equal(await screens(async () => Promise.reject(Object.assign(new Error('x'), { name: 'NotAllowedError' }))).open(nothing), null);
  await assert.rejects(async () => screens(async () => Promise.reject(new Error('broken'))).open(nothing), /broken/);
  await assert.rejects(async () => screens(async () => ({ getVideoTracks: () => [], getTracks: () => [] })).open(nothing));
  assert.deepEqual(shown, []);
  const track = new FakeTrack('video') as unknown as Track & FakeTrack;
  const ends: ScreenEnd[] = [];
  const opened = (await screens(async () => ({ getVideoTracks: () => [track], getTracks: () => [track] })).open({ ended: (why) => ends.push(why), changed: () => undefined }))!;
  (lock as (() => void) | null)?.();
  assert.deepEqual(ends, ['locked']);
  opened.close();
  opened.close();
  assert.deepEqual([shown, lock, track.stopped], [['on', 'off'], null, true]);
});

test('which browsers are a phone’s or a tablet’s: those only watch', () => {
  assert.equal(handheld('Mozilla/5.0 (Linux; Android 16; Pixel 9)', 5), true);
  assert.equal(handheld('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)', 5), true);
  assert.equal(handheld('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5), true);
  assert.equal(handheld('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0), false);
  assert.equal(handheld('Mozilla/5.0 (X11; Linux x86_64) Chrome/150', 10), false);
});

test('where the picture lies, how far it moves, and the part a finger is on', () => {
  const room = { width: 400, height: 600 };
  const whole = pictureFrame(room, { width: 720, height: 1440 });
  assert.deepEqual(whole, { x: 50, y: 0, width: 300, height: 600 });
  // Whole, it does not move.
  assert.deepEqual(pictureFrame(room, { width: 720, height: 1440 }, 1, { x: 90, y: 90 }), whole);
  assert.deepEqual(partOf({ x: 200, y: 150 }, whole), { x: 0.5, y: 0.25 });
  assert.equal(partOf({ x: 49, y: 150 }, whole), null);
  // Closer, never past its edge.
  const far = pictureFrame(room, { width: 720, height: 1440 }, CLOSER, { x: 9999, y: -9999 });
  assert.ok(Math.abs(far.x) < 1e-9 && Math.abs(far.y + far.height - room.height) < 1e-9);
  for (const none of [pictureFrame({ width: 0, height: 0 }, { width: 1, height: 1 }), pictureFrame(room, { width: 0, height: 9 })]) assert.equal(partOf({ x: 0, y: 0 }, none), null);
});

test('the computer’s window: only what was chosen is given, once, and not for long; nothing by itself', async () => {
  const { Screens, systemAsks, ANSWER_MS } = createRequire(import.meta.url)('../../desktop/screen.js') as {
    Screens: new (o: Record<string, unknown>) => { list(): Promise<{ sources?: { id: string }[]; system?: boolean; refused?: boolean }>; choose(id: string): boolean; waiting: boolean; take(): Promise<{ id: string } | null> };
    systemAsks: (platform: string, env: Record<string, string>) => boolean;
    ANSWER_MS: number;
  };
  const source = (id: string) => ({ id, name: id, thumbnail: { isEmpty: () => true, toDataURL: () => '' } });
  let asked = 0;
  const capturer = { getSources: async () => ((asked += 1), [source('screen:1'), source('window:own'), source('window:2')]) };
  let at = 0;
  const screens = new Screens({ capturer, ask: false, own: () => 'window:own', now: () => at });
  assert.equal(await screens.take(), null);
  assert.deepEqual((await screens.list()).sources?.map((s) => s.id), ['screen:1', 'window:2']);
  assert.equal(screens.choose('window:own'), false);
  // The list is good for one choice.
  assert.equal(screens.choose('screen:1'), false);
  await screens.list();
  assert.equal(screens.choose('screen:1'), true);
  assert.equal(screens.waiting, true);
  assert.equal((await screens.take())?.id, 'screen:1');
  assert.equal(await screens.take(), null);
  await screens.list();
  screens.choose('window:2');
  at += ANSWER_MS;
  assert.deepEqual([screens.waiting, await screens.take()], [false, null]);
  // Where the system asks, its question comes only as Erevos asks for the screen.
  asked = 0;
  const wayland = new Screens({ capturer, ask: true });
  assert.deepEqual([await wayland.list(), asked], [{ system: true }, 0]);
  assert.equal(wayland.choose(''), true);
  assert.equal((await wayland.take())?.id, 'screen:1');
  const silent = new Screens({ capturer: { getSources: async () => Promise.reject(new Error('no portal')) }, ask: true });
  silent.choose('');
  assert.equal(await silent.take(), null);
  assert.deepEqual(await new Screens({ capturer, ask: false, refused: () => true }).list(), { refused: true });
  assert.deepEqual([systemAsks('linux', { XDG_SESSION_TYPE: 'wayland' }), systemAsks('linux', { XDG_SESSION_TYPE: 'x11', WAYLAND_DISPLAY: 'w' }), systemAsks('win32', {})], [true, false, false]);
});

test('Android: every window is kept out, the arrow takes no touch, and notices say nothing meanwhile', () => {
  const own = 'modules/erevos-device/android/src/main/';
  const manifest = read(`${own}AndroidManifest.xml`);
  for (const permission of ['FOREGROUND_SERVICE_MEDIA_PROJECTION', 'SYSTEM_ALERT_WINDOW']) assert.match(manifest, new RegExp(`android\\.permission\\.${permission}`));
  const share = read(`${own}java/expo/modules/erevosdevice/ScreenShare.kt`);
  assert.match(share, /FLAG_NOT_TOUCHABLE/);
  assert.match(share, /FLAG_NOT_FOCUSABLE/);
  assert.match(share, /ACTION_SCREEN_OFF/);
  for (const path of [`${own}java/expo/modules/erevosdevice/LivePlace.kt`, 'modules/erevos-phone/android/src/main/java/expo/modules/erevosphone/CallNotices.kt', 'modules/erevos-sms/android/src/main/java/expo/modules/erevossms/SmsStore.kt', 'modules/erevos-contacts/android/src/main/java/expo/modules/erevoscontacts/Birthdays.kt']) assert.match(read(path), /erevos\.sharing|ScreenShare\.on/, path);
  assert.match(read('lib/webrtc.ts'), /keepPrivate\('sharing', on\)/);
});

test('the call’s screen: what is asked first warns of banks; on a computer no name, face or chat shows meanwhile', () => {
  const share = read('components/call-share.tsx');
  assert.ok(share.indexOf('No bank and no service') < share.indexOf("title={t('Go on')}"));
  const screen = read('components/call-screen.tsx');
  assert.match(screen, /\{covering \? t\('In a call'\) : name\}/);
  assert.match(screen, /const canChat = call\.video && !covering &&/);
  assert.match(screen, /name: covering \? t\('The other side'\) : name/);
  // The buttons that show it are not in a group's call.
  assert.doesNotMatch(read('components/group-call-screen.tsx'), /shareScreen/);
});
