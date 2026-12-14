// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A queue that is written to but no longer read (lib/e2e.ts unheardBy), with the real Rust core:
// once the server took a message of this chat's to a contact (serverTook) and it has had no word of
// having come for UNHEARD_AFTER, what it sends them says so; the contact, when that came from a
// phone nearby and a good look of its own ended UNHEARD_LOOKED after, reads somewhere new: a queue
// of their own made ahead, or a new own queue, once in RENEW_UNHEARD; their word clears it.
// Skipped, with a note, when the core is not built.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { setCore, type Core } from '../lib/core';
import { randomBytes } from '../lib/crypto';
import { E2E, RENEW_UNHEARD, toBase64Url, UNHEARD_AFTER, UNHEARD_LOOKED, type Received } from '../lib/e2e';
import { loadE2EData } from '../lock/e2e-data';
import { files } from './files-memory';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const ready = existsSync(built);
if (ready) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
} else {
  console.log('Skipping the unheard queue checks: build the core first with node checks/build-core.mjs');
}

const sender = () => Array.from(randomBytes(24), (b) => b.toString(16).padStart(2, '0')).join('');
const message = (r: Received) => {
  assert.equal(r.kind, 'message');
  return r as Extract<Received, { kind: 'message' }>;
};

async function chat(space: number) {
  const key = randomBytes(32);
  const e2e = await E2E.open('space', space, key);
  const from = sender();
  e2e.setQueueAge(1, from);
  return { e2e, from, key, code: { senderHex: from, key: toBase64Url(e2e.bundle) } };
}

// Alice and Bob, who talk both ways.
async function pair() {
  const alice = await chat(0);
  const bob = await chat(1);
  const { identity: bobId } = await alice.e2e.addContact(bob.code, alice.from);
  const aliceId = message(await bob.e2e.receive(alice.e2e.pending()[0].first, { onOwn: bob.from })).identity;
  await alice.e2e.firstSent(bobId);
  await bob.e2e.acceptRequest(aliceId);
  message(await alice.e2e.receive((await bob.e2e.seal(aliceId, 'hi', bob.from)).packet, { onOwn: alice.from }));
  return { alice, bob, aliceId, bobId };
}

const realNow = Date.now;
let clock = realNow();
const at = (ms: number) => {
  clock = ms;
};

const MIN = 60_000;

test('only what the server took waits to be heard of, and is said once UNHEARD_AFTER old; their word clears it', { skip: !ready }, async () => {
  files.clear();
  Date.now = () => clock;
  try {
    at(realNow());
    const { alice, bob, aliceId, bobId } = await pair();
    const contactOf = async (space: number, key: Uint8Array) => (await loadE2EData('space', space, key)).contacts[0];
    // Sealed but never taken by the server (no internet): nothing waits, nothing is said later.
    await alice.e2e.seal(bobId, 'offline', alice.from);
    assert.equal((await contactOf(0, alice.key)).unheard, undefined);
    at(clock + UNHEARD_AFTER + MIN);
    assert.equal(message(await bob.e2e.receive((await alice.e2e.seal(bobId, 'still', alice.from)).packet, { near: 'radio' })).unheard, undefined);
    // Taken by the server: it waits from then, and only the first time sets it.
    const first = await alice.e2e.seal(bobId, 'one', alice.from);
    await alice.e2e.serverTook(bobId);
    const took = clock;
    at(clock + 5 * MIN);
    await alice.e2e.serverTook(bobId);
    assert.equal((await contactOf(0, alice.key)).unheard, took);
    at(took + UNHEARD_AFTER - 1);
    assert.equal(message(await bob.e2e.receive((await alice.e2e.seal(bobId, 'two', alice.from)).packet, { onOwn: bob.from })).unheard, undefined);
    at(took + UNHEARD_AFTER);
    assert.equal(message(await bob.e2e.receive((await alice.e2e.seal(bobId, 'three', alice.from)).packet, { onOwn: bob.from })).unheard, took);
    // Bob's word that it came clears it.
    message(await alice.e2e.receive((await bob.e2e.seal(aliceId, '', bob.from, { got: [first.tag] })).packet, { onOwn: alice.from }));
    assert.equal((await contactOf(0, alice.key)).unheard, undefined);
    assert.equal(message(await bob.e2e.receive((await alice.e2e.seal(bobId, 'four', alice.from)).packet, { near: 'radio' })).unheard, undefined);
  } finally {
    Date.now = realNow;
  }
});

// Alice's messages, taken by the server at `took`, said unheard to Bob in one sealed now.
async function saidUnheard(alice: Awaited<ReturnType<typeof chat>>, bobId: string, took: number) {
  const now = clock;
  at(took);
  await alice.e2e.seal(bobId, 'lost', alice.from);
  await alice.e2e.serverTook(bobId);
  at(now);
  return (await alice.e2e.seal(bobId, 'near', alice.from)).packet;
}

