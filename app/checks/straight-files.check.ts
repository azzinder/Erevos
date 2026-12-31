// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Files straight from phone to phone (lib/straight-files.ts, #275): two places whose steps go to
// each other as a chat's encrypted messages would, with a stand-in for the same Wi-Fi's channel and
// for WebRTC. What fails is tried too: a phone that says nothing, a way cut in the middle, the same
// step twice, SPEED left meanwhile.
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chunkPlan, NOWHERE, offerRef, readFileSaid, readOffer, room, sealChunk, straightOffer } from '../lib/attachments';
import type { ConnectionConfig, DataChannel, Rtc } from '../lib/call';
import { carriedOf, toCarry } from '../lib/chat-parts';
import { randomBytes, toHex } from '../lib/crypto';
import { setDirect } from '../lib/direct';
import type { E2E } from '../lib/e2e';
import { copiedAs } from '../lib/endpoints';
import { canStraight, cameRef, giveStraight, hiddenStraightFor, startStraight } from '../lib/space-straight';
import { onSameNet, STRAIGHT_LEAST, StraightFiles, type Waits } from '../lib/straight-files';
import { checkedStraight, type StraightFile, type StraightSignal } from '../lib/straight-signal';
import type { ChunkChannel } from '../lib/sync/lan-chunks';
import { EMPTY_DEVICES, loadDevicesData, saveDevicesData } from '../lock/devices-data';
import { FakeConnection } from './fake-rtc';

