// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The account's keys in one place (lib/account-keys.ts): what the chat does with its account's
// secret goes through it, and gives what it gave before. The chats' own checks run it with the
// real core; this one the part that needs none.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { accountKeys } from '../lib/account-keys';
import { ownPacketKey } from '../lib/sealed-packet';

test('the packet key is the one the account gave before', () => {
  const account = new Uint8Array(64).map((_, i) => i);
  const identity = 'ab'.repeat(32);
  assert.deepEqual(accountKeys(account).packetKey(identity), ownPacketKey(account, identity));
});

test('the chat no longer passes its account bytes to the core itself', () => {
  const source = readFileSync(new URL('../lib/e2e.ts', import.meta.url), 'utf8');
  assert.equal(/this\.account\b/.test(source), false);
});
