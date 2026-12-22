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
  // As it counts now (lockAfterNow): «At once» waits as 30 seconds did while Erevos itself picks a
  // photo or file, and on Android only once Erevos is out of sight, never under a dialog.
  assert.match(layout, /const lockAfterNow = \(\) => \(relockAfter\(\) === 0 && \(isPicking\(\) \|\| leftPicking\) \? RELOCK_DEFAULT : relockAfter\(\)\);/);
  // How it left counts on its return too: a pick may settle before Erevos is in front again. Kept
  // at the module's own listener, made before any screen's, so it is set before they ask.
  assert.match(layout, /let leftPicking = false;\nAppState\.addEventListener\('change', \(state\) => \{\n\s+if \(state === 'background'\) leftPicking = isPicking\(\);\n[^]*?\n\}\);/);
  assert.ok(layout.indexOf('let leftPicking') < layout.indexOf('export default'));
  assert.match(layout, /const onlyOutOfSight = \(\) => lockAfterNow\(\) === 0 && Platform\.OS === 'android' && hasCurtain\(\);/);
  assert.equal(layout.match(/lockAfterNow\(\)/g)?.length, 7);
  assert.match(layout, /const after = onlyOutOfSight\(\) \? RELOCK_DEFAULT : lockAfterNow\(\);\n\s+forgetKnownNamesAfter\(after\);\n\s+collectionLockAfter\(after\);/);
  assert.match(layout, /setTimeout\(lockAway, lockAfterNow\(\)\)/);
  assert.match(layout, /if \(onlyOutOfSight\(\)\) \{\n\s+if \(!curtainDown\(\)\) \{\n\s+lockTimer = setTimeout\(lockAway, OUT_OF_SIGHT_EVERY_MS\);/);
  assert.match(layout, /lockAfterNow\(\)\) \|\| \(onlyOutOfSight\(\) && back === null\)\) \{/);
  // The phone's cover is armed with the time chosen: what Erevos does on its return decides.
  assert.match(layout, /armCurtain\(holds \? null : relockAfter\(\), ground\)/);
  const security = readFileSync(new URL('../app/security.tsx', import.meta.url), 'utf8');
  assert.match(security, /RELOCK_CHOICES\.map/);
  assert.match(security, /saveRelockAfter\(ms\)/);
});
