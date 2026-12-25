// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A relay that never answers (lib/relay.ts answerWithin): a connection that died on the way says
// nothing, so each request, alone or on a session, counts as failed once its time is up, and a look
// waiting on it goes on. Against a WebSocket server that takes the connection and answers nothing.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer, type Server, type Socket } from 'node:net';
import { after, before, test } from 'node:test';

import { networkChanged } from '../lib/network-change';
import { answerWithin, canTryLater, createQueue, onRelayBack, readsSoon, receiveMessage, RelaySends, RelaySession, RelayUnreachableError, setAnswerScale, waitForMessage } from '../lib/relay';
import { Turns } from '../lib/turns';

let server: Server;
let url = '';
const sockets = new Set<Socket>();

before(async () => {
  // Takes the WebSocket handshake, then says nothing ever again.
  server = createServer((socket) => {
    sockets.add(socket);
    // A client that gave up may reset it.
    socket.on('error', () => undefined);
    socket.on('close', () => sockets.delete(socket));
    socket.once('data', (data) => {
      const key = /Sec-WebSocket-Key: *(.+)\r\n/i.exec(data.toString())?.[1]?.trim() ?? '';
      const accept = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
      socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    });
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const address = server.address();
  url = `ws://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
  setAnswerScale(0.002);
});

after(() => {
  setAnswerScale(null);
  for (const socket of sockets) socket.destroy();
  server.close();
});

test('each request has its time: a wait at the relay its seconds and half a minute, a file chunk two minutes', () => {
  setAnswerScale(null);
  try {
    assert.equal(answerWithin(Uint8Array.of(13, ...new Uint8Array(24), 60)), 90_000);
    assert.equal(answerWithin(Uint8Array.of(27, ...new Uint8Array(24), 20, ...new Uint8Array(16))), 50_000);
    assert.equal(answerWithin(Uint8Array.of(8, 1, 2, 3)), 120_000);
    assert.equal(answerWithin(Uint8Array.of(1)), 45_000);
  } finally {
    setAnswerScale(0.002);
  }
});

test('a relay that takes the connection and never answers fails the request once its time is up, to be tried later', async () => {
  const started = Date.now();
  const error = await createQueue({ url }).then(
    () => null,
    (e: unknown) => e,
  );
  assert.ok(error instanceof RelayUnreachableError, String(error));
  assert.equal(canTryLater(error), true);
  assert.ok(Date.now() - started < 5000);
  // A wait at it too, and a later look is not stuck behind it.
  await assert.rejects(waitForMessage({ url }, new Uint8Array(24), 1), RelayUnreachableError);
});

test('on one connection for many, a reply that never comes ends it, and the requests after it fail too', async () => {
  const sends = new RelaySends();
  const id = new Uint8Array(24);
  await assert.rejects(sends.send({ url }, id, Uint8Array.of(1, 2, 3)), RelayUnreachableError);
  await assert.rejects(sends.send({ url }, id, Uint8Array.of(4, 5, 6)), RelayUnreachableError);
  sends.close();
});

test('a server that never opens the connection is given up in a third of the time a reply has, and one asked before the network changed sooner still', async () => {
  // Takes the connection and says nothing, not even the handshake.
  const mute = createServer((socket) => {
    sockets.add(socket);
    socket.on('error', () => undefined);
  });
  await new Promise<void>((done) => mute.listen(0, '127.0.0.1', done));
  const address = mute.address();
  const at = `ws://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
  const took = async (what: Promise<unknown>) => {
    const began = Date.now();
    await assert.rejects(what, RelayUnreachableError);
    return Date.now() - began;
  };
  try {
    // 45 s for a reply is 2.25 s here, 15 s to open 0.75 s, and 5 s after the network changed 0.25 s.
    setAnswerScale(0.05);
    const opening = await took(createQueue({ url: at }));
    assert.ok(opening >= 700 && opening < 1800, `${opening} ms to give up opening`);
    // Open, its reply on the way as the network goes, which is heard a second after.
    const session = await RelaySession.open({ url });
    const [asked, wait] = [took(createQueue({ url })), took(waitForMessage({ url }, new Uint8Array(24), 20))];
    setTimeout(networkChanged, 100);
    const moved = await asked;
    assert.ok(moved >= 1200 && moved < 2000, `${moved} ms, the network changed meanwhile`);
    // What is asked on a connection from before the change has the short time too.
    const old = await took(session.call(Uint8Array.of(1)));
    assert.ok(old < 700, `${old} ms on a connection from before`);
    // A wait at the relay keeps its time: whoever waits ends it.
    assert.ok((await wait) >= 2400);
  } finally {
    setAnswerScale(0.002);
    mute.close();
  }
});

test('as a call rings, a read that hangs is given up soon, however often it is asked for, and what is sent keeps its time', async () => {
  setAnswerScale(0.02);
  // 45 s are 900 ms here, the 5 s of a call 100; asked again every 60, as by each look while it rings.
  const again = setInterval(readsSoon, 60);
  try {
    const took = async (asked: Promise<unknown>) => {
      const started = Date.now();
      await assert.rejects(asked, RelayUnreachableError);
      return Date.now() - started;
    };
    const [read, sent] = await Promise.all([took(receiveMessage({ url }, new Uint8Array(24))), took(createQueue({ url }))]);
    assert.ok(read < 600, `${read} ms for the read`);
    assert.ok(sent >= 800, `${sent} ms for the other`);
  } finally {
    clearInterval(again);
    setAnswerScale(0.002);
  }
});

test('a relay that answers again after a request could not reach it is said once, for the waits from before to ask again', async () => {
  let back = 0;
  const stop = onRelayBack(() => back++);
  // Answers each request with an empty queue's word: enough for a relay that is there.
  const well = createServer((socket) => {
    sockets.add(socket);
    socket.on('error', () => undefined);
    socket.once('data', (data) => {
      const key = /Sec-WebSocket-Key: *(.+)\r\n/i.exec(data.toString())?.[1]?.trim() ?? '';
      const accept = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
      socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
      socket.on('data', () => quiet || socket.write(Uint8Array.of(0x82, 49, ...new Uint8Array(49))));
    });
  });
  let quiet = false;
  await new Promise<void>((done) => well.listen(0, '127.0.0.1', done));
  const address = well.address();
  const relay = { url: `ws://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}` };
  try {
    setAnswerScale(0.02);
    await createQueue(relay);
    assert.equal(back, 0);
    quiet = true;
    await assert.rejects(createQueue(relay), RelayUnreachableError);
    quiet = false;
    await new Promise((done) => setTimeout(done, 5));
    await createQueue(relay);
    await createQueue(relay);
    assert.equal(back, 1);
  } finally {
    setAnswerScale(0.002);
    stop();
    well.close();
  }
});

test('contacts told one by one are told for a while at most each look, the next going on after the last', async () => {
  const turns = new Turns();
  const told: string[] = [];
  const slow = async (id: string) => {
    told.push(id);
    await new Promise((done) => setTimeout(done, 30));
    return true;
  };
  const all = ['a', 'b', 'c', 'd', 'e'];
  assert.equal(await turns.each(all, slow, 50), true);
  assert.deepEqual(told, ['a', 'b']);
  // Those told are not due again; one told that failed is, and holds back no other.
  assert.equal(await turns.each(['b', 'c', 'd', 'e'], slow, 50), true);
  assert.deepEqual(told.slice(2), ['c', 'd']);
  assert.equal(await turns.each(['b', 'e'], slow, 1000), false);
  assert.deepEqual(told.slice(4), ['e', 'b']);
  // One slower than the whole time is still told, one each look.
  assert.equal(await turns.each(['a', 'b'], slow, 0), true);
  assert.equal(told.length, 7);
  assert.equal(await turns.each([], slow), false);
  // Contacts whose server is silent: each look tries one, the next another, and none is hurried.
  const failed: string[] = [];
  const silent = (id: string) => slow(id).then(() => !failed.push(id));
  const some = new Turns();
  for (let i = 0; i < 6; i++) assert.equal(await some.each(['x', 'y'], silent, 0), false);
  assert.deepEqual(failed, ['x', 'y', 'x', 'y', 'x', 'y']);
  // One that goes among them has the rest told at once again.
  assert.equal(await some.each(['x', 'z', 'y'], (id) => (id === 'z' ? slow(id) : silent(id)), 20), true);
});
