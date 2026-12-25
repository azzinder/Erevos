// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Messages that come while a space is open but no chat is (lib/receiver.ts), through a real relay
// and the real core: kept in the space's history, the sender told they came (not a message
// request's), and nothing taken while the chat screen holds the receiver. The same from a phone
// nearby, with no relay. Skipped, with a note, when the core or the relay is not built.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { connect, createServer, type Socket } from 'node:net';
import { test } from 'node:test';

import { closeCall, startCall, type CallPlace } from '../lib/calls';
import { setCore, type Core } from '../lib/core';
import { randomBytes } from '../lib/crypto';
import { E2E, ONLINE, toBase64Url, type Received } from '../lib/e2e';
import { spaceShown } from '../lib/last-seen';
import { nearby, Nearby } from '../lib/nearby';
import { forgetSpaceMover } from '../lib/queue-move';
import { answersAsk, holdReceiver, onMessage, onReceived, openNearby, placeChanged, setAppShown, setReceiverPace, startReceiver, takeNearby } from '../lib/receiver';
import { createQueue, fromHex, receiveMessage, sendMessage, toHex } from '../lib/relay';
import { forgetSpaceChats, spaceChats } from '../lib/space-chats';
import { setCurrentSpace } from '../lock/keys';
import { updateCurrentSpaceData } from '../lock/space-data';
import { fakeRtc } from './fake-rtc';
import { blobs, files } from './files-memory';
import { ready as relayReady, relayNote, startRelay } from './real-relay';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const coreReady = existsSync(built);
if (coreReady) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(
    Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core,
  );
} else {
  console.log('Skipping the receiver checks: build the core first with node checks/build-core.mjs');
}
relayNote('the receiver checks');

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function until(what: () => boolean | Promise<boolean>, ms = 5000): Promise<void> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(20)) if (await what()) return;
  throw new Error('waited too long');
}

