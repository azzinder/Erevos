// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Every event of the app in the log for testing (lib/debug-log-events.ts): the lock, the network,
// jobs with how long they took, and notes made on the password screen kept for the next space
// opened, each as kinds, outcomes and numbers only. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { randomBytes } from '../lib/crypto';
import { debugLogEntries, lockedNotesWaiting, noteJob, noteWhileLocked, openDebugLog, setDebugLog } from '../lib/debug-log';
import { spaceRelayHomes, watchAppEvents } from '../lib/debug-log-events';
import { networkChanged } from '../lib/network-change';
import { setSpaceGated } from '../lib/space-running';
import { setCurrentSpace } from '../lock/keys';

// lib/network-change.ts waits for the network to settle before it tells.
const NETWORK_SETTLED = 1200;
const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

test('the lock, the network and a job are noted, as words and numbers only', async () => {
  const key = randomBytes(32);
  noteWhileLocked('lock', 'biometric-ok');
  assert.ok(lockedNotesWaiting() >= 1);
  setCurrentSpace(0, key);
  const close = openDebugLog();
  await settle();
  const stop = watchAppEvents();
  try {
    assert.equal(lockedNotesWaiting(), 0);
    await setDebugLog(true);
    setSpaceGated(true);
    setSpaceGated(false);
    networkChanged();
    await new Promise((resolve) => setTimeout(resolve, NETWORK_SETTLED));
    const done = noteJob('maps', 'download');
    done('failed');
    done('ok');
    const said = debugLogEntries().map(([, area, what, more]) => `${area} ${what}${more ? ` ${more}` : ''}`);
    for (const line of ['lock locked', 'lock unlocked', 'net change', 'maps download-start']) assert.ok(said.includes(line), `${line} in ${said.join(' | ')}`);
    const ended = said.filter((line) => line.startsWith('maps download-end'));
    assert.equal(ended.length, 1);
    assert.match(ended[0], /^maps download-end ms=\d+ outcome=failed$/);
  } finally {
    stop();
    await setDebugLog(false);
    close();
    setCurrentSpace(null);
  }
});

test('the events are watched while a space is open, and promises nobody caught are noted', () => {
  const run = readFileSync(new URL('../lib/debug-log-run.ts', import.meta.url), 'utf8');
  assert.match(run, /watchAppEvents\(\)/);
  assert.match(run, /noteUnhandledRejections\(\)/);
});

test('only the space\'s own servers and calls are noted, never a hidden place\'s (FABLE! σ1, κ1, κ2)', () => {
  const homes = spaceRelayHomes({
    url: 'https://Home.example/r/abc/',
    via: '',
    spare: { url: 'https://spare.example/x', token: '', queue: null, more: [{ url: 'https://more.example/y', token: '', queue: null }] },
  });
  assert.deepEqual([...homes].sort(), ['https://home.example/r/abc', 'https://more.example/y', 'https://spare.example/x']);
  const source = readFileSync(new URL('../lib/debug-log-events.ts', import.meta.url), 'utf8');
  // Servers outside the space's own list, and calls of any other place, are skipped.
  assert.match(source, /if \(!own\.has\(home\)\) continue;/);
  assert.match(source, /if \(!shown \|\| !ownCallPlaces\(\)\.has\(shown\.place\)\) return;/);
  assert.match(source, /new Set\(\[spaceCalls, xmppCalls, matrixVoip, \.\.\.addedCallPlaces\]\)/);
  // The end is read from the call shown, which stays a moment after it ends, not from currentCall().
  assert.doesNotMatch(source, /currentCall\(/);
});

test('how fast a server answers is measured for the space\'s own servers only, and never how many times', () => {
  const source = readFileSync(new URL('../lib/debug-log-events.ts', import.meta.url), 'utf8');
  // A hidden place on the same server asks it too: its requests may be among the times, never counted.
  assert.match(source, /if \(own\.has\(home\)\) measured\('net', what, ms, undefined, false\);/);
  // Of the connections, a share only: how many were opened would count what other places opened.
  assert.match(source, /\{ kept: Math\.round\(\(100 \* reused\) \/ \(opened \+ reused\)\) \}/);
  assert.doesNotMatch(source, /measured\('net'[^)]*true\)/);
});
