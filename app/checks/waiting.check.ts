// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Messages that wait (lib/waiting.ts), with the real core and phones joined by a radio in memory,
// and a real relay for a photo: kept in the history marked waiting, tried only when there is a
// way for them, each contact's in order, sent with the tag they were kept with, and marked as
// gone. Skipped, with a note, when the core or the relay is not built.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { connect, createServer, type AddressInfo, type Socket } from 'node:net';
import { test } from 'node:test';

import { bytesSource, keepFile, offerRef, readFile, sendFile, takeFile } from '../lib/attachments';
import { setCore, type Core } from '../lib/core';
import { randomBytes } from '../lib/crypto';
import { setDebugLog } from '../lib/debug-log';
import { E2E, toBase64Url, type Received } from '../lib/e2e';
import { nearby, Nearby } from '../lib/nearby';
import { createQueue, fromHex, receiveMessage, RelayError, RelayUnreachableError, setAnswerScale, toHex } from '../lib/relay';
import { forgetSpaceChats, spaceChats } from '../lib/space-chats';
import { cameAt, canPick, firstLater, LATEST, laterTheirs, quickTimes, sendsAt, SENT_WITHIN, showsAt, stepLater } from '../lib/later';
import { canWait, goAfter, handOverHidden, keepUnsent, nextDue, sendWaiting, takeBack, type SendPlace } from '../lib/waiting';
import { forgetWhy, kindOf, tryFailed, whyLine, whyWaits, type Why } from '../lib/waiting-why';
import { isTag, WAITING } from '../lock/history';
import { setCurrentSpace } from '../lock/keys';
import { markRestore } from '../lock/restored';
import { blobs, files } from './files-memory';
import { store } from './secure-memory';
import { ready as relayReady, relayNote, startRelay } from './real-relay';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const coreReady = existsSync(built);
if (coreReady) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(
    Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core,
  );
} else {
  console.log('Skipping the waiting checks: build the core first with node checks/build-core.mjs');
}
relayNote('the check of a photo that waits');

const none = { relay: '', relayKey: '' };
const nowhere: SendPlace = { sends: null, own: null, senderHex: '', here: none, ownKey: '', relayUp: false };

// Bob's space open, and Alice's phone, which has Bob's link and wrote once; the link between them
// up or not (`link`), and a LoRa radio on Bob's phone whose mesh reaches Alice's (`radio`). What
// Bob's phone sends Alice's on either lands in `toAlice`.
async function twoPhones() {
  files.clear();
  blobs.clear();
  setCurrentSpace(0, randomBytes(32));
  const bob = await spaceChats();
  const aliceKey = randomBytes(32);
  const alice = await E2E.open('space', 1, aliceKey);
  const aliceNearby = new Nearby();
  const toAlice: Uint8Array[] = [];
  let up = false;
  let mesh = false;
  const stop = nearby.start((link, text) => {
    const lora = link.startsWith('lora-');
    if (lora ? !mesh : !up || link !== 'ble-link-alice') return false;
    const packet = aliceNearby.frameIn(lora ? 'lora-00000002' : 'ble-link-bob', text);
    if (packet) toAlice.push(packet);
    return true;
  });
  const { identity: bobId } = await alice.addContact({ senderHex: '', key: toBase64Url(bob.e2e.bundle) }, '', none);
  const hi = await alice.seal(bobId, 'hi', '', { at: none });
  const said = (await bob.e2e.receive(hi.first!)) as Extract<Received, { kind: 'message' }>;
  await bob.e2e.receive(hi.packet);
  await bob.e2e.acceptRequest(said.identity);
  const aliceId = said.identity;
  const peer = `contact:${aliceId}`;
  // Down, Bob's phone still takes the link for up until a send on it fails.
  const link = (on: boolean) => {
    up = on;
    if (!on) return;
    nearby.linkUp('ble-link-alice');
    nearby.heardOn(aliceId, 'ble-link-alice');
  };
  const radio = () => {
    mesh = true;
    nearby.linkUp('lora-00000001');
  };
  const done = () => {
    stop();
    forgetSpaceChats();
    setCurrentSpace(null);
  };
  return { bob, alice, aliceKey, peer, toAlice, link, radio, done };
}

test('what waits goes only once there is a way, in order, with its tag', { skip: !coreReady }, async () => {
  const { bob, alice, peer, toAlice, link, done } = await twoPhones();
  try {
    await bob.history.add({ peer, text: 'first', mine: true, at: 1, tag: 'aaaaaaaaaaaa', mark: WAITING });
    await bob.history.add({ peer, text: 'second', mine: true, at: 2, tag: 'bbbbbbbbbbbb', mark: WAITING });
    assert.deepEqual(bob.history.waiting().map((m) => m.text), ['first', 'second']);

    // No relay, their phone not near: nothing is even sealed.
    assert.deepEqual(await sendWaiting(bob, nowhere), []);
    assert.equal(toAlice.length, 0);

    // Near: both go, in order, with the tags they were kept with, and are marked gone.
    link(true);
    const went = await sendWaiting(bob, nowhere);
    assert.deepEqual(went.map((w) => w.tag), ['aaaaaaaaaaaa', 'bbbbbbbbbbbb']);
    assert.deepEqual(bob.history.waiting(), []);
    assert.deepEqual(bob.history.messages().filter((m) => m.mine).map((m) => m.mark), [0, 0]);
    const came = [];
    for (const packet of toAlice) came.push((await alice.receive(packet)) as Extract<Received, { kind: 'message' }>);
    assert.deepEqual(came.map((m) => [m.text, m.tag]), [['first', 'aaaaaaaaaaaa'], ['second', 'bbbbbbbbbbbb']]);
  } finally {
    done();
  }
});

