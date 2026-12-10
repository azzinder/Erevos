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
import { watchAppEvents } from '../lib/debug-log-events';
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
