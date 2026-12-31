// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Connections kept open (lib/relay.ts, "Connections kept open"), through a real relay with a key,
// reached through a little proxy that counts its connections and can make them go silent or cut
// them. What is held: a wait ended from here ends at once, not when the relay's wait runs out; the
// requests after the first go on the connection kept open, those with the token and those on /read
// never on the same one; and what a connection that died costs: a server that goes silent, a
// connection cut between two requests and under one, and a send asked twice shows once.
// Skipped, with a note, when the core or the relay is not built.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { connect, createServer, type Server, type Socket } from 'node:net';
import { after, test } from 'node:test';

import { setCore, type Core } from '../lib/core';
import { randomBytes } from '../lib/crypto';
import { E2E, toBase64Url } from '../lib/e2e';
import { networkChanged } from '../lib/network-change';
import {
  ackTaken,
  ageKeptLines,
  createQueue,
  dropKeptLines,
  forgetTaken,
  keptLineCount,
  lineCounts,
  receiveMessage,
  receiveOnRead,
  relayKey,
  RelayUnreachableError,
  sendMessage,
  setAnswerScale,
  setKeepLines,
  setRelayStopped,
  toHex,
  waitForMessage,
  type Relay,
} from '../lib/relay';
import { files } from './files-memory';
import { ready as relayReady, relayNote, startRelay } from './real-relay';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const coreReady = existsSync(built);
if (coreReady) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
} else {
  console.log('Skipping the checks of connections kept open: build the core first with node checks/build-core.mjs');
}
relayNote('the checks of connections kept open');
const skip = !relayReady || !coreReady;

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
// After a send, the relay's post-quantum key is asked for once, beside it (lib/relay.ts sentTo): until that is answered.
const settled = () => pause(250);
const one = (n: number) => Uint8Array.of(n);

// A proxy in front of a relay: each connection with the path it asked for.
type Pair = { path: string; phone: Socket; relay: Socket; silent: boolean };
type Proxy = { relay: Relay; opened: Pair[]; open(): Pair[]; silence(): void; cut(): void; cutNextReply(): void; close(): void };
const proxies: Server[] = [];
after(() => {
  dropKeptLines();
  for (const server of proxies) server.close();
});

async function proxied(token = 'token-of-this-phone'): Promise<Proxy> {
  const url = await startRelay(true, token);
  const port = Number(url.split(':')[2]);
  const opened: Pair[] = [];
  const live = new Set<Pair>();
  let cutReply = false;
  const server = createServer((phone) => {
    const relay = connect(port, '127.0.0.1');
    const pair: Pair = { path: '', phone, relay, silent: false };
    opened.push(pair);
    live.add(pair);
    const end = () => {
      live.delete(pair);
      phone.destroy();
      relay.destroy();
    };
    phone.on('data', (data) => {
      if (!pair.path) pair.path = /^GET (\S+)/.exec(data.toString('latin1'))?.[1] ?? '?';
      if (!pair.silent) relay.write(data);
    });
    relay.on('data', (data) => {
      if (pair.silent) return;
      if (cutReply && pair.path !== '') {
        cutReply = false;
        return end();
      }
      phone.write(data);
    });
    for (const socket of [phone, relay]) {
      socket.on('close', end);
      socket.on('error', end);
    }
  });
  proxies.push(server);
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const address = server.address();
  const relay: Relay = { url: `ws://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`, ...(token ? { token } : {}) };
  // Its key, asked once: from now on every connection to it goes in a channel, and is kept.
  assert.ok(await relayKey(relay));
  // And its post-quantum key, asked for once beside the first send (lib/relay.ts sentTo), so that no
  // request of that crosses the ones counted here.
  await sendMessage(relay, (await createQueue(relay)).senderId, one(0));
  await settled();
  dropKeptLines();
  await pause(50);
  opened.length = 0;
  return {
    relay,
    opened,
    open: () => [...live],
    silence: () => live.forEach((pair) => (pair.silent = true)),
    cut: () => [...live].forEach((pair) => pair.phone.destroy()),
    cutNextReply: () => {
      cutReply = true;
    },
    close: () => server.close(),
  };
}

