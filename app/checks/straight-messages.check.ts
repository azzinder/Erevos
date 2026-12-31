// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Messages straight between two phones in SPEED (lib/straight-road.ts, over the links of
// lib/typing-links.ts): what comes is said to be kept only once it is; with a phone silent, a no, or
// the link cut before or after it was kept, the same packets go through the server, and show once;
// one an Erevos stopped on the way is kept, and goes again. The last ones with the real core.
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterEach, test } from 'node:test';

import { bytesSource, keepFile, openChunk, straightOffer } from '../lib/attachments';
import type { ConnectionConfig, DataChannel, Rtc } from '../lib/call';
import { carriedOf, toCarry } from '../lib/chat-parts';
import { setCore, type Core } from '../lib/core';
import { fromHex, randomBytes } from '../lib/crypto';
import { setDirect } from '../lib/direct';
import { E2E, toBase64Url, type Received } from '../lib/e2e';
import { spaceShown } from '../lib/last-seen';
import { nearby } from '../lib/nearby';
import { forgetSpaceChats, setLastSeen, spaceChats } from '../lib/space-chats';
import { carriesStraight, linksFor, linkSignal, linksShownBy, sayStraight, spaceLinks, takeStraight } from '../lib/space-typing';
import { cameRef, canStraight, giveStraight, startStraight, straightSignal } from '../lib/space-straight';
import { checkedLine, FILE_GIVE_MOST, GIVE_MOST, type RoadWaits } from '../lib/straight-road';
import type { StraightFile } from '../lib/straight-signal';
import { AFTER_CUT, TypingLinks, type LinkSignal } from '../lib/typing-links';
import { goingNow, sendWaiting, waitsBefore, type SendPlace } from '../lib/waiting';
import { readChunk } from '../lock/attachment-files';
import { WAITING } from '../lock/history';
import { setCurrentSpace } from '../lock/keys';
import { FakeConnection } from './fake-rtc';
import { blobs, files } from './files-memory';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const coreReady = existsSync(built);
if (coreReady) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
} else {
  console.log('Skipping some of the straight messages checks: build the core first with node checks/build-core.mjs');
}

// A channel whose words come a turn later, in order, as a real one's; `deaf`, they are lost.
class Channel implements DataChannel {
  readyState = 'connecting';
  other: Channel | null = null;
  deaf = false;
  said: (string | Uint8Array)[] = [];
  private listeners: Record<string, ((event: { data?: unknown }) => void)[]> = {};
  send(data: string | Uint8Array) {
    if (this.readyState !== 'open') throw new Error('not open');
    const sent = typeof data === 'string' ? data : data.slice().buffer;
    this.said.push(data);
    if (this.deaf) return;
    setImmediate(() => this.other?.readyState === 'open' && this.other.emit('message', { data: sent }));
  }
  close() {
    if (this.readyState === 'closed') return;
    this.readyState = 'closed';
    this.emit('close', {});
    this.other?.close();
  }
  addEventListener(type: string, listener: (event: { data?: unknown }) => void) {
    (this.listeners[type] ??= []).push(listener);
  }
  emit(type: string, event: { data?: unknown }) {
    for (const listener of this.listeners[type] ?? []) listener(event);
  }
}

class Joined extends FakeConnection {
  channels = new Map<number, { channel: Channel; init: unknown }>();
  createDataChannel(_label: string, init: { id: number }) {
    const channel = new Channel();
    this.channels.set(init.id, { channel, init });
    return channel;
  }
}

type TakeFile = (peer: string, packets: Uint8Array[]) => Promise<boolean>;
type Take = (packets: Uint8Array[]) => Promise<boolean>;
type Side = { links: TypingLinks; made: Joined[]; sent: LinkSignal[]; take: Take | null; typing: boolean; came: Uint8Array[][]; now: number };

// For the checks of a phone gone silent or slow alone: the others have the app's own waits, as both
// phones run here in turn, and on a busy machine one's work would pass for the other's silence.
const SHORT: RoadWaits = { silence: 400, most: 2000, file: 3000, working: 50 };
// A wait that never ends is a failure, not a check that hangs.
const LONGEST = 20_000;
const later = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(true_: () => boolean) {
  for (let i = 0; i < 400 && !true_(); i++) await later(5);
  assert.ok(true_());
}

