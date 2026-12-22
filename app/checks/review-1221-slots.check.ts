// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The keystore's lists of values: two changes at once lose neither, and with the password lock on
// no space's key is left lying there after a start. (12-21 AI-assisted security review.)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { randomBytes, toHex } from '../lib/crypto';
import { hardenLock, loadLockConfig } from '../lock/config';
import { loadOpenKey, saveOpenKey } from '../lock/keys';
import { phone, wipe } from './review-1221-common';
import { keyHex } from './key-hex';

test('two keys saved at once are both kept', async () => {
  wipe();
  const [a, b] = [randomBytes(32), randomBytes(32)];
  await Promise.all([saveOpenKey(0, a), saveOpenKey(1, b)]);
  assert.equal(keyHex(await loadOpenKey(0)), toHex(a));
  assert.equal(keyHex(await loadOpenKey(1)), toHex(b));
});

test('with the password lock on, a key left in the keystore goes at the next start', async () => {
  wipe();
  await phone();
  const config = await loadLockConfig();
  assert.ok(config.slots.length > 0 && config.direct === null, 'the lock is on');
  // As when Erevos closed between writing the lock and taking the key out.
  const left = randomBytes(32);
  await saveOpenKey(0, left);
  await hardenLock();
  assert.notEqual(keyHex(await loadOpenKey(0)), toHex(left));
});