test('only what came from a phone nearby, after a good look of its own, asks for a new own queue, once in RENEW_UNHEARD for all', { skip: !ready }, async () => {
  files.clear();
  Date.now = () => clock;
  try {
    at(realNow());
    const { alice, bob, aliceId, bobId } = await pair();
    const took = clock;
    at(took + UNHEARD_AFTER + UNHEARD_LOOKED);
    // Through a queue Bob reads on the server, an old one, or on Nostr: nothing is asked.
    for (const way of [{ onOwn: bob.from }, { old: true }, { onMine: 'ab'.repeat(24) }, {}]) {
      bob.e2e.looked(clock);
      message(await bob.e2e.receive(await saidUnheard(alice, bobId, took), way));
      assert.equal(bob.e2e.ownRenewDue(), 0, JSON.stringify(way));
    }
    // From nearby with no good look of Bob's after it (an outing with no internet): nothing.
    const fresh = await pair();
    at(clock + UNHEARD_AFTER);
    message(await fresh.bob.e2e.receive(await saidUnheard(fresh.alice, fresh.bobId, clock - UNHEARD_AFTER), { near: 'radio' }));
    assert.equal(fresh.bob.e2e.ownRenewDue(), 0);
    // A look of Bob's that ended too soon after their message reached the server: nothing.
    fresh.bob.e2e.looked(clock - UNHEARD_AFTER + UNHEARD_LOOKED - 1);
    message(await fresh.bob.e2e.receive(await saidUnheard(fresh.alice, fresh.bobId, clock - UNHEARD_AFTER), { near: 'radio' }));
    assert.equal(fresh.bob.e2e.ownRenewDue(), 0);
    // Well after it: a new own queue is asked, once.
    bob.e2e.looked(clock);
    message(await bob.e2e.receive(await saidUnheard(alice, bobId, took), { near: 'radio' }));
    const asked = bob.e2e.ownRenewDue();
    assert.equal(asked, clock);
    assert.equal((await loadE2EData('space', 1, bob.key)).ownRenewAt, clock);
    await bob.e2e.ownRenewed(asked);
    assert.equal(bob.e2e.ownRenewDue(), 0);
    // Within RENEW_UNHEARD nothing more, from this contact or any other.
    at(asked + RENEW_UNHEARD - 1);
    bob.e2e.looked(clock);
    message(await bob.e2e.receive(await saidUnheard(alice, bobId, clock - UNHEARD_AFTER - UNHEARD_LOOKED), { near: 'radio' }));
    assert.equal(bob.e2e.ownRenewDue(), 0);
    // After it, once again; a newer ask is not cleared by the older one made.
    at(asked + RENEW_UNHEARD + 1);
    bob.e2e.looked(clock);
    message(await bob.e2e.receive(await saidUnheard(alice, bobId, clock - UNHEARD_AFTER - UNHEARD_LOOKED), { near: 'radio' }));
    assert.equal(bob.e2e.ownRenewDue(), clock);
    await bob.e2e.ownRenewed(asked);
    assert.equal(bob.e2e.ownRenewDue(), clock);
    void aliceId;
  } finally {
    Date.now = realNow;
  }
});

test('a contact with a queue of their own gets one made ahead, and the chat goes on: no wait on itself', { skip: !ready }, async () => {
  files.clear();
  Date.now = () => clock;
  try {
    at(realNow());
    const { alice, bob, aliceId, bobId } = await pair();
    const url = 'wss://relay.example';
    bob.e2e.useContactQueues(true, url);
    const q = (n: number) => ({ r: n.toString(16).padStart(48, '0'), s: (n + 100).toString(16).padStart(48, '0'), u: url });
    await bob.e2e.addReady([q(1), q(2)], url);
    // Bob's next message gives Alice the first as hers to write to.
    message(await alice.e2e.receive((await bob.e2e.seal(aliceId, 'yours', bob.from)).packet, { onOwn: alice.from }));
    const mine = (await loadE2EData('space', 1, bob.key)).contacts[0].mine;
    assert.equal(mine?.r, q(1).r);
    const took = clock;
    at(took + UNHEARD_AFTER + UNHEARD_LOOKED);
    bob.e2e.looked(clock);
    // Through hers on the server: nothing.
    message(await bob.e2e.receive(await saidUnheard(alice, bobId, took), { onMine: mine!.r }));
    assert.equal((await loadE2EData('space', 1, bob.key)).contacts[0].mine?.r, q(1).r);
    // From nearby: the one made ahead, at once, with the first read through its grace; the chat goes on.
    const came = await Promise.race([bob.e2e.receive(await saidUnheard(alice, bobId, took), { near: 'radio' }), new Promise<'stuck'>((r) => setTimeout(() => r('stuck'), 5000))]);
    assert.notEqual(came, 'stuck');
    const renewed = (await loadE2EData('space', 1, bob.key)).contacts[0];
    assert.equal(renewed.mine?.r, q(2).r);
    assert.equal(renewed.mine?.was?.r, q(1).r);
    assert.equal(renewed.renewedUnheard, clock);
    assert.equal(bob.e2e.ownRenewDue(), 0);
    message(await alice.e2e.receive((await bob.e2e.seal(aliceId, 'after', bob.from)).packet, { onOwn: alice.from }));
  } finally {
    Date.now = realNow;
  }
});