// A check that failed midway leaves no link open, whose timers would keep the run from ending.
const made: Side[] = [];
afterEach(() => made.splice(0).forEach(({ links }) => links.closeAll()));

function pair(waits: Partial<RoadWaits> = {}): { A: Side; B: Side } {
  const sides: Record<string, Side> = {};
  const make = (name: string, other: string) => {
    const made: Joined[] = [];
    const rtc: Rtc = {
      connect(config: ConnectionConfig) {
        const connection = new Joined(config);
        made.push(connection);
        return connection;
      },
      media: () => Promise.reject(new Error('no media')),
    };
    const side: Side = { made, sent: [], typing: true, came: [], now: Date.now(), take: null, links: null as unknown as TypingLinks };
    side.take = async (packets) => {
      side.came.push(packets);
      return true;
    };
    side.links = new TypingLinks(
      {
        rtc,
        allowed: () => true,
        helpers: async () => [],
        async send(_peer, signal) {
          const came = carriedOf(JSON.parse(JSON.stringify(toCarry({ tl: signal }, false))) as Record<string, unknown>).tl!;
          side.sent.push(came);
          setTimeout(() => void sides[other].links.signal(name, came), 1);
        },
        heard: () => undefined,
        typing: () => side.typing,
        takes: () => side.take !== null,
        take: (_peer, packets) => side.take!(packets),
      },
      () => side.now,
      waits,
    );
    return side;
  };
  sides.A = make('A', 'B');
  sides.B = make('B', 'A');
  made.push(sides.A, sides.B);
  return sides as { A: Side; B: Side };
}

async function linked(A: Side, B: Side) {
  A.links.want('B');
  await until(() => B.sent.length > 0 && A.made.at(-1)?.remote?.type === 'answer');
  for (const id of [7, 9]) {
    const a = A.made.at(-1)!.channels.get(id)?.channel;
    const b = B.made.at(-1)!.channels.get(id)?.channel;
    if (!a || !b) continue;
    a.other = b;
    b.other = a;
    for (const one of [a, b]) one.readyState = 'open';
    for (const one of [a, b]) one.emit('open', {});
  }
}

const road = (side: Side) => side.made.at(-1)!.channels.get(9)!.channel;
const end = (A: Side, B: Side) => {
  A.links.closeAll();
  B.links.closeAll();
};

test('messages go both ways over a channel of their own, in order, and are taken as gone only once kept', { timeout: LONGEST }, async () => {
  const { A, B } = pair();
  await linked(A, B);
  assert.deepEqual(A.made[0].channels.get(9)!.init, { negotiated: true, id: 9, ordered: true });
  assert.ok(A.links.carries('B') && B.links.carries('A'));
  let keep: () => void = () => undefined;
  const kept = new Promise<void>((resolve) => (keep = resolve));
  B.take = async (packets) => {
    await kept;
    B.came.push(packets);
    return true;
  };
  let gone: boolean | null = null;
  const going = A.links.give('B', [new Uint8Array([1, 2, 3]), new Uint8Array([4])]).then((v) => (gone = v));
  await later(30);
  assert.equal(gone, null);
  keep();
  await going;
  assert.equal(gone, true);
  assert.deepEqual(B.came.map((m) => m.map((p) => [...p])), [[[1, 2, 3], [4]]]);
  // A voice message's parts, and several at once.
  const voice = Array.from({ length: 50 }, () => randomBytes(10_400));
  const big = randomBytes(40_000);
  assert.deepEqual(await Promise.all([B.links.give('A', voice), B.links.give('A', [big]), A.links.give('B', [big])]), [true, true, true]);
  assert.deepEqual(A.came, [voice, [big]]);
  assert.deepEqual(await A.links.give('B', [new Uint8Array(GIVE_MOST + 1)]), false);
  assert.ok(A.links.carries('B'));
  end(A, B);
});

test('with an Erevos from before, or one that takes none, there is a link for «typing» alone', { timeout: LONGEST }, async () => {
  const { A, B } = pair();
  B.take = null;
  await linked(A, B);
  assert.equal(A.sent[0].m, 1);
  assert.equal(B.sent[0].m, undefined);
  assert.ok(A.links.isOpen('B'));
  assert.equal(A.links.carries('B'), false);
  assert.equal(await A.links.give('B', [new Uint8Array([1])]), false);
  end(A, B);
});

