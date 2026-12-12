// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #201: in Easy-read view a chat fits on a phone 360 dp wide with large letters: the bar's buttons
// on a row of their own, the field on a line of its own, and no word cut in the middle.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { wordLines } from '../lib/clear-word';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('a word is put on two lines only between its words, the halves as alike as can be', () => {
  assert.deepEqual(wordLines('Λεπτομέρειες'), ['Λεπτομέρειες']);
  assert.deepEqual(wordLines('Λεπτομέρειες συνομιλίας'), ['Λεπτομέρειες', 'συνομιλίας']);
  assert.deepEqual(wordLines('Κλήση κινητής, χωρίς κρυπτογράφηση'), ['Κλήση κινητής,', 'χωρίς κρυπτογράφηση']);
  assert.deepEqual(wordLines('  Συνημμένα   και άλλα '), ['Συνημμένα', 'και άλλα']);
  assert.deepEqual(wordLines(''), []);
  // Every word comes back whole, in order, on at most two lines.
  for (const label of ['Εξαφανιζόμενο μήνυμα', 'Αποστολή αυτοκόλλητου', 'A group video call is going on · Join', 'Μέλη και ρυθμίσεις']) {
    const lines = wordLines(label);
    assert.ok(lines.length <= 2);
    assert.deepEqual(lines.join(' ').split(' '), label.split(' '));
  }
});

test('each line of a word is drawn on its own, on one line, and grows smaller to fit', () => {
  const word = read('components/clear-word.tsx');
  assert.match(word, /wordLines\(word\)\.map\(\(line, at\) => \(\n\s+<Text\n\s+key=\{at\}/);
  assert.match(word, /numberOfLines=\{1\}\n\s+adjustsFontSizeToFit\n[^\n]*\n\s+minimumFontScale=\{0\.7\}/);
  // The tiles and the round buttons both take it, and give way in a row that is full.
  for (const file of ['components/shortcut-tile.tsx', 'components/composer.tsx']) {
    const s = read(file);
    assert.match(s, /<ClearWord word=\{word \?\? label\}/, file);
    assert.doesNotMatch(s, /numberOfLines=\{2\}[^\n]*CLEAR_WORD/, file);
  }
  assert.match(read('components/shortcut-tile.tsx'), /maxWidth: 112,\n[^\n]*\n\s+flexShrink: 1,/);
  assert.match(read('components/composer.tsx'), /maxWidth: 112, flexShrink: 1, minHeight: CLEAR_TARGET/);
});

test('a chat\'s bar puts its buttons under the name, in a contact\'s chat, a group and an SMS conversation alike', () => {
  for (const file of ['app/chat.tsx', 'components/group-chat.tsx', 'app/sms.tsx']) {
    const s = read(file);
    assert.match(s, /style=\{\[styles\.(header|head), look\.clear && CLEAR_BAR_WRAP\]\}/, file);
    assert.equal(s.split('<ClearActions>').length - 1, 1, file);
    assert.equal(s.split('</ClearActions>').length - 1, 1, file);
  }
  assert.match(read('components/clear-word.tsx'), /flexBasis: '100%', flexDirection: 'row', justifyContent: 'space-evenly'/);
  // The group's name may take two lines, as a contact's does.
  assert.match(read('components/group-chat.tsx'), /numberOfLines=\{look\.clear \? 2 : 1\} style=\{styles\.name\}/);
});

test('short words under the buttons; what a screen reader says stays whole', () => {
  assert.match(read('components/dial-tile.tsx'), /label=\{t\('Mobile call, not encrypted'\)\}[^]*?word=\{t\('Mobile call'\)\}/);
  assert.match(read('app/chat.tsx'), /<IconButton label=\{t\('Chat details'\)\} word=\{t\('Details'\)\}/);
  assert.match(read('components/group-chat.tsx'), /<IconButton label=\{t\('Members and settings'\)\} word=\{t\('Members'\)\}/);
  const composer = read('components/composer.tsx');
  assert.match(composer, /word=\{panelOpen \? t\('Close'\) : t\('Attach'\)\}/);
  assert.match(composer, /label=\{t\('Send a sticker'\)\}\n\s+word=\{t\('Sticker'\)\}/);
  assert.match(composer, /label=\{t\('Disappearing message'\)\} word=\{t\('Disappear'\)\}/);
});

test('the field has a line of its own in Easy-read view, and its place in the row otherwise', () => {
  const composer = read('components/composer.tsx');
  assert.match(composer, /clear && !holding \? \{ flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space\.xs \} : null\]\}>\n\s+\{clear && !holding \? field : null\}/);
  assert.match(composer, /\{clear \? null : field\}/);
  assert.match(composer, /<View style=\{clear \? \{ flexBasis: '100%', minWidth: 0 \} : \{ flex: 1, minWidth: 0 \}\}>/);
});