test('what comes while no chat is open is kept, and the sender hears it came', { skip: !coreReady || !relayReady }, async () => {
  files.clear();
  blobs.clear();
  const url = await startRelay();
  const relay = { url };
  const queue = async () => {
    const ids = await createQueue(relay);
    return { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) };
  };

  // Bob's space is open, on the home screen.
  setCurrentSpace(0, randomBytes(32));
  spaceShown(0);
  const bobQueue = await queue();
  await updateCurrentSpaceData({ url, ownQueue: bobQueue });
  const bob = await spaceChats();

  // Alice, on another phone, adds Bob's link and writes.
  const alice = await E2E.open('space', 1, randomBytes(32));
  const aliceQueue = await queue();
  const where = { relay: url, relayKey: '' };
  const { identity: bobId } = await alice.addContact({ senderHex: bobQueue.senderHex, key: toBase64Url(bob.e2e.bundle), relayUrl: url }, aliceQueue.senderHex, where);
  const [first] = alice.pending();
  await sendMessage(relay, fromHex(first.sender), first.first);
  await alice.firstSent(bobId);
  const write = async (text: string) => {
    const sealed = await alice.seal(bobId, text, aliceQueue.senderHex, { at: where });
    await sendMessage(relay, fromHex(sealed.sender), sealed.packet);
    return sealed.tag;
  };
  // What Bob's phone says to Alice next. Bob's newer prekeys may go in a message of their own
  // with nothing else in it, before or after what he tells: that says nothing, and is passed over.
  const toAlice = async () => {
    for (;;) {
      const bytes = await receiveMessage(relay, fromHex(aliceQueue.recipientHex));
      if (!bytes) return null;
      const said = (await alice.receive(bytes)) as Extract<Received, { kind: 'message' }>;
      if (said.kind !== 'message' || said.text || said.got.length > 0 || said.read.length > 0 || said.ask) return said;
    }
  };

  let told = 0;
  const opened: string[] = [];
  const stopListening = onReceived(() => told++);
  const stopOpened = onMessage((received) => opened.push(received.text));
  const stop = startReceiver(30);
  try {
    const hiTag = await write('hi Bob');
    await until(() => bob.history.messages().length === 1);
    const [hi] = bob.history.messages();
    assert.deepEqual([hi.text, hi.mine, hi.mark, hi.tag], ['hi Bob', false, 0, hiTag]);
    await until(() => told > 0);
    // Someone new: a message request, which hears nothing back.
    assert.equal(bob.e2e.contacts()[0].request, true);
    await sleep(150);
    assert.equal(await toAlice(), null);

    // Accepted, the next message is told as come.
    await bob.e2e.acceptRequest(bob.e2e.contacts()[0].identity);
    const againTag = await write('still there?');
    await until(() => bob.history.messages().length === 2);
    let receipt: Awaited<ReturnType<typeof toAlice>> = null;
    await until(async () => (receipt = await toAlice()) !== null && receipt.got.length > 0);
    assert.deepEqual(receipt!.got, [againTag]);

    // Told while the app shows, so it says the phone is open; an ask so soon after needs no answer.
    assert.ok(receipt!.online > Date.now());
    assert.ok(bob.e2e.toldAt(bob.e2e.contacts()[0].identity) > 0);
    assert.equal(answersAsk(bob.e2e.toldAt(bob.e2e.contacts()[0].identity)), false);
    assert.equal(answersAsk(Date.now() - ONLINE * 1000), true);

    // A chat that appears offline: nothing told, what came is held with the contact.
    const aliceId = bob.e2e.contacts()[0].identity;
    await bob.e2e.setHidden(aliceId, true);
    const quietTag = await write('are you hiding?');
    await until(() => bob.history.messages().length === 3);
    const quietAsk = await alice.seal(bobId, '', aliceQueue.senderHex, { at: where, ask: true, on: ONLINE });
    await sendMessage(relay, fromHex(quietAsk.sender), quietAsk.packet);
    await sleep(200);
    assert.equal(await toAlice(), null);
    // Bob writes: what came goes with it.
    const yes = await bob.e2e.seal(aliceId, 'yes', bobQueue.senderHex, { at: where });
    await sendMessage(relay, fromHex(yes.sender), yes.packet);
    const toldBack = await toAlice();
    assert.deepEqual([toldBack!.text, toldBack!.got], ['yes', [quietTag]]);
    await bob.e2e.setHidden(aliceId, false);

    // While the chat screen holds it, nothing is taken; once let go, it is.
    const release = await holdReceiver();
    await write('held');
    await sleep(200);
    assert.equal(bob.history.messages().length, 3);
    release();
    await until(() => bob.history.messages().length === 4);
    assert.equal(bob.history.messages()[3].text, 'held');
    // Each message opened is handed on too, the first packet (no text) with them.
    assert.deepEqual(opened.filter(Boolean), ['hi Bob', 'still there?', 'are you hiding?', 'held']);

    // In the background it waits at the relay, and still takes what comes at once.
    setAppShown(false);
    await sleep(300);
    const sent = Date.now();
    await write('while away');
    await until(() => bob.history.messages().length === 5);
    assert.ok(Date.now() - sent < 3000);
    // The chat opening ends a wait under way, and so does Erevos showing again.
    await sleep(300);
    const asked = Date.now();
    (await holdReceiver())();
    assert.ok(Date.now() - asked < 2000);
  } finally {
    setAppShown(true);
    stop();
    spaceShown(null);
    // A look under way ends first: what it tells could go to the phones nearby of the next check.
    (await holdReceiver())();
    stopListening();
    stopOpened();
    // Its moves go too, and the waits on its contacts' queues with them.
    forgetSpaceMover();
    forgetSpaceChats();
    setCurrentSpace(null);
  }
});

test('a queue made outside a chat, as Linked devices makes one on a new computer, is read from at once', { skip: !coreReady || !relayReady }, async () => {
  files.clear();
  blobs.clear();
  const url = await startRelay();
  const relay = { url };
  const queue = async () => {
    const ids = await createQueue(relay);
    return { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) };
  };
  // A new computer: its space is open with no relay yet, and the receiver has looked already.
  setCurrentSpace(0, randomBytes(32));
  const bob = await spaceChats();
  const stop = startReceiver(30);
  try {
    await sleep(150);
    // Linking makes its queue (app/devices.tsx, components/quick-link.tsx), with no chat opened.
    const bobQueue = await queue();
    await updateCurrentSpaceData({ url, ownQueue: bobQueue });
    placeChanged();
    // The phone writes to it: taken, not left on the relay until a chat opens.
    const alice = await E2E.open('space', 1, randomBytes(32));
    const aliceQueue = await queue();
    const where = { relay: url, relayKey: '' };
    const { identity: bobId } = await alice.addContact({ senderHex: bobQueue.senderHex, key: toBase64Url(bob.e2e.bundle), relayUrl: url }, aliceQueue.senderHex, where);
    const [first] = alice.pending();
    await sendMessage(relay, fromHex(first.sender), first.first);
    await alice.firstSent(bobId);
    const sealed = await alice.seal(bobId, 'hi new computer', aliceQueue.senderHex, { at: where });
    await sendMessage(relay, fromHex(sealed.sender), sealed.packet);
    await until(() => bob.history.messages().length === 1);
    assert.equal(bob.history.messages()[0].text, 'hi new computer');
  } finally {
    stop();
    (await holdReceiver())();
    forgetSpaceMover();
    forgetSpaceChats();
    setCurrentSpace(null);
  }
});