test('«typing» turned off leaves the link for messages; with neither there is none', { timeout: LONGEST }, async () => {
  const { A, B } = pair();
  A.typing = B.typing = false;
  await linked(A, B);
  assert.ok(A.links.carries('B'));
  end(A, B);
  const old = pair();
  old.A.typing = false;
  old.A.take = null;
  old.A.links.want('B');
  await later(20);
  assert.equal(old.A.made.length, 0);
  // They would link for messages, which this phone does not take, nor does it say «typing»: no.
  old.B.links.want('A');
  await until(() => old.A.sent.length > 0);
  assert.deepEqual(old.A.sent.map((s) => s.k), ['x']);
  assert.equal(old.A.made.length, 0);
  end(old.A, old.B);
});

test('a phone gone silent: it is given up within the wait, the link is let go, and tried again later', { timeout: LONGEST }, async () => {
  const { A, B } = pair(SHORT);
  await linked(A, B);
  road(A).deaf = true;
  const at = Date.now();
  assert.deepEqual(await Promise.all([A.links.give('B', [new Uint8Array([1])]), A.links.give('B', [new Uint8Array([2])])]), [false, false]);
  assert.ok(Date.now() - at < SHORT.most);
  assert.equal(A.links.count(), 0);
  A.links.want('B');
  await later(20);
  assert.equal(A.made.length, 1);
  A.now += AFTER_CUT + 1;
  A.links.want('B');
  await until(() => A.made.length === 2);
  end(A, B);
});

test('a phone slow to keep it is waited for, but not for ever', { timeout: LONGEST }, async () => {
  const { A, B } = pair(SHORT);
  await linked(A, B);
  B.take = () => later(SHORT.silence * 2).then(() => true);
  assert.equal(await A.links.give('B', [new Uint8Array([1])]), true);
  B.take = () => new Promise(() => undefined);
  assert.equal(await A.links.give('B', [new Uint8Array([1])]), false);
  end(A, B);
});

test('a no, or a failure to keep it, is said at once, and the link stays', { timeout: LONGEST }, async () => {
  const { A, B } = pair();
  await linked(A, B);
  B.take = async () => false;
  assert.equal(await A.links.give('B', [new Uint8Array([1])]), false);
  B.take = () => Promise.reject(new Error('disk full'));
  assert.equal(await A.links.give('B', [new Uint8Array([1])]), false);
  B.take = async () => true;
  assert.equal(await A.links.give('B', [new Uint8Array([1])]), true);
  end(A, B);
});

test('cut before it was kept, or after and before the word of it: not taken as gone', { timeout: LONGEST }, async () => {
  for (const after of [false, true]) {
    const { A, B } = pair();
    await linked(A, B);
    let kept = 0;
    B.take = async () => {
      if (after) kept++;
      road(B).close();
      return after;
    };
    assert.equal(await A.links.give('B', [new Uint8Array([1])]), false);
    assert.equal(kept, after ? 1 : 0);
    assert.equal(A.links.carries('B'), false);
    end(A, B);
  }
});

test('what is not ours on the channel lets the link go, and takes no room', { timeout: LONGEST }, async () => {
  assert.deepEqual(checkedLine('{"i":1,"s":[3,4]}'), { i: 1, s: [3, 4] });
  assert.deepEqual(checkedLine('{"i":7,"k":"y"}'), { i: 7, k: 'y' });
  for (const bad of ['', '{}', '{"i":0,"k":"y"}', '{"i":1,"s":[]}', '{"i":1,"s":[-1]}', '{"i":1,"s":[1.5]}', `{"i":1,"s":[${GIVE_MOST},1]}`, `{"i":1,"s":[${'1,'.repeat(65)}1]}`, 'x'.repeat(2000)]) assert.equal(checkedLine(bad), null, bad.slice(0, 40));
  for (const bad of ['hello', new Uint8Array([1]), new Uint8Array(0)]) {
    const { A, B } = pair();
    await linked(A, B);
    road(A).send(bad);
    await until(() => B.links.count() === 0);
    end(A, B);
  }
  // More bytes than it said.
  const { A, B } = pair();
  await linked(A, B);
  road(A).send('{"i":1,"s":[2]}');
  road(A).send(new Uint8Array(3));
  await until(() => B.links.count() === 0);
  assert.deepEqual(B.came, []);
  end(A, B);
});

// ---- With the real core: Bob's space open here, and Alice's phone ----

