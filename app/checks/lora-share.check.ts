// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A radio's settings given to others as a code (lib/lora-share.ts), and why a message over LoRa did not go (lib/lora-sent.ts).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { packetKey, type LoraSent } from '../lib/lora';
import { loraSent, loraSentFrom, loraWhy } from '../lib/lora-sent';
import { changeTo, radioCode, radioDiffers, readRadioCode, type RadioCode } from '../lib/lora-share';
import { airOf, fromRadio, loraWith, readFromRadio } from '../lib/meshtastic';

const OURS: RadioCode = { air: { region: 3, preset: 1, modem: 0, bandwidth: 0, spread: 0, coding: 0, slot: 0 }, hops: 3, channel: '' };

test('a code is read back as given, also inside a message, and says no channel name', () => {
  const code = radioCode({ ...OURS, channel: 'Mountain' });
  assert.doesNotMatch(code, /Mountain/);
  const read = readRadioCode(`Βάλε αυτό στο radio: ${code}, τα λέμε πάνω`)!;
  assert.deepEqual([read.air, read.hops], [OURS.air, 3]);
  assert.deepEqual(radioDiffers({ ...OURS, channel: 'Mountain' }, read), { air: false, region: false, channel: false, hops: false });
  assert.equal(radioDiffers(OURS, read).channel, true);
});

test('what makes no sense is no code: a region of none, numbers past the end, no preset and nothing in its place', () => {
  for (const bad of ['', 'EREVOS-LORA:1:0.1.0.0.0.0.0:3:0', 'EREVOS-LORA:1:3.1.99.0.0.0.0:3:0', 'EREVOS-LORA:1:3.0.0.0.0.0.0:3:0', 'EREVOS-LORA:1:3.1.0.0.0.0.0:9:0', 'EREVOS-LORA:1:3.1.0.0.0.0.0:0:0', 'EREVOS-LORA:2:3.1.0.0.0.0.0:3:0', 'EREVOS-LORA:1:3.1.0.0.0.0:3:0'])
    assert.equal(readRadioCode(bad), null, bad);
});

test('taken, the radio has what theirs has; the region is set only if it differs, as that sets the power too', () => {
  const said = readFromRadio(fromRadio.lora(3, 3, true, 10)) as { bytes: Uint8Array };
  const theirs = readRadioCode(radioCode({ air: { ...OURS.air, modem: 6, slot: 20 }, hops: 5, channel: '' }))!;
  const change = changeTo(OURS, theirs);
  assert.equal('region' in change, false);
  const after = loraWith(said.bytes, change);
  assert.deepEqual(airOf(after), { ...OURS.air, modem: 6, slot: 20 });
  const read = (readFromRadio(fromRadio.config(6, after)) as unknown) as { txPower: number; hopLimit: number };
  assert.deepEqual([read.txPower, read.hopLimit], [10, 5], 'the power kept');
  assert.equal(changeTo({ ...OURS, air: { ...OURS.air, region: 1 } }, theirs).region, 3);
  // Twice is as once.
  assert.deepEqual(airOf(loraWith(after, change)), airOf(after));
});

test('why it did not go: what the person can change first; nothing once another radio passed it on', () => {
  const packet = new Uint8Array(40).fill(7);
  let state: LoraSent | null = 'unheard';
  let error = 0;
  loraSentFrom((key) => (key === packetKey(packet) ? state : null), () => error);
  loraSent('tag', [packet]);
  const up = { status: 'up', region: 3, transmits: true };
  assert.match(loraWhy('tag', { ...up, status: 'down' }), /not linked/);
  assert.match(loraWhy('tag', { ...up, region: 0 }), /no region/);
  assert.match(loraWhy('tag', { ...up, transmits: false }), /only listen/);
  assert.match(loraWhy('tag', up), /other settings/);
  error = 6;
  assert.match(loraWhy('tag', up), /no channel/);
  error = 77;
  assert.match(loraWhy('tag', up), /77/);
  state = 'passed';
  assert.equal(loraWhy('tag', { ...up, status: 'down' }), '');
  assert.equal(loraWhy('another', up), '');
});
