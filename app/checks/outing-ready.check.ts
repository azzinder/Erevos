// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Ready to go? before an outing (#142, lib/outing-ready.ts): never ready with a map missing, coming
// or there in part; where you are found lately; the radio, when there is one, linked with its region.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { HERE_FRESH, outingReadiness } from '../lib/outing-ready';

const now = 10_000_000;
const base = {
  maps: { kind: 'ready' as const },
  here: { at: now - 60_000 },
  radio: { address: 'AA:BB', status: 'up', region: 3 },
  members: { in: 2, invited: 3 },
  lastHeard: now - 120_000,
  timer: false,
  now,
};
const stateOf = (r: ReturnType<typeof outingReadiness>, key: string) => r.items.find((i) => i.key === key)?.state;

test('all there: ready; the notes (timer, battery) never stop it', () => {
  const r = outingReadiness(base);
  assert.equal(r.ready, true);
  assert.equal(stateOf(r, 'timer'), 'note');
  assert.equal(stateOf(r, 'battery'), 'note');
});

test('never ready with a map missing, coming, or there in part', () => {
  assert.equal(outingReadiness({ ...base, maps: { kind: 'fetching', got: 1, of: 2 } }).ready, false);
  assert.equal(outingReadiness({ ...base, maps: { kind: 'missing', size: 9, offers: [], why: 'data', have: 2, need: 3 } }).ready, false);
  assert.equal(outingReadiness({ ...base, maps: { kind: 'missing', size: 0, offers: [], why: 'none' } }).ready, false);
  // No maps chosen: no line for them.
  assert.equal(stateOf(outingReadiness({ ...base, maps: null }), 'maps'), undefined);
});

test('where you are found lately; a radio set up must be linked with its region; none is only said', () => {
  assert.equal(outingReadiness({ ...base, here: null }).ready, false);
  assert.equal(outingReadiness({ ...base, here: { at: now - HERE_FRESH - 1 } }).ready, false);
  assert.equal(outingReadiness({ ...base, radio: { ...base.radio, status: 'down' } }).ready, false);
  assert.equal(outingReadiness({ ...base, radio: { ...base.radio, region: 0 } }).ready, false);
  const none = outingReadiness({ ...base, radio: { address: '', status: 'off', region: null } });
  assert.equal(none.ready, true);
  assert.equal(stateOf(none, 'radio'), 'note');
});

test('the outing screen shows it in place of the loose lines', () => {
  const screen = readFileSync(new URL('../app/outing.tsx', import.meta.url), 'utf8');
  assert.match(screen, /<ReadyCheck outing=\{outing\} now=\{now\} \/>/);
  assert.doesNotMatch(screen, /function OutingReady/);
});