const none = { relay: '', relayKey: '' };
const nowhere: SendPlace = { sends: null, own: null, senderHex: '', here: none, ownKey: '', relayUp: false };

async function phones() {
  files.clear();
  blobs.clear();
  setCurrentSpace(0, randomBytes(32));
  const bob = await spaceChats();
  const alice = await E2E.open('space', 1, randomBytes(32));
  const { identity: bobId } = await alice.addContact({ senderHex: '', key: toBase64Url(bob.e2e.bundle) }, '', none);
  const hi = await alice.seal(bobId, 'hi', '', { at: none });
  const said = (await bob.e2e.receive(hi.first!)) as Extract<Received, { kind: 'message' }>;
  await bob.e2e.receive(hi.packet);
  await bob.e2e.acceptRequest(said.identity);
  await alice.firstSent(bobId);
  const peer = `contact:${said.identity}`;
  const done = () => {
    forgetSpaceChats();
    setCurrentSpace(null);
  };
  return { bob, alice, bobId, aliceId: said.identity, peer, done };
}

test('one that came straight and again through the server shows once, and the chat goes on', { skip: !coreReady, timeout: LONGEST }, async () => {
  const { bob, alice, bobId, aliceId, peer, done } = await phones();
  try {
    const { A, B } = pair();
    await linked(A, B);
    // Kept there, and the link cut before the word of it.
    B.take = async (packets) => {
      for (const packet of packets) {
        const received = await bob.e2e.receive(packet);
        assert.equal(received.kind, 'message');
        if (received.kind === 'message') await bob.history.add({ peer, text: received.text, mine: false, at: 1, tag: received.tag, route: 'straight' });
      }
      await bob.history.written();
      road(B).close();
      return true;
    };
    const one = await alice.seal(bobId, 'one', '', { at: none, tag: 'aaaaaaaaaaaa' });
    assert.equal(await A.links.give('B', [one.packet]), false);
    // The next goes through the server before the same packet of the first does.
    const two = await alice.seal(bobId, 'two', '', { at: none, tag: 'bbbbbbbbbbbb' });
    const next = await bob.e2e.receive(two.packet);
    assert.equal(next.kind === 'message' && next.text, 'two');
    const copy = await bob.e2e.receive(one.packet).catch(() => null);
    assert.ok(!copy || copy.kind === 'refused' || copy.twice);
    assert.deepEqual(bob.history.messages().map((m) => [m.text, m.route]), [['one', 'straight']]);
    // No new conversation is started for it, and both still write to each other.
    assert.deepEqual(bob.e2e.sendAgainDue(), []);
    const back = await bob.e2e.seal(aliceId, 'back', '', { at: none });
    assert.equal(back.first, null);
    const got = await alice.receive(back.packet);
    assert.equal(got.kind === 'message' && got.text, 'back');
    end(A, B);
  } finally {
    done();
  }
});

test('one on its way is kept as waiting: not sent twice meanwhile, and sent once more if Erevos stopped', { skip: !coreReady, timeout: LONGEST }, async () => {
  const { bob, alice, aliceId, peer, done } = await phones();
  const toAlice: Uint8Array[] = [];
  const stop = nearby.start(() => false);
  const { deliver } = nearby;
  nearby.deliver = async (_identity, packets) => {
    toAlice.push(...packets);
    return 'nearby';
  };
  const isNear = nearby.isNear;
  nearby.isNear = () => true;
  try {
    const tag = 'cccccccccccc';
    const arrived = goingNow(tag);
    await bob.history.add({ peer, text: 'on its way', mine: true, at: 5, tag, mark: WAITING });
    assert.equal(waitsBefore(bob.history, peer), false);
    assert.deepEqual(await sendWaiting(bob, nowhere), []);
    // It came straight, and then Erevos stopped before it was marked so.
    const straight = await bob.e2e.seal(aliceId, 'on its way', '', { at: none, tag });
    const first = await alice.receive(straight.packet);
    assert.equal(first.kind === 'message' && first.tag, tag);
    arrived();
    assert.equal(waitsBefore(bob.history, peer), true);
    // Sent again as it opens: sealed anew, with its tag, by which their phone shows it once.
    assert.deepEqual((await sendWaiting(bob, nowhere)).map((w) => w.tag), [tag]);
    assert.equal(toAlice.length, 1);
    const again = await alice.receive(toAlice[0]);
    assert.equal(again.kind === 'message' && again.tag, tag);
    assert.deepEqual(bob.history.waiting(), []);
  } finally {
    nearby.deliver = deliver;
    nearby.isNear = isNear;
    stop();
    done();
  }
});