test('once a new conversation started as one phone went on where the other could not follow, ours with one mark go again in it, with their tags', { skip: !coreReady }, async () => {
  const { bob, alice, aliceKey, peer, toAlice, link, done } = await twoPhones();
  try {
    const bobId = alice.contacts()[0].identity;
    const aliceId = peer.slice('contact:'.length);
    // Alice's first packet reached Bob, who gave her his newer prekeys, which she keeps to start anew with.
    await alice.firstSent(bobId);
    const keys = await bob.e2e.seal(aliceId, '', '', { at: none, keys: true });
    await alice.receive(keys.packet);
    await bob.e2e.keysGiven(aliceId);
    assert.deepEqual(bob.e2e.sendAgainDue(), []);
    const now = Date.now();
    await bob.history.add({ peer, text: 'came', mine: true, at: now - 120_000, tag: 'eeeeeeeeeeee', mark: 1 });
    await bob.history.add({ peer, text: 'never opened', mine: true, at: now - 60_000, tag: 'ffffffffffff', mark: 0 });
    await bob.history.add({ peer, text: 'long ago', mine: true, at: now - 15 * 24 * 3600_000, tag: 'gggggggggggg', mark: 0 });
    await bob.history.add({ peer, text: 'theirs', mine: false, at: now - 30_000, tag: 'hhhhhhhhhhhh', mark: 0 });

    // Alice's phone is put back from a backup: it starts a new conversation with Bob, which says
    // that what he sent may never have opened there.
    await markRestore();
    const restored = await E2E.open('space', 1, aliceKey);
    const back = await restored.seal(bobId, 'back', '', { at: none });
    assert.ok(back.first, 'the new conversation goes first, with Bob\'s newer prekeys');
    await bob.e2e.receive(back.first!);
    await bob.e2e.receive(back.packet);
    assert.deepEqual(bob.e2e.sendAgainDue().map((d) => d.identity), [aliceId]);

    // With the next look, his with one mark from the last two weeks go again, in it, with their tags.
    link(true);
    const went = await sendWaiting(bob, nowhere);
    assert.deepEqual(went.map((w) => w.tag), ['ffffffffffff']);
    assert.deepEqual(bob.e2e.sendAgainDue(), []);
    const marks = Object.fromEntries(bob.history.messages().map((m) => [m.text, m.mark]));
    assert.deepEqual(marks, { came: 1, 'never opened': 0, 'long ago': 0, theirs: 0 });
    const opened = (await restored.receive(toAlice[toAlice.length - 1])) as Extract<Received, { kind: 'message' }>;
    assert.deepEqual([opened.kind, opened.text, opened.tag], ['message', 'never opened', 'ffffffffffff']);
  } finally {
    store.delete('erevos.restored');
    done();
  }
});

test('one that fails waits longer before the next try, and holds the ones after it', { skip: !coreReady }, async () => {
  const { bob, alice, peer, toAlice, link, done } = await twoPhones();
  try {
    await bob.history.add({ peer, text: 'one', mine: true, at: 1, tag: 'cccccccccccc', mark: WAITING });
    await bob.history.add({ peer, text: 'two', mine: true, at: 2, tag: 'dddddddddddd', mark: WAITING });
    // Heard nearby, but the link drops as it goes.
    link(true);
    link(false);
    const start = Date.now();
    assert.deepEqual(await sendWaiting(bob, nowhere, start), []);
    assert.equal(bob.history.waiting().length, 2);
    // Back up at once: not tried again until its wait is over.
    link(true);
    assert.deepEqual(await sendWaiting(bob, nowhere, start + 1000), []);
    assert.equal(toAlice.length, 0);
    const went = await sendWaiting(bob, nowhere, start + 31_000);
    assert.deepEqual(went.map((w) => w.tag), ['cccccccccccc', 'dddddddddddd']);
    const opened = (await alice.receive(toAlice[toAlice.length - 2])) as Extract<Received, { kind: 'message' }>;
    assert.equal(opened.text, 'one');
  } finally {
    done();
  }
});

test('what one that failed said of theirs is said again by the next that goes, and one that waited says when it was written (#257)', { skip: !coreReady }, async () => {
  const { bob, alice, peer, toAlice, link, done } = await twoPhones();
  try {
    const aliceId = peer.slice('contact:'.length);
    // Alice's "hi" read on Bob's phone: held to go with what Bob writes next.
    const hi = 'eeeeeeeeeeee';
    await bob.e2e.hold(aliceId, 'read', [hi]);
    const written = Date.now() - 8 * 60 * 60_000;
    await bob.history.add({ peer, text: 'good night', mine: true, at: written, tag: 'ffffffffffff', mark: WAITING });
    // Heard nearby, but the link drops as it goes: sealed, saying it read hers, and not gone.
    link(true);
    link(false);
    const start = Date.now();
    assert.deepEqual(await sendWaiting(bob, nowhere, start), []);
    assert.equal(toAlice.length, 0);
    // What it said is held again, not lost with it.
    assert.deepEqual(bob.e2e.heldRead(aliceId), [hi]);
    // Sealed anew as it goes later: it still says it, and when it was written, not when it went.
    link(true);
    const went = await sendWaiting(bob, nowhere, start + 31_000);
    assert.deepEqual(went.map((w) => w.tag), ['ffffffffffff']);
    assert.deepEqual(bob.e2e.heldRead(aliceId), []);
    const came = (await alice.receive(toAlice[toAlice.length - 1])) as Extract<Received, { kind: 'message' }>;
    assert.equal(came.text, 'good night');
    assert.deepEqual(came.read, [hi]);
    assert.equal(came.sent, written);
    assert.equal(cameAt(came.due, came.sent), written);
  } finally {
    done();
  }
});

