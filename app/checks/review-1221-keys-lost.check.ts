// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A keystore that lost Erevos's keys is not a first start: the start tells the two apart, so that
// the owner is told before anything is written over what is still there. (12-21 AI-assisted
// security review.)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadLockConfig } from '../lock/config';
import { keysLost, markStart, startMark } from '../lock/start-mark';
import { files, phone, store, wipe } from './review-1221-common';

const locked = async () => {
  const config = await loadLockConfig();
  return config.direct !== null || config.slots.length > 0;
};

test('a phone that never had Erevos starts as new', async () => {
  wipe();
  assert.equal(await keysLost(await locked(), true), false);
});

test('a lock that was on and is gone with the keystore is told apart from a first start', async () => {
  wipe();
  await phone();
  assert.deepEqual(await startMark(), { set: false, lock: true });
  assert.equal(await keysLost(await locked(), false), false);
  // The keystore gives nothing back any more; the files are all still there.
  store.clear();
  assert.equal(await locked(), false);
  assert.equal(await keysLost(await locked(), true), true);
  // Its owner read it and went on: as new from then.
  await markStart({ set: false, lock: false });
  for (const name of [...files.keys()]) if (name.startsWith('erevos-page-')) files.delete(name);
  assert.equal(await keysLost(await locked(), true), false);
});

test('an Erevos from before the mark: pages of messages with no key say the same', async () => {
  wipe();
  await phone();
  store.clear();
  files.delete('erevos-start');
  assert.equal(await keysLost(false, true), true);
});