test('one that went says how, and keeps the mark their phone gave it before', { skip: !coreReady, timeout: LONGEST }, async () => {
  const { bob, peer, done } = await phones();
  try {
    const add = (tag: string, lasts = 0) => bob.history.add({ peer, text: tag, mine: true, at: 5, tag, lasts, mark: WAITING, quiet: true });
    await add('dddddddddddd');
    await add('eeeeeeeeeeee', 60);
    // Read before it was marked gone: its time runs already.
    await bob.history.mark(peer, true, 2, 1000, ['eeeeeeeeeeee']);
    assert.equal(await bob.history.wentNow(peer, 'dddddddddddd', { lasts: 0, route: 'straight' }), true);
    assert.equal(await bob.history.wentNow(peer, 'eeeeeeeeeeee', { lasts: 60, route: 'straight' }), true);
    assert.equal(await bob.history.wentNow(peer, 'ffffffffffff', { route: 'straight' }), false);
    const kept = Object.fromEntries(bob.history.messages().map((m) => [m.tag, [m.mark, m.route, m.until, m.quiet ?? false]]));
    assert.deepEqual(kept, { dddddddddddd: [0, 'straight', 0, false], eeeeeeeeeeee: [2, 'straight', 61_000, false] });
  } finally {
    done();
  }
});

test('nothing goes straight out of SPEED, or with no chat screen that takes it', { skip: !coreReady, timeout: LONGEST }, async () => {
  const { bob, aliceId, done } = await phones();
  try {
    linksFor(bob.e2e);
    assert.equal(carriesStraight(aliceId), false);
    const stop = takeStraight(async () => true, false);
    assert.equal(carriesStraight(aliceId), false);
    assert.equal(await sayStraight(aliceId, [new Uint8Array([1])]), false);
    stop();
  } finally {
    linksFor(null);
    done();
  }
});

// Bob's space as the app has it, its links and all, and Alice's phone a link of its own.
// The space's links are made once, with the first `rtc` they are given.
const bobs: Joined[] = [];
const rtc: Rtc = {
  connect(config) {
    const connection = new Joined(config);
    bobs.push(connection);
    return connection;
  },
  media: () => Promise.reject(new Error('no media')),
};
async function withSpace(check: (at: Awaited<ReturnType<typeof phones>> & { A: Side; links: TypingLinks; said: LinkSignal[]; shows: (on: boolean) => void; link: () => Promise<void>; dead: () => void }) => Promise<void>) {
  const space = await phones();
  const { bob, alice, aliceId, done } = space;
  const { A, B } = pair();
  B.links.closeAll();
  bobs.length = 0;
  const links = spaceLinks(rtc);
  const said: LinkSignal[] = [];
  const { deliver } = nearby;
  nearby.deliver = async (_identity, packets) => {
    for (const packet of packets) {
      const got = await alice.receive(packet);
      const signal = got.kind === 'message' ? got.more.tl : undefined;
      if (signal) {
        said.push(signal);
        void A.links.signal('B', signal);
      }
    }
    return 'nearby';
  };
  (A.links as unknown as { place: { send: (peer: string, signal: LinkSignal) => Promise<void> } }).place.send = async (_peer, signal) => linkSignal(rtc, aliceId, signal);
  let shown = true;
  const channels = () => [7, 9].map((id) => [A.made.at(-1)!.channels.get(id)!.channel, bobs.at(-1)!.channels.get(id)!.channel] as const);
  try {
    setDirect(true);
    linksShownBy(() => shown);
    spaceShown(0);
    linksFor(bob.e2e);
    (bob.e2e as unknown as { online: Map<string, number> }).online.set(aliceId, Date.now() + 60_000);
    await check({
      ...space,
      A,
      links,
      said,
      shows: (on) => (shown = on),
      async link() {
        links.want(aliceId);
        await until(() => bobs.at(-1)?.remote?.type === 'answer' && A.made.length > 0);
        for (const [a, b] of channels()) {
          a.other = b;
          b.other = a;
          a.readyState = b.readyState = 'open';
          a.emit('open', {});
          b.emit('open', {});
        }
      },
      dead: () => channels().forEach(([a]) => a.close()),
    });
  } finally {
    nearby.deliver = deliver;
    linksFor(null);
    A.links.closeAll();
    setDirect(false);
    linksShownBy(() => false);
    spaceShown(null);
    done();
  }
}

