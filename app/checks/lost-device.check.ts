// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A lost device, said plainly (#137): a word for each device in Linked devices, the devices
// unlinked lately kept a while to show they were, and what unlinking a lost one does and does not.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { deviceStatus, lostDeviceTold, lostPhoneTold, MAX_GONE, statusLabel, STATUS_TONE, withGone } from '../lib/lost-device';
import { checkedGone } from '../lock/devices-data';

test('each device has a word and a colour', () => {
  assert.equal(deviceStatus({ linked: true }), 'trusted');
  assert.equal(deviceStatus({ linked: false }), 'waiting');
  assert.equal(statusLabel('holds'), 'Holds the account');
  assert.equal(statusLabel('unlinked'), 'Unlinked');
  assert.equal(STATUS_TONE.waiting, 'warning');
  assert.equal(STATUS_TONE.unlinked, 'danger');
});

test('the devices unlinked lately: once each, newest last, five at most, and only well-formed ones read back', () => {
  let gone = withGone(undefined, { id: 'a1', name: 'Old laptop', at: 1 });
  gone = withGone(gone, { id: 'b2', name: 'Office', at: 2 });
  gone = withGone(gone, { id: 'a1', name: 'Old laptop', at: 3 });
  assert.deepEqual(gone.map((d) => d.id), ['b2', 'a1']);
  for (let i = 0; i < 10; i++) gone = withGone(gone, { id: `c${i}`, name: 'x', at: 10 + i });
  assert.equal(gone.length, MAX_GONE);
  assert.equal(gone.at(-1)?.id, 'c9');
  assert.deepEqual(checkedGone([{ id: 'ab', name: 'Laptop', at: 5, extra: 1 }, { id: 'XYZ', name: 'bad', at: 5 }, { id: 'cd', name: 3, at: 5 }, null]), [{ id: 'ab', name: 'Laptop', at: 5 }]);
  assert.deepEqual(checkedGone('nope'), []);
});

test('unlinking a lost device says what it cannot do, and never promises the keys back', () => {
  const lost = lostDeviceTold();
  assert.ok(lost.now.length >= 2 && lost.not.length >= 1);
  assert.match(lost.not.join(' '), /behind its own PIN/);
  const phone = lostPhoneTold();
  assert.match(phone.no.join(' '), /cannot take them back/);
  assert.match(phone.no.join(' '), /cannot unlink other devices/);
  assert.match(phone.steps.join(' '), /backup/);
});

test('the screen: a lost computer is unlinked at once, groups and all; the computer has I lost my phone', () => {
  const screen = readFileSync(new URL('../app/devices.tsx', import.meta.url), 'utf8');
  assert.match(screen, /const unlinkLost = [\s\S]*?links\.unlink\(device\.id, true\)/);
  assert.match(screen, /t\('I lost a device'\)/);
  assert.match(screen, /t\('I lost my phone'\)/);
  // Each linked device says how it is as a whole on its card (My devices, 12-13).
  assert.match(screen, /overall=\{overallOf\(device, shares, now\)\}/);
  const lib = readFileSync(new URL('../lib/devices.ts', import.meta.url), 'utf8');
  // Unlinked from the phone or by the device itself, it is kept a while as gone.
  assert.equal(lib.match(/gone: withGone\(this\.data\.gone, \{ id: peer\.id, name: peer\.name, at: Date\.now\(\)/g)?.length, 2);
  // One the server did not take the word for keeps it, and is told again later (12-21 review).
  assert.match(lib, /\.\.\.\(!told && unsaid\.length > 0 \? \{ bye: \{ packets: unsaid\.slice\(0, 4\), at: peer\.at \} \} : \{\}\)/);
  assert.match(lib, /this\.data\.gone\?\.some\(\(g\) => g\.bye\)\) this\.act\(\(\) => this\.sayByes\(\)\)/);
});
