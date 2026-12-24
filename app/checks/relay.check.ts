// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Two-hop sending, many messages on one connection, call relay credentials, waiting for a message and channels to a relay's key (lib/relay.ts) against real relays (crates/erevos-relay) and the real core
// built to WebAssembly by checks/build-core.mjs. Skipped, with a note, when either build is
// missing: build the relay with `cargo build -p erevos-relay`.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { connect, createServer, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

import { relaySeal, sealPublic, setCore, type Core } from '../lib/core';
import { randomBytes, toHex } from '../lib/crypto';
import {
  askRelayKey,
  BadRelayAddressError,
  callRelay,
  callRelayUntil,
  forgetCallRelays,
  canTellNewsAt,
  canTryLater,
  canWaitAt,
  createQueue,
  forgetRelayKey,
  forgetRelayKeys,
  getChunk,
  isQueueNotFound,
  isRelayAddress,
  newsSince,
  NO_NEWS,
  onRelayKey,
  pinRelay,
  putChunk,
  receiveMessage,
  relayChannelPq,
  relayCheck,
  relayClockOffset,
  relaySealPq,
  carryTo,
  keepPqKey,
  pqKeyOf,
  relayKey,
  RelayError,
  RelayKeyError,
  relayPath,
  RelaySession,
  RelaySends,
  RelayUnreachableError,
  sendMessage,
  sendMessageLater,
  setPush,
  waitForMessage,
  waitForNews,
  waitForAny,
  newsOfAny,
  canReadManyAt,
  type Relay,
} from '../lib/relay';
import { setCurrentSpace } from '../lock/keys';
import { loadCurrentSpaceData, updateCurrentSpaceData } from '../lock/space-data';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const binary = new URL('../../target/debug/erevos-relay', import.meta.url).pathname;
const ready = existsSync(built) && existsSync(binary) && typeof WebSocket === 'function';
if (!ready) console.log('Skipping the two-hop checks: build the core (node checks/build-core.mjs) and the relay first');

function freePort(): Promise<number> {
  return new Promise((resolve) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(port));
    });
  });
}

const relays: ChildProcess[] = [];
const dir = mkdtempSync(join(tmpdir(), 'erevos-relay-check-'));

/** Starts a relay and returns its WebSocket address once it answers. With `key`, it has a key
 *  for sealed sends, a call relay beside it, and a key for Web Push; with `token`, only phones that
 *  give it are let in. They forward to each other on 127.0.0.1, which a relay does only when
 *  allowed private peers. */
async function startRelay(key: boolean, token = ''): Promise<string> {
  // A slow runner, or a port taken between choosing and binding, gives it a second and a third go.
  let failed: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await startRelayOnce(key, token);
    } catch (error) {
      failed = error;
    }
  }
  throw failed;
}