test('one sent for later goes only once its time came, and holds back none of the others meanwhile', { skip: !coreReady }, async () => {
  const { bob, alice, peer, toAlice, link, done } = await twoPhones();
  try {
    const now = Date.now();
    const later = now + 3600_000;
    await bob.history.add({ peer, text: 'later', mine: true, at: later, tag: 'eeeeeeeeeeee', mark: WAITING });
    await bob.history.add({ peer, text: 'now', mine: true, at: now - 1000, tag: 'ffffffffffff', mark: WAITING });
    assert.equal(nextDue(bob.history, now), later);
    // Near before its time: the other one goes, it stays, and is not tried.
    link(true);
    assert.deepEqual((await sendWaiting(bob, nowhere, now)).map((w) => w.tag), ['ffffffffffff']);
    assert.deepEqual(await sendWaiting(bob, nowhere, later - 1), []);
    assert.deepEqual(bob.history.waiting().map((m) => m.text), ['later']);
    assert.equal(toAlice.length, 1);
    // Its time came: it goes, with its tag, and nothing waits for its time any more.
    assert.deepEqual((await sendWaiting(bob, nowhere, later)).map((w) => w.tag), ['eeeeeeeeeeee']);
    assert.equal(nextDue(bob.history, later), 0);
    const came = [];
    for (const packet of toAlice) came.push(((await alice.receive(packet)) as Extract<Received, { kind: 'message' }>).text);
    assert.deepEqual(came, ['now', 'later']);
  } finally {
    done();
  }
});

test('one waiting to go without sound still goes without sound', { skip: !coreReady }, async () => {
  const { bob, alice, peer, toAlice, link, done } = await twoPhones();
  try {
    await bob.history.add({ peer, text: 'shh', mine: true, at: Date.now(), tag: 'aaaaaaaaaaaa', mark: WAITING, quiet: true });
    link(true);
    assert.deepEqual((await sendWaiting(bob, nowhere)).map((w) => w.tag), ['aaaaaaaaaaaa']);
    const came = (await alice.receive(toAlice[0])) as Extract<Received, { kind: 'message' }>;
    assert.deepEqual([came.text, came.quiet], ['shh', true]);
  } finally {
    done();
  }
});

test('what a chat screen had not sent yet as it closed waits, a voice message too, and goes once there is a way', { skip: !coreReady }, async () => {
  const { bob, alice, peer, toAlice, link, done } = await twoPhones();
  try {
    const sound = randomBytes(3000);
    const kept = await keepUnsent(bob.history, [
      { peer, at: 1, lasts: 0, parts: {}, text: 'sent offline, then the chat closed', quiet: true },
      { peer, at: 2, lasts: 0, parts: {}, audio: sound, ms: 1500 },
    ]);
    assert.equal(kept, 2);
    const waiting = bob.history.waiting();
    assert.deepEqual(waiting.map((m) => [m.text, !!m.voice, !!m.quiet]), [['sent offline, then the chat closed', false, true], ['', true, false]]);
    // Each with a tag of its own, as one that waits from the screen has.
    assert.ok(waiting.every((m) => isTag(m.tag)));
    assert.notEqual(waiting[0].tag, waiting[1].tag);

    // Nothing can take them yet: they stay, and nothing is sealed.
    assert.deepEqual(await sendWaiting(bob, nowhere), []);
    assert.equal(toAlice.length, 0);
    assert.equal(bob.history.waiting().length, 2);

    // Their phone near: both go, in order, with their tags, and are marked gone.
    link(true);
    const went = await sendWaiting(bob, nowhere);
    assert.deepEqual(went.map((w) => w.tag), waiting.map((m) => m.tag));
    assert.deepEqual(bob.history.waiting(), []);
    const came = [];
    for (const packet of toAlice) came.push((await alice.receive(packet)) as Extract<Received, { kind: 'message' }>);
    assert.deepEqual([came[0].text, came[0].tag, came[0].quiet], ['sent offline, then the chat closed', waiting[0].tag, true]);
    assert.ok(came.slice(1).every((m) => m.tag === waiting[1].tag && !!m.voice));
  } finally {
    done();
  }
});