test('what came on Nostr, or kept from a phone nearby, and could not be said to have come then, is said with the next look at the relay', { skip: !coreReady || !relayReady }, async () => {
  files.clear();
  blobs.clear();
  const url = await startRelay();
  const relay = { url };
  const queue = async () => {
    const ids = await createQueue(relay);
    return { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) };
  };
  setCurrentSpace(0, randomBytes(32));
  const bobQueue = await queue();
  await updateCurrentSpaceData({ url, ownQueue: bobQueue });
  const bob = await spaceChats();
  const alice = await E2E.open('space', 1, randomBytes(32));
  const aliceQueue = await queue();
  const where = { relay: url, relayKey: '' };
  const { identity: bobId } = await alice.addContact({ senderHex: bobQueue.senderHex, key: toBase64Url(bob.e2e.bundle), relayUrl: url }, aliceQueue.senderHex, where);
  // What Alice sends opens on Bob's phone as what came on Nostr does (lib/receiver.ts openNostr),
  // before his receiver's first look: it knows no relay yet, and Nostr is off, so what came cannot
  // be said then.
  await openNearby(null, alice.pending()[0].first);
  await alice.firstSent(bobId);
  await bob.e2e.acceptRequest(bob.e2e.contacts()[0].identity);
  const sealed = await alice.seal(bobId, 'through Nostr', aliceQueue.senderHex, { at: where });
  await openNearby(null, sealed.packet);
  assert.equal(bob.history.messages().at(-1)?.text, 'through Nostr');
  const got = async () => {
    for (;;) {
      const bytes = await receiveMessage(relay, fromHex(aliceQueue.recipientHex));
      if (!bytes) return [];
      const said = await alice.receive(bytes);
      if (said.kind === 'message' && said.got.length > 0) return said.got;
    }
  };
  assert.deepEqual(await got(), []);

  // The receiver's looks say it, though nothing more comes on Nostr.
  const stop = startReceiver(30);
  try {
    let told: string[] = [];
    await until(async () => (told = await got()).length > 0);
    assert.deepEqual(told, [sealed.tag]);
  } finally {
    stop();
    (await holdReceiver())();
    forgetSpaceMover();
    forgetSpaceChats();
    setCurrentSpace(null);
  }
});

