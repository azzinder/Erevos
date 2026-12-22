// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Whoever knows one password does not guess at the other with no wait: a right password takes
// back only its own count, and wrong ones are let go of with time. (12-21 AI-assisted security
// review.)
import assert from 'node:assert/strict';
import nodeCrypto from 'node:crypto';
import { test } from 'node:test';

import { nodeStyleGcm, randomBytes, setGcm, setHardCost, setPbkdf2, webCryptoPbkdf2 } from '../lib/crypto';
import { loadLockConfig, setLockPassword, unlock } from '../lock/config';
import { failsLeft, FORGET_MS, FREE_TRIES, LockedOutError, setUptimeForChecks } from '../lock/tries';
import { store } from './secure-memory';

setHardCost({ m: 64, t: 1 });
setPbkdf2(webCryptoPbkdf2()!);
setGcm(nodeStyleGcm(nodeCrypto));

async function twoSpaces() {
  store.clear();
  await setLockPassword(0, 'real-1111', randomBytes(32));
  await setLockPassword(1, 'second-2222', randomBytes(32));
}

test('guesses at one password, with the other known and typed in between, come to a wait', async () => {
  let up = 0;
  setUptimeForChecks(() => ({ up, boot: 'one' }));
  await twoSpaces();
  let now = Date.now();
  let wrong = 0;
  let waited = false;
  try {
    for (let round = 0; round < 10; round++) {
      for (let i = 0; i < 4; i++) {
        up += 1;
        assert.equal(await unlock(await loadLockConfig(), `guess-${round}-${i}`, now++), null);
        wrong++;
      }
      up += 1;
      assert.equal((await unlock(await loadLockConfig(), 'second-2222', now++))?.space, 1);
    }
  } catch (error) {
    if (!(error instanceof LockedOutError)) throw error;
    waited = true;
  }
  assert.ok(waited, `${wrong} wrong guesses in a row with no wait`);
  assert.ok(wrong <= FREE_TRIES);
  setUptimeForChecks(null);
});

test('a right password ends the wait, and wrong ones are let go of one an hour', async () => {
  let up = 0;
  setUptimeForChecks(() => ({ up, boot: 'one' }));
  await twoSpaces();
  // Setting the two passwords counted twice (each is compared with the others): let go of first.
  up += 2 * FORGET_MS;
  let now = Date.now();
  for (let i = 0; i < FREE_TRIES; i++) assert.equal(await unlock(await loadLockConfig(), `slip-${i}`, now++), null);
  await assert.rejects(unlock(await loadLockConfig(), 'real-1111', now++), LockedOutError);
  // The wait over, the right one opens.
  up += 31_000;
  assert.equal((await unlock(await loadLockConfig(), 'real-1111', now++))?.space, 0);
  // The wrong ones before it still count: the very next wrong one waits, and longer.
  assert.equal(await unlock(await loadLockConfig(), 'slip-again', now++), null);
  await assert.rejects(unlock(await loadLockConfig(), 'real-1111', now++), LockedOutError);
  // Hours later they are forgotten: five free tries again.
  up += 10 * FORGET_MS;
  for (let i = 0; i < FREE_TRIES - 1; i++) assert.equal(await unlock(await loadLockConfig(), `later-${i}`, now++), null);
  assert.equal((await unlock(await loadLockConfig(), 'real-1111', now++))?.space, 0);
  assert.equal(failsLeft(7, 3 * FORGET_MS + 5), 4);
  assert.equal(failsLeft(2, 9 * FORGET_MS), 0);
  setUptimeForChecks(null);
});

test('strict base64 takes only the one way a value is written', async () => {
  const { fromBase64Strict, fromBase64UrlStrict, toBase64, toBase64Url } = await import('../lib/crypto');
  for (const length of [0, 1, 2, 3, 31, 32, 33, 100]) {
    const bytes = randomBytes(length);
    assert.deepEqual(fromBase64Strict(toBase64(bytes)), bytes);
    assert.deepEqual(fromBase64Strict(toBase64(bytes).replace(/=+$/, '')), bytes);
    assert.deepEqual(fromBase64UrlStrict(toBase64Url(bytes)), bytes);
  }
  // Letters that are not base64, a text cut short, spare bits set, padding in the wrong place.
  for (const bad of ['AAA*', 'AA A', 'A', 'AAAAA', 'AB', 'AAB', 'AA=', 'A===', 'AA==AA', 'AAAA=']) assert.equal(fromBase64Strict(bad), null, bad);
  assert.equal(fromBase64UrlStrict('AA+/'), null);
  assert.equal(fromBase64UrlStrict('AA=='), null);
});