test('in hidden chats, what waits goes through their relay only, never to the phone nearby or over LoRa', { skip: !coreReady || !relayReady }, async () => {
  const { bob, alice, peer, toAlice, link, radio, done } = await twoPhones();
  try {
    const url = await startRelay();
    const relay = { url };
    const bobIds = await createQueue(relay);
    const aliceIds = await createQueue(relay);
    const bobId = alice.contacts()[0].identity;
    await bob.e2e.receive((await alice.seal(bobId, 'my queue', toHex(aliceIds.senderId), { at: { relay: url, relayKey: '' } })).packet);
    const hidden: SendPlace = { sends: relay, own: relay, senderHex: toHex(bobIds.senderId), here: { relay: url, relayKey: '' }, ownKey: '', relayUp: false, hidden: true };
    await bob.history.add({ peer, text: 'hidden words', mine: true, at: 1, tag: 'dddddddddddd', mark: WAITING });
    // Their phone near, a radio linked, the relay out of reach: it waits.
    link(true);
    radio();
    assert.deepEqual(await sendWaiting(bob, hidden), []);
    assert.equal(toAlice.length, 0);
    // The relay answers: it goes there, and only there.
    const went = await sendWaiting(bob, { ...hidden, relayUp: true });
    assert.deepEqual(went.map((w) => w.tag), ['dddddddddddd']);
    assert.equal(toAlice.length, 0);
    const packet = await receiveMessage(relay, aliceIds.recipientId);
    assert.ok(packet);
    const came = (await alice.receive(packet)) as Extract<Received, { kind: 'message' }>;
    assert.deepEqual([came.text, came.tag], ['hidden words', 'dddddddddddd']);
  } finally {
    done();
  }
});

test('one sent for later goes to the relay at once, which sends it at its time, and can be taken back before', { skip: !coreReady || !relayReady }, async () => {
  const { bob, alice, peer, done } = await twoPhones();
  try {
    const url = await startRelay();
    const relay = { url };
    const bobIds = await createQueue(relay);
    const aliceIds = await createQueue(relay);
    const bobQueue = { recipientHex: toHex(bobIds.recipientId), senderHex: toHex(bobIds.senderId) };
    // Alice says where her queue is.
    const bobId = alice.contacts()[0].identity;
    await bob.e2e.receive((await alice.seal(bobId, 'my queue', toHex(aliceIds.senderId), { at: { relay: url, relayKey: '' } })).packet);
    const place: SendPlace = { sends: relay, own: relay, senderHex: bobQueue.senderHex, here: { relay: url, relayKey: '' }, ownKey: '', relayUp: true };
    const at = Date.now() + 2000;
    await bob.history.add({ peer, text: 'later', mine: true, at, tag: 'bbbbbbbbbbbb', mark: WAITING });
    await bob.history.add({ peer, text: 'never', mine: true, at: Date.now() + 600_000, tag: 'cccccccccccc', mark: WAITING });
    // The relay answers: both go to it at once, long before their time, and wait there.
    const went = await sendWaiting(bob, place);
    assert.deepEqual(went.map((w) => w.tag), ['bbbbbbbbbbbb', 'cccccccccccc']);
    assert.ok(went.every((w) => w.held && /^[0-9a-f]{32}$/.test(w.held.id) && w.held.relay === url));
    assert.deepEqual(bob.history.waiting(), []);
    assert.deepEqual(bob.history.messages().map((m) => m.held?.id), went.map((w) => w.held!.id));
    assert.equal(await receiveMessage(relay, aliceIds.recipientId), null);
    // Taken back before its time: it never goes, and there is nothing to take back again.
    const never = went[1].held!;
    assert.equal(await takeBack(relay, never), true);
    assert.equal(await takeBack(relay, never), false);
    // Its time came, with Bob's phone gone: the relay sends it, and it says when it should show.
    await new Promise((r) => setTimeout(r, 3500));
    const packet = await receiveMessage(relay, aliceIds.recipientId);
    assert.ok(packet);
    const came = (await alice.receive(packet)) as Extract<Received, { kind: 'message' }>;
    assert.deepEqual([came.text, came.tag, came.due], ['later', 'bbbbbbbbbbbb', at]);
    assert.equal(await receiveMessage(relay, aliceIds.recipientId), null);
  } finally {
    done();
  }
});

test('one that comes well before its time shows then; one sent for later goes at most a year ahead', () => {
  const now = Date.now();
  assert.equal(showsAt(0, now), now);
  assert.equal(showsAt(now + 30_000, now), now);
  assert.equal(showsAt(now + 3600_000, now), now + 3600_000);
  // A time too far ahead to be one sent for later is not believed.
  assert.equal(showsAt(now + 3 * LATEST, now), now);
  assert.equal(canPick(now - 1, now), false);
  assert.equal(canPick(now + LATEST, now), true);
  assert.equal(canPick(now + LATEST + 60_000, now), false);
});

test('one that waited on a relay shows when it was sent, unless that time cannot be', () => {
  const now = Date.now();
  // From an Erevos before: when it came.
  assert.equal(cameAt(0, 0, now), now);
  // Two hours on the relay while the device or the hidden chats were closed.
  assert.equal(cameAt(0, now - 2 * 3600_000, now), now - 2 * 3600_000);
  // A sender's clock ahead of this one, or a time older than any relay holds: when it came.
  assert.equal(cameAt(0, now + 60_000, now), now);
  assert.equal(cameAt(0, now - SENT_WITHIN - 1, now), now);
  // One sent for later that came early still shows at its time.
  assert.equal(cameAt(now + 3600_000, now - 1000, now), now + 3600_000);
});

