// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The time before the lock (lib/relock-after.ts): only the four choices are kept, anything else
// reads as 30 seconds, as before there was a choice; the lock, the cover, the Collection and the
// names of contacts all read it as it is (app/_layout.tsx), and Security offers each choice.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { RELOCK_CHOICES, RELOCK_DEFAULT, relockOf } from '../lib/relock-after';

test('only the four choices are kept; anything else is 30 seconds', () => {
  assert.deepEqual([...RELOCK_CHOICES], [0, 30_000, 60_000, 300_000]);
  assert.equal(RELOCK_DEFAULT, 30_000);
  for (const ms of RELOCK_CHOICES) assert.equal(relockOf(String(ms)), ms);
  for (const kept of [null, '', '45000', '-1', '1e5', 'x', 60_000, '600000']) assert.equal(relockOf(kept), 30_000);
});

test('the lock, its cover, the Collection and the names read the time chosen, each time', () => {
  const layout = readFileSync(new URL('../app/_layout.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(layout, /RELOCK_AFTER_MS|30_000/);
  assert.equal(layout.match(/relockAfter\(\)/g)?.length, 8);
  assert.match(layout, /forgetKnownNamesAfter\(relockAfter\(\)\)/);
  assert.match(layout, /collectionLockAfter\(relockAfter\(\)\)/);
  assert.match(layout, /setTimeout\(lockAway, relockAfter\(\)\)/);
  const security = readFileSync(new URL('../app/security.tsx', import.meta.url), 'utf8');
  assert.match(security, /RELOCK_CHOICES\.map/);
  assert.match(security, /saveRelockAfter\(ms\)/);
});