async function startRelayOnce(key: boolean, token: string, at?: [number, number]): Promise<string> {
  const [tcp, ws] = at ?? [await freePort(), await freePort()];
  const env = {
    ...process.env,
    EREVOS_RELAY_KEY: key ? join(dir, `key-${ws}`) : '',
    EREVOS_TURN_URLS: key ? 'turn:127.0.0.1:3478,turn:127.0.0.1:3478?transport=tcp' : '',
    EREVOS_TURN_SECRET: key ? 'secret' : '',
    EREVOS_RELAY_PUSH_KEY: key ? join(dir, `push-${ws}`) : '',
    EREVOS_RELAY_PRIVATE_PEERS: 'allow',
    EREVOS_RELAY_TOKEN: token,
  };
  const child = spawn(binary, [`127.0.0.1:${tcp}`, `127.0.0.1:${ws}`], { env, stdio: 'ignore' });
  relays.push(child);
  const url = `ws://127.0.0.1:${ws}`;
  for (let i = 0; i < 150; i++) {
    try {
      await relayKey({ url: `${url}/none-${i}`, token });
      return url;
    } catch {
      if (child.exitCode !== null) break;
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  child.kill();
  throw new Error(`the relay at ${url} did not start`);
}

let far = '';
let near = '';

before(async () => {
  if (!ready) return;
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(
    Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core,
  );
  far = await startRelay(true);
  near = await startRelay(false);
});

after(() => {
  for (const relay of relays) relay.kill();
  rmSync(dir, { recursive: true, force: true });
});

test('a message sent through a second relay reaches the queue', { skip: !ready }, async () => {
  const own: Relay = { url: far };
  const ids = await createQueue(own);
  await sendMessage({ url: far, via: { url: near } }, ids.senderId, Uint8Array.of(1, 2, 3));
  assert.deepEqual(await receiveMessage(own, ids.recipientId), Uint8Array.of(1, 2, 3));
  assert.equal(await receiveMessage(own, ids.recipientId), null);
});

test('a send that says what it carries reaches the queue as any, now, through a second relay, or held for later', { skip: !ready }, async () => {
  const own: Relay = { url: far };
  const ids = await createQueue(own);
  await sendMessage(own, ids.senderId, Uint8Array.of(1), 'message');
  await sendMessage(own, ids.senderId, Uint8Array.of(2), 'quiet');
  await sendMessage({ url: far, via: { url: near } }, ids.senderId, Uint8Array.of(3), 'ring');
  for (const n of [1, 2, 3]) assert.deepEqual(await receiveMessage(own, ids.recipientId), Uint8Array.of(n));
  await sendMessageLater(own, ids.senderId, [Uint8Array.of(4), Uint8Array.of(5)], Date.now() + 1000, 'message');
  let got: Uint8Array | null = null;
  for (let i = 0; i < 50 && !got; i++) {
    await new Promise((r) => setTimeout(r, 100));
    got = await receiveMessage(own, ids.recipientId);
  }
  assert.deepEqual(got, Uint8Array.of(4));
  assert.deepEqual(await receiveMessage(own, ids.recipientId), Uint8Array.of(5));
});

test("a relay that pushes takes a browser's keys and says it will count in its pushes", { skip: !ready }, async () => {
  const ids = await createQueue({ url: far });
  const browser = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
  const keys = { p256dh: new Uint8Array(await crypto.subtle.exportKey('raw', browser.publicKey)), auth: crypto.getRandomValues(new Uint8Array(16)) };
  const endpoint = 'https://web.push.apple.com/erevos-check';
  assert.equal(await setPush({ url: far }, ids.recipientId, endpoint, keys), true);
  // Without them its pushes are empty.
  assert.equal(await setPush({ url: far }, ids.recipientId, endpoint), false);
  assert.equal(await setPush({ url: far }, ids.recipientId, '', keys), false);
  // A relay that does not push says so.
  const other = await createQueue({ url: near });
  await assert.rejects(setPush({ url: near }, other.recipientId, endpoint, keys), RelayError);
});

test('a web app on the screen takes its messages as any, from a relay that pushes or one that does not', { skip: !ready }, async () => {
  for (const url of [far, near]) {
    const own: Relay = { url };
    const ids = await createQueue(own);
    await sendMessage(own, ids.senderId, Uint8Array.of(6), 'message');
    assert.deepEqual(await receiveMessage(own, ids.recipientId, true), Uint8Array.of(6));
    assert.equal(await receiveMessage(own, ids.recipientId, true), null);
  }
});

test('many messages go on one connection to each relay, each answered as when sent alone, with what it carries or not, and one through a second relay as before', { skip: !ready }, async () => {
  const [a, b] = [await createQueue({ url: far }), await createQueue({ url: far })];
  const there = await createQueue({ url: near });
  const sends = new RelaySends();
  try {
    await sends.send({ url: far }, a.senderId, Uint8Array.of(1), 'message');
    await sends.send({ url: far }, b.senderId, Uint8Array.of(2), 'quiet');
    // A queue the relay does not have says so, and the next goes on the same connection.
    await assert.rejects(sends.send({ url: far }, Uint8Array.from({ length: 24 }, () => 7), Uint8Array.of(3)), (error) => isQueueNotFound(error));
    await sends.send({ url: far }, a.senderId, Uint8Array.of(4));
    await sends.send({ url: near }, there.senderId, Uint8Array.of(5));
    await sends.send({ url: far, via: { url: near } }, b.senderId, Uint8Array.of(6), 'message');
    await assert.rejects(sends.send({ url: `ws://127.0.0.1:${await freePort()}` }, a.senderId, Uint8Array.of(7)), RelayUnreachableError);
  } finally {
    sends.close();
  }
  const all = async (relay: Relay, recipient: Uint8Array) => {
    const got: number[] = [];
    for (let bytes = await receiveMessage(relay, recipient); bytes; bytes = await receiveMessage(relay, recipient)) got.push(...bytes);
    return got;
  };
  assert.deepEqual([await all({ url: far }, a.recipientId), await all({ url: far }, b.recipientId), await all({ url: near }, there.recipientId)], [[1, 4], [2, 6], [5]]);
});

test('a relay that cannot be reached is asked for its key again, a while longer each time, until it answers', async () => {
  const relay = { url: 'wss://relay.example.org' };
  const key = randomBytes(32);
  const asked: number[] = [];
  let down = 2;
  const ask = async (r: Relay) => {
    assert.equal(r, relay);
    asked.push(Date.now());
    if (down-- > 0) throw new RelayUnreachableError('not reached');
    return key;
  };
  const taken: (Uint8Array | null)[] = [];
  askRelayKey(relay, (k) => taken.push(k), 20, ask);
  for (let i = 0; i < 100 && taken.length === 0; i++) await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(taken, [key]);
  assert.equal(asked.length, 3);
  assert.ok(asked[2] - asked[1] >= asked[1] - asked[0], 'the wait grows');
  // A relay with no key says so once; one stopped is asked no more.
  const none: (Uint8Array | null)[] = [];
  askRelayKey(relay, (k) => none.push(k), 20, async () => null);
  let tries = 0;
  const stop = askRelayKey(relay, () => assert.fail('it never answered'), 20, async () => {
    tries++;
    throw new RelayUnreachableError('not reached');
  });
  await new Promise((r) => setTimeout(r, 30));
  stop();
  const then = tries;
  await new Promise((r) => setTimeout(r, 150));
  assert.deepEqual([none, then > 0, tries], [[null], true, then]);
});

test('a relay without a key refuses two-hop sending instead of sending straight', { skip: !ready }, async () => {
  const own: Relay = { url: near };
  const ids = await createQueue(own);
  await assert.rejects(sendMessage({ url: near, via: { url: far } }, ids.senderId, Uint8Array.of(9)), RelayError);
  assert.equal(await receiveMessage(own, ids.recipientId), null);
});

test('a second relay that cannot reach the first says so', { skip: !ready }, async () => {
  const ids = await createQueue({ url: far });
  const closed = `ws://127.0.0.1:${await freePort()}`;
  // The key is the far relay's, so sealing works; the address the second relay is given is wrong.
  const key = await relayKey({ url: far });
  assert.ok(key);
  const { forwardMessage } = await import('../lib/relay');
  const { relaySeal } = await import('../lib/core');
  await assert.rejects(forwardMessage({ url: near }, closed, await relaySeal(key, ids.senderId, Uint8Array.of(1))), /could not reach/);
});

test('a relay hands out credentials for its call relay, and one without says so', { skip: !ready }, async () => {
  const turn = await callRelay({ url: far });
  assert.ok(turn);
  assert.deepEqual(turn.urls, ['turn:127.0.0.1:3478', 'turn:127.0.0.1:3478?transport=tcp']);
  // The username is when they expire, hours from now.
  assert.ok(Number(turn.username) > Date.now() / 1000 + 3600);
  assert.equal(turn.credential.length, 28);
  assert.equal(await callRelay({ url: near }), null);
});

test('the call relay as asked is kept while its credentials last, so a call does not wait to ask', { skip: !ready }, async () => {
  const first = await callRelay({ url: far });
  assert.ok(first);
  // Asked again, it is the same, not asked anew: the credentials are the ones kept.
  assert.equal(await callRelay({ url: far }), first);
  // Until an hour before they end; one with no end to read, or none, for minutes.
  const now = 1_000_000_000_000;
  assert.equal(callRelayUntil({ urls: [], username: String(now / 1000 + 12 * 3600), credential: '' }, now), now + 11 * 3600_000);
  assert.equal(callRelayUntil({ urls: [], username: 'someone', credential: '' }, now), now + 10 * 60_000);
  assert.equal(callRelayUntil(null, now), now + 10 * 60_000);
  // Forgotten, as after a call through it that could not connect: asked anew.
  forgetCallRelays();
  const again = await callRelay({ url: far });
  assert.ok(again);
  assert.notEqual(again, first);
});

test('a relay says its clock, and one from before it says nothing, not asked again for a while', { skip: !ready }, async () => {
  // The relay runs on this machine's clock: no offset, give or take the round trip.
  const offset = await relayClockOffset({ url: near });
  assert.ok(offset !== null && Math.abs(offset) < 1000, `offset ${offset}`);
  const { Server } = createRequire(import.meta.url)('ws') as {
    Server: new (options: { port: number; host: string }) => {
      on(event: 'connection', listener: (socket: { on(e: 'message', l: (data: Buffer) => void): void; send(d: Uint8Array): void; terminate(): void }) => void): void;
      close(): void;
    };
  };
  const port = await freePort();
  const old = new Server({ port, host: '127.0.0.1' });
  let asked = 0;
  old.on('connection', (socket) =>
    socket.on('message', (data) => {
      asked++;
      if (data[0] === 5) socket.send(Uint8Array.of(1));
      else socket.terminate();
    }),
  );
  try {
    const relay: Relay = { url: `ws://127.0.0.1:${port}` };
    assert.equal(await relayClockOffset(relay), null);
    assert.equal(await relayClockOffset(relay), null);
    assert.equal(asked, 1);
  } finally {
    old.close();
  }
});

test('a relay waits until a message comes, without taking it, and a wait can be ended', { skip: !ready }, async () => {
  const own: Relay = { url: near };
  const ids = await createQueue(own);
  let started = Date.now();
  assert.equal(await waitForMessage(own, ids.recipientId, 1), false);
  assert.ok(Date.now() - started >= 900);
  // One comes while it waits: the wait ends at once, and the message is still there to take.
  started = Date.now();
  const waiting = waitForMessage(own, ids.recipientId, 30);
  await new Promise((r) => setTimeout(r, 200));
  await sendMessage(own, ids.senderId, Uint8Array.of(7));
  assert.equal(await waiting, true);
  assert.ok(Date.now() - started < 10_000);
  assert.deepEqual(await receiveMessage(own, ids.recipientId), Uint8Array.of(7));
  // Ended from this side, as when Erevos shows again.
  const ending = new AbortController();
  started = Date.now();
  const ended = waitForMessage(own, ids.recipientId, 30, ending.signal);
  setTimeout(() => ending.abort(), 100);
  assert.equal(await ended, false);
  assert.ok(Date.now() - started < 5000);
  assert.ok(canWaitAt(own));
});

test('a relay says what came into a queue by what each send said, without taking it', { skip: !ready }, async () => {
  const own: Relay = { url: near };
  const ids = await createQueue(own);
  let started = Date.now();
  assert.deepEqual(await waitForNews(own, ids.recipientId, 1, NO_NEWS), NO_NEWS);
  assert.ok(Date.now() - started >= 900);
  // Word between phones starts a round with nothing in it.
  await sendMessage(own, ids.senderId, Uint8Array.of(1), 'quiet');
  const first = (await waitForNews(own, ids.recipientId, 30, NO_NEWS))!;
  assert.ok(first.round > 0);
  assert.deepEqual(newsSince(null, first), { messages: 0, unmarked: 0, rings: 0 });
  // One waiting ends as a message comes.
  started = Date.now();
  const waiting = waitForNews(own, ids.recipientId, 30, first);
  await new Promise((r) => setTimeout(r, 200));
  await sendMessage(own, ids.senderId, Uint8Array.of(2), 'message');
  const now = (await waiting)!;
  assert.ok(Date.now() - started < 10_000);
  assert.deepEqual(now, { ...first, messages: 1 });
  await sendMessage(own, ids.senderId, Uint8Array.of(3), 'ring');
  await sendMessage(own, ids.senderId, Uint8Array.of(4));
  const all = (await waitForNews(own, ids.recipientId, 30, now))!;
  assert.deepEqual(newsSince(now, all), { messages: 0, unmarked: all.unmarked, rings: 1 });
  assert.ok(all.unmarked >= 1);
  // Ended from this side: what was heard, again.
  const ending = new AbortController();
  const ended = waitForNews(own, ids.recipientId, 30, all, ending.signal);
  setTimeout(() => ending.abort(), 100);
  assert.deepEqual(await ended, all);
  // Nothing was taken; found empty, the round ends.
  assert.deepEqual(await receiveMessage(own, ids.recipientId), Uint8Array.of(1));
  while (await receiveMessage(own, ids.recipientId));
  assert.deepEqual(await waitForNews(own, ids.recipientId, 0, all), NO_NEWS);
  assert.ok(canTellNewsAt(own));
});

test('a relay waits on many queues at once, read with no token, and says which', { skip: !ready }, async () => {
  const url = await startRelay(true, 'many-token');
  const own: Relay = { url, token: 'many-token' };
  const a = await createQueue(own);
  const b = await createQueue(own);
  let started = Date.now();
  assert.deepEqual(await waitForAny(own, [a.recipientId, b.recipientId], 1, 'check-a'), ['none', 'none']);
  assert.ok(Date.now() - started >= 900);
  // One comes to the second while it waits: the wait ends at once, and nothing is taken.
  started = Date.now();
  const waiting = waitForAny(own, [a.recipientId, b.recipientId], 30, 'check-a');
  await new Promise((r) => setTimeout(r, 200));
  await sendMessage(own, b.senderId, Uint8Array.of(9));
  assert.deepEqual(await waiting, ['none', 'waiting']);
  assert.ok(Date.now() - started < 10_000);
  assert.deepEqual(await receiveMessage(own, b.recipientId), Uint8Array.of(9));
  assert.equal(await receiveMessage(own, b.recipientId), null);
  // A queue the relay does not have is told at once; one ended from this side finds nothing.
  assert.deepEqual(await waitForAny(own, [a.recipientId, new Uint8Array(24)], 30, 'check-a'), ['none', 'gone']);
  const ending = new AbortController();
  const ended = waitForAny(own, [a.recipientId], 30, 'check-a', ending.signal);
  setTimeout(() => ending.abort(), 100);
  assert.deepEqual(await ended, ['none']);
  // What came, by queue, until it changes.
  await sendMessage(own, a.senderId, Uint8Array.of(1), 'message');
  const news = (await newsOfAny(own, [{ recipient: a.recipientId, heard: NO_NEWS }, { recipient: b.recipientId, heard: NO_NEWS }], 30, 'check-a'))!;
  assert.equal(news[0]?.messages, 1);
  assert.deepEqual(news[1], NO_NEWS);
  assert.deepEqual(await newsOfAny(own, [{ recipient: new Uint8Array(24), heard: NO_NEWS }], 30, 'check-a'), [null]);
  // Read with no token: the same relay, its key proven, its token never on that path.
  assert.ok(canReadManyAt(own));
  await assert.rejects(waitForAny(own, [], 1, 'check-a'), RangeError);
});

test('a relay from before reading many queues is waited on one queue at a time', { skip: !ready }, async () => {
  // As an older relay does: KEY is answered (it has none), anything it does not know closes the connection.
  const { Server } = createRequire(import.meta.url)('ws') as {
    Server: new (options: { port: number; host: string }) => {
      on(event: 'connection', listener: (socket: { on(e: 'message', l: (data: Buffer) => void): void; send(d: Uint8Array): void; terminate(): void }) => void): void;
      close(): void;
    };
  };
  const port = await freePort();
  const old = new Server({ port, host: '127.0.0.1' });
  old.on('connection', (socket) => socket.on('message', (data) => (data[0] === 5 ? socket.send(Uint8Array.of(1)) : socket.terminate())));
  try {
    const relay: Relay = { url: `ws://127.0.0.1:${port}` };
    assert.ok(canReadManyAt(relay));
    assert.equal(await waitForAny(relay, [new Uint8Array(24)], 30, 'check-old'), null);
    assert.equal(canReadManyAt(relay), false);
    assert.equal(await newsOfAny(relay, [{ recipient: new Uint8Array(24), heard: NO_NEWS }], 30, 'check-old'), null);
  } finally {
    old.close();
  }
});

test('a relay from before waiting is asked plainly from then on, and one not there throws', { skip: !ready }, async () => {
  // As an older relay does: KEY is answered (it has none), anything it does not know closes the connection.
  const { Server } = createRequire(import.meta.url)('ws') as {
    Server: new (options: { port: number; host: string }) => {
      on(event: 'connection', listener: (socket: { on(e: 'message', l: (data: Buffer) => void): void; send(d: Uint8Array): void; terminate(): void }) => void): void;
      close(): void;
    };
  };
  const port = await freePort();
  const old = new Server({ port, host: '127.0.0.1' });
  old.on('connection', (socket) => socket.on('message', (data) => (data[0] === 5 ? socket.send(Uint8Array.of(1)) : socket.terminate())));
  try {
    const relay: Relay = { url: `ws://127.0.0.1:${port}` };
    assert.ok(canTellNewsAt(relay));
    assert.equal(await waitForNews(relay, new Uint8Array(24), 30, NO_NEWS), null);
    assert.equal(canTellNewsAt(relay), false);
    assert.ok(canWaitAt(relay));
    assert.equal(await waitForMessage(relay, new Uint8Array(24), 30), false);
    assert.equal(canWaitAt(relay), false);
  } finally {
    old.close();
  }
  await assert.rejects(waitForMessage({ url: `ws://127.0.0.1:${await freePort()}` }, new Uint8Array(24), 5), RelayUnreachableError);
});

// Until `done` says so, at most 5 seconds: what the app keeps after a relay proves its key is written after.
async function until(done: () => Promise<boolean>): Promise<void> {
  for (let i = 0; i < 50 && !(await done()); i++) await new Promise((r) => setTimeout(r, 100));
}

test("a relay's key, once known, is proven in a channel on every connection after it, with the token inside it", { skip: !ready }, async () => {
  forgetRelayKeys();
  const heard: string[] = [];
  const stop = onRelayKey((home, key) => heard.push(`${home} ${key ? 'proven' : 'forgotten'}`));
  try {
    const url = await startRelay(true, 'check-token');
    const own: Relay = { url, token: 'check-token' };
    assert.equal(relayCheck(url), 'unknown');
    assert.ok(await relayKey(own));
    const ids = await createQueue(own);
    assert.equal(relayCheck(url), 'proven');
    assert.equal(relayCheck(`${url}/sealed`), 'proven');
    assert.deepEqual(heard, [`${url} proven`]);
    // Many requests on one connection, each in the channel.
    const sends = new RelaySends();
    try {
      await sends.send(own, ids.senderId, Uint8Array.of(1), 'message');
      await sends.send(own, ids.senderId, Uint8Array.of(2));
    } finally {
      sends.close();
    }
    for (const n of [1, 2]) assert.deepEqual(await receiveMessage(own, ids.recipientId), Uint8Array.of(n));
    // A file's chunk put with the token, and taken on the path anyone may use for files: the same relay's key.
    const put = await RelaySession.open(own, true);
    const files = await RelaySession.open(relayPath(url, '/files'), true);
    try {
      const id = await putChunk(put, Uint8Array.of(9, 8, 7));
      assert.deepEqual(await getChunk(files, id), Uint8Array.of(9, 8, 7));
    } finally {
      put.close();
      files.close();
    }
    // A wrong token is refused in the channel as it is without one; no token too.
    await assert.rejects(createQueue({ url, token: 'wrong' }), (error) => error instanceof RelayUnreachableError && !(error instanceof RelayKeyError));
    await assert.rejects(createQueue({ url }), RelayUnreachableError);
    assert.equal(relayCheck(url), 'proven');
  } finally {
    stop();
  }
});

test('channels to a relay are post-quantum, and sends through a second relay sealed so once it gave its ML-KEM key; a core from before it as before', { skip: !ready }, async () => {
  forgetRelayKeys();
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  const all = Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core;
  try {
    const own = await startRelay(true, 'own-token');
    const ownRelay: Relay = { url: own, token: 'own-token' };
    assert.ok(await relayKey(ownRelay));
    await createQueue(ownRelay);
    assert.equal(relayCheck(own), 'proven');
    assert.equal(relayChannelPq(own), true);
    // To a contact on the far relay through this phone's own: the far relay's ML-KEM key is asked through
    // the own relay, proved, and the message sealed with it reaches the queue.
    const ids = await createQueue({ url: far });
    const farKey = await relayKey({ url: far });
    assert.ok(farKey);
    forgetRelayKey(far);
    assert.equal(relaySealPq(far), false);
    await sendMessage({ url: far, key: farKey, via: ownRelay }, ids.senderId, Uint8Array.of(4, 2));
    assert.equal(relaySealPq(far), true);
    assert.deepEqual(await receiveMessage({ url: far }, ids.recipientId), Uint8Array.of(4, 2));
    // A whole message still fits, sealed post-quantum.
    const full = randomBytes(64 * 1024);
    await sendMessage({ url: far, key: farKey, via: ownRelay }, ids.senderId, full);
    assert.deepEqual(await receiveMessage({ url: far }, ids.recipientId), full);
    // A relay with no key (near) gives none: sent as before, sealed classic.
    const nearIds = await createQueue({ url: near });
    await sendMessage({ url: near, key: farKey, via: ownRelay }, nearIds.senderId, Uint8Array.of(1)).catch(() => undefined);
    assert.equal(relaySealPq(near), false);
    // A core from before it offers no post-quantum channel and the same relay answers as before.
    forgetRelayKeys();
    const { relayPqKey: _left, ...before } = all;
    setCore(before as Core);
    assert.ok(await relayKey(ownRelay));
    await createQueue(ownRelay);
    assert.equal(relayCheck(own), 'proven');
    assert.equal(relayChannelPq(own), false);
    await sendMessage({ url: far, key: farKey, via: ownRelay }, ids.senderId, Uint8Array.of(7));
    assert.equal(relaySealPq(far), false);
    assert.deepEqual(await receiveMessage({ url: far }, ids.recipientId), Uint8Array.of(7));
  } finally {
    setCore(all);
    forgetRelayKeys();
  }
});

/** A queue made on a relay just started again at the same address, once it serves. */
async function madeOnRestarted(url: string): Promise<Awaited<ReturnType<typeof createQueue>>> {
  for (let i = 0; ; i++) {
    try {
      return await createQueue({ url });
    } catch (error) {
      if (i >= 150) throw error;
      await new Promise((r) => setTimeout(r, 100));
    }
  }
}

test('a far relay with a new ML-KEM key (its seed file lost) is asked again and the message goes', { skip: !ready }, async () => {
  forgetRelayKeys();
  try {
    const own = await startRelay(true, 'own-token');
    const ownRelay: Relay = { url: own, token: 'own-token' };
    assert.ok(await relayKey(ownRelay));
    await createQueue(ownRelay);
    assert.equal(relayChannelPq(own), true);
    const there = await startRelay(true);
    const child = relays[relays.length - 1];
    const ws = Number(new URL(there).port);
    const tcp = Number(child.spawnargs[1].split(':')[1]);
    const ids = await createQueue({ url: there });
    const key = await relayKey({ url: there });
    assert.ok(key);
    await sendMessage({ url: there, key, via: ownRelay }, ids.senderId, Uint8Array.of(1));
    assert.equal(relaySealPq(there), true);
    assert.deepEqual(await receiveMessage({ url: there }, ids.recipientId), Uint8Array.of(1));
    // The same relay key comes back without its seed: a new ML-KEM key, never one from the key file.
    const seed = join(dir, `key-${ws}.pq`);
    const old = readFileSync(seed);
    child.kill();
    await new Promise((r) => child.once('exit', r));
    rmSync(seed);
    assert.equal(await startRelayOnce(true, '', [tcp, ws]), there);
    // The relay's key is known here already, so that answer may come before the new relay listens:
    // a queue made on it shows it is serving, and it reads or makes its keys before it serves.
    const again = await madeOnRestarted(there);
    assert.notDeepEqual(readFileSync(seed), old);
    assert.deepEqual(await relayKey({ url: there }), key);
    // Sealed to the old key it is not taken: the new key is asked for, and the same send goes, once.
    await sendMessage({ url: there, key, via: ownRelay }, again.senderId, Uint8Array.of(2));
    assert.equal(relaySealPq(there), true);
    assert.deepEqual(await receiveMessage({ url: there }, again.recipientId), Uint8Array.of(2));
    assert.equal(await receiveMessage({ url: there }, again.recipientId), null);
    // A queue that is not there says so still, with the key as it was.
    await assert.rejects(sendMessage({ url: there, key, via: ownRelay }, randomBytes(24), Uint8Array.of(3)), RelayError);
    assert.equal(relaySealPq(there), true);
  } finally {
    forgetRelayKeys();
  }
});

/**
 * A way to the relay at `url` on which a request for its ML-KEM key (PQ_KEY) finds a relay from
 * before it, which closes the connection, or one that never answers it; all else passes.
 */
async function withoutPqKey(url: string, how: 'closes' | 'silent'): Promise<{ url: string; asked: () => number; stop: () => void }> {
  let asked = 0;
  const sockets: Socket[] = [];
  const server = createServer((from) => {
    const to = connect(Number(new URL(url).port), '127.0.0.1');
    sockets.push(from, to);
    let frame = Buffer.alloc(0);
    let shaken = false;
    let judged = false;
    from.on('data', (data: Buffer) => {
      if (judged) return void to.write(data);
      frame = Buffer.concat([frame, data]);
      // The handshake, then the first frame's op, masked as a client's are.
      if (!shaken) {
        const head = frame.indexOf('\r\n\r\n');
        if (head < 0) return;
        to.write(frame.subarray(0, head + 4));
        frame = frame.subarray(head + 4);
        shaken = true;
      }
      if (frame.length < 15) return;
      const at = 2 + ((frame[1] & 127) === 126 ? 2 : (frame[1] & 127) === 127 ? 8 : 0);
      if ((frame[at] ^ frame[at + 4]) === 40) {
        asked++;
        if (how === 'closes') from.destroy();
        return;
      }
      judged = true;
      to.write(frame);
    });
    to.on('data', (data) => from.write(data));
    for (const [one, other] of [[from, to], [to, from]]) one.on('error', () => undefined).on('close', () => other.destroy());
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as { port: number };
  return {
    url: `ws://127.0.0.1:${port}`,
    asked: () => asked,
    stop: () => {
      server.close();
      for (const socket of sockets) socket.destroy();
    },
  };
}

test('the first send of a run through the own relay is sealed post-quantum already', { skip: !ready }, async () => {
  const own = await startRelay(true, 'own-token');
  const ids = await createQueue({ url: far });
  const farKey = (await relayKey({ url: far }))!;
  const ownKey = (await relayKey({ url: own, token: 'own-token' }))!;
  forgetRelayKeys();
  try {
    // As after a start: nothing asked of either yet, and several at once ask for the key once.
    assert.equal(relayChannelPq(own), false);
    const to: Relay = { url: far, key: farKey, via: { url: own, token: 'own-token', key: ownKey } };
    await Promise.all([1, 2, 3].map((n) => sendMessage(to, ids.senderId, Uint8Array.of(n))));
    assert.equal(relaySealPq(far), true);
    const got = [];
    for (let i = 0; i < 3; i++) got.push((await receiveMessage({ url: far }, ids.recipientId))![0]);
    assert.deepEqual(got.sort(), [1, 2, 3]);
  } finally {
    forgetRelayKeys();
  }
});

for (const how of ['closes', 'silent'] as const) {
  test(`a far relay that ${how === 'closes' ? 'closes at the ask for its ML-KEM key, as one from before it,' : 'never answers the ask for its ML-KEM key'} still gets the message, sealed as before, and is not asked with each`, { skip: !ready }, async () => {
    forgetRelayKeys();
    const old = await withoutPqKey(far, how);
    try {
      const own = await startRelay(true, 'own-token');
      const ids = await createQueue({ url: far });
      const key = (await relayKey({ url: far }))!;
      const to: Relay = { url: old.url, key, via: { url: own, token: 'own-token' } };
      await sendMessage(to, ids.senderId, Uint8Array.of(1));
      await sendMessage(to, ids.senderId, Uint8Array.of(2));
      assert.equal(relaySealPq(old.url), false);
      assert.equal(old.asked(), 1);
      for (const n of [1, 2]) assert.deepEqual(await receiveMessage({ url: far }, ids.recipientId), Uint8Array.of(n));
    } finally {
      old.stop();
      forgetRelayKeys();
    }
  });
}

test('a far relay that was away when its key was asked is asked again with the next try, so that one goes post-quantum', { skip: !ready }, async () => {
  forgetRelayKeys();
  try {
    const own = await startRelay(true, 'own-token');
    const there = await startRelay(true);
    const child = relays[relays.length - 1];
    const key = (await relayKey({ url: there }))!;
    const to: Relay = { url: there, key, via: { url: own, token: 'own-token' } };
    child.kill();
    await new Promise((r) => child.once('exit', r));
    await assert.rejects(sendMessage(to, randomBytes(24), Uint8Array.of(1)), RelayError);
    assert.equal(relaySealPq(there), false);
    assert.equal(await startRelayOnce(true, '', [Number(child.spawnargs[1].split(':')[1]), Number(new URL(there).port)]), there);
    const ids = await madeOnRestarted(there);
    await sendMessage(to, ids.senderId, Uint8Array.of(2));
    assert.equal(relaySealPq(there), true);
    assert.deepEqual(await receiveMessage({ url: there }, ids.recipientId), Uint8Array.of(2));
    // The own relay away: nothing goes and nothing is sealed as before for it.
    forgetRelayKeys();
    const gone: Relay = { url: there, key, via: { url: `ws://127.0.0.1:${await freePort()}`, token: 'own-token' } };
    await assert.rejects(sendMessage(gone, ids.senderId, Uint8Array.of(3)), RelayUnreachableError);
    assert.equal(await receiveMessage({ url: there }, ids.recipientId), null);
  } finally {
    forgetRelayKeys();
  }
});

test('a message sealed to a kept ML-KEM key that a far relay has no more still goes when it cannot give the new one now', { skip: !ready }, async () => {
  forgetRelayKeys();
  const quiet = await withoutPqKey(far, 'silent');
  try {
    const own = await startRelay(true, 'own-token');
    const ids = await createQueue({ url: far });
    const key = (await relayKey({ url: far }))!;
    const to: Relay = { url: quiet.url, key, via: { url: own, token: 'own-token' } };
    keepPqKey(quiet.url, key, new Uint8Array(1184));
    await sendMessage(to, ids.senderId, Uint8Array.of(1));
    assert.equal(quiet.asked(), 1);
    assert.deepEqual(await receiveMessage({ url: far }, ids.recipientId), Uint8Array.of(1));
    assert.equal(await receiveMessage({ url: far }, ids.recipientId), null, 'once');
    // A queue that is not there is said so, and only then.
    keepPqKey(quiet.url, key, new Uint8Array(1184));
    await assert.rejects(sendMessage(to, randomBytes(24), Uint8Array.of(2)), isQueueNotFound);
  } finally {
    quiet.stop();
    forgetRelayKeys();
  }
});

test('a kept ML-KEM key of the own relay is asked for again once a run, and a largest message carried sealed with it is taken', { skip: !ready }, async () => {
  forgetRelayKeys();
  try {
    const key = (await relayKey({ url: far }))!;
    // Kept from before that relay lost its seed.
    const stale = randomBytes(1184);
    keepPqKey(far, key, stale);
    keepPqKey(far, key, randomBytes(12));
    assert.deepEqual(pqKeyOf(far, key), stale);
    const ids = await createQueue({ url: far });
    await sendMessage({ url: far }, ids.senderId, Uint8Array.of(1));
    for (let i = 0; i < 100 && pqKeyOf(far, key) === stale; i++) await new Promise((r) => setTimeout(r, 50));
    const pq = pqKeyOf(far, key)!;
    assert.notDeepEqual(pq, stale);
    // One kept never takes the place of the one asked for.
    keepPqKey(far, key, stale);
    assert.equal(pqKeyOf(far, key), pq);
    assert.deepEqual(await receiveMessage({ url: far }, ids.recipientId), Uint8Array.of(1));
    const full = randomBytes(64 * 1024);
    assert.equal(await carryTo({ url: near }, far, await relaySeal(Uint8Array.from([...key, ...pq]), ids.senderId, full)), true);
    assert.deepEqual(await receiveMessage({ url: far }, ids.recipientId), full);
  } finally {
    forgetRelayKeys();
  }
});

test('a relay from before channels is reached as before, and one that proved its key is never reached without it', { skip: !ready }, async () => {
  forgetRelayKeys();
  // The near relay has no key, so it takes a hello as a relay from before channels does: it closes the connection.
  const key = await sealPublic(randomBytes(32));
  pinRelay(near, key);
  const ids = await createQueue({ url: near });
  assert.equal(relayCheck(near), 'none');
  await sendMessage({ url: near }, ids.senderId, Uint8Array.of(1));
  assert.deepEqual(await receiveMessage({ url: near }, ids.recipientId), Uint8Array.of(1));
  // Proven before: whoever answers without the channel now is not taken for it, and what was to go waits.
  forgetRelayKeys();
  pinRelay(near, key, true);
  await assert.rejects(createQueue({ url: near }), (error) => canTryLater(error) && !(error instanceof RelayKeyError));
  await assert.rejects(new RelaySends().send({ url: near }, ids.senderId, Uint8Array.of(2)), (error) => canTryLater(error));
  forgetRelayKeys();
  assert.equal(await receiveMessage({ url: near }, ids.recipientId), null);
});

test('a relay that cannot prove the key kept for it is refused, and reached again once that key is forgotten', { skip: !ready }, async () => {
  forgetRelayKeys();
  pinRelay(far, await sealPublic(randomBytes(32)));
  await assert.rejects(createQueue({ url: far }), (error) => error instanceof RelayKeyError && canTryLater(error));
  assert.equal(relayCheck(far), 'refused');
  // Also on a connection for many requests, and never without the channel.
  await assert.rejects(new RelaySends().send({ url: far }, new Uint8Array(24), Uint8Array.of(1)), RelayKeyError);
  forgetRelayKey(far);
  assert.equal(relayCheck(far), 'unknown');
  await createQueue({ url: far });
  assert.ok(await relayKey({ url: far }));
  await createQueue({ url: far });
  assert.equal(relayCheck(far), 'proven');
});

test('a space keeps the keys its relays proved, only for the relays it uses, and lets one go when forgotten', { skip: !ready }, async () => {
  forgetRelayKeys();
  setCurrentSpace(0, randomBytes(32));
  try {
    await updateCurrentSpaceData({ url: far });
    const key = (await relayKey({ url: far }))!;
    await createQueue({ url: far });
    await until(async () => Object.keys((await loadCurrentSpaceData()).relayKeys).length > 0);
    assert.deepEqual((await loadCurrentSpaceData()).relayKeys, { [far]: toHex(key) });
    // As after a restart: the space's data says it was proven, and the relay is not asked for its key.
    forgetRelayKeys();
    await loadCurrentSpaceData();
    assert.equal(relayCheck(far), 'proven');
    assert.deepEqual(await relayKey({ url: far }), key);
    // A relay this space does not use is not named in it, proven or not.
    const other = await startRelay(true);
    await relayKey({ url: other });
    await createQueue({ url: other });
    assert.equal(relayCheck(other), 'proven');
    await new Promise((r) => setTimeout(r, 200));
    assert.deepEqual(Object.keys((await loadCurrentSpaceData()).relayKeys), [far]);
    forgetRelayKey(far);
    await until(async () => Object.keys((await loadCurrentSpaceData()).relayKeys).length === 0);
    assert.deepEqual((await loadCurrentSpaceData()).relayKeys, {});
    // Nor kept for a relay the space stopped using.
    await updateCurrentSpaceData({ relayKeys: { [far]: toHex(key) } });
    await updateCurrentSpaceData({ url: other });
    assert.deepEqual((await loadCurrentSpaceData()).relayKeys, {});
  } finally {
    setCurrentSpace(null);
    forgetRelayKeys();
  }
});

test('only whole relay addresses are opened: the letters of one being typed are refused, never sent to the WebSocket', async () => {
  for (const good of [
    'ws://192.168.178.29:7879',
    'wss://erevos.lphl.nekten.eu',
    'wss://relay.example.org/erevos?x=1',
    'ws://localhost:7879',
    'ws://1',
    'ws://[::1]:7879',
    'ws://[2001:db8::7]',
    'ws://[::ffff:192.168.1.10]:80',
    'ws://[1:2:3:4:5:6:7:8]',
  ]) {
    assert.equal(isRelayAddress(good), true, good);
  }
  for (const bad of [
    '',
    'w',
    'ws',
    'ws:',
    'ws:/',
    'ws://',
    'wss://erevos.',
    'wss://erevos..eu',
    'ws://-a',
    'http://relay.example.org',
    'WSS://relay.example.org',
    ' ws://relay.example.org',
    'ws://relay example.org',
    'ws://user@relay.example.org',
    'ws://relay.example.org:0',
    'ws://relay.example.org:70000',
    'ws://relay.example.org:',
    'ws://[1:2:3]',
    'ws://[::1',
    'ws://[1::2::3]',
    'ws://[::ffff:1.2.3]',
    'ws://[::ffff:1.2.3.04]',
    `ws://${'a'.repeat(64)}.org`,
  ]) {
    assert.equal(isRelayAddress(bad), false, bad);
  }
  // Refused before any connection, and what waits for it waits for a fixed address.
  await assert.rejects(createQueue({ url: 'w' }), (error: unknown) => error instanceof BadRelayAddressError && canTryLater(error));
  await assert.rejects(sendMessage({ url: 'ws:/' }, new Uint8Array(24), new Uint8Array([1])), BadRelayAddressError);
});