test('what comes from a phone nearby while no chat is open is kept, and the mark goes back on that link', { skip: !coreReady }, async () => {
  files.clear();
  blobs.clear();
  // Bob's space is open, on the home screen, with no relay: as on a Wi-Fi with no internet.
  setCurrentSpace(0, randomBytes(32));
  const bob = await spaceChats();
  // Alice's phone, linked to Bob's: what one sends on the link comes out of the other.
  const alice = await E2E.open('space', 1, randomBytes(32));
  const aliceNearby = new Nearby();
  const toAlice: Uint8Array[] = [];
  const stopBob = nearby.start((link, text) => {
    if (link !== 'ble-link-alice') return false;
    const packet = aliceNearby.frameIn('ble-link-bob', text);
    if (packet) toAlice.push(packet);
    return true;
  });
  aliceNearby.start((link, text) => {
    if (link !== 'ble-link-bob') return false;
    const packet = nearby.frameIn('ble-link-alice', text);
    if (packet) void openNearby('ble-link-alice', packet);
    return true;
  });
  nearby.linkUp('ble-link-alice');
  aliceNearby.linkUp('ble-link-bob');
  const none = { relay: '', relayKey: '' };
  const { identity: bobId } = await alice.addContact({ senderHex: '', key: toBase64Url(bob.e2e.bundle) }, '', none);
  const write = async (text: string) => {
    const sealed = await alice.seal(bobId, text, '', { at: none });
    await aliceNearby.deliver(bobId, sealed.first ? [sealed.first, sealed.packet] : [sealed.packet], null);
    return sealed.tag;
  };

  let told = 0;
  const opened: string[] = [];
  const stopListening = onReceived(() => told++);
  const stopOpened = onMessage((received) => opened.push(received.text));
  try {
    await write('hi Bob');
    await until(() => bob.history.messages().length === 1);
    assert.equal(bob.history.messages()[0].text, 'hi Bob');
    await until(() => told > 0);
    // A message request: nothing back.
    const aliceId = bob.e2e.contacts()[0].identity;
    assert.equal(bob.e2e.contacts()[0].request, true);
    await sleep(100);
    assert.equal(toAlice.length, 0);

    // Accepted: the next one is told as come, straight to Alice's phone, on the link it came on.
    await bob.e2e.acceptRequest(aliceId);
    const tag = await write('still near?');
    await until(() => toAlice.length > 0);
    const receipt = (await alice.receive(toAlice[0])) as Extract<Received, { kind: 'message' }>;
    assert.deepEqual(receipt.got, [tag]);
    assert.equal(nearby.isNear(aliceId), true);

    // While the chat screen takes them, it opens them itself.
    const taken: Uint8Array[] = [];
    const release = takeNearby(async (_link, packet) => {
      taken.push(packet);
    });
    await write('to the chat');
    await until(() => taken.length === 1);
    assert.equal(bob.history.messages().length, 2);
    release();
    await write('home again');
    await until(() => bob.history.messages().length === 3);
    assert.deepEqual(opened.filter(Boolean), ['hi Bob', 'still near?', 'home again']);
  } finally {
    stopBob();
    stopListening();
    stopOpened();
    forgetSpaceChats();
    setCurrentSpace(null);
  }
});

