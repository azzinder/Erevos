// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The delivery check code (lib/check-code.ts) is the server's own (crates/erevos-relay/src/queue.rs
// check_code, the same two codes in its test), and takes nothing but a sender id.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { checkCode } from '../lib/check-code';

const hex = (bytes: number[]) => bytes.map((b) => b.toString(16).padStart(2, '0')).join('');

test('the code is the server’s, for the same sender id', () => {
  assert.equal(checkCode(hex(Array.from({ length: 24 }, (_, i) => i))), 'CS86-CXF9');
  assert.equal(checkCode(hex(Array(24).fill(0xff))), 'SCCZ-2WB7');
  assert.equal(checkCode(hex(Array(24).fill(0xff)).toUpperCase()), 'SCCZ-2WB7');
});

test('no code without a whole sender id', () => {
  assert.equal(checkCode(''), null);
  assert.equal(checkCode(null), null);
  assert.equal(checkCode(undefined), null);
  assert.equal(checkCode('ab'.repeat(23)), null);
  assert.equal(checkCode('zz'.repeat(24)), null);
});
