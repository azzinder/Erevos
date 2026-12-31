// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What the Ways page counts (lib/net-count.ts), and how the call screen says a call goes
// (lib/call-quality.ts wayOf).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { wayOf } from '../lib/call-quality';
import { counted, countsNow, forgetCounts } from '../lib/net-count';

test('what goes and comes is added by its way, and nothing but a number above zero', () => {
  forgetCounts();
  counted('server', 100, 0);
  counted('server', 20, 5);
  counted('tor', 0, 7);
  counted('lora', NaN, -4);
  assert.deepEqual(countsNow().server, { up: 120, down: 5 });
  assert.deepEqual(countsNow().tor, { up: 0, down: 7 });
  assert.deepEqual(countsNow().lora, { up: 0, down: 0 });
});

test('it is kept nowhere, and a space that closes leaves nothing of it to the next', () => {
  counted('nostr', 9, 9);
  forgetCounts();
  for (const { up, down } of Object.values(countsNow())) assert.equal(up + down, 0);
  assert.ok(!/secure|storage|files|fetch/i.test(readFileSync('lib/net-count.ts', 'utf8').replace(/^\/\/.*$/gm, '')));
  assert.match(readFileSync('components/call-host.tsx', 'utf8'), /heardSystem\?\.remove\(\);\n\s+forgetCounts\(\);/);
});

const report = (local: object, remote: object) => {
  const all = [{ id: 't', type: 'transport', selectedCandidatePairId: 'p' }, { id: 'p', type: 'candidate-pair', localCandidateId: 'l', remoteCandidateId: 'r' }, { id: 'l', type: 'local-candidate', ...local }, { id: 'r', type: 'remote-candidate', ...remote }];
  return { forEach: (each: (value: unknown) => void) => all.forEach(each) };
};

test('a call is said to go straight only when it is sure', () => {
  assert.equal(wayOf(report({ candidateType: 'host', address: '192.168.1.2' }, { candidateType: 'host', address: '192.168.1.3' })), 'straight');
  assert.equal(wayOf(report({ candidateType: 'host', address: '2001:db8::1' }, { candidateType: 'host', address: '2001:db8::2' })), 'straight6');
  assert.equal(wayOf(report({ candidateType: 'relay', address: '203.0.113.1' }, { candidateType: 'host', address: '192.168.1.3' })), 'server');
  // Theirs behind a call server, or not known.
  assert.equal(wayOf(report({ candidateType: 'host', address: '192.168.1.2' }, { candidateType: 'relay', address: '203.0.113.1' })), null);
  assert.equal(wayOf(report({ candidateType: 'host', address: '192.168.1.2' }, { candidateType: 'prflx', address: '203.0.113.9' })), null);
  assert.equal(wayOf({ forEach: () => undefined }), null);
});