test('the space takes and gives straight only while it shows open to them; with «Last seen» off no address goes', { skip: !coreReady, timeout: LONGEST }, () =>
  withSpace(async ({ A, aliceId, links, said, shows, link }) => {
    const came: Uint8Array[] = [];
    const stop = takeStraight(async (_peer, packet) => came.push(packet) > 0, false);
    try {
      // «Last seen» off: asked or asking, no offer and no answer goes, so no address does.
      await setLastSeen(false);
      links.want(aliceId);
      A.links.want('B');
      await later(60);
      assert.equal(said.length, 0);
      assert.equal(bobs.length, 0);
      A.links.closeAll();

      await setLastSeen(true);
      await link();
      assert.deepEqual(said.map((s) => [s.k, s.m]), [['o', 1]]);
      assert.ok(carriesStraight(aliceId));
      assert.equal(await sayStraight(aliceId, [new Uint8Array([1])]), true);
      assert.equal(await A.links.give('B', [new Uint8Array([2])]), true);
      assert.equal(came.length, 1);

      // Erevos in the background: not taken, and it comes through the server with its notice.
      shows(false);
      assert.equal(await A.links.give('B', [new Uint8Array([3])]), false);
      assert.equal(await A.links.give('B', [new Uint8Array([3]), new Uint8Array([3])], true), false);
      shows(true);
      // «Last seen» turned off with the link still open: neither way.
      await setLastSeen(false);
      assert.equal(await A.links.give('B', [new Uint8Array([4])]), false);
      assert.equal(carriesStraight(aliceId), false);
      assert.equal(came.length, 1);
      await setLastSeen(true);
      // Out of SPEED it closes.
      setDirect(false);
      assert.equal(links.count(), 0);
    } finally {
      stop();
    }
  }),
);

test('a small photo goes and comes over the link the messages have, and its message finds it here', { skip: !coreReady, timeout: LONGEST }, () =>
  withSpace(async ({ bob, alice, bobId, aliceId, A, link, dead }) => {
    // As the chat screen takes what comes (app/chat.tsx straightCame, handle).
    const stop = takeStraight(async (peer, packet) => {
      const got = await bob.e2e.receive(packet);
      if (got.kind !== 'message' || got.identity !== peer) return false;
      if (got.more.df) straightSignal(peer, got.more.df);
      return true;
    }, false);
    const end = startStraight({ rtc, channel: () => null, shown: () => true });
    const photo = randomBytes(200_000);
    const meta = { name: 'photo.jpg', mime: 'image/jpeg', kind: 'photo' as const };
    try {
      assert.equal(canStraight(aliceId, photo.length), false);
      await setLastSeen(true);
      await link();
      assert.equal(canStraight(aliceId, photo.length), true);

      // To Alice: told in a packet of the chat, never its key in the open, then its one chunk.
      const mine = await keepFile(bytesSource(photo), meta);
      const chunk = await readChunk(mine.id, 0);
      let took: StraightFile | null = null;
      (A.links as unknown as { place: { takeFile: TakeFile } }).place.takeFile = async (_peer, [told, ...chunks]) => {
        const got = await alice.receive(told);
        const df = got.kind === 'message' ? got.more.df : undefined;
        assert.equal(df?.k, 'b');
        if (df?.k === 'b') took = df.f;
        assert.deepEqual(chunks, [chunk]);
        return true;
      };
      const gone = await giveStraight(aliceId, mine, () => undefined);
      assert.equal(gone.offer?.via, 'straight');
      assert.equal((took as StraightFile | null)?.key, mine.key);

      // From Alice, and the message after it.
      const give = async (i: string, chunks: Uint8Array[], file: StraightFile) => {
        const told = await alice.seal(bobId, '', '', { at: none, more: { df: { i, k: 'b', f: file } } });
        return A.links.give('B', [told.packet, ...chunks], true);
      };
      const { id, key, size, chunk: length, count, name } = mine;
      const file = { id, key, size, chunk: length, count, name };
      const i = '00112233445566aa';
      assert.equal(await give(i, [chunk!], file), true);
      const sealed = await alice.sealFile(bobId, straightOffer(mine, i), '', { at: none });
      const message = await bob.e2e.receive(sealed.packet);
      const here = message.kind === 'message' && message.file ? cameRef(aliceId, message.file, message.tag) : null;
      assert.ok(here && here.id !== mine.id);
      assert.deepEqual(await openChunk(fromHex(key), 0, (await readChunk(here.id, 0))!, length), photo);

      // Bytes that are not the file told of, or none told of: no, and nothing stays.
      const before = blobs.size + files.size;
      assert.equal(await give('00112233445566ab', [randomBytes(length)], file), false);
      const plain = await alice.seal(bobId, 'words', '', { at: none });
      assert.equal(await A.links.give('B', [plain.packet, chunk!], true), false);
      assert.equal(blobs.size + files.size, before);

      // Their phone says no, or the link is cut on the way: through the server, naming the transfer.
      (A.links as unknown as { place: { takeFile: TakeFile } }).place.takeFile = async () => false;
      const no = await giveStraight(aliceId, mine, () => undefined);
      assert.equal(no.offer, null);
      assert.match(no.str, /^[0-9a-f]{16}$/);
      (A.links as unknown as { place: { takeFile: TakeFile } }).place.takeFile = async () => {
        dead();
        return true;
      };
      assert.equal((await giveStraight(aliceId, mine, () => undefined)).offer, null);
      assert.equal(canStraight(aliceId, photo.length), false);
      // The chat goes on after all of it.
      const words = await bob.e2e.seal(aliceId, 'after', '', { at: none });
      const read = await alice.receive(words.packet);
      assert.equal(read.kind === 'message' && read.text, 'after');
    } finally {
      stop();
      end();
    }
  }),
);

