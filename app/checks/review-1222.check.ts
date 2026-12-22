// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Linking another device (app/devices.tsx): nothing is linked while whether Erevos has a password
// lock cannot be read, and what one device was brought is not the start of the next one's choice.
// (12-22 AI-assisted code review.)
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { loadLockConfig, lockNow } from '../lock/config';
import { store } from './secure-memory';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const slot = { salt: 'aa', iter: 1, check: 'bb', key: 'cc' };

test('whether there is a password lock: none, one, or not to be read, as when it is damaged', async () => {
  store.delete('erevos.lock');
  assert.equal(await lockNow(), 'none');
  store.set('erevos.lock', JSON.stringify({ slots: [], direct: null, iter: 1 }));
  assert.equal(await lockNow(), 'none');
  store.set('erevos.lock', JSON.stringify({ slots: [slot], direct: 0, iter: 1 }));
  assert.equal(await lockNow(), 'none', 'a space that opens by itself');
  store.set('erevos.lock', JSON.stringify({ slots: [slot], direct: null, iter: 1 }));
  assert.equal(await lockNow(), 'password');
  for (const damaged of ['{"slots":[{"salt"', '{"slots":[{}]}', '{}', 'null']) {
    store.set('erevos.lock', damaged);
    assert.equal(await lockNow(), 'unread', damaged);
    // Elsewhere it reads as before.
    assert.deepEqual((await loadLockConfig()).slots, []);
  }
  // The keystore that does not answer.
  const get = store.get.bind(store);
  store.get = () => {
    throw new Error('keystore closed');
  };
  try {
    assert.equal(await lockNow(), 'unread');
  } finally {
    store.get = get;
    store.delete('erevos.lock');
  }
});

test('Link reads the lock as it is tapped, and goes on only with none or its password', () => {
  const owner = read('components/owner-check.tsx');
  const passes = owner.slice(owner.indexOf('const passes = async'), owner.indexOf('const field ='));
  assert.match(passes, /const lock = await lockNow\(\);/);
  assert.match(passes, /if \(lock !== 'password'\) return lock === 'none';/);
  assert.doesNotMatch(owner, /loadLockConfig/);
  // Both ways to link ask it.
  const devices = read('app/devices.tsx');
  assert.match(devices, /if \(!\(await owner\.passes\(\)\)\) return;/);
  assert.match(devices, /allow=\{owner\.passes\}/);
});

test('the messages to bring over start from now on for each device, whatever another was brought', () => {
  const devices = read('app/devices.tsx');
  assert.match(devices, /useState<Period>\('none'\)/);
  assert.match(devices, /if \(!again\) setPeriod\('none'\);\n  \}, \[again\]\);/);
  assert.match(devices, /setAgain\(null\);\n    setPeriod\('none'\);\n  \}, \[asked, quick\]\);/);
  // Erevos+ says the accounts go as well.
  assert.match(devices, /EDITION === 'plus' && !place \? `\$\{t\('This space’s Matrix, XMPP and Nostr accounts go to it too/);
});
