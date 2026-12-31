// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A rest from looking for phones nearby (lib/nearby-rest.ts), Battery Saver, and Bluetooth's long range.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock, test } from 'node:test';

import { farBluetooth, onRest, rest, REST_MS, restSeen, restUntil } from '../lib/nearby-rest';
import './secure-memory';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('a rest ends by itself, a second takes the place of the first, and one can be ended early', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  try {
    let told = 0;
    const stop = onRest(() => (told += 1));
    rest(REST_MS[0]);
    assert.equal(restUntil(), 1_000_000 + REST_MS[0]);
    rest(REST_MS[1]);
    mock.timers.tick(REST_MS[0] + 1000);
    assert.ok(restUntil() > 0, 'the end of the first does not end the second');
    assert.equal(told, 2);
    mock.timers.tick(REST_MS[1]);
    assert.equal(restUntil(), 0);
    assert.equal(told, 3, 'told once as it ended');
    rest(REST_MS[0]);
    rest(0);
    assert.equal(restUntil(), 0);
    mock.timers.tick(REST_MS[0] * 2);
    assert.equal(told, 5, 'nothing more from the timer of a rest ended early');
    stop();
  } finally {
    mock.timers.reset();
  }
});

test('the phone slept past the end, timer and all: over as Erevos shows again', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 5_000_000 });
  try {
    let told = 0;
    const stop = onRest(() => (told += 1));
    rest(REST_MS[0]);
    restSeen();
    assert.equal(told, 1, 'not over yet');
    mock.timers.setTime(5_000_000 + REST_MS[0] + 1);
    told = 0;
    restSeen();
    assert.equal(restUntil(), 0);
    stop();
  } finally {
    mock.timers.reset();
  }
});

test('the links: at rest unless a screen needs them; quieter with Battery Saver; long range off at first', async () => {
  assert.equal(await farBluetooth.load(), false);
  const links = read('lib/nearby-links.ts');
  assert.match(links, /linksUp = \(\(on && !restUntil\(\)\) \|\| held > 0\) && !paused;/);
  assert.match(links, /setLinksQuiet\(AppState\.currentState !== 'active' \|\| linksSaver\(\) \|\|/);
  assert.match(links, /stopSaver\(\);\s+stopRest\(\);\s+stopFar\(\);/);
});

test('long range is beside the ordinary Bluetooth, never in its place, and no phone is dialed twice', () => {
  const link = read('modules/erevos-radio/android/src/main/java/expo/modules/erevosradio/BleLink.kt');
  assert.match(link, /if \(!farWanted \|\| quiet \|\| beacon == null\) return/);
  assert.match(link, /if \(now - \(heardNear\[nonce\] \?: 0L\) < NEAR_MS\) return/);
  assert.match(link, /if \(linked != null && \(pipes\.containsKey\(linkId\(linked\)\) \|\| dialing\.containsKey\(linked\)\)\) return/);
  const far = read('modules/erevos-radio/android/src/main/java/expo/modules/erevosradio/BleFar.kt');
  assert.match(far, /setIncludeDeviceName\(false\)/);
  assert.match(far, /catch \(e: IllegalArgumentException\)/);
});