test('a contact\'s messages that wait for their time are the ones whose notice waits too', () => {
  const now = Date.now();
  const m = (peer: string, mine: boolean, at: number, until = 0) => ({ peer, mine, at, until, text: `${peer} ${at}` });
  const ahead = m('contact:aa', false, now + 3600_000);
  const list = [
    ahead,
    m('contact:aa', true, now + 3600_000),
    m('contact:aa', false, now - 1000),
    m('contact:bb', false, now + 7200_000, now - 1),
    m('group:cc', false, now + 3600_000),
  ];
  assert.deepEqual(laterTheirs(list, now), [ahead]);
});

test('the times to send later: ahead, to the minute, the hour and minutes going round on the same day', () => {
  const at = (h: number, m: number, day = 20) => new Date(2026, 9, day, h, m).getTime();
  // At 19:10: in an hour, tonight at 20:00, tomorrow at 09:00; at 21:00 tonight is gone.
  assert.deepEqual(quickTimes(at(19, 10)).map((q) => q.at), [at(20, 10), at(20, 0), at(9, 0, 21)]);
  assert.deepEqual(quickTimes(at(21, 0)).map((q) => q.label), ['In 1 hour', 'Tomorrow 09:00']);
  assert.equal(firstLater(at(9, 2)), at(10, 5));
  assert.equal(stepLater(at(23, 30), 'hour', 1), at(0, 30));
  assert.equal(stepLater(at(0, 30), 'hour', -1), at(23, 30));
  assert.equal(stepLater(at(9, 55), 'minute', 1), at(9, 0));
  assert.equal(stepLater(at(9, 0), 'minute', -1), at(9, 55));
  assert.equal(stepLater(at(9, 12), 'minute', 1), at(9, 15));
  assert.equal(stepLater(at(9, 30, 31), 'day', 1), new Date(2026, 10, 1, 9, 30).getTime());
});

test('a voice message or photo does not wait for LoRa, and a photo goes once the relay answers', { skip: !coreReady || !relayReady }, async () => {
  const { bob, alice, peer, toAlice, link, done } = await twoPhones();
  try {
    const url = await startRelay();
    const relay = { url };
    const ids = await createQueue(relay);
    const bobQueue = { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) };
    const photo = randomBytes(5000);
    const ref = await keepFile(bytesSource(photo), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' });
    await bob.history.add({ peer, text: '', mine: true, at: 1, tag: 'eeeeeeeeeeee', mark: WAITING, file: ref });
    // A LoRa radio only: a photo is not tried.
    nearby.linkUp('lora-00000001');
    assert.deepEqual(await sendWaiting(bob, nowhere), []);
    // Near, but photos need the relay: not tried either.
    link(true);
    assert.deepEqual(await sendWaiting(bob, nowhere), []);
    assert.equal(toAlice.length, 0);
    // The relay answers: it goes to the relay, and its offer to their phone nearby.
    const place: SendPlace = { sends: relay, own: relay, senderHex: bobQueue.senderHex, here: { relay: url, relayKey: '' }, ownKey: '', relayUp: true };
    const went = await sendWaiting(bob, place);
    assert.deepEqual(went.map((w) => w.tag), ['eeeeeeeeeeee']);
    const offer = (await alice.receive(toAlice[toAlice.length - 1])) as Extract<Received, { kind: 'message' }>;
    assert.equal(offer.tag, 'eeeeeeeeeeee');
    const taken = await takeFile(relay, offerRef(offer.file!));
    assert.deepEqual(await readFile(taken), photo);
  } finally {
    done();
  }
});

test('over LoRa, a text too much for it with its link’s preview goes without the preview', { skip: !coreReady }, async () => {
  const { bob, alice, peer, toAlice, radio, done } = await twoPhones();
  try {
    const text = 'look https://example.org/';
    const preview = { url: 'https://example.org/', title: 'Example', text: 'An example page.', image: `/9j/${Array.from({ length: 6000 }, (_, i) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'[(i * 7919 + ((i * i) % 89)) % 64]).join('')}` };
    // A photo's bytes, which packing cannot make shorter.
    await bob.history.add({ peer, text, mine: true, at: 1, tag: 'ffffffffffff', mark: WAITING, preview });
    radio();
    const went = await sendWaiting(bob, nowhere);
    assert.deepEqual(went, [{ peer, tag: 'ffffffffffff', lasts: 0, bare: true }]);
    const came = (await alice.receive(toAlice[toAlice.length - 1])) as Extract<Received, { kind: 'message' }>;
    assert.deepEqual([came.tag, came.text, came.more.preview], ['ffffffffffff', text, undefined]);
    const kept = bob.history.messages().find((m) => m.tag === 'ffffffffffff');
    assert.deepEqual([kept?.mark, kept?.preview], [0, undefined]);
  } finally {
    done();
  }
});

