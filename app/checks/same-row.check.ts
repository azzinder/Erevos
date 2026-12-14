// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The home list draws a chat's row again only when what it shows changes (app/index.tsx
// HomeChatRow, lib/same-row.ts): a row made anew with the same fields is the same; any field that
// changes, or comes or goes, is not. What a tap or a swipe does is read as it happens (rowActs).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import type { InboxRow } from '../lib/inbox';
import { sameRow } from '../lib/same-row';

const row = (more: Partial<InboxRow> = {}): InboxRow =>
  ({ identity: 'ab', name: 'Stella', last: 'hi', mine: false, mark: 0, at: 5, unread: 1, timer: 0, imported: false, avatar: { kind: 'emoji', emoji: 'a', color: 'b' }, ...more }) as unknown as InboxRow;

test('a row made anew with the same fields is the same; one that changes is not', () => {
  assert.equal(sameRow(row(), row()), true);
  assert.equal(sameRow(row(), row({ unread: 2 })), false);
  assert.equal(sameRow(row(), row({ last: 'hello' })), false);
  assert.equal(sameRow(row(), row({ avatar: { kind: 'emoji', emoji: 'a', color: 'c' } })), false);
  assert.equal(sameRow(row(), row({ avatar: null })), false);
  assert.equal(sameRow(row(), row({ muted: true } as Partial<InboxRow>)), false);
  assert.equal(sameRow(row({ muted: true } as Partial<InboxRow>), row()), false);
});

test('the home list draws its chat rows through HomeChatRow, kept as they are while they show the same, in small batches', () => {
  const home = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.match(home, /const HomeChatRow = memo\(/);
  assert.match(home, /sameRow\(a\.row, b\.row\)/);
  assert.match(home, /<HomeChatRow\n/);
  assert.match(home, /acts=\{rowActs\}/);
  assert.match(home, /rowActs\.current = \{/);
  assert.match(home, /maxToRenderPerBatch=\{8\}/);
  // No row closure is made in the list's render: each is read from rowActs as it runs.
  const list = home.slice(home.indexOf('renderItem={({ item, index })'), home.indexOf('extraData='));
  assert.doesNotMatch(list, /onOpen=\{open/);
});
