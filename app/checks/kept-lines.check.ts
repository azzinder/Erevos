// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Connections kept open (lib/relay.ts, "Connections kept open"), through a real relay with a key,
// reached through a little proxy that counts its connections and can make them go silent or cut
// them. What is held: a wait ended from here ends at once, not when the relay's wait runs out; the
// requests after the first go on the connection kept open, those with the token and those on /read
// never on the same one; and what a connection that died costs: a server that goes silent, a
// connection cut between two requests and under one, and a send asked twice shows once. A photo
// goes and comes on the connection kept open too, shows before the relay is told to let go of it,
// and a connection that dies under it loses nothing.
// Skipped, with a note, when the core or the relay is not built.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { connect, createServer, type Server, type Socket } from 'node:net';
import { after, test } from 'node:test';

import { bytesSource, filesCleared, offerRef, readFile, readOffer, room, sendFile, takeFile } from '../lib/attachments';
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
  getChunk,
  keptLineCount,
  lineCounts,
  onRelayTime,
  receiveMessage,
  receiveOnRead,
  relayKey,
  RelaySession,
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

const fromHexBytes = (hex: string) => Uint8Array.from(Buffer.from(hex, 'hex'));

test('a photo goes and comes on the connection kept open, and shows before the relay lets go of it', { skip }, async () => {
  files.clear();
  const { relay, opened } = await proxied();
  const queue = await createQueue(relay);
  await sendMessage(relay, queue.senderId, one(1));
  await settled();
  const before = opened.length;
  const data = randomBytes(room(1024 * 1024) + 5000);
  const { ref, offer } = await sendFile(relay, bytesSource(data), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' });
  assert.equal(opened.length - before, 0, 'the photo went on the connection the message left open');
  assert.equal(ref.count, 2);
  assert.equal(keptLineCount(), 1, 'and gave it back');
  // The message that says where it is goes on it too.
  await sendMessage(relay, queue.senderId, one(2));
  assert.equal(opened.length - before, 0);
  // The other side, on the same phone here: taken on the same connection.
  const waiting = offerRef(readOffer(JSON.parse(JSON.stringify(offer)))!);
  files.clear();
  const taken = await takeFile(relay, waiting);
  assert.deepEqual(await readFile(taken), data, 'here, whole');
  assert.equal(opened.length - before, 0);
  // It is here before the relay was told to let go of it: that follows, on the same connection.
  await filesCleared();
  const session = await RelaySession.open(relay);
  assert.equal(await getChunk(session, fromHexBytes(offer.ids.slice(0, 48))), null);
  assert.equal(await getChunk(session, fromHexBytes(offer.ids.slice(48, 96))), null);
  session.close();
  session.close();
  assert.equal(opened.length - before, 0);
  assert.equal(keptLineCount(), 1, 'given back once, though closed twice');
  // And still good for a message.
  await sendMessage(relay, queue.senderId, one(3));
  assert.equal(opened.length - before, 0);
});

test('a photo while the connection kept open is busy opens its own, kept after', { skip }, async () => {
  files.clear();
  const { relay, opened } = await proxied();
  const queue = await createQueue(relay);
  const before = opened.length;
  // A wait holds the one connection there is, the one that made the queue.
  const waited = waitForMessage(relay, queue.recipientId, 20);
  await pause(200);
  const data = randomBytes(1000);
  const { offer } = await sendFile(relay, bytesSource(data), { name: 'a.bin', mime: 'application/octet-stream', kind: 'file' });
  assert.equal(opened.length - before, 1);
  assert.equal(keptLineCount(), 2, 'the photo\'s own connection stays for the next request');
  await sendMessage(relay, queue.senderId, one(1));
  assert.equal(await waited, true);
  assert.equal(opened.length - before, 1);
  const taken = await takeFile(relay, offerRef(readOffer(JSON.parse(JSON.stringify(offer)))!));
  assert.equal(taken.from, undefined);
  await filesCleared();
  assert.equal(opened.length - before, 1);
});

test('the server goes silent under a photo: nothing of it is kept, and it goes whole the next time', { skip }, async () => {
  files.clear();
  setAnswerScale(0.02);
  try {
    const { relay, opened, silence } = await proxied();
    const queue = await createQueue(relay);
    await sendMessage(relay, queue.senderId, one(1));
    await settled();
    const data = randomBytes(3000);
    silence();
    const began = Date.now();
    await assert.rejects(sendFile(relay, bytesSource(data), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' }), (error) => error instanceof RelayUnreachableError);
    assert.ok(Date.now() - began < 5000, `${Date.now() - began} ms`);
    assert.equal(files.size, 0, 'no chunk of it stays on the phone');
    assert.equal(keptLineCount(), 0, 'the dead connection is given up');
    // The same photo again: on a new connection, whole.
    const before = opened.length;
    const { ref, offer } = await sendFile(relay, bytesSource(data), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' });
    assert.equal(opened.length - before, 1);
    assert.deepEqual(await readFile(ref), data);
    files.clear();
    assert.deepEqual(await readFile(await takeFile(relay, offerRef(readOffer(JSON.parse(JSON.stringify(offer)))!))), data);
    await filesCleared();
  } finally {
    setAnswerScale(1);
  }
});

test('a connection kept open that died while idle is found out before a photo goes on it', { skip }, async () => {
  files.clear();
  setAnswerScale(0.05);
  try {
    const { relay, opened, silence } = await proxied();
    const queue = await createQueue(relay);
    await sendMessage(relay, queue.senderId, one(1));
    await settled();
    silence();
    ageKeptLines(60_000);
    const before = opened.length;
    const probed = lineCounts.probed;
    const data = randomBytes(2000);
    const { ref } = await sendFile(relay, bytesSource(data), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' });
    assert.equal(lineCounts.probed - probed, 1, 'asked the time first');
    assert.equal(opened.length - before, 1, 'and the photo went on a new connection');
    assert.deepEqual(await readFile(ref), data);
  } finally {
    setAnswerScale(1);
  }
});

test('cut while a photo comes: what came stays to go on from, and the photo is whole after', { skip }, async () => {
  files.clear();
  const { relay, cut } = await proxied();
  const data = randomBytes(room(1024 * 1024) * 2 + 77);
  const { offer } = await sendFile(relay, bytesSource(data), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' });
  const waiting = offerRef(readOffer(JSON.parse(JSON.stringify(offer)))!);
  files.clear();
  let cutOnce = false;
  await assert.rejects(
    takeFile(
      relay,
      waiting,
      (done) => {
        // After its first chunk, the connection is lost.
        if (done === 1 && !cutOnce) {
          cutOnce = true;
          cut();
        }
      },
      undefined,
      null,
      false,
      false,
      true,
    ),
  );
  assert.ok(cutOnce);
  assert.equal(keptLineCount(), 0);
  // Taken again: from where it stopped, on a new connection, and whole. Twice changes nothing.
  const taken = await takeFile(relay, waiting, undefined, undefined, null, false, false, true);
  assert.deepEqual(await readFile(taken), data);
  await filesCleared();
  assert.deepEqual(await readFile(await takeFile(relay, taken)), data);
});

test('the network changes while a photo goes: it finishes on its connection, which is not kept after', { skip }, async () => {
  files.clear();
  const { relay, open } = await proxied();
  const queue = await createQueue(relay);
  await sendMessage(relay, queue.senderId, one(1));
  await settled();
  assert.equal(keptLineCount(), 1);
  const session = await RelaySession.open(relay, true);
  // As the network changes (lib/network-change.ts), every kept connection is dropped; the one a file is on only let go of.
  dropKeptLines();
  assert.equal(keptLineCount(), 0);
  assert.equal(await getChunk(session, new Uint8Array(24)), null, 'it still answers what it is asked');
  session.close();
  await pause(100);
  assert.equal(keptLineCount(), 0);
  assert.equal(open().length, 0, 'and closed once done');
});

test('how long the relay took is told: a request on a connection kept open, a connection opened, never a wait', { skip }, async () => {
  const { relay } = await proxied();
  const told: string[] = [];
  const stop = onRelayTime((what, ms, home) => {
    assert.ok(ms >= 0 && ms < 5000);
    assert.equal(home, relay.url);
    told.push(what);
  });
  try {
    const queue = await createQueue(relay);
    await sendMessage(relay, queue.senderId, one(1));
    await settled();
    assert.deepEqual(told.slice(0, 2), ['open', 'ask']);
    told.length = 0;
    // A wait that finds something says nothing of how long the relay takes; what reads it does.
    assert.equal(await waitForMessage(relay, queue.recipientId, 20), true);
    assert.deepEqual(told, []);
    assert.deepEqual(await receiveMessage(relay, queue.recipientId, false), one(1));
    assert.deepEqual(told, ['ask']);
    // Whoever listens and throws stands in no request's way.
    const bad = onRelayTime(() => {
      throw new Error('listener');
    });
    await sendMessage(relay, queue.senderId, one(2));
    bad();
  } finally {
    stop();
  }
  const before = told.length;
  await sendMessage(relay, (await createQueue(relay)).senderId, one(3));
  assert.equal(told.length, before, 'no longer told once stopped');
});
