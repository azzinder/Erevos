// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The storage keys kept in the core, as on Android (lib/store-key.ts, crates/erevos-ffi/src/file_keys.rs):
// what is kept is exactly what was before, either way, and no key is in the app while its space is
// open. The other checks run with the keys as bytes, as the web app has them, and all of them with
// the keys in the core with EREVOS_KEYS=core (checks/register.mjs).
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { after, test } from 'node:test';

import { DecryptError, decryptBytes, decryptText, encryptBytes, encryptText, fromHex, randomBytes, setHardCost, setPbkdf2, toHex, utf8Encode, webCryptoPbkdf2 } from '../lib/crypto';
import { closeKeys, copyKey, dropKey, FILE_KEY_CALLS, KeptKey, KeyGoneError, keepKey, keyBytes, keyFrom, keyHash, keyHkdf, keyName, newKey, openKey, sameKey, setFileKeys, type StoreKey } from '../lib/store-key';
import { loadLockConfig, setLockPassword, unlock } from '../lock/config';
import { prepareHidden, searchHidden, setHiddenPassword } from '../lock/hidden';
import { keepPlace, keepsPlace, keptPlaces } from '../lock/hidden-keep';
import { currentSpace, loadOpenKey, saveOpenKey, setCurrentSpace } from '../lock/keys';
import { EMPTY_SPACE, loadHiddenData, loadSpaceData, saveSpaceData } from '../lock/space-data';
import { store } from './secure-memory';
import { keepKeysInCore, useWasmCore } from './wasm-core';

useWasmCore();
setHardCost({ m: 64, t: 1 });
setPbkdf2(webCryptoPbkdf2()!);
const built = keepKeysInCore();
const skip = built ? false : 'the core is not built (node checks/build-core.mjs)';
after(() => setFileKeys(null));

// The keys as the web app has them, for `run`: as bytes.
async function asBytes<T>(run: () => Promise<T> | T): Promise<T> {
  setFileKeys(null);
  try {
    return await run();
  } finally {
    keepKeysInCore();
  }
}
const sweep = () => (createRequire(import.meta.url)(new URL('./.core/erevos_ffi.js', import.meta.url).pathname) as { fileKeysSweep(n: Uint8Array): void }).fileKeysSweep(new Uint8Array(0));

test('what a kept key seals opens with its bytes, and the other way round', { skip }, () => {
  const bytes = randomBytes(32);
  const kept = keepKey(bytes.slice());
  assert.ok(kept instanceof KeptKey);
  for (const text of ['', 'γειά 🔑', 'x'.repeat(70_000)]) {
    assert.equal(decryptText(bytes, encryptText(kept, text)), text);
    assert.equal(decryptText(kept, encryptText(bytes, text)), text);
    assert.deepEqual(decryptBytes(kept, encryptBytes(bytes, utf8Encode(text))), utf8Encode(text));
  }
  // Another key, a change, or what is no sealed text: told as with bytes.
  const sealed = encryptText(kept, 'x');
  assert.throws(() => decryptText(newKey(randomBytes), sealed), DecryptError);
  assert.throws(() => decryptText(kept, `${sealed.slice(0, 12)}AAAA${sealed.slice(16)}`), DecryptError);
  assert.throws(() => decryptText(kept, 'plain'), DecryptError);
  assert.throws(() => decryptBytes(kept, new Uint8Array(5)), DecryptError);
});

test('what is made from a key is the same made in the core', { skip }, () => {
  const bytes = randomBytes(32);
  const kept = keepKey(bytes.slice());
  const label = utf8Encode('erevos camera drop v1');
  assert.deepEqual(keyHash(label, kept), keyHash(label, bytes));
  assert.deepEqual(keyHkdf(kept, label), keyHkdf(bytes, label));
  assert.deepEqual(keyBytes(keyFrom(label, kept)), keyFrom(label, bytes));
  assert.deepEqual(keyBytes(kept), bytes);
});

test('one key is one KeptKey, which says nothing of it', { skip }, () => {
  const bytes = randomBytes(32);
  const given = bytes.slice();
  const kept = keepKey(given);
  assert.ok(given.every((b) => b === 0), 'the bytes read are wiped');
  assert.equal(keepKey(bytes.slice()), kept);
  assert.ok(sameKey(kept, bytes) && sameKey(bytes, kept) && !sameKey(kept, newKey(randomBytes)));
  assert.equal(copyKey(kept), kept);
  dropKey(kept);
  assert.deepEqual(keyBytes(kept), bytes);
  assert.doesNotMatch(JSON.stringify(kept) + keyName(kept), new RegExp(toHex(bytes)));
});

