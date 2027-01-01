// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A file on its way to the server held the whole app still for about a second at each megabyte: the
// channel to the server was sealed in JavaScript, and React Native's WebSocket wrote base64 in
// JavaScript too. On the phone both are native now (lib/core-crypto.ts, lib/socket-base64.ts): what
// is held here is that a file's pieces go through the core both ways, that a core which seals
// otherwise is never used, and that the WebSocket's library is the one changed.
// The part through a real relay is skipped, with a note, when the core or the relay is not built.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { createCipheriv, createDecipheriv } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { after, test } from 'node:test';

import { bytesSource, filesCleared, offerRef, readFile, sendFile, takeFile } from '../lib/attachments';
import { setCore, type Core } from '../lib/core';
import { setupCoreCrypto } from '../lib/core-crypto';
import { channelOpen, channelSeal, countBytes, randomBytes, sameBytes, setChannelCrypt } from '../lib/crypto';
import { dropKeptLines, relayKey } from '../lib/relay';
import { nativeSocketBase64, type Base64Js } from '../lib/socket-base64';
import './files-memory';
import { ready as relayReady, relayNote, startRelay } from './real-relay';

const MIB = 1 << 20;
const used = { sealed: 0, opened: 0 };

/** The call as the Android module gives it, made with Node's crypto; `wrong` spoils it. */
function core(wrong?: 'seal' | 'open' | 'count'): Core {
  return {
    channelCrypt(key: Uint8Array, count: Uint8Array, seal: Uint8Array, data: Uint8Array) {
      const nonce = new Uint8Array(12);
      nonce.set(wrong === 'count' ? count.subarray(0, 4) : count);
      if (seal[0] === 1) {
        used.sealed += data.length;
        const cipher = createCipheriv('chacha20-poly1305', key, nonce, { authTagLength: 16 });
        const out = new Uint8Array(Buffer.concat([cipher.update(data), cipher.final(), cipher.getAuthTag()]));
        if (wrong === 'seal') out[0] ^= 1;
        return out;
      }
      used.opened += data.length;
      const end = data.length - 16;
      const decipher = createDecipheriv('chacha20-poly1305', key, nonce, { authTagLength: 16 });
      if (wrong === 'open') return new Uint8Array(decipher.update(data.subarray(0, end)));
      decipher.setAuthTag(data.subarray(end));
      return new Uint8Array(Buffer.concat([decipher.update(data.subarray(0, end)), decipher.final()]));
    },
  } as unknown as Core;
}

function reset(): void {
  setChannelCrypt(null);
  used.sealed = 0;
  used.opened = 0;
}
after(() => {
  reset();
  dropKeptLines();
});

test('the core seals the channel to a server as the JavaScript one does, and is used', () => {
  reset();
  const key = randomBytes(32);
  const data = randomBytes(5000);
  const before = channelSeal(key, 300, data);
  setupCoreCrypto(core());
  used.sealed = 0;
  used.opened = 0;
  assert.deepEqual(channelSeal(key, 300, data), before);
  assert.deepEqual(channelOpen(key, 300, before), data);
  assert.deepEqual(used, { sealed: 5000, opened: 5016 });
  assert.throws(() => channelOpen(key, 301, before));
  assert.deepEqual([...countBytes(2 ** 32 + 258)], [2, 1, 0, 0, 1, 0, 0, 0]);
});

test('a core that seals, opens or counts otherwise is never used, nor is one without the call', () => {
  for (const wrong of ['seal', 'open', 'count', 'none'] as const) {
    reset();
    setupCoreCrypto(wrong === 'none' ? ({} as Core) : core(wrong));
    used.sealed = 0;
    const key = randomBytes(32);
    const data = randomBytes(2000);
    assert.deepEqual(channelOpen(key, 2 ** 33, channelSeal(key, 2 ** 33, data)), data, wrong);
    assert.equal(used.sealed, 0, wrong);
  }
});

test('the Android module gives the call, by the core’s own name for it', () => {
  const kotlin = readFileSync(new URL('../modules/erevos-core/android/src/main/java/expo/modules/erevoscore/ErevosCoreModule.kt', import.meta.url), 'utf8');
  const jni = readFileSync(new URL('../../crates/erevos-ffi/src/android.rs', import.meta.url), 'utf8');
  // At once, not a promise: the messages of a channel go in turn.
  assert.match(kotlin, /^ {4}Function\("channelCrypt"\)/m);
  assert.match(kotlin, /external fun channelCrypt\(key: ByteArray, count: ByteArray, seal: ByteArray, data: ByteArray\)/);
  assert.match(jni, /ErevosCoreNative_channelCrypt => crate::channel_crypt, key, count, seal, data\)/);
});

test('React Native’s WebSocket writes and reads base64 natively', () => {
  // The library its WebSocket takes is the one the app changes, and is asked by name at each call.
  const own = createRequire(import.meta.url);
  const theirs = createRequire(own.resolve('react-native/package.json'));
  assert.equal(theirs.resolve('base64-js'), own.resolve('base64-js'));
  const socket = readFileSync(theirs.resolve('./Libraries/WebSocket/WebSocket.js'), 'utf8');
  assert.match(socket, /base64\.toByteArray\(ev\.data\)\.buffer/);
  assert.match(socket, /sendBinary\(binaryToBase64\(data\)/);
  assert.match(readFileSync(theirs.resolve('./Libraries/Utilities/binaryToBase64.js'), 'utf8'), /return base64\.fromByteArray\(/);

  const library = { ...(own('base64-js') as Base64Js) };
  const asked = { encode: 0, decode: 0 };
  nativeSocketBase64(library, {
    encode: (bytes) => {
      asked.encode++;
      return Buffer.from(bytes).toString('base64');
    },
    decode: (text) => {
      asked.decode++;
      if (text.includes('!')) throw new Error('not base64');
      return new Uint8Array(Buffer.from(text, 'base64'));
    },
  });
  for (const length of [0, 1, 47, 48, 49, 100_000]) {
    const bytes = randomBytes(length);
    const text = library.fromByteArray(bytes);
    assert.equal(text, Buffer.from(bytes).toString('base64'));
    assert.ok(sameBytes(library.toByteArray(text), bytes));
  }
  assert.deepEqual(asked, { encode: 3, decode: 4 });
});

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const coreReady = existsSync(built);
if (coreReady) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
} else console.log('Skipping a file through a real relay: build the core first with node checks/build-core.mjs');
relayNote('a file through a real relay, sealed by the core');

test('a file of some megabytes goes and comes sealed by the core', { skip: !relayReady || !coreReady }, async () => {
  reset();
  setupCoreCrypto(core());
  const token = 'token-of-this-phone';
  const relay = { url: await startRelay(true, token), token };
  await relayKey(relay);
  used.sealed = 0;
  used.opened = 0;
  const bytes = new Uint8Array(3 * MIB).map((_, i) => (i * 31) & 255);
  const { offer } = await sendFile(relay, bytesSource(bytes), { name: 'a.bin', mime: 'application/octet-stream', kind: 'file' });
  assert.ok(used.sealed > 3 * MIB, `sealed by the core: ${used.sealed}`);
  const taken = await takeFile(relay, offerRef(offer));
  await filesCleared();
  assert.ok(used.opened > 3 * MIB, `opened by the core: ${used.opened}`);
  assert.ok(sameBytes((await readFile(taken))!, bytes));
});