// A way to the relay at `url` that can break: `after` so many bytes go up on a connection, it says
// nothing more, or ends. Whole again with `after` null.
async function breakable(url: string) {
  const way = { url: '', after: null as number | null, how: 'silent' as 'silent' | 'ends', opened: 0, close: () => undefined as void, stuck: () => undefined as void };
  const sockets = new Set<Socket>();
  let round = 0;
  const server = createServer((phone) => {
    way.opened += 1;
    const mine = round;
    const relay = connect(Number(new URL(url).port), '127.0.0.1');
    let up = 0;
    for (const [from, to] of [[phone, relay], [relay, phone]]) {
      sockets.add(from);
      from.on('error', () => undefined);
      from.on('close', () => to.destroy());
      from.on('data', (bytes) => {
        if (from === phone) up += bytes.length;
        // From before `stuck`: silent for good.
        if (mine !== round) return;
        if (way.after === null || up <= way.after) to.write(bytes);
        else if (way.how === 'ends') phone.destroy();
      });
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  way.url = `ws://127.0.0.1:${(server.address() as AddressInfo).port}`;
  way.stuck = () => {
    round += 1;
  };
  way.close = () => {
    sockets.forEach((socket) => socket.destroy());
    server.close();
  };
  return way;
}

test('a photo that waits says why its last try failed: the server silent, the connection cut on the way, and nothing once it went, once (#261)', { skip: !coreReady || !relayReady }, async () => {
  const { bob, alice, peer, toAlice, link, done } = await twoPhones();
  const relay = await startRelay();
  const way = await breakable(relay);
  try {
    const ids = await createQueue({ url: relay });
    const place: SendPlace = { sends: { url: way.url }, own: { url: way.url }, senderHex: toHex(ids.senderId), here: { relay, relayKey: '' }, ownKey: '', relayUp: true };
    const photo = randomBytes(2_500_000);
    const ref = await keepFile(bytesSource(photo), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' });
    assert.equal(ref.count, 3);
    const [first, second] = ['a1a1a1a1a1a1', 'b2b2b2b2b2b2'];
    await bob.history.add({ peer, text: '', mine: true, at: 1, tag: first, mark: WAITING, file: ref });
    await bob.history.add({ peer, text: 'after it', mine: true, at: 2, tag: second, mark: WAITING });
    // No way for it: never tried, and the one after it waits for it.
    assert.deepEqual(await sendWaiting(bob, nowhere), []);
    assert.deepEqual([whyWaits(first), whyWaits(second)], [{ kind: 'untried' }, { kind: 'behind' }]);
    // The log for testing is read at the first note in a space (lib/debug-log.ts), which takes long in
    // plain JavaScript: done now, not while the connection below has its 150 ms to open.
    await setDebugLog(false);
    // The server takes the first piece, then says nothing.
    link(true);
    setAnswerScale(0.01);
    way.after = 1_500_000;
    const start = Date.now();
    // Cut while it went up, it holds back none of the others.
    assert.deepEqual((await sendWaiting(bob, place, start)).map((w) => w.tag), [second]);
    assert.equal(whyWaits(second), null);
    const late = whyWaits(first) as Extract<Why, { at: number }>;
    assert.deepEqual({ ...late, at: 0 }, { kind: 'late', at: 0, done: 1, count: 3 });
    assert.ok(late.at >= start && late.at <= Date.now());
    // Passed over until its wait is over, it still says what its last try did.
    const opened = way.opened;
    assert.deepEqual(await sendWaiting(bob, place, start + 1000), []);
    assert.equal(way.opened, opened);
    assert.deepEqual(whyWaits(first), late);
    // The connection ends after two pieces.
    setAnswerScale(null);
    way.after = 2_400_000;
    way.how = 'ends';
    assert.deepEqual(await sendWaiting(bob, place, start + 31_000), []);
    assert.deepEqual({ ...whyWaits(first), at: 0 }, { kind: 'lost', at: 0, done: 2, count: 3 });
    assert.equal(bob.history.waiting().find((m) => m.tag === first)?.mark, WAITING);
    // Whole again, tried twice at once: it goes once, and says nothing more.
    way.after = null;
    const [one, two] = await Promise.all([sendWaiting(bob, place, start + 200_000), sendWaiting(bob, place, start + 200_000)]);
    assert.equal(one, two);
    assert.equal(one.filter((w) => w.tag === first).length, 1);
    assert.deepEqual([whyWaits(first), whyWaits(second)], [null, null]);
    assert.deepEqual(await sendWaiting(bob, place, start + 400_000), []);
    const came: string[] = [];
    for (const packet of toAlice) {
      const got = await alice.receive(packet).catch(() => null);
      if (got?.kind === 'message' && got.file) {
        came.push(got.tag);
        assert.deepEqual(await readFile(await takeFile({ url: relay }, offerRef(got.file))), photo);
      }
    }
    assert.deepEqual(came, [first]);
  } finally {
    setAnswerScale(null);
    way.close();
    done();
  }
});

test('a server that is not there, or full, is told apart, and the line says when and why, never where (#261)', () => {
  const at = new Date(2026, 11, 22, 14, 27).getTime();
  const say = (error: unknown, step = {}) => {
    tryFailed('c3c3c3c3c3c3', error, step, at);
    return whyLine(whyWaits('c3c3c3c3c3c3')!, at + 60_000);
  };
  try {
    assert.equal(say(new RelayUnreachableError('cannot reach the server at wss://secret.example')), 'Last try 14:27: the server could not be reached');
    assert.equal(say(new RelayError('full', 2)), 'Last try 14:27: too many messages already wait for them on the server');
    assert.equal(say(new RelayError('full', 2), { file: { done: 4, count: 9 } }), 'Last try 14:27: the server has no room for files now, with 4 of 9 pieces sent');
    assert.equal(say(new RelayError('full', 2), { file: { done: 0, count: 1 } }), 'Last try 14:27: the server has no room for files now');
    assert.equal(say(new Error('disk at /data/secret')), 'Last try 14:27: something went wrong on this phone');
    assert.equal(kindOf(new RelayError('day', 7)), 'day-full');
    // Another day's says the day too.
    assert.doesNotMatch(whyLine(whyWaits('c3c3c3c3c3c3')!, at + 48 * 3600_000), /^Last try 14:27:/);
  } finally {
    forgetWhy('c3c3c3c3c3c3');
  }
  assert.equal(whyWaits('c3c3c3c3c3c3'), null);
});

test('a photo sent as the connection drops can wait, whichever piece it was at, and no server is called old for it (#261)', { skip: !relayReady }, async () => {
  const relay = await startRelay();
  const send = async (after: number, how: 'silent' | 'ends', size: number, way = null as Awaited<ReturnType<typeof breakable>> | null) => {
    const own = way ?? (await breakable(relay));
    own.after = after;
    own.how = how;
    setAnswerScale(how === 'silent' ? 0.01 : null);
    const kept = blobs.size + files.size;
    try {
      await sendFile({ url: own.url }, bytesSource(randomBytes(size)), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' });
      return null;
    } catch (error) {
      // Nothing of it stays here: what waits is kept anew (keepFile).
      assert.equal(blobs.size + files.size, kept);
      return error as Error;
    } finally {
      setAnswerScale(null);
      if (!way) own.close();
    }
  };
  // At the second of three pieces, and silent at the only one: it waits, and the server is not old.
  for (const error of [await send(1_500_000, 'ends', 2_500_000), await send(1_500_000, 'silent', 2_500_000), await send(10_000, 'silent', 60_000)]) {
    assert.ok(error && canWait(error), String(error));
    assert.doesNotMatch(error.message, /older/);
  }
  // Closed at the first piece by one that never took any: perhaps old, and it waits all the same.
  const way = await breakable(relay);
  try {
    const first = await send(10_000, 'ends', 60_000, way);
    assert.ok(first && canWait(first), String(first));
    assert.match(first.message, /older/);
    assert.equal(kindOf(first), 'lost');
    // Once it took one, a cut at the first piece is only that.
    way.after = null;
    await sendFile({ url: way.url }, bytesSource(randomBytes(60_000)), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' });
    const again = await send(10_000, 'ends', 60_000, way);
    assert.ok(again && canWait(again), String(again));
    assert.doesNotMatch(again.message, /older/);
  } finally {
    way.close();
  }
  // What the server itself says stays as it was: no room may wait, no such file may not.
  assert.equal(canWait(new RelayError('full', 2)), true);
  assert.equal(canWait(new RelayError('gone', 1)), false);
});

// Hidden chats of Bob's with Alice through a relay whose connections can fail (`way`), and what of
// his came to her there.
async function hiddenThrough() {
  const phones = await twoPhones();
  const { bob, alice, peer } = phones;
  const way = await breakable(await startRelay());
  const relay = { url: way.url };
  const bobIds = await createQueue(relay);
  const aliceIds = await createQueue(relay);
  await bob.e2e.receive((await alice.seal(alice.contacts()[0].identity, 'my queue', toHex(aliceIds.senderId), { at: { relay: way.url, relayKey: '' } })).packet);
  const place: SendPlace = { sends: relay, own: relay, senderHex: toHex(bobIds.senderId), here: { relay: way.url, relayKey: '' }, ownKey: '', relayUp: true, hidden: true };
  const identity = peer.slice('contact:'.length);
  const says = async (text: string) => {
    const sealed = await bob.e2e.seal(identity, text, place.senderHex, { at: place.here });
    assert.equal(await handOverHidden(bob.e2e, relay, identity, { sealed, packets: [sealed.packet] }, 'message', false), 'relay');
  };
  const came = async () => {
    const texts: string[] = [];
    for (let packet = await receiveMessage(relay, aliceIds.recipientId); packet; packet = await receiveMessage(relay, aliceIds.recipientId)) {
      const got = await alice.receive(packet);
      if (got.kind === 'message') texts.push(got.text);
    }
    return texts;
  };
  const done = () => {
    setAnswerScale(null);
    way.close();
    phones.done();
  };
  return { bob, peer, way, place, says, came, done };
}

test('what waited after a cut connection goes right after the next one that goes, once, though asked twice (#263)', { skip: !coreReady || !relayReady }, async () => {
  const { bob, peer, way, place, says, came, done } = await hiddenThrough();
  try {
    await bob.history.add({ peer, text: 'one', mine: true, at: Date.now() - 2000, tag: 'a3a3a3a3a3a3', mark: WAITING });
    await bob.history.add({ peer, text: 'two', mine: true, at: Date.now() - 1000, tag: 'b3b3b3b3b3b3', mark: WAITING });
    way.after = 0;
    way.how = 'ends';
    assert.deepEqual(await sendWaiting(bob, place), []);
    way.after = null;
    // The server answers again, but a look alone still waits out the failed try.
    assert.deepEqual(await sendWaiting(bob, place), []);
    await says('three');
    // Another contact's word says nothing of the way to this one.
    assert.deepEqual(await goAfter(bob, place, 'contact:other'), []);
    await Promise.all([goAfter(bob, place, peer), goAfter(bob, place, peer)]);
    assert.deepEqual(bob.history.waiting(), []);
    assert.deepEqual(await goAfter(bob, place, peer), []);
    assert.deepEqual(await came(), ['three', 'one', 'two']);
  } finally {
    done();
  }
});

test('what waits goes right after the next one though a try of it still hung on a silent server (#263)', { skip: !coreReady || !relayReady }, async () => {
  const { bob, peer, way, place, says, came, done } = await hiddenThrough();
  try {
    await bob.history.add({ peer, text: 'one', mine: true, at: Date.now() - 2000, tag: 'c3c3c3c3c3c3', mark: WAITING });
    setAnswerScale(0.03);
    way.after = 0;
    const opened = way.opened;
    const hung = sendWaiting(bob, place);
    while (way.opened === opened) await new Promise((r) => setTimeout(r, 5));
    await new Promise((r) => setTimeout(r, 100));
    // That connection stays silent; the ones after it are answered.
    way.stuck();
    way.after = null;
    await says('two');
    const went = await goAfter(bob, place, peer);
    assert.deepEqual(await hung, []);
    assert.deepEqual(went.map((w) => w.tag), ['c3c3c3c3c3c3']);
    assert.deepEqual(await came(), ['two', 'one']);
  } finally {
    done();
  }
});

test('the next one that goes makes no wait shorter for a file cut on its way up (#263)', { skip: !coreReady || !relayReady }, async () => {
  const { bob, peer, way, place, says, done } = await hiddenThrough();
  try {
    const ref = await keepFile(bytesSource(randomBytes(2_500_000)), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' });
    await bob.history.add({ peer, text: '', mine: true, at: Date.now() - 2000, tag: 'd3d3d3d3d3d3', mark: WAITING, file: ref });
    way.after = 1_500_000;
    way.how = 'ends';
    assert.deepEqual(await sendWaiting(bob, place), []);
    way.after = null;
    await says('words');
    assert.deepEqual(await goAfter(bob, place, peer), []);
    assert.equal(bob.history.waiting().length, 1);
  } finally {
    done();
  }
});

test('the chat sends what waits after each text, voice message and file that went (#263)', () => {
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  assert.equal(chat.match(/^ +waitingGoes\((?:to|peer), way\);$/gm)?.length, 3);
});

test('with a time being chosen, or chosen before, nothing sent in a chat goes at once (#294)', () => {
  const at = Date.now() + 3600_000;
  // The choice open: at the time it shows, whatever was kept before.
  assert.equal(sendsAt({ choosing: true, picked: at, kept: null }), at);
  assert.equal(sendsAt({ choosing: true, picked: at, kept: at + 1 }), at);
  // Closed: at the time kept for the next message, or at once with none, not at one it showed once.
  assert.equal(sendsAt({ choosing: false, picked: at, kept: at + 1 }), at + 1);
  assert.equal(sendsAt({ choosing: false, picked: at, kept: null }), null);
  // One gone by is said, and cannot be picked: it is not taken for «at once».
  const past = Date.now() - 1;
  assert.equal(sendsAt({ choosing: true, picked: past, kept: null }), past);
  assert.equal(canPick(past), false);
});

test('the chat asks for the time chosen on every way out of its bar, and empties the field before the server is asked (#294)', () => {
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  const body = (name: string) => {
    const from = chat.indexOf(`async function ${name}(`);
    assert.ok(from > 0, name);
    return chat.slice(from, chat.indexOf('\n  }\n', from));
  };
  // Words: before they are shown as Sending….
  const send = body('send');
  assert.ok(send.indexOf('laterNow()') > 0 && send.indexOf('laterNow()') < send.indexOf('showSending('));
  assert.match(send, /if \(canPick\(later\)\) await scheduleWords\([^\n]*\n\s+else setNote\([^\n]*\n\s+return;/);
  // With the safety message being chosen, it sends nothing.
  assert.ok(send.indexOf('choosingSafety') > 0 && send.indexOf('choosingSafety') < send.indexOf('laterNow()'));
  // A voice message, a photo or file: before it is sealed.
  const voice = body('sendVoice');
  assert.ok(voice.indexOf('laterNow()') > 0 && voice.indexOf('laterNow()') < voice.indexOf('e2e.sealVoice('));
  const file = body('sendAttachment');
  assert.ok(file.indexOf('takeLaterFor()') > 0 && file.indexOf('takeLaterFor()') < file.indexOf('sealFile('));
  // The field empties before the wait for the server, so a second press has nothing to send.
  for (const name of ['scheduleWords', 'sendSafety']) {
    const words = body(name);
    assert.ok(words.indexOf("draft.set('')") > 0 && words.indexOf("draft.set('')") < words.indexOf('await schedule('), name);
  }
  // A tap on the field while choosing keeps the time shown; the next chat does not take it.
  assert.match(chat, /if \(!open && writing && choosingLater\) setLaterFor\(laterShown\.current \|\| null\);/);
  assert.match(chat, /setChoosingLater\(false\);\n\s+setLaterFor\(null\);\n\s+setVanishing\(false\);\n\s+\}, \[selected\]\);/);
});

test('the choice of a time gives React nothing back as it tells the time shown: the screen would go blank at the next change (#294)', () => {
  const picker = readFileSync(new URL('../components/later-picker.tsx', import.meta.url), 'utf8');
  assert.match(picker, /useEffect\(\(\) => \{\n\s+shows\.current\?\.\(at\);\n\s+\}, \[at\]\);/);
});