// Bob with his space open behind a way to his server that can go wrong, Alice, and `more` others.
async function badWay(more: number) {
  files.clear();
  blobs.clear();
  const real = await startRelay();
  // `freeze`: the connections open now go dead with no error, as those of a phone that was away; new ones work.
  // `freezeWaits`: the same, only for those that wait on the contacts' own queues (/read).
  // Bob's way to his server: once `silent`, all but the contacts' own queues (/read) is taken and
  // never answered, as on a connection that died with no error; `slow`: each answer comes late.
  // `asking`: how many requests other than those wait for their answer now.
  const way = { silent: false, slow: 0, hung: 0, asking: 0, freeze: () => {}, freezeWaits: () => {} };
  const sockets = new Set<Socket>();
  const waits = new Set<Socket>();
  let frozen = new WeakSet<Socket>();
  way.freeze = () => {
    frozen = new WeakSet(sockets);
  };
  way.freezeWaits = () => {
    frozen = new WeakSet(waits);
  };
  const { hostname, port } = new URL(real);
  const proxy = createServer((from) => {
    sockets.add(from);
    from.on('error', () => undefined);
    from.once('data', (head) => {
      const read = /^GET \/read/.test(head.toString('latin1'));
      if (way.silent && !read) return void way.hung++;
      if (read) waits.add(from);
      const to = connect(Number(port), hostname, () => to.write(head));
      sockets.add(to);
      to.on('error', () => from.destroy());
      to.on('close', () => from.destroy());
      from.on('close', () => to.destroy());
      if (!read) {
        way.asking++;
        from.on('close', () => way.asking--);
      }
      from.on('data', (bytes) => void (frozen.has(from) || to.write(bytes)));
      to.on('data', (bytes) => {
        if (frozen.has(from)) return;
        if (read || way.slow === 0) from.write(bytes);
        else setTimeout(() => from.destroyed || frozen.has(from) || from.write(bytes), way.slow);
      });
    });
  });
  await new Promise<void>((done) => proxy.listen(0, '127.0.0.1', done));
  const address = proxy.address();
  const url = `ws://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
  const relay = { url: real };
  const where = { relay: url, relayKey: '' };
  const queue = async () => {
    const ids = await createQueue(relay);
    return { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) };
  };

  setCurrentSpace(0, randomBytes(32));
  spaceShown(0);
  const bobQueue = await queue();
  await updateCurrentSpaceData({ url, ownQueue: bobQueue });
  const bob = await spaceChats();
  const person = async (space: number) => {
    const e2e = await E2E.open('space', space, randomBytes(32));
    const own = await queue();
    const { identity } = await e2e.addContact({ senderHex: bobQueue.senderHex, key: toBase64Url(bob.e2e.bundle), relayUrl: url }, own.senderHex, where);
    const [first] = e2e.pending();
    await sendMessage(relay, fromHex(first.sender), first.first);
    await e2e.firstSent(identity);
    // `to`: the queue it goes to, where Bob is said to read when not given.
    const say = async (text: string, extra: Parameters<E2E['seal']>[3], to?: string) => {
      const sealed = await e2e.seal(identity, text, own.senderHex, { ...extra, at: where });
      await sendMessage(relay, fromHex(to ?? sealed.sender), sealed.packet);
      return sealed.sender;
    };
    const read = async () => {
      for (let bytes = await receiveMessage(relay, fromHex(own.recipientHex)); bytes; bytes = await receiveMessage(relay, fromHex(own.recipientHex))) await e2e.receive(bytes);
    };
    return { say, read };
  };
  const alice = await person(1);
  const others: (typeof alice)[] = [];
  for (let i = 0; i < more; i++) others.push(await person(2 + i));
  // Bob keeps them all, and gives Alice a queue of her own: his look must be going.
  const settle = async () => {
    for (const p of [alice, ...others]) await p.say('hello', {});
    await until(() => bob.e2e.contacts().length === more + 1 && bob.history.messages().length === more + 1, 20_000);
    for (const contact of bob.e2e.contacts()) await bob.e2e.acceptRequest(contact.identity);
    let to = bobQueue.senderHex;
    for (let i = 0; i < 100 && to === bobQueue.senderHex; i++) {
      await sleep(100);
      await alice.read();
      to = await alice.say('', {});
    }
    assert.notEqual(to, bobQueue.senderHex);
  };
  const end = async () => {
    for (const socket of sockets) socket.destroy();
    spaceShown(null);
    (await holdReceiver())();
    forgetSpaceMover();
    forgetSpaceChats();
    setCurrentSpace(null);
    proxy.close();
  };
  return { way, sockets, bob, bobQueue, alice, others, settle, end };
}

test("a call's offer is taken at once while the look hangs on a server gone silent, or has many contacts to tell one by one", { skip: !coreReady || !relayReady, timeout: 60_000 }, async () => {
  const { way, sockets, bob, bobQueue, alice, others, settle, end } = await badWay(12);
  const calls: string[] = [];
  const stopOpened = onMessage((received) => void (received.call && calls.push(received.call.id)));
  const ring = async (queue?: string) => {
    const id = toHex(randomBytes(8));
    const sent = Date.now();
    const to = await alice.say('', { call: { id, kind: 'offer', video: false, sdp: 'v=0', at: sent } }, queue);
    await until(() => calls.includes(id), 30_000);
    return { took: Date.now() - sent, to };
  };
  const stop = startReceiver(30);
  try {
    await settle();
    assert.ok((await ring()).took < 5000);

    // The way died: the look under way hangs, and what came to Alice's queue is read all the same.
    way.silent = true;
    await until(() => way.hung > 0);
    const during = await ring();
    assert.notEqual(during.to, bobQueue.senderHex);
    assert.ok(during.took < 3000, `${during.took} ms with the server silent`);
    way.silent = false;
    for (const socket of sockets) socket.destroy();

    // Twelve to be told that theirs came, each telling slow: the own queue is read in between.
    await until(async () => (await ring()).took < 5000, 20_000);
    way.slow = 400;
    for (const p of others) await p.say('more', {});
    await until(() => bob.history.messages().length >= 25, 25_000);
    const busy = await ring();
    assert.ok(busy.took < 3000, `${busy.took} ms while telling twelve`);
    // And one to the own queue, as from someone who has none of their own there yet.
    for (const p of others) await p.say('once more', {});
    await until(() => bob.history.messages().length >= 37, 25_000);
    const own = await ring(bobQueue.senderHex);
    assert.ok(own.took < 6000, `${own.took} ms to the own queue while telling twelve`);
    // Each rang once.
    assert.equal(new Set(calls).size, calls.length);
  } finally {
    way.slow = 0;
    way.silent = false;
    stop();
    stopOpened();
    await end();
  }
});

test('in a call, what the other phone answers is taken at once, though the wait on their queue died with no error', { skip: !coreReady || !relayReady, timeout: 60_000 }, async () => {
  const { way, alice, settle, end } = await badWay(0);
  const came: string[] = [];
  const stopOpened = onMessage((received) => void (received.call && came.push(received.call.id)));
  // As in a call: a look every 0.7 s, and each answer of the server takes a while, as on a phone.
  setReceiverPace(() => 700);
  const stop = startReceiver();
  try {
    await settle();
    way.slow = 200;
    await sleep(1500);
    way.freezeWaits();
    const id = toHex(randomBytes(8));
    const sent = Date.now();
    await alice.say('', { call: { id, kind: 'ringing' } });
    await until(() => came.includes(id), 40_000);
    assert.ok(Date.now() - sent < 4000, `${Date.now() - sent} ms to hear it rings`);
  } finally {
    way.slow = 0;
    setReceiverPace(() => 3000);
    stop();
    stopOpened();
    await end();
  }
});

test('every connection dies with no error while it rings, the look’s own request with them: the answer is heard within seconds, twice over', { skip: !coreReady || !relayReady, timeout: 90_000 }, async () => {
  const { way, alice, settle, end } = await badWay(0);
  const came: string[] = [];
  const stopOpened = onMessage((received) => void (received.text && came.push(received.text)));
  setReceiverPace(() => 700);
  const stop = startReceiver();
  const place: CallPlace = { send: async () => undefined, callRelay: async () => null, line: () => undefined, name: () => 'Alice' };
  try {
    await settle();
    way.slow = 200;
    const call = startCall(place, 'contact:a', false, null, fakeRtc().rtc);
    try {
      // The call's own start has asked anew; only what is done while it rings can hear of this.
      await sleep(1500);
      for (const text of ['first', 'second']) {
        // Exactly while the look waits for a reply of its own, which now never comes.
        await until(() => way.asking > 0, 5000);
        way.freeze();
        const sent = Date.now();
        await alice.say(text, {});
        await until(() => came.includes(text), 60_000);
        const took = Date.now() - sent;
        // A look at the queues every 3 s, and 5 s more for a read that hung.
        assert.ok(took < 10_000, `${took} ms to hear the ${text}`);
      }
    } finally {
      call.hangUp();
      closeCall(call);
    }
  } finally {
    way.slow = 0;
    setReceiverPace(() => 3000);
    stop();
    stopOpened();
    await end();
  }
});

test('shown again, or with a call that starts, the contacts’ queues are waited on anew, as the wait from before may be dead', { skip: !coreReady || !relayReady, timeout: 60_000 }, async () => {
  const { way, alice, settle, end } = await badWay(0);
  const came: string[] = [];
  const stopOpened = onMessage((received) => void (received.text && came.push(received.text)));
  const heard = async (text: string) => {
    const sent = Date.now();
    await alice.say(text, {});
    await until(() => came.includes(text), 40_000);
    return Date.now() - sent;
  };
  const stop = startReceiver();
  try {
    setReceiverPace(() => 30);
    await settle();
    // From here a look only every 20 s: what comes sooner, the watch heard.
    setReceiverPace(() => 20_000);
    await sleep(500);
    assert.ok((await heard('alive')) < 2000);
    setAppShown(false);
    await sleep(300);
    way.freeze();
    setAppShown(true);
    const shown = await heard('shown again');
    assert.ok(shown < 2000, `${shown} ms once shown again`);
    // Dead once more, and a call starts from here.
    await sleep(300);
    way.freeze();
    const place: CallPlace = { send: async () => undefined, callRelay: async () => null, line: () => undefined, name: () => 'Alice' };
    const call = startCall(place, 'contact:a', false, null, fakeRtc().rtc);
    try {
      const inCall = await heard('in the call');
      assert.ok(inCall < 2000, `${inCall} ms once the call started`);
    } finally {
      call.hangUp();
      closeCall(call);
    }
  } finally {
    setAppShown(true);
    setReceiverPace(() => 3000);
    stop();
    stopOpened();
    await end();
  }
});
