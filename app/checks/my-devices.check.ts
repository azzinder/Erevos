// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// My devices (12-13): what each linked device is said to have, by kind, from what the phone truly
// knows. «The same» only on the device's own word to the phone's last ask (lib/devices.ts `here`
// with `p`, `had`); the link itself is tried in devices.check.ts.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { clockOf, type DeviceNow, moodOf, OPEN_FOR, overallOf, sharesOf } from '../lib/device-state';
import { encodeOne, Parts } from '../lib/link-wire';

const NOW = 1_800_000_000_000;
const base: DeviceNow = { linked: true, heard: NOW - 60_000, history: null, same: 0, waits: 0, behind: 0, full: false, files: 0 };
const opts = { settings: true, sms: null, collection: null, accounts: false };

test('the same only once the device said so; otherwise sent, not confirmed', () => {
  const sent = sharesOf(base, opts);
  assert.deepEqual(sent.map((s) => s.kind), ['chats', 'contacts', 'files', 'settings']);
  assert.ok(sent.every((s) => s.tone === 'waits' && s.words === 'Sent, not confirmed yet'));
  assert.deepEqual(overallOf(base, sent, NOW), { tone: 'waits', words: 'Not confirmed yet' });
  const said = { ...base, same: NOW - 5_000 };
  const same = sharesOf(said, opts);
  assert.ok(same.every((s) => s.tone === 'ok' && s.words.startsWith('The same · ')));
  assert.equal(overallOf(said, same, NOW).words, 'All the same');
});

test('what the phone knows for sure wins: history coming, files not taken, an outbox behind, nothing linked yet', () => {
  const coming = sharesOf({ ...base, same: NOW, history: { done: 40 } }, opts);
  assert.deepEqual([coming[0].tone, coming[0].words], ['coming', 'Coming · 40 so far']);
  assert.equal(overallOf({ ...base, history: { done: 40 } }, coming, NOW).words, 'Bringing over…');
  const files = sharesOf({ ...base, same: NOW, files: 2 }, opts);
  assert.equal(files[2].tone, 'waits');
  const behind = { ...base, same: 0, behind: NOW - 3_600_000, full: true };
  const late = sharesOf(behind, opts);
  assert.ok(late.every((s) => s.tone === 'warn'));
  assert.equal(overallOf(behind, late, NOW).tone, 'warn');
  assert.equal(moodOf(behind, NOW), 'problem');
  const linking = { ...base, linked: false };
  assert.ok(sharesOf(linking, opts).every((s) => s.words === 'Waits for the link'));
  assert.equal(overallOf(linking, sharesOf(linking, opts), NOW).words, 'Linking…');
});

test('what does not go is said so, and never counts against all the same', () => {
  const said = { ...base, same: NOW };
  const shares = sharesOf(said, { settings: false, sms: false, collection: true, accounts: false });
  assert.deepEqual(shares.map((s) => [s.kind, s.tone]), [['chats', 'ok'], ['contacts', 'ok'], ['files', 'ok'], ['settings', 'off'], ['sms', 'off'], ['collection', 'ok']]);
  assert.equal(overallOf(said, shares, NOW).words, 'All the same');
  assert.ok(sharesOf(base, { ...opts, accounts: true }).some((s) => s.kind === 'accounts'));
});

test('away (closed a while) is not a problem: closed, and it gets what is new once it opens (FABLE! φ1)', () => {
  const away = { ...base, heard: NOW - 4 * 3_600_000, behind: NOW - 4 * 3_600_000, full: false };
  assert.equal(moodOf(away, NOW), 'closed');
  const shares = sharesOf(away, opts);
  assert.ok(shares.every((s) => s.tone === 'waits' && s.words === 'It gets what is new once it opens'));
  const overall = overallOf(away, shares, NOW);
  assert.equal(overall.tone, 'off');
  assert.match(overall.words, /^Closed since /);
});

test('a time from another day says the day (FABLE! ν1)', () => {
  const today = new Date(2026, 11, 13, 15, 0).getTime();
  assert.doesNotMatch(clockOf(today - 3_600_000, today), /\s.*\s/);
  assert.notEqual(clockOf(today - 2 * 86_400_000, today), clockOf(today - 2 * 86_400_000 + 2 * 86_400_000, today));
  assert.ok(clockOf(today - 2 * 86_400_000, today).length > clockOf(today - 3_600_000, today).length);
});

test('the device page says the rest is the same only when it is (FABLE! φ2)', () => {
  const src = readFileSync(new URL('../app/devices.tsx', import.meta.url), 'utf8');
  assert.match(src, /shares\.every\(\(s\) => s\.tone === 'warn' \|\| s\.tone === 'ok' \|\| s\.tone === 'off' \|\| s\.tone === 'info'\) && shares\.some\(\(s\) => s\.tone === 'ok'\)\s*\? t\('\{what\}\. Everything else is the same/);
});

test("Erevos+'s accounts line is words only: it neither waits nor keeps «All the same» away (SYNC-STATUS-01)", () => {
  const plus = { ...opts, accounts: true };
  const shares = sharesOf(base, plus);
  assert.equal(shares.find((s) => s.kind === 'accounts')?.tone, 'info');
  const same = { ...base, same: NOW, waits: 0 };
  assert.equal(overallOf(same, sharesOf(same, plus), NOW).words, overallOf(same, sharesOf(same, opts), NOW).words);
});

test('open while heard within its beat, closed after', () => {
  assert.equal(moodOf(base, NOW), 'open');
  const old = { ...base, heard: NOW - OPEN_FOR - 1 };
  assert.equal(moodOf(old, NOW), 'closed');
  assert.match(overallOf(old, sharesOf(old, opts), NOW).words, /^Closed since /);
});

test('the ask and the answer go over the link, and an envelope without a number asks nothing', () => {
  const parts = new Parts();
  const round = (said: object) => parts.take('a', encodeOne(said as never, null)!);
  assert.deepEqual(round({ k: 'here', p: 7 }), { k: 'here', p: 7 });
  assert.deepEqual(round({ k: 'had', p: 7 }), { k: 'had', p: 7 });
  assert.deepEqual(round({ k: 'here' }), { k: 'here' });
  assert.equal(round({ k: 'had', p: 'x' }), null);
  assert.equal(round({ k: 'had', p: 0 }), null);
  const src = readFileSync(new URL('../lib/devices.ts', import.meta.url), 'utf8');
  assert.match(src, /const same = peer\.behind \? 0 : this\.data\.primary \? \(peer\.hadAt \?\? 0\) : peer\.probe && peer\.had === peer\.probe && !peer\.after \? \(peer\.hadAt \?\? 0\) : 0;/);
  assert.match(src, /case 'had': \{[\s\S]{0,200}said\.p === now\.probe/);
});
