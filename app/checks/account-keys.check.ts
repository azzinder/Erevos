// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The account's keys in one place (lib/account-keys.ts), and the account kept in the vault
// (docs/vault.md, step 5): a place's account is sealed by the core, one kept as bytes before is
// sealed once as the place opens, with its prekeys, and gives the same identity, bundle and
// packet keys after; chats talk on, with a contact still on bytes. With the real Rust core
// (checks/build-core.mjs); the first test runs without it.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { accountKeys } from '../lib/account-keys';
import { closeVaults, isSealedState, setCore, type Core } from '../lib/core';
import { fromBase64, randomBytes } from '../lib/crypto';
import { E2E, toBase64Url, type Received } from '../lib/e2e';
import { ownPacketKey } from '../lib/sealed-packet';
import { loadE2EData } from '../lock/e2e-data';
import { files } from './files-memory';

test('the packet key is the one the account gave before, and the chat passes no account bytes itself', async () => {
  const account = new Uint8Array(64).map((_, i) => i);
  const identity = 'ab'.repeat(32);
  assert.deepEqual(await accountKeys(account).packetKey(identity), ownPacketKey(account, identity));
  const source = readFileSync(new URL('../lib/e2e.ts', import.meta.url), 'utf8');
  assert.equal(/this\.account\b/.test(source), false);
});

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const wasm = existsSync(built) ? (createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>) : null;

function useCore(vault: boolean): void {
  setCore(
    Object.fromEntries(
      Object.entries(wasm!)
        .filter(([name]) => vault || !name.startsWith('vault'))
        .map(([name, call]) => [name, async (...args: never[]) => call(...args)]),
    ) as unknown as Core,
  );
}

const t = (name: string, fn: () => Promise<void>) =>
  test(name, { skip: wasm ? false : 'build the core first with node checks/build-core.mjs' }, async () => {
    files.clear();
    await closeVaults();
    useCore(true);
    try {
      await fn();
    } finally {
      await closeVaults();
      setCore(null);
    }
  });

const sender = () => Array.from(randomBytes(24), (b) => b.toString(16).padStart(2, '0')).join('');

async function chat(space: number, key = randomBytes(32)) {
  const e2e = await E2E.open('space', space, key);
  const from = sender();
  return { e2e, from, code: { senderHex: from, key: toBase64Url(e2e.bundle) }, key, space };
}

const message = (r: Received) => {
  assert.equal(r.kind, 'message');
  return r as Extract<Received, { kind: 'message' }>;
};

async function pair(alice: Awaited<ReturnType<typeof chat>>, bob: Awaited<ReturnType<typeof chat>>) {
  const { identity: bobId } = await alice.e2e.addContact(bob.code, alice.from);
  const hello = message(await bob.e2e.receive(alice.e2e.pending()[0].first));
  await alice.e2e.firstSent(bobId);
  return { bobId, aliceId: hello.identity };
}

async function talk(a: Awaited<ReturnType<typeof chat>>, b: Awaited<ReturnType<typeof chat>>, toB: string, toA: string, text: string) {
  assert.equal(message(await b.e2e.receive((await a.e2e.seal(toB, text, a.from)).packet)).text, text);
  assert.equal(message(await a.e2e.receive((await b.e2e.seal(toA, `${text} back`, b.from)).packet)).text, `${text} back`);
}

const kept = (who: Awaited<ReturnType<typeof chat>>) => loadE2EData('space', who.space, who.key);

t('a new place keeps its account and prekeys sealed by the core, and talks', async () => {
  const alice = await chat(0);
  const bob = await chat(1);
  const { bobId, aliceId } = await pair(alice, bob);
  await talk(alice, bob, bobId, aliceId, 'one');
  for (const who of [alice, bob]) {
    const data = await kept(who);
    assert.ok(isSealedState(fromBase64(data.account)), 'the account is sealed');
    assert.ok((data.prekeys ?? []).length > 0 && (data.prekeys ?? []).every((p) => isSealedState(fromBase64(p.secret))), 'the prekeys are sealed');
  }
});

t('an account kept as bytes before is sealed once as the place opens: the same identity, bundle and packet keys, and the chats go on', async () => {
  useCore(false);
  const alice = await chat(0);
  const bob = await chat(1);
  const { bobId, aliceId } = await pair(alice, bob);
  await talk(alice, bob, bobId, aliceId, 'before');
  const before = await kept(alice);
  assert.ok(!isSealedState(fromBase64(before.account)));
  const packetKey = before.contacts.find((c) => c.identity === bobId)?.packetKey;
  useCore(true);
  const alice2 = { ...alice, e2e: await E2E.open('space', 0, alice.key) };
  const after = await kept(alice2);
  assert.ok(isSealedState(fromBase64(after.account)), 'sealed after the first opening');
  assert.ok((after.prekeys ?? []).every((p) => isSealedState(fromBase64(p.secret))));
  assert.deepEqual(alice2.e2e.identity, alice.e2e.identity);
  assert.deepEqual(alice2.e2e.bundle, alice.e2e.bundle);
  assert.equal(after.contacts.find((c) => c.identity === bobId)?.packetKey, packetKey);
  // Bob still on bytes, Alice's account in the vault: they talk on, and a new contact starts with her.
  await talk(alice2, bob, bobId, aliceId, 'after');
  const carol = await chat(2);
  const { bobId: carolId, aliceId: aliceAtCarol } = await pair(alice2, carol);
  await talk(alice2, carol, carolId, aliceAtCarol, 'new');
  // Opened again: loaded from what is kept, as it is.
  await closeVaults();
  const alice3 = { ...alice, e2e: await E2E.open('space', 0, alice.key) };
  assert.equal((await kept(alice3)).account, after.account);
  const bob2 = { ...bob, e2e: await E2E.open('space', 1, bob.key) };
  await talk(alice3, bob2, bobId, aliceId, 'again');
});

t('a place whose account is sealed does not open on a core without the vault', async () => {
  const key = randomBytes(32);
  await E2E.open('space', 5, key);
  await closeVaults();
  useCore(false);
  await assert.rejects(E2E.open('space', 5, key), /cannot open these chats|account is kept in the Erevos core/);
});
