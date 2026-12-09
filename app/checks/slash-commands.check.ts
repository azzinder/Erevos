// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Quick commands with "/" (#145 Π, lib/slash-commands.ts): only "/" and one word in the field
// lists them, the word narrows them accents and case aside, the English word works too, and a
// command opens a screen without sending.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { slashMatches, slashTyped } from '../lib/slash-commands';

const commands = [
  { key: 'place', word: 'τοποθεσία' },
  { key: 'poll', word: 'δημοσκόπηση' },
  { key: 'vanish', word: 'εξαφάνιση' },
];
const english = (key: string) => ({ place: 'location', poll: 'poll', vanish: 'disappear' })[key] ?? key;

test('only "/" and one word at the start of the field is a command', () => {
  assert.equal(slashTyped('/'), '');
  assert.equal(slashTyped('/πο'), 'πο');
  assert.equal(slashTyped('/poll now'), null, 'a space ends it: that is a message');
  assert.equal(slashTyped('hi /poll'), null);
  assert.equal(slashTyped(''), null);
});

test('a word narrows the list, accents and case aside, in the app language or English', () => {
  assert.deepEqual(slashMatches('', commands, english).map((c) => c.key), ['place', 'poll', 'vanish']);
  assert.deepEqual(slashMatches('ΤΟΠ', commands, english).map((c) => c.key), ['place']);
  assert.deepEqual(slashMatches('εξαφανι', commands, english).map((c) => c.key), ['vanish']);
  assert.deepEqual(slashMatches('po', commands, english).map((c) => c.key), ['poll']);
  assert.deepEqual(slashMatches('loc', commands, english).map((c) => c.key), ['place']);
  assert.deepEqual(slashMatches('zz', commands, english), []);
});

test('the chat passes its commands, and not while editing', () => {
  const chat = readFileSync(join(import.meta.dirname, '..', 'app', 'chat.tsx'), 'utf8');
  assert.match(chat, /commands=\{editing \? \[\] : commands\}/);
  const composer = readFileSync(join(import.meta.dirname, '..', 'components', 'composer.tsx'), 'utf8');
  assert.match(composer, /onChangeText\(''\);\s*command\.run\(\);/);
});
