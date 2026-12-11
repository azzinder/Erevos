// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Calls and Contacts as the mock-up he chose (#174): the title in the home's colours, the parts of
// Calls in one pane, tiles over the calls, each day's calls and each letter's contacts one pane,
// the letters down the side.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { letterIndex, letterOf, withLetters } from '../lib/contact-letters';
import { missedToday, placeInDay, withDays, groupCalls } from '../lib/phone-log';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('contacts by their first letter, without accents, a number under «#»', () => {
  assert.equal(letterOf('Άγγελος'), 'Α');
  assert.equal(letterOf('ελένη'), 'Ε');
  assert.equal(letterOf('Émile'), 'E');
  assert.equal(letterOf('+30 694'), '#');
  assert.equal(letterOf(''), '#');
  const cards = ['Άγγελος', 'Αθηνά', 'Βασιλική', 'Γιώργος'].map((name, i) => ({ key: `k${i}`, name }));
  const items = withLetters(cards, true);
  assert.deepEqual(
    items.map((item) => (item.kind === 'letter' ? item.letter : `${item.card.name}${item.first ? '<' : ''}${item.last ? '>' : ''}`)),
    ['Α', 'Άγγελος<', 'Αθηνά>', 'Β', 'Βασιλική<>', 'Γ', 'Γιώργος<>'],
  );
  assert.deepEqual(letterIndex(items), [{ letter: 'Α', index: 0 }, { letter: 'Β', index: 3 }, { letter: 'Γ', index: 5 }]);
  // A search or a filter: one pane, no letters.
  const flat = withLetters(cards, false);
  assert.equal(flat.length, 4);
  assert.ok(flat.every((item) => item.kind === 'card'));
  assert.deepEqual(flat.map((item) => item.kind === 'card' && [item.first, item.last]), [[true, false], [false, false], [false, false], [false, true]]);
});

test('the calls missed today count on their tile; each day one pane', () => {
  const now = new Date(2026, 11, 11, 15).getTime();
  const call = (id: number, at: number, type: number) => ({ id, number: `69${id}`, shown: '', name: '', photo: '', at, duration: 0, type, features: 0, account: '', isNew: false });
  const calls = [call(1, now - 3600_000, 3), call(2, now - 7200_000, 3), call(3, now - 2 * 86_400_000, 3), call(4, now - 600_000, 1)];
  assert.equal(missedToday(calls, now), 2);
  const items = withDays(groupCalls(calls as never), now);
  const rows = items.map((item, i) => (item.kind === 'day' ? 'day' : placeInDay(items, i)));
  assert.equal(rows[0], 'day');
  assert.deepEqual(rows[1], { first: true, last: false });
  assert.deepEqual(rows.at(-1), { first: true, last: true });
});

test('the screens wear it: title, parts, tiles, panes, letters', () => {
  const phone = read('app/phone.tsx');
  assert.match(phone, /<GradientWords words=\{t\('Calls'\)\} size=\{34\} \/>/);
  assert.match(phone, /<Segments items=\{tabs\.map/);
  assert.match(phone, /\{ tab: 'recents', label: mark\('Recents'\) \},\n\s+\{ tab: 'keypad'/);
  assert.match(phone, /place=\{placeInDay\(items, index\)\}/);
  assert.match(phone, /t\('Missed today'\)/);
  const contacts = read('app/contacts.tsx');
  assert.match(contacts, /<GradientWords words=\{hidden \? t\('Hidden contacts'\) : t\('Contacts'\)\} size=\{34\} \/>/);
  assert.match(contacts, /withLetters\(shown, byLetter\)/);
  assert.match(contacts, /onScrollToIndexFailed/);
  assert.match(contacts, /<FavouriteFace key=\{card\.key\}/);
  // The rows get plain values (FABLE! φ2); the letters fit their column, a finger runs along it,
  // and they show only once the list's top has scrolled away (FABLE! φ1).
  assert.match(contacts, /first=\{each\.first\}\n\s+last=\{each\.last\}/);
  assert.match(contacts, /Math\.ceil\(\(LETTER_STEP \* letters\.length\) \/ height\)/);
  assert.match(contacts, /onResponderMove=\{\(event\) => pick\(event\.nativeEvent\.locationY - 6\)\}/);
  assert.match(contacts, /\{indexed && \(pastHeader \|\| holdingLetters\) \? \(/);
  assert.match(contacts, /contentOffset\.y >= headerHeight - space\.md/);
  assert.match(contacts, /onResponderTerminate=\{\(\) => \{\n\s+last\.current = -1;\n\s+onHold\(false\);/);
});