test('a wait ended from here ends at once, not when the relay stops waiting', { skip }, async () => {
  for (const kept of [true, false]) {
    setKeepLines(kept);
    const { relay } = await proxied();
    const queue = await createQueue(relay);
    const ended = new AbortController();
    const began = Date.now();
    const waited = waitForMessage(relay, queue.recipientId, 20, ended.signal);
    await pause(400);
    ended.abort();
    assert.equal(await waited, false);
    // The relay goes on waiting its 20 seconds; whoever asked does not.
    assert.ok(Date.now() - began < 2000, `${Date.now() - began} ms`);
    // And what comes next is asked and answered, on a connection that is not the one left waiting.
    await sendMessage(relay, queue.senderId, one(1));
    assert.deepEqual(await receiveMessage(relay, queue.recipientId, false), one(1));
  }
  setKeepLines(true);
});

test('requests after the first go on the connection kept open; the token and /read never share one', { skip }, async () => {
  const { relay, opened } = await proxied();
  const before = opened.length;
  const counts = { ...lineCounts };
  const queue = await createQueue(relay);
  for (const n of [1, 2, 3, 4]) await sendMessage(relay, queue.senderId, one(n));
  assert.deepEqual(await receiveMessage(relay, queue.recipientId, false), one(1));
  assert.deepEqual(await receiveMessage(relay, queue.recipientId, false), one(2));
  // One connection for all seven.
  assert.equal(opened.length - before, 1);
  assert.equal(lineCounts.reused - counts.reused, 6);
  // The same queue read as a contact's is, with no token: on a connection of its own, to /read.
  forgetTaken();
  assert.deepEqual(await receiveOnRead(relay, queue.recipientId, 'check', false), one(2));
  assert.deepEqual(await receiveOnRead(relay, queue.recipientId, 'check', false), one(3));
  await ackTaken(relay, queue.recipientId, 'check');
  assert.equal(opened.length - before, 2);
  assert.deepEqual(opened.slice(before).map((pair) => pair.path), ['/', '/read']);
  // And back with the token: still the first.
  assert.deepEqual(await receiveMessage(relay, queue.recipientId, false), one(4));
  assert.equal(opened.length - before, 2);
  assert.equal(keptLineCount(), 2);

  // Another way on /read, as another space's queues are read on: never the same connection.
  assert.equal(await receiveOnRead(relay, queue.recipientId, 'another', false), null);
  assert.equal(opened.length - before, 3);
  assert.equal(keptLineCount(), 3);
  // With neither token nor way nothing tied a phone's requests together before: none is kept.
  const open = { url: relay.url };
  await sendMessage(open, queue.senderId, one(9)).catch(() => undefined);
  await sendMessage(open, queue.senderId, one(9)).catch(() => undefined);
  assert.equal(opened.length - before, 5);
  assert.equal(keptLineCount(), 3);

  // Turned off, each request opens its own, as before.
  setKeepLines(false);
  assert.equal(keptLineCount(), 0);
  await sendMessage(relay, queue.senderId, one(5));
  await sendMessage(relay, queue.senderId, one(6));
  assert.equal(opened.length - before, 7);
  setKeepLines(true);
});

test('none stays open after the network changes, or the space closes', { skip }, async () => {
  const { relay, open } = await proxied();
  const queue = await createQueue(relay);
  assert.equal(keptLineCount(), 1);
  // Heard a moment after, once for a burst (lib/network-change.ts).
  networkChanged();
  await pause(1300);
  assert.equal(keptLineCount(), 0);
  await sendMessage(relay, queue.senderId, one(1));
  assert.equal(keptLineCount(), 1);
  setRelayStopped(false);
  assert.equal(keptLineCount(), 0);
  await pause(300);
  assert.equal(open().length, 0);
  // One a request is on as they are dropped answers it first, and is not kept after.
  const sent = sendMessage(relay, queue.senderId, one(2));
  await pause(0);
  dropKeptLines();
  await sent;
  await pause(300);
  assert.equal(keptLineCount(), 0);
  assert.equal(open().length, 0);
  assert.deepEqual(await receiveMessage(relay, queue.recipientId, false), one(1));
  assert.deepEqual(await receiveMessage(relay, queue.recipientId, false), one(2));
  await ackTaken(relay, queue.recipientId);
  dropKeptLines();
});

test('a connection cut between two requests: the next opens its own, and nothing fails', { skip }, async () => {
  const { relay, opened, cut } = await proxied();
  const queue = await createQueue(relay);
  const before = opened.length;
  cut();
  await pause(200);
  await sendMessage(relay, queue.senderId, one(1));
  assert.equal(opened.length - before, 1);
  // Cut, and not yet known here (it was heard from long ago): asked the time first, it says nothing.
  cut();
  ageKeptLines(60_000);
  assert.deepEqual(await receiveMessage(relay, queue.recipientId, false), one(1));
  await ackTaken(relay, queue.recipientId);
  assert.equal(await receiveMessage(relay, queue.recipientId, false), null);
});

