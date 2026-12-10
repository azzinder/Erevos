// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// On the phone AES-256-GCM, SHA-256 and PBKDF2 come from the Erevos core (lib/core-crypto.ts), in
// place of react-native-quick-crypto: used only once they give what the JavaScript ones give, and
// a wrong one is never used. PBKDF2 is checked in crates/erevos-ffi (cargo test); AES-GCM and SHA-256 are Android's own.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import * as nodeCrypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import type { Core } from '../lib/core';
import { setupCoreCrypto } from '../lib/core-crypto';
import { decryptBytes, DecryptError, deriveKey, encryptBytes, randomBytes, setGcm, setPbkdf2, setSha256, sha256Bytes, toHex } from '../lib/crypto';
import { setSha256Pieces, sha256Stream } from '../lib/sha256-stream';

const used = { seal: 0, open: 0, sha: 0, pieces: 0, pbkdf2: 0 };

/** The calls as the Android module gives them, made with Node's crypto; `wrong` spoils one. */
function core(wrong?: 'seal' | 'open' | 'sha' | 'pieces' | 'pbkdf2'): Core {
  const hashes = new Map<number, nodeCrypto.Hash>();
  let next = 1;
  return {
    gcmSeal(key: Uint8Array, nonce: Uint8Array, data: Uint8Array) {
      used.seal++;
      const cipher = nodeCrypto.createCipheriv('aes-256-gcm', key, nonce);
      const out = Buffer.concat([cipher.update(data), cipher.final(), cipher.getAuthTag()]);
      if (wrong === 'seal') out[out.length - 1] ^= 1;
      return new Uint8Array(out);
    },
    gcmOpen(key: Uint8Array, nonce: Uint8Array, sealed: Uint8Array) {
      used.open++;
      const decipher = nodeCrypto.createDecipheriv('aes-256-gcm', key, nonce);
      if (wrong === 'open') return new Uint8Array(decipher.update(sealed.subarray(0, sealed.length - 16)));
      decipher.setAuthTag(sealed.subarray(sealed.length - 16));
      return new Uint8Array(Buffer.concat([decipher.update(sealed.subarray(0, sealed.length - 16)), decipher.final()]));
    },
    sha256(data: Uint8Array) {
      used.sha++;
      return new Uint8Array(nodeCrypto.createHash(wrong === 'sha' ? 'sha512-256' : 'sha256').update(data).digest());
    },
    sha256Start() {
      used.pieces++;
      hashes.set(next, nodeCrypto.createHash('sha256'));
      return next++;
    },
    sha256Add(id: number, data: Uint8Array) {
      if (wrong === 'pieces' && data.length === 1) return;
      hashes.get(id)!.update(data);
    },
    sha256End(id: number) {
      const out = new Uint8Array(hashes.get(id)!.digest());
      hashes.delete(id);
      return out;
    },
    async pbkdf2Sha256(password: Uint8Array, salt: Uint8Array, cost: Uint8Array) {
      used.pbkdf2++;
      const view = new DataView(cost.buffer, cost.byteOffset, 8);
      const text = wrong === 'pbkdf2' ? Buffer.from(Buffer.from(password).toString('latin1'), 'utf8') : password;
      return new Uint8Array(nodeCrypto.pbkdf2Sync(text, salt, view.getUint32(0), view.getUint32(4), 'sha256'));
    },
  } as unknown as Core;
}

function reset(): void {
  setSha256(null);
  setSha256Pieces(null);
  for (const key of Object.keys(used)) used[key as keyof typeof used] = 0;
}

test('the core seals, opens, hashes and derives once it gave the same', async () => {
  reset();
  setupCoreCrypto(core());
  const key = randomBytes(32);
  const data = randomBytes(100_000);
  const sealed = encryptBytes(key, data);
  assert.deepEqual(decryptBytes(key, sealed), data);
  const changed = sealed.slice();
  changed[50] ^= 1;
  assert.throws(() => decryptBytes(key, changed), DecryptError);
  assert.equal(toHex(sha256Bytes(data)), nodeCrypto.createHash('sha256').update(data).digest('hex'));
  const stream = sha256Stream();
  stream.update(data.subarray(0, 7));
  stream.update(data.subarray(7));
  assert.equal(stream.digest(), nodeCrypto.createHash('sha256').update(data).digest('hex'));
  const salt = randomBytes(16);
  const derived = await deriveKey('κωδικός', salt, 2000);
  assert.deepEqual(Buffer.from(derived), nodeCrypto.pbkdf2Sync(Buffer.from('κωδικός'), salt, 2000, 32, 'sha256'));
  assert.ok(used.seal > 1 && used.open > 1 && used.sha > 1 && used.pieces > 1 && used.pbkdf2 > 2, JSON.stringify(used));
});