test('a space, its password and its hidden chats open the same whichever way they were made', { skip }, async () => {
  const make = async () => {
    store.clear();
    const key = newKey(randomBytes);
    await saveOpenKey(0, key);
    await saveSpaceData(0, key, { ...EMPTY_SPACE, url: 'https://relay.example' });
    await prepareHidden();
    setCurrentSpace(0, key);
    const place = await setHiddenPassword(0, 2, '246813', null);
    assert.equal(await keepsPlace(0, key, 2, place), true);
    await setLockPassword(0, 'κωδικός', key);
    return { key: toHex(keyBytes(key)), place: toHex(keyBytes(place)) };
  };
  const read = async (made: { key: string; place: string }) => {
    assert.equal(toHex(keyBytes(await loadOpenKey(0))), made.key);
    assert.equal(await unlock(await loadLockConfig(), 'άλλος'), null);
    const open = (await unlock(await loadLockConfig(), 'κωδικός'))!;
    assert.equal(toHex(keyBytes(open.key)), made.key);
    assert.equal((await loadSpaceData(0, open.key)).url, 'https://relay.example');
    const place = (await searchHidden(0, '246813'))!;
    assert.equal(place.pocket, 2);
    assert.equal(toHex(keyBytes(place.key)), made.place);
    assert.equal((await loadHiddenData(0, 2, place.key)).url, '');
    const kept = await keptPlaces(0, open.key);
    assert.deepEqual(kept.map((one) => [one.pocket, toHex(keyBytes(one.key))]), [[2, made.place]]);
    await keepPlace(0, open.key, 2, null);
    assert.deepEqual(await keptPlaces(0, open.key), []);
    await keepPlace(0, open.key, 2, place.key);
    assert.equal((await keptPlaces(0, open.key)).length, 1);
  };
  const inCore = await make();
  await read(inCore);
  await asBytes(() => read(inCore));
  const inApp = await asBytes(make);
  await read(inApp);
  setCurrentSpace(null);
});

test('a slot from before Argon2id opens in the core too, and a damaged one is not a wrong password', { skip }, async () => {
  store.clear();
  const bytes = randomBytes(32);
  await asBytes(() => setLockPassword(0, 'ένα', bytes));
  const lock = JSON.parse(store.get('erevos.lock')!) as { slots: { key: string }[] };
  lock.slots[0].key = encryptText(randomBytes(32), 'x');
  store.set('erevos.lock', JSON.stringify(lock));
  await assert.rejects(unlock(await loadLockConfig(), 'ένα'), DecryptError);
  assert.equal(await unlock(await loadLockConfig(), 'δύο'), null);
});

test('a closed space: what it was saving still is, then its keys go, never told as a wrong key', { skip }, async () => {
  store.clear();
  const key = newKey(randomBytes);
  setCurrentSpace(0, key);
  await saveSpaceData(0, key, { ...EMPTY_SPACE, url: 'https://before.example' });
  setCurrentSpace(null);
  assert.throws(() => currentSpace());
  sweep();
  await saveSpaceData(0, key, { ...EMPTY_SPACE, url: 'https://late.example' });
  assert.equal((await loadSpaceData(0, key)).url, 'https://late.example');
  sweep();
  sweep();
  assert.throws(() => encryptText(key, 'x'), KeyGoneError);
  assert.throws(() => decryptText(key, encryptText(randomBytes(32), 'x')), (error) => error instanceof KeyGoneError && !(error instanceof DecryptError));
  // Later than that nothing is written, so nothing is lost by it.
  const was = store.get('erevos.space.0');
  await assert.rejects(saveSpaceData(0, key, EMPTY_SPACE), KeyGoneError);
  assert.equal(store.get('erevos.space.0'), was);
  assert.throws(() => openKey(key), KeyGoneError);
});

test('a space opened again before its keys went keeps them', { skip }, () => {
  const key = newKey(randomBytes);
  openKey(key);
  closeKeys();
  openKey(key);
  for (let i = 0; i < 3; i++) sweep();
  assert.equal(decryptText(key, encryptText(key, 'x')), 'x');
});

test('Android has every call, those for files at once', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const kotlin = read('../modules/erevos-core/android/src/main/java/expo/modules/erevoscore/ErevosCoreModule.kt');
  const jni = read('../../crates/erevos-ffi/src/android.rs');
  for (const name of FILE_KEY_CALLS) {
    assert.match(kotlin, new RegExp(name.includes('Slot') ? `AsyncFunction\\("${name}"\\)` : ` Function\\("${name}"\\)`), name);
    assert.match(kotlin, new RegExp(`external fun ${name}\\(`), name);
    assert.match(jni, new RegExp(`ErevosCoreNative_${name} =>`), name);
  }
  // Without these the phone's own AES is never used by the core.
  const gradle = read('../modules/erevos-core/android/build.gradle');
  assert.match(gradle, /--cfg=aes_armv8/);
  assert.match(gradle, /--cfg=polyval_armv8/);
});

test('no storage key is read as bytes but where the system keeps it', () => {
  // keyBytes gives a key's bytes: each place that asks is one of these.
  const allowed = new Set(['lib/store-key.ts', 'lock/keys.ts', 'lock/biometric.ts']);
  const found = new Set<string>();
  const look = (dir: string) => {
    for (const entry of readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) look(path);
      else if (/\.tsx?$/.test(entry.name) && /\bkeyBytes\b[^;]*store-key'/.test(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'))) found.add(path);
    }
  };
  for (const dir of ['app', 'components', 'lib', 'lock'].filter((d) => existsSync(new URL(`../${d}`, import.meta.url)))) look(dir);
  assert.deepEqual([...found].filter((path) => !allowed.has(path)), []);
});

// Kept for the type: a storage key is one of the two.
const either: StoreKey = fromHex('00'.repeat(32));
void either;
