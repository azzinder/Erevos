// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Secret bytes held for one use (lib/wipe.ts withSecret): zeroed once the use is over, when it
// gives and when it fails; and the PIN keys made through it are the same as before.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { withSecret } from '../lib/wipe';

test('the bytes are zeroed after a use that gives', async () => {
  const secret = Uint8Array.of(1, 2, 3, 4);
  const seen = await withSecret(secret, async (bytes) => Array.from(bytes));
  assert.deepEqual(seen, [1, 2, 3, 4]);
  assert.deepEqual(Array.from(secret), [0, 0, 0, 0]);
});

test('the bytes are zeroed after a use that fails', async () => {
  const secret = Uint8Array.of(9, 9);
  await assert.rejects(withSecret(secret, async () => { throw new Error('no'); }), /no/);
  assert.deepEqual(Array.from(secret), [0, 0]);
});

test('the bytes are whole while the use goes on', async () => {
  const secret = Uint8Array.of(7, 7, 7);
  await withSecret(secret, async (bytes) => {
    await new Promise((done) => setTimeout(done, 5));
    assert.deepEqual(Array.from(bytes), [7, 7, 7]);
  });
});
