// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A queue that is written to but no longer read (lib/e2e.ts unheardBy), with the real Rust core:
// once this chat's messages to a contact have had no word of having come for UNHEARD_AFTER, what
// it sends them says so; the contact, when it came some other way than where they read now (as
// nearby), asks for a new own queue, at most once in RENEW_UNHEARD; their word clears it.
// Skipped, with a note, when the core is not built.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { setCore, type Core } from '../lib/core';
import { randomBytes } from '../lib/crypto';
import { E2E, RENEW_UNHEARD, toBase64Url, UNHEARD_AFTER, type Received } from '../lib/e2e';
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

test('messages with no word of having come for a while say so, and the contact reads somewhere new unless they came where it reads', { skip: !ready }, async () => {
  files.clear();
  Date.now = () => clock;
  try {
    at(realNow());
    const { alice, bob, aliceId, bobId } = await pair();
    const contactOf = async (e2e: { key: Uint8Array }, space: number) => (await loadE2EData('space', space, e2e.key)).contacts[0];

    // Alice writes; nothing says it came.
    const first = await alice.e2e.seal(bobId, 'one', alice.from);
    const since = clock;
    assert.equal((await contactOf(alice, 0)).unheard, since);
    // Before UNHEARD_AFTER, what she sends says nothing of it.
    at(since + UNHEARD_AFTER - 1);
    const early = message(await bob.e2e.receive((await alice.e2e.seal(bobId, 'two', alice.from)).packet, { onOwn: bob.from }));
    assert.equal(early.unheard, undefined);
    // After it, it does; through Bob's own queue as it is now, that queue works: nothing is asked.
    at(since + UNHEARD_AFTER);
    const said = message(await bob.e2e.receive((await alice.e2e.seal(bobId, 'three', alice.from)).packet, { onOwn: bob.from }));
    assert.equal(said.unheard, since);
    assert.equal(bob.e2e.ownRenewDue(), 0);
    // The same said nearby (no queue): Bob's Erevos asks for a new own queue, once.
    const near = message(await bob.e2e.receive((await alice.e2e.seal(bobId, 'four', alice.from)).packet, { near: 'radio' }));
    assert.equal(near.unheard, since);
    assert.equal(bob.e2e.ownRenewDue(), clock);
    const asked = bob.e2e.ownRenewDue();
    await bob.e2e.ownRenewed(asked);
    assert.equal(bob.e2e.ownRenewDue(), 0);
    // Within RENEW_UNHEARD, more of it asks nothing again.
    at(since + UNHEARD_AFTER + RENEW_UNHEARD - 1);
    message(await bob.e2e.receive((await alice.e2e.seal(bobId, 'five', alice.from)).packet, { near: 'radio' }));
    assert.equal(bob.e2e.ownRenewDue(), 0);
    // After it, it does again.
    at(since + UNHEARD_AFTER + RENEW_UNHEARD + 1);
    message(await bob.e2e.receive((await alice.e2e.seal(bobId, 'six', alice.from)).packet, { near: 'radio' }));
    assert.equal(bob.e2e.ownRenewDue(), clock);
    // A newer ask is not cleared by an older one made.
    await bob.e2e.ownRenewed(asked);
    assert.equal(bob.e2e.ownRenewDue(), clock);

    // Bob's word that hers came clears it: what she sends next says nothing.
    message(await alice.e2e.receive((await bob.e2e.seal(aliceId, '', bob.from, { got: [first.tag] })).packet, { onOwn: alice.from }));
    assert.equal((await contactOf(alice, 0)).unheard, undefined);
    const quiet = message(await bob.e2e.receive((await alice.e2e.seal(bobId, 'seven', alice.from)).packet, { near: 'radio' }));
    assert.equal(quiet.unheard, undefined);
    // A copy that came twice asks nothing either way, and the saved word survives a reopen.
    assert.equal((await loadE2EData('space', 1, bob.key)).ownRenewDue, clock);
  } finally {
    Date.now = realNow;
  }
});