test('a server that goes silent: one not heard from for a while costs two seconds at most, and the message goes once', { skip }, async () => {
  const { relay, opened, silence } = await proxied();
  const queue = await createQueue(relay);
  await sendMessage(relay, queue.senderId, one(1));
  // The connection kept takes everything and says nothing more, as one that went with a network gone.
  silence();
  ageKeptLines(60_000);
  const probed = lineCounts.probed;
  const before = opened.length;
  const began = Date.now();
  await sendMessage(relay, queue.senderId, one(2));
  // Asked the time first, it was given up, and the message went on a new one, once.
  assert.equal(lineCounts.probed - probed, 1);
  assert.equal(opened.length - before, 1);
  assert.ok(Date.now() - began < 3500, `${Date.now() - began} ms`);
  assert.deepEqual(await receiveMessage(relay, queue.recipientId, false), one(1));
  assert.deepEqual(await receiveMessage(relay, queue.recipientId, false), one(2));
  await ackTaken(relay, queue.recipientId);
  assert.equal(await receiveMessage(relay, queue.recipientId, false), null);
});

test('silent under a request: a read is asked again by itself, a send fails for its sender to try again', { skip }, async () => {
  setAnswerScale(0.02);
  try {
    const { relay, silence } = await proxied();
    const queue = await createQueue(relay);
    await sendMessage(relay, queue.senderId, one(1));
    // Heard from just now, so not asked the time first: the read itself gets no reply.
    silence();
    assert.deepEqual(await receiveMessage(relay, queue.recipientId, false), one(1));
    await ackTaken(relay, queue.recipientId);
    // A send that got no reply may have arrived: it is not sent again here.
    silence();
    await assert.rejects(sendMessage(relay, queue.senderId, one(2)), (error) => error instanceof RelayUnreachableError);
    assert.equal(await receiveMessage(relay, queue.recipientId, false), null);
    // Its sender tries again, as after any connection lost: once there.
    await sendMessage(relay, queue.senderId, one(2));
    assert.deepEqual(await receiveMessage(relay, queue.recipientId, false), one(2));
    await ackTaken(relay, queue.recipientId);
    assert.equal(await receiveMessage(relay, queue.recipientId, false), null);
  } finally {
    setAnswerScale(null);
  }
});

test('cut under a send that arrived: sent again, it is on the relay twice and shows once', { skip }, async () => {
  files.clear();
  const { relay, cutNextReply } = await proxied();
  const bobQueue = await createQueue(relay);
  const alice = await E2E.open('space', 0, randomBytes(32));
  const bob = await E2E.open('space', 1, randomBytes(32));
  const aliceFrom = toHex(randomBytes(24));
  const { identity } = await alice.addContact({ senderHex: toHex(bobQueue.senderId), key: toBase64Url(bob.bundle) }, aliceFrom);
  const sealed = await alice.seal(identity, 'once', aliceFrom);
  assert.ok(sealed.first);
  await sendMessage(relay, bobQueue.senderId, sealed.first);
  // The relay takes the message, and the connection is lost before it says so.
  cutNextReply();
  await assert.rejects(sendMessage(relay, bobQueue.senderId, sealed.packet), (error) => error instanceof RelayUnreachableError);
  await sendMessage(relay, bobQueue.senderId, sealed.packet);
  const texts: string[] = [];
  let taken = 0;
  for (let bytes = await receiveMessage(relay, bobQueue.recipientId, false); bytes; bytes = await receiveMessage(relay, bobQueue.recipientId, false)) {
    taken++;
    const received = await bob.receive(bytes);
    if (received.kind === 'message' && received.text) texts.push(received.text);
  }
  assert.equal(taken, 3);
  assert.deepEqual(texts, ['once']);
});

test('a wait goes on a connection kept open, and what it found is read on the same one', { skip }, async () => {
  const { relay, opened } = await proxied();
  const queue = await createQueue(relay);
  const before = opened.length;
  const waited = waitForMessage(relay, queue.recipientId, 20);
  await pause(200);
  // While it waits there, a send opens its own: a connection carries one request at a time.
  await sendMessage(relay, queue.senderId, one(7));
  assert.equal(await waited, true);
  assert.deepEqual(await receiveMessage(relay, queue.recipientId, false), one(7));
  await ackTaken(relay, queue.recipientId);
  assert.equal(await waitForMessage(relay, queue.recipientId, 0), false);
  assert.equal(opened.length - before, 1);
  assert.equal(keptLineCount(), 2);
});