test('a core that gives anything else is never used', async () => {
  for (const wrong of ['seal', 'open', 'sha', 'pieces', 'pbkdf2'] as const) {
    reset();
    // The JavaScript AES-GCM back, then the spoiled core.
    setGcm({
      seal: (key, nonce, data) => new Uint8Array(Buffer.concat(gcmParts(key, nonce, data))),
      open: (key, nonce, sealed) => {
        const decipher = nodeCrypto.createDecipheriv('aes-256-gcm', key, nonce);
        decipher.setAuthTag(sealed.subarray(sealed.length - 16));
        try {
          return new Uint8Array(Buffer.concat([decipher.update(sealed.subarray(0, sealed.length - 16)), decipher.final()]));
        } catch {
          throw new DecryptError();
        }
      },
    });
    setupCoreCrypto(core(wrong));
    const before = { ...used };
    const key = randomBytes(32);
    const data = randomBytes(70_000);
    assert.deepEqual(decryptBytes(key, encryptBytes(key, data)), data, wrong);
    assert.equal(toHex(sha256Bytes(data)), nodeCrypto.createHash('sha256').update(data).digest('hex'), wrong);
    const stream = sha256Stream();
    stream.update(data);
    assert.equal(stream.digest(), nodeCrypto.createHash('sha256').update(data).digest('hex'), wrong);
    const salt = randomBytes(16);
    assert.deepEqual(Buffer.from(await deriveKey('κωδικός', salt, 1000)), nodeCrypto.pbkdf2Sync(Buffer.from('κωδικός'), salt, 1000, 32, 'sha256'), wrong);
    if (wrong === 'seal' || wrong === 'open') assert.equal(used.seal + used.open - before.seal - before.open, 0, wrong);
    if (wrong === 'sha') assert.equal(used.sha - before.sha, 0);
    if (wrong === 'pieces') assert.equal(used.pieces - before.pieces, 0);
  }
  setPbkdf2(async (password, salt, iterations, length) => new Uint8Array(nodeCrypto.pbkdf2Sync(password, salt, iterations, length, 'sha256')));
});

function gcmParts(key: Uint8Array, nonce: Uint8Array, data: Uint8Array): Buffer[] {
  const cipher = nodeCrypto.createCipheriv('aes-256-gcm', key, nonce);
  return [cipher.update(data), cipher.final(), cipher.getAuthTag()];
}

test('react-native-quick-crypto and Nitro are gone from the app', () => {
  const app = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  for (const file of ['package.json', 'app.json', 'lib/crypto-setup.native.ts', 'lib/sha256-stream.ts']) {
    assert.doesNotMatch(app(file), /quick-crypto|nitro-modules/, file);
  }
  const kotlin = app('modules/erevos-core/android/src/main/java/expo/modules/erevoscore/ErevosCoreModule.kt');
  for (const call of ['gcmSeal', 'gcmOpen', 'sha256', 'sha256Start', 'sha256Add', 'sha256End', 'pbkdf2Sha256']) {
    assert.match(kotlin, new RegExp(`Function\\("${call}"\\)`), call);
  }
  const jni = readFileSync(new URL('../../crates/erevos-ffi/src/android.rs', import.meta.url), 'utf8');
  assert.match(jni, /ErevosCoreNative_pbkdf2Sha256 =>/);
  // AES-GCM is Android's own, with the CPU's AES: aes 0.8 in Rust would be software on the phone (FABLE! α1).
  assert.match(kotlin, /Cipher\.getInstance\("AES\/GCM\/NoPadding"\)/);
  assert.doesNotMatch(jni, /gcmSeal|gcmOpen|_sha256 =>/);
  assert.match(kotlin, /MessageDigest\.getInstance\("SHA-256"\)\.digest\(data\)/);
});