class FakeChannel implements DataChannel {
  readyState = 'connecting';
  other: FakeChannel | null = null;
  /** Bytes parts to let through before it goes silent, or closes. */
  most = Infinity;
  cut: 'silent' | 'close' = 'close';
  private listeners: Record<string, ((event: { data?: unknown }) => void)[]> = {};
  send(data: string | Uint8Array) {
    if (this.readyState !== 'open') throw new Error('not open');
    if (typeof data !== 'string' && --this.most < 0) return this.cut === 'close' ? this.close() : undefined;
    const other = this.other;
    const copy = typeof data === 'string' ? data : data.slice().buffer;
    setImmediate(() => other?.emit('message', { data: copy }));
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
  open() {
    this.readyState = 'open';
    this.emit('open', {});
  }
}

class ChannelConnection extends FakeConnection {
  channel: FakeChannel | null = null;
  createDataChannel() {
    this.channel = new FakeChannel();
    return this.channel;
  }
  close() {
    super.close();
    this.channel?.close();
  }
}

type Side = {
  files: StraightFiles;
  chunks: Map<string, Uint8Array>;
  held: Set<string>;
  made: ChannelConnection[];
  sent: StraightSignal[];
  again: string[];
  allowed: boolean;
  answers: boolean;
  /** The owner's word on a large file; null, the chat is not on the screen. */
  yes: Promise<boolean> | null;
  hosts: string[];
  /** The Wi-Fi gives this many chunks, then is cut. */
  wifi: number;
  keys: Map<string, string[]>;
  deaf: boolean;
};

const WAITS: Partial<Waits> = { answer: 150, owner: 400, stall: 200 };

function pair({ wifi = false, rtc = true } = {}) {
  const sides = {} as { A: Side; B: Side };
  const make = (name: 'A' | 'B', other: 'A' | 'B') => {
    const side: Side = { files: null as unknown as StraightFiles, chunks: new Map(), held: new Set(), made: [], sent: [], again: [], allowed: true, answers: true, yes: Promise.resolve(true), hosts: wifi ? [`192.168.1.${name === 'A' ? 5 : 6}`] : [], wifi: Infinity, keys: new Map(), deaf: false };
    const web: Rtc = {
      connect(config: ConnectionConfig) {
        assert.equal(config.iceTransportPolicy, 'all');
        const connection = new ChannelConnection(config);
        side.made.push(connection);
        return connection;
      },
      async media() {
        throw new Error('no media for a file');
      },
    };
    const channel: ChunkChannel = {
      serve: async () => (side.hosts.length > 0 ? { port: 4000, hosts: side.hosts } : null),
      allow: (key, ids) => void side.keys.set(key, ids),
      forget: (key) => void side.keys.delete(key),
      async take(offer, want, n) {
        const giver = sides[other];
        if (!offer.hosts.some((h) => giver.hosts.includes(h)) || --side.wifi < 0) throw new Error('cut off');
        assert.ok(giver.keys.get(offer.key)?.includes(want.id));
        side.chunks.set(`${want.kept}-${n}`, giver.chunks.get(`${want.id}-${n}`)!);
        return true;
      },
    };
    side.files = new StraightFiles(
      {
        rtc: () => (rtc ? web : null),
        channel: () => channel,
        store: {
          read: async (id, n) => side.chunks.get(`${id}-${n}`) ?? null,
          save: async (id, n, sealed) => void side.chunks.set(`${id}-${n}`, sealed),
          drop: async (id, count) => {
            for (let n = 0; n < count; n++) side.chunks.delete(`${id}-${n}`);
          },
        },
        allowed: () => side.allowed,
        online: () => true,
        mayAnswer: () => side.answers,
        helpers: async () => ['stun:helper.example.org:3478'],
        async send(peer, signal) {
          assert.equal(peer, other);
          const came = carriedOf(JSON.parse(JSON.stringify(toCarry({ df: signal }, false))) as Record<string, unknown>).df;
          assert.ok(came, `step ${signal.k} is read`);
          side.sent.push(came);
          if (sides[other].deaf) return;
          setTimeout(() => {
            void sides[other].files.signal(name, came);
            // Both descriptions are there: the connection opens.
            if (came.k === 'a') setTimeout(() => join(sides.A, sides.B), 1);
          }, 1);
        },
        ask: () => side.yes,
        hold: async (id) => void side.held.add(id),
        release: async (id) => void side.held.delete(id),
        again: async (_peer, tag) => void side.again.push(tag),
      },
      WAITS,
    );
    return side;
  };
  sides.A = make('A', 'B');
  sides.B = make('B', 'A');
  return sides;
}

let onJoin: ((a: FakeChannel, b: FakeChannel) => void) | null = null;
function join(a: Side, b: Side) {
  const [ca, cb] = [a.made.at(-1)!.channel!, b.made.at(-1)!.channel!];
  if (ca.readyState !== 'connecting' || cb.readyState !== 'connecting') return;
  ca.other = cb;
  cb.other = ca;
  onJoin?.(ca, cb);
  ca.open();
  cb.open();
}

// A file of `size` bytes, its chunks kept on `side`.
function fileOn(side: Side, size = 2_500_000): StraightFile {
  const { chunk, count } = chunkPlan(size);
  const key = randomBytes(32);
  const id = toHex(randomBytes(16));
  for (let n = 0; n < count; n++) side.chunks.set(`${id}-${n}`, sealChunk(key, n, new Uint8Array(Math.min(room(chunk), size - n * room(chunk))).fill(n + 1), chunk));
  return { id, key: toHex(key), size, chunk, count, name: 'film.mp4' };
}

/** The name the chunks that came have on `side`: its own, never the one they were offered by. */
const ownName = (side: Side) => [...side.chunks.keys()][0]?.slice(0, 32) ?? '';

const same = (a: Side, b: Side, file: StraightFile, upTo = file.count) => {
  for (let n = 0; n < file.count; n++) {
    const there = b.chunks.get(`${ownName(b)}-${n}`);
    if (n < upTo) assert.deepEqual(there, a.chunks.get(`${file.id}-${n}`), `chunk ${n}`);
    else assert.equal(there, undefined, `chunk ${n}`);
  }
};
const later = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test('on the same Wi-Fi a file goes by the fast channel, with no connection made on the other side', async () => {
  const { A, B } = pair({ wifi: true });
  const file = fileOn(A);
  const steps: number[] = [];
  const { i, done } = await A.files.give('B', file, (n) => steps.push(n));
  assert.equal(done, true);
  same(A, B, file);
  assert.equal(B.made.length, 0);
  assert.equal(steps.at(-1), file.count);
  // The key it was given with takes nothing any more.
  assert.equal(A.keys.size, 0);
  const own = ownName(B);
  assert.notEqual(own, file.id);
  assert.deepEqual([...B.held], [own]);
  // The message finds it once, whole; then it is the message's.
  assert.deepEqual(B.files.came('A', i, { ...file, via: 'straight' }), { id: own, count: file.count, whole: true });
  assert.equal(B.held.size, 0);
  assert.equal(B.files.came('A', i, { ...file, via: 'straight' }), null);
});

test('elsewhere it goes over the internet, chunk by chunk', async () => {
  const { A, B } = pair();
  const file = fileOn(A);
  const { done } = await A.files.give('B', file);
  assert.equal(done, true);
  same(A, B, file);
  assert.deepEqual(A.made[0].config.iceServers, [{ urls: ['stun:helper.example.org:3478'] }]);
  assert.equal(A.sent[0].k === 'o' && A.sent[0].at, undefined);
});

test('the Wi-Fi cut in the middle: it goes on over the internet from the missing chunk', async () => {
  const { A, B } = pair({ wifi: true });
  B.wifi = 1;
  const file = fileOn(A);
  assert.equal((await A.files.give('B', file)).done, true);
  same(A, B, file);
  assert.equal(B.made.length, 1);
});

for (const cut of ['close', 'silent'] as const)
  test(`cut in the middle for good (${cut}): not done, and the message through the server goes on from what came`, async () => {
    const { A, B } = pair();
    const file = fileOn(A);
    onJoin = (a) => {
      a.most = 80;
      a.cut = cut;
    };
    try {
      const { i, done } = await A.files.give('B', file);
      assert.equal(done, false);
      await later(50);
      same(A, B, file, 1);
      // Said to have come whole, it did not: nothing is taken for it, and what is here stays.
      assert.equal(B.files.came('A', i, { ...file, via: 'straight' }), null);
      assert.deepEqual(B.files.came('A', i, file), { id: ownName(B), count: file.count, whole: false });
      // Not tried again at once.
      assert.equal(A.files.can('B', file.size), false);
    } finally {
      onJoin = null;
    }
  });

test('a phone that says nothing: let go soon, for the server', async () => {
  const { A, B } = pair();
  B.deaf = true;
  const started = Date.now();
  assert.equal((await A.files.give('B', fileOn(A))).done, false);
  assert.ok(Date.now() - started < 2000);
  assert.equal(A.sent.at(-1)?.k, 'x');
  assert.ok(A.made[0].closed);
});

test('a contact not told this phone is open hears nothing, and no connection is made', async () => {
  const { A, B } = pair({ wifi: true });
  B.answers = false;
  assert.equal((await A.files.give('B', fileOn(A))).done, false);
  assert.deepEqual([B.sent.length, B.made.length, B.chunks.size], [0, 0, 0]);
});

test('only one of the two in SPEED: the other says no, with no address and no connection', async () => {
  const { A, B } = pair({ wifi: true });
  B.allowed = false;
  assert.equal((await A.files.give('B', fileOn(A))).done, false);
  assert.deepEqual(B.sent.map((s) => s.k), ['x']);
  assert.deepEqual([B.made.length, B.chunks.size], [0, 0]);
  A.allowed = false;
  assert.equal(A.files.can('B', 5_000_000), false);
  const before = A.sent.length;
  assert.equal((await A.files.give('B', fileOn(A))).done, false);
  assert.equal(A.sent.filter((s, n) => n >= before && s.k === 'o').length, 0);
});

test('SPEED left in the middle ends it on both sides', async () => {
  const { A, B } = pair({ wifi: true });
  const file = fileOn(A, 8_000_000);
  const take = A.files.give('B', file, (n) => {
    if (n === 0) {
      A.allowed = B.allowed = false;
      A.files.closeAll();
      B.files.closeAll();
    }
  });
  assert.equal((await take).done, false);
  assert.equal(A.keys.size, 0);
});

test('a large file waits for the owner: yes, no, and no word', async () => {
  for (const [yes, done] of [[Promise.resolve(true), true], [Promise.resolve(false), false], [new Promise<boolean>(() => undefined), false], [null, false]] as const) {
    const { A, B } = pair({ wifi: true });
    B.yes = yes;
    const file = fileOn(A, 33_000_000);
    assert.equal((await A.files.give('B', file)).done, done);
    await later(20);
    assert.equal(B.chunks.size, done ? file.count : 0);
    if (yes) assert.equal(B.sent[0].k, 'w');
  }
});

test('the same offer twice is taken once', async () => {
  const { A, B } = pair({ wifi: true });
  await A.files.give('B', fileOn(A));
  const said = B.sent.length;
  await B.files.signal('A', A.sent[0]);
  assert.equal(B.sent.length, said);
});

test('a file this phone has is answered as one it has not: the other phone cannot tell, and nothing here is written over', async () => {
  const { A, B } = pair({ wifi: true });
  const file = fileOn(A);
  const { i } = await A.files.give('B', file);
  const first = B.sent.map((s) => s.k);
  const came = B.files.came('A', i, file)!;
  const before = new Map(B.chunks);
  // Offered again by the same name, and by the very name it has here.
  for (const id of [file.id, came.id]) {
    for (let n = 0; n < file.count; n++) A.chunks.set(`${id}-${n}`, A.chunks.get(`${file.id}-${n}`)!);
    B.sent.length = 0;
    assert.equal((await A.files.give('B', { ...file, id })).done, true);
    assert.deepEqual(B.sent.map((s) => s.k), first);
  }
  for (const [name, bytes] of before) assert.equal(B.chunks.get(name), bytes);
  assert.equal(B.chunks.size, 3 * file.count);
  // And once it was deleted here, still the same.
  B.chunks.clear();
  B.sent.length = 0;
  assert.equal((await A.files.give('B', file)).done, true);
  assert.deepEqual(B.sent.map((s) => s.k), first);
});

test('the message through the server comes at any moment of the taking: its chunks are never left noted as unfinished', async () => {
  // At once, as when the offer, the no and the message are found together in the queue; then later and later.
  for (let wait = 0; wait < 12; wait++) {
    const { A, B } = pair({ wifi: true });
    const file = fileOn(A);
    // Handed over below, not by the pair.
    B.deaf = true;
    A.files.give('B', file).catch(() => undefined);
    while (!A.sent[0]) await new Promise((resolve) => setImmediate(resolve));
    const { i } = A.sent[0];
    const taking = B.files.signal('A', A.sent[0]);
    for (let n = 0; n < wait; n++) await Promise.resolve();
    const came = B.files.came('A', i, file);
    assert.ok(came, `after ${wait}`);
    await taking;
    await later(5);
    assert.equal(B.held.size, 0, `after ${wait}`);
    // What came is the message's: never deleted under it.
    for (const name of B.chunks.keys()) assert.ok(name.startsWith(came.id));
    A.files.closeAll();
  }
});

test('the offer, its end and the message at once: nothing is taken, nothing left', async () => {
  const { A, B } = pair({ wifi: true });
  B.deaf = true;
  const file = fileOn(A);
  const { i } = await A.files.give('B', file);
  await Promise.all([B.files.signal('A', A.sent[0]), B.files.signal('A', { i, k: 'x' })]);
  await later(5);
  assert.deepEqual([B.chunks.size, B.held.size], [0, 0]);
});

test('an offer found long after, or from a clock far off, is let go with no word', async () => {
  for (const off of [-61_000, 61_000]) {
    const { A, B } = pair({ wifi: true });
    B.deaf = true;
    await A.files.give('B', fileOn(A));
    const offer = A.sent[0];
    assert.ok(offer.k === 'o' && Math.abs(offer.u - Date.now()) < 5000);
    await B.files.signal('A', { ...offer, u: Date.now() + off });
    assert.deepEqual([B.sent.length, B.made.length, B.chunks.size], [0, 0, 0]);
  }
});

test('only the contact it is from may name a transfer or end it', async () => {
  const { A, B } = pair({ wifi: true });
  const file = fileOn(A);
  const { i } = await A.files.give('B', file);
  assert.equal(B.files.came('C', i, file), null);
  assert.equal(B.files.came('A', i, { ...file, key: 'ab'.repeat(32) }), null);
  assert.ok(B.files.came('A', i, file));
});

test('the chats close: what waits for its message is deleted', async () => {
  const { A, B } = pair({ wifi: true });
  const file = fileOn(A);
  const { i } = await A.files.give('B', file);
  B.files.end();
  await later(10);
  assert.deepEqual([B.chunks.size, B.held.size], [0, 0]);
  assert.equal(B.files.came('A', i, file), null);
  // Its message then asks for the file through the server.
  await B.files.missing('A', i, '0123456789ab');
  await later(10);
  assert.deepEqual(A.again, ['0123456789ab']);
});

test('the steps are read strictly, and no address but a local network’s is taken for Wi-Fi', () => {
  const i = 'ab'.repeat(8);
  const f = { id: 'ab'.repeat(16), key: 'cd'.repeat(32), size: 5, chunk: 65536, count: 1, name: 'a' };
  const at = { hosts: ['8.8.8.8', '192.168.1.5'], port: 80, key: 'ef'.repeat(32) };
  assert.deepEqual(checkedStraight({ i, k: 'o', u: 5, f, at }), { i, k: 'o', u: 5, f, at: { ...at, hosts: ['192.168.1.5'] } });
  assert.equal(checkedStraight({ i, k: 'o', u: 5, f, at: { ...at, hosts: ['8.8.8.8'] } }), null);
  assert.equal(checkedStraight({ i, k: 'o', u: 5, f: { ...f, id: '../../x' }, at }), null);
  assert.equal(checkedStraight({ i, k: 'o', u: 5, f }), null);
  assert.equal(checkedStraight({ i, k: 'o', f, at }), null);
  assert.equal(checkedStraight({ i, k: 'm', t: 'x' }), null);
  assert.equal(checkedStraight({ i: 'x', k: 'd' }), null);
  assert.deepEqual(onSameNet(['10.0.0.4', '192.168.1.5'], ['192.168.1.9', '8.8.8.8']), ['192.168.1.5']);
  assert.deepEqual(onSameNet(['8.8.8.8'], ['8.8.8.9']), []);
});

test('the message of a file that went straight: read from a contact alone, and copied to no other device', () => {
  const plan = chunkPlan(2_000_000);
  const ref = { name: 'a.pdf', mime: 'application/pdf', kind: 'file' as const, size: 2_000_000, id: 'ab'.repeat(16), key: 'cd'.repeat(32), chunk: plan.chunk, count: plan.count };
  const offer = straightOffer(ref, 'ab'.repeat(8));
  assert.equal(offer.ids, NOWHERE);
  assert.deepEqual(readOffer(offer, undefined, true), offer);
  // A group, a linked device's list or a pack never says so.
  assert.equal(readOffer(offer), null);
  assert.equal(readFileSaid({ file: offer }), null);
  assert.throws(() => offerRef(offer));
  assert.equal(copiedAs({ tag: '0123456789ab', text: '', file: offer }), 'none');
  assert.equal(copiedAs({ df: { i: 'ab'.repeat(8), k: 'd' } }), 'none');
  assert.equal(copiedAs({ tag: '0123456789ab', text: '', file: { ...offer, via: undefined } }), 'whole');
  assert.ok(STRAIGHT_LEAST < 2_000_000);
});

test('only in SPEED, only a contact online whose chat goes by no Tor, only from the phone that holds the account', async () => {
  const peer = 'aa'.repeat(32);
  const is = { linked: false, tor: false, online: true, hide: false, request: false };
  const e2e = {
    throughPhone: () => is.linked,
    torChat: () => is.tor,
    onlineUntil: () => (is.online ? Date.now() + 60_000 : 0),
    tellsOpenNow: () => true,
    contacts: () => [{ identity: peer, hide: is.hide, request: is.request }],
  } as unknown as E2E;
  const said: StraightSignal[] = [];
  hiddenStraightFor({ e2e, send: async (_peer, signal) => void said.push(signal), again: async () => undefined });
  const can = () => canStraight(peer, 5_000_000, true);
  setDirect(true);
  // Not started, as on a computer or in the web app: never.
  assert.equal(can(), false);
  const stop = startStraight({ rtc: { connect: () => { throw new Error('none'); }, media: async () => { throw new Error('none'); } }, channel: () => null, shown: () => true });
  assert.equal(can(), true);
  assert.equal(canStraight(peer, 1000, true), false);
  for (const [key, value] of [['linked', true], ['tor', true], ['online', false], ['hide', true], ['request', true]] as const) {
    is[key] = value;
    assert.equal(can(), false, key);
    is[key] = !value;
    assert.equal(can(), true);
  }
  setDirect(false);
  assert.equal(can(), false);
  // Neither the space's chats answer for the hidden ones, nor the hidden ones once closed.
  setDirect(true);
  assert.equal(canStraight(peer, 5_000_000), false);
  const plan = chunkPlan(5_000_000);
  const ref = { name: 'a', mime: 'application/pdf', kind: 'file' as const, size: 5_000_000, id: 'ab'.repeat(16), key: 'cd'.repeat(32), chunk: plan.chunk, count: plan.count };
  // No way at all from here: nothing is said, and it goes through the server.
  assert.equal((await giveStraight(peer, ref, () => undefined, true)).offer, null);
  assert.equal(said.length, 0);
  // Said to be here and it is not: asked for again, once, by the hidden chats it came to.
  assert.equal(cameRef(peer, straightOffer(ref, 'ab'.repeat(8)), '0123456789ab', true), null);
  assert.deepEqual(said, [{ i: 'ab'.repeat(8), k: 'm', t: '0123456789ab' }]);
  hiddenStraightFor(null);
  assert.equal(can(), false);
  stop();
  setDirect(false);
});

test("a linked computer's packs still to take are kept over a restart, all of them", async () => {
  const key = randomBytes(32);
  const pack = (n: number) => ({ name: 'pack', mime: 'application/octet-stream', kind: 'file' as const, size: 1000 + n, relay: 'wss://relay.example.org', ids: 'ab'.repeat(24), key: 'cd'.repeat(32), chunk: chunkPlan(1000).chunk });
  await saveDevicesData(7, key, { ...EMPTY_DEVICES, packs: [pack(0), pack(1), pack(2)] });
  assert.deepEqual((await loadDevicesData(7, key)).packs, [pack(0), pack(1), pack(2)]);
});

test('a small file over the link of the messages: told of, then its chunk, opened before it is kept', async () => {
  const { A, B } = pair();
  const file = fileOn(A, 300_000);
  const chunk = A.chunks.get(`${file.id}-0`)!;
  const i = '0123456789abcdef';
  const tell = (f: StraightFile = file, at = i) => B.files.signal('A', { i: at, k: 'b', f });
  // Not told of, or told by another contact.
  assert.equal(await B.files.took('A', [chunk]), false);
  await tell();
  assert.equal(await B.files.took('C', [chunk]), false);
  assert.equal(await B.files.took('A', [chunk]), true);
  assert.deepEqual([...B.held], [ownName(B)]);
  assert.notEqual(ownName(B), file.id);
  // The same transfer again, as its first word of it was lost: no, and what is here stays.
  await tell();
  assert.equal(await B.files.took('A', [chunk]), false);
  assert.deepEqual(B.files.came('A', i, { ...file, via: 'straight' }), { id: ownName(B), count: 1, whole: true });
  assert.equal(B.held.size, 0);
  B.chunks.clear();

  // Another key's bytes, another size than said, a chunk too many, one that is not small: nothing is kept.
  const other = { ...file, key: toHex(randomBytes(32)) };
  const large = fileOn(A, 1_000_000);
  for (const [f, chunks] of [[other, [chunk]], [{ ...file, size: 20_000 }, [chunk]], [file, [chunk, chunk]], [file, []], [large, [A.chunks.get(`${large.id}-0`)!]]] as [StraightFile, Uint8Array[]][]) {
    await tell(f);
    assert.equal(await B.files.took('A', chunks), false);
  }
  // Not shown open to them, or not in SPEED.
  B.answers = false;
  await tell();
  assert.equal(await B.files.took('A', [chunk]), false);
  B.answers = true;
  B.allowed = false;
  await tell();
  assert.equal(await B.files.took('A', [chunk]), false);
  B.allowed = true;
  // No room here: no, with nothing left of it, and the next is taken.
  const { set } = B.chunks;
  B.chunks.set = () => {
    throw new Error('disk full');
  };
  await tell();
  assert.equal(await B.files.took('A', [chunk]), false);
  B.chunks.set = set;
  assert.equal(B.chunks.size, 0);
  assert.equal(B.held.size, 0);
  // Three may wait for their message, and closed chats keep none of them.
  for (let n = 0; n < 4; n++) {
    await tell(file, `${n}`.padStart(16, '0'));
    assert.equal(await B.files.took('A', [chunk]), n < 3);
  }
  B.files.end();
  await later(20);
  assert.equal(B.chunks.size, 0);
  assert.equal(B.held.size, 0);
});