test('a file goes over the channel with its line saying so, up to one chunk of the largest size', { timeout: LONGEST }, async () => {
  assert.deepEqual(checkedLine('{"i":1,"s":[3,4],"f":1}'), { i: 1, s: [3, 4], f: 1 });
  for (const bad of ['{"i":1,"s":[3],"f":1}', '{"i":1,"s":[3,4],"f":2}', `{"i":1,"s":[1,${FILE_GIVE_MOST}],"f":1}`, `{"i":1,"s":[9,${1024 * 1024}]}`]) assert.equal(checkedLine(bad), null, bad);
  const { A, B } = pair();
  await linked(A, B);
  const told = randomBytes(700);
  const chunk = randomBytes(1024 * 1024);
  // An Erevos that takes messages only: a no, at once, and the link stays.
  assert.equal(await A.links.give('B', [told, chunk], true), false);
  const came: Uint8Array[][] = [];
  (B.links as unknown as { place: { takeFile: TakeFile } }).place.takeFile = async (_peer, packets) => came.push(packets) > 0;
  // Words written meanwhile come after it, and both are kept.
  assert.deepEqual(await Promise.all([A.links.give('B', [told, chunk], true), A.links.give('B', [told])]), [true, true]);
  assert.deepEqual(came, [[told, chunk]]);
  assert.deepEqual(B.came, [[told]]);
  assert.equal(await A.links.give('B', [chunk]), false);
  // Gone silent midway: given up within the wait.
  road(A).deaf = true;
  assert.equal(await A.links.give('B', [told, chunk], true), false);
  end(A, B);
});

test('the chat screen says a message is kept only once it is written, and never gives a first packet, a call or a linked device\'s straight', () => {
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  const came = chat.slice(chat.indexOf('straightCame.current = '), chat.indexOf('takeStraight((peer'));
  assert.match(came, /if \(!\(await handle\(received, false, 'straight'\)\)\) return false;\s+await kept\.written\(\);[^]*return true;/);
  assert.match(chat, /const may = straight && !sealed\.first && !sealed\.through && carriesStraight\(/);
  assert.match(chat, /'message', false, !!hiddenKey, false, wentStraight\)/);
  // A photo to see once never goes so, nor a small file before a conversation's first packet or from a linked device.
  assert.match(chat, /else if \(!meta\.once && canStraight\(/);
  assert.equal(chat.match(/canStraight\(/g)?.length, 1);
  const small = readFileSync(new URL('../lib/space-straight.ts', import.meta.url), 'utf8');
  assert.match(small, /if \(sealed\.first \|\| sealed\.through \|\| !\(await sayStraight\(/);
  assert.match(chat, /!extra\.call && !extra\.more\?\.tl/);
});
