// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { closeVaults, isSealedState, setCore, vaultOpen, vaultTagOf, type Core } from '../lib/core';
import { guardCore, type WebCore } from '../lib/core-guard';
import { fromBase64, randomBytes } from '../lib/crypto';
import { E2E, toBase64Url, vaultTag, type Received } from '../lib/e2e';
import { loadE2EData } from '../lock/e2e-data';
import { files } from './files-memory';

// The chats on the vault (docs/vault.md): a place's conversations are kept sealed by the core,
// those kept as bytes before are sealed once as the place opens, a chat moved into hidden chats is
// sealed again for theirs, and a closed space's vaults hold nothing more.

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const wasm = existsSync(built) ? (createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>) : null;

/** The built core, or one as a build before the vault: without its calls. */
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

async function chat(holder: 'space' | 'hidden', space: number, key = randomBytes(32)) {
  const e2e = await E2E.open(holder, space, key);
  const from = sender();
  return { e2e, from, code: { senderHex: from, key: toBase64Url(e2e.bundle) }, key, holder, space };
}

const message = (r: Received) => {
  assert.equal(r.kind, 'message');
  return r as Extract<Received, { kind: 'message' }>;
};

/** Alice adds Bob, Bob takes it: the identities each knows the other by. */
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

/** Every conversation a place keeps, as its file has it. */
async function kept(who: Awaited<ReturnType<typeof chat>>): Promise<Uint8Array[]> {
  const data = await loadE2EData(who.holder, who.space, who.key);
  return data.contacts.flatMap((c) => [...c.conversations, ...(c.endpoints ?? []).flatMap((w) => w.conversations)]).map(fromBase64);
}

t('a new chat keeps its conversations sealed by the core, and they talk', async () => {
  const alice = await chat('space', 0);
  const bob = await chat('space', 1);
  const { bobId, aliceId } = await pair(alice, bob);
  await talk(alice, bob, bobId, aliceId, 'one');
  for (const who of [alice, bob]) {
    const states = await kept(who);
    assert.ok(states.length > 0);
    assert.ok(states.every(isSealedState), 'no conversation kept as bytes');
  }
});

t('conversations kept as bytes by a build before the vault are sealed once as the place opens, and go on', async () => {
  useCore(false);
  const alice = await chat('space', 0);
  const bob = await chat('space', 1);
  const { bobId, aliceId } = await pair(alice, bob);
  await talk(alice, bob, bobId, aliceId, 'before');
  assert.ok((await kept(alice)).every((s) => !isSealedState(s)));
  // The new build opens the same files.
  useCore(true);
  const alice2 = { ...alice, e2e: await E2E.open('space', 0, alice.key) };
  assert.equal(vaultOpen(vaultTag('space', 0)), true);
  assert.ok((await kept(alice2)).every(isSealedState), 'all sealed after the first opening');
  // Bob still on bytes, Alice on the vault: they talk on in the same conversations.
  await talk(alice2, bob, bobId, aliceId, 'after');
  const bob2 = { ...bob, e2e: await E2E.open('space', 1, bob.key) };
  await talk(alice2, bob2, bobId, aliceId, 'both');
});

t('a chat moved into hidden chats is sealed again for theirs, and talks on after the space closes', async () => {
  const alice = await chat('space', 0);
  const bob = await chat('space', 1);
  const { bobId, aliceId } = await pair(alice, bob);
  await talk(alice, bob, bobId, aliceId, 'in the space');
  const hidden = await chat('hidden', 0);
  const contact = await alice.e2e.takeOut(bobId);
  assert.ok(contact);
  await hidden.e2e.putIn(contact);
  const there = await kept(hidden);
  assert.ok(there.length > 0 && there.every(isSealedState));
  // The space's vault no longer needed: closed, the hidden chats' still opens what it keeps.
  await closeVaults((name) => vaultTagOf(name) === vaultTag('space', 0));
  const hidden2 = { ...hidden, e2e: await E2E.open('hidden', 0, hidden.key) };
  await talk(hidden2, bob, bobId, aliceId, 'in hidden chats');
});

t('once the vaults close, a conversation sealed by one does not seal; opened again, it goes on', async () => {
  const alice = await chat('space', 0);
  const bob = await chat('space', 1);
  const { bobId, aliceId } = await pair(alice, bob);
  await closeVaults();
  await assert.rejects(alice.e2e.seal(bobId, 'closed', alice.from));
  const alice2 = { ...alice, e2e: await E2E.open('space', 0, alice.key) };
  const bob2 = { ...bob, e2e: await E2E.open('space', 1, bob.key) };
  await talk(alice2, bob2, bobId, aliceId, 'again');
});

t('the web core set up again after a trap forgets its vaults, and the chats go on', async () => {
  setCore(guardCore(wasm as WebCore));
  const alice = await chat('space', 0);
  const bob = await chat('space', 1);
  const { bobId, aliceId } = await pair(alice, bob);
  await talk(alice, bob, bobId, aliceId, 'before');
  (wasm!.__wbg_reset_state as () => void)();
  await talk(alice, bob, bobId, aliceId, 'after');
  assert.ok((await kept(alice)).every(isSealedState));
});

t('a place opened again with another key has a vault of its own, and the first goes on', async () => {
  const alice = await chat('space', 0);
  const bob = await chat('space', 1);
  const { bobId, aliceId } = await pair(alice, bob);
  const other = await chat('space', 0);
  assert.notEqual(other.e2e.vaultName(), alice.e2e.vaultName());
  await talk(alice, bob, bobId, aliceId, 'still');
});

t('a place whose chats the vault sealed does not open in a build without the vault: it says to update', async () => {
  const alice = await chat('space', 0);
  const bob = await chat('space', 1);
  await pair(alice, bob);
  await closeVaults();
  useCore(false);
  await assert.rejects(E2E.open('space', 0, alice.key), /This build of Erevos cannot open these chats\. Update it\./);
});

t('a core that lost its vaults where the app keeps no key (not the web): the call fails, nothing is opened anew', async () => {
  const alice = await chat('space', 0);
  const bob = await chat('space', 1);
  const { bobId } = await pair(alice, bob);
  // As a native core would be after losing them: the app kept no key to open them again with.
  await (wasm!.vaultCloseAll as (nothing: Uint8Array) => unknown)(new Uint8Array(0));
  await assert.rejects(alice.e2e.seal(bobId, 'lost', alice.from), /that vault is closed|that handle is gone/);
  assert.equal(vaultOpen(vaultTag('space', 0)), true);
});
