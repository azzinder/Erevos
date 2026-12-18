// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { canVault, setCore, splitParts, vaultCore, VAULT_CALLS, type Core } from '../lib/core';
import { guardCore, type WebCore } from '../lib/core-guard';
import { ownPacketKey } from '../lib/sealed-packet';

// The vault (crates/erevos-ffi/src/vault.rs, docs/vault.md): the core keeps the account's and the
// conversations' secret keys while a space is open, and the app holds handles and sealed states.
// Every way in to the core has every call of it, as the app counts it in lib/core.ts.

const root = new URL('../../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const snake = (name: string) => name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

test('every vault call is in the Android module, its JNI names and the WebAssembly build', () => {
  const kotlin = read('app/modules/erevos-core/android/src/main/java/expo/modules/erevoscore/ErevosCoreModule.kt');
  const jni = read('crates/erevos-ffi/src/android.rs');
  const web = read('crates/erevos-ffi/src/web.rs');
  const lib = read('crates/erevos-ffi/src/vault.rs');
  for (const name of VAULT_CALLS) {
    assert.ok(kotlin.includes(`AsyncFunction("${name}")`), `${name}: AsyncFunction`);
    assert.ok(kotlin.includes(`external fun ${name}(`), `${name}: external fun`);
    assert.ok(jni.includes(`ErevosCoreNative_${name} => crate::${snake(name)},`), `${name}: JNI`);
    assert.ok(web.includes(`js_name = ${name})]`), `${name}: wasm`);
    assert.ok(lib.includes(`pub fn ${snake(name)}(`), `${name}: vault.rs`);
  }
});

test('a build with only some of the vault does not count as having it', () => {
  const some = { vaultOpen: async () => new Uint8Array(4) } as unknown as Core;
  setCore(some);
  try {
    assert.equal(canVault(), false);
    assert.equal(vaultCore(), null);
  } finally {
    setCore(null);
  }
  assert.equal(canVault(), false);
});

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const wasm = existsSync(built) ? (createRequire(import.meta.url)(built.pathname) as WebCore) : null;
const skip = wasm ? false : 'build the core first with node checks/build-core.mjs';
const text = (s: string) => new TextEncoder().encode(s);
const said = (b: Uint8Array) => new TextDecoder().decode(b);

test('through the built core: two vaults talk, a sealed state comes back after closing', { skip }, async () => {
  const core = guardCore(wasm as WebCore);
  setCore(core);
  try {
    assert.equal(canVault(), true);
    const v = vaultCore();
    assert.ok(v);
    const alice = await v.vaultOpen(new Uint8Array(32).fill(1));
    const bob = await v.vaultOpen(new Uint8Array(32).fill(2));
    const [a] = splitParts(await v.vaultAccountNew(alice), 2);
    const [b] = splitParts(await v.vaultAccountNew(bob), 2);
    const bundle = await v.vaultAccountBundle(b);
    const [ac, , first] = splitParts(await v.vaultConversationStart(a, bundle, text('hello')), 3);
    const [bc, , hello] = splitParts(await v.vaultConversationAccept(b, first), 3);
    assert.equal(said(hello), 'hello');
    const [kept, packet] = splitParts(await v.vaultConversationSeal(ac, text('one')), 2);
    await v.vaultClose(alice);
    await assert.rejects(v.vaultConversationSeal(ac, text('x')), /that handle is gone/);
    const again = await v.vaultOpen(new Uint8Array(32).fill(1));
    const ac2 = await v.vaultConversationLoad(again, kept);
    assert.equal(said(splitParts(await v.vaultConversationOpen(bc, packet), 2)[1]), 'one');
    const [, reply] = splitParts(await v.vaultConversationSeal(bc, text('two')), 2);
    assert.equal(said(splitParts(await v.vaultConversationOpen(ac2, reply), 2)[1]), 'two');
    // Another storage key does not open it.
    const other = await v.vaultOpen(new Uint8Array(32).fill(3));
    await assert.rejects(v.vaultConversationLoad(other, kept), /not this vault's/);
    await v.vaultCloseAll(new Uint8Array(0));
    await assert.rejects(v.vaultAccountBundle(b), /that handle is gone/);
  } finally {
    setCore(null);
  }
});

test('through the built core: a conversation kept as bytes comes into the vault once', { skip }, async () => {
  const core = guardCore(wasm as WebCore);
  setCore(core);
  try {
    const v = vaultCore();
    assert.ok(v);
    const alice = await core.accountNew();
    const bob = await core.accountNew();
    const [conversation, first] = splitParts(await core.conversationStart(alice, await core.accountBundle(bob), text('hi')), 2);
    const [bobs] = splitParts(await core.conversationAccept(bob, first), 2);
    const vault = await v.vaultOpen(new Uint8Array(32).fill(7));
    const [handle] = splitParts(await v.vaultConversationImport(vault, conversation), 2);
    assert.deepEqual(await v.vaultConversationPeer(handle), await core.accountIdentity(bob));
    const [, packet] = splitParts(await v.vaultConversationSeal(handle, text('from the vault')), 2);
    assert.equal(said(splitParts(await core.conversationOpen(bobs, packet), 2)[1]), 'from the vault');
    await v.vaultClose(vault);
  } finally {
    setCore(null);
  }
});

test('through the built core: the core set up again forgets every vault (web, docs/vault.md)', { skip }, async () => {
  const core = guardCore(wasm as WebCore);
  setCore(core);
  try {
    const v = vaultCore();
    assert.ok(v);
    const vault = await v.vaultOpen(new Uint8Array(32).fill(8));
    const [account, sealed] = splitParts(await v.vaultAccountNew(vault), 2);
    (wasm?.__wbg_reset_state as () => void)();
    await assert.rejects(v.vaultAccountIdentity(account), /that handle is gone/);
    // What it sealed opens again in a vault opened anew with the same key.
    const vault2 = await v.vaultOpen(new Uint8Array(32).fill(8));
    const account2 = await v.vaultAccountLoad(vault2, sealed);
    assert.equal((await v.vaultAccountIdentity(account2)).length, 32);
    await v.vaultClose(vault2);
  } finally {
    setCore(null);
  }
});

test('through the built core: the key of an account\'s packets is the one the app makes from its bytes', { skip }, async () => {
  const core = guardCore(wasm as WebCore);
  setCore(core);
  try {
    const v = vaultCore();
    assert.ok(v);
    const account = await core.accountNew();
    const vault = await v.vaultOpen(new Uint8Array(32).fill(9));
    const [handle] = splitParts(await v.vaultAccountImport(vault, account), 2);
    for (const identity of ['endpoint', 'ab'.repeat(32)]) {
      assert.deepEqual(await v.vaultAccountPacketKey(handle, text(identity)), ownPacketKey(account, identity));
    }
    await v.vaultClose(vault);
  } finally {
    setCore(null);
  }
});
