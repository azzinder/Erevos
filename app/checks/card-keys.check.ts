// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// No setting is lost by the one contact card: every word that the chat details, the contact card
// and the person screen showed before the card was joined into one (card-keys.json, taken from
// those screens as they were) still shows on the card, on the page of one of its ways, or in the
// chat's own settings that the card opens, or is said by what they send with (lib/file-most.ts) or
// write an invite with (lib/talk-open.ts).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const SCREENS = ['app/chat.tsx', 'app/contact-card.tsx', 'app/person.tsx', 'app/person-chat.tsx', 'components/other-networks.tsx', 'lib/file-most.ts', 'lib/talk-open.ts'];
const WORD = /\b(?:t|mark)\(\s*(['"])((?:\\.|(?!\1).)*)\1/g;

test('every word of the old details is still on the card or its pages', () => {
  const before: string[] = JSON.parse(readFileSync(new URL('./card-keys.json', import.meta.url), 'utf8'));
  assert.ok(before.length > 700);
  const now = new Set<string>();
  for (const screen of SCREENS) {
    for (const match of readFileSync(new URL(`../${screen}`, import.meta.url), 'utf8').matchAll(WORD)) now.add(match[2]);
  }
  assert.deepEqual(before.filter((key) => !now.has(key)), []);
});
