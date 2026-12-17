// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { cardSmsLinks } from '../lib/card-sms-links';
import { personOf } from '../lib/person-links';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test("a card's own numbers bring their SMS conversations to its person; one parted stays apart (#248)", () => {
  const card = { key: 'sealed:a1b2c3d4', numbers: ['+30 698 123 4567'] };
  const links = cardSmsLinks([card], ['6981234567', '+306980000000', '+306981234567,+306980000000'], []);
  assert.deepEqual(links, [{ owner: 'sealed:a1b2c3d4', row: 'sms:6981234567' }]);
  // Joined by hand to her Telegram, the card makes her SMS one with it.
  const person = personOf(['telegram:846'], [{ owner: 'sealed:a1b2c3d4', row: 'telegram:846' }, ...links]);
  assert.ok(person.has('sms:6981234567'));
  // «Not them» keeps it apart, either way round.
  assert.deepEqual(cardSmsLinks([card], ['6981234567'], [{ owner: 'sealed:a1b2c3d4', row: 'sms:6981234567' }]), []);
  assert.deepEqual(cardSmsLinks([card], ['6981234567'], [{ owner: 'sms:6981234567', row: 'sealed:a1b2c3d4' }]), []);
  // No number, nothing.
  assert.deepEqual(cardSmsLinks([{ key: 'sealed:x1234567', numbers: [] }], ['6981234567'], []), []);
});

test('the home list, a card and the one view all count them; joining by hand forgets what was kept apart', () => {
  assert.match(read('../app/index.tsx'), /const links = \[\.\.\.personLinks, \.\.\.cardSmsLinks\(personCards\.cards/);
  assert.match(read('../components/other-networks.tsx'), /loadPlace\(spacePlace\(\)\)\.then\(personLinksOf\)/);
  assert.match(read('../app/person-chat.tsx'), /loadPlace\(place\)\.then\(personLinksOf\)/);
  const sealed = read('../lib/sealed-contacts.ts');
  assert.match(sealed, /apart: data\.apart\.filter\(/);
  // Parted as shown: a card's own SMS conversation leaves by being kept apart (FABLE! f2).
  assert.match(sealed, /const left = parted\(\[\.\.\.data\.others, \.\.\.own\], keys, key\);/);
  assert.match(read('../components/other-networks.tsx'), /partPerson\(spacePlace\(\), keys, key, others \?\? \[\]\)/);
});

test('a number on two cards joins neither; that very number, with its country code where both have one (FABLE! f1)', () => {
  const a = { key: 'sealed:aaaaaaaa', numbers: ['+30 210 123 4567'] };
  const b = { key: 'sealed:bbbbbbbb', numbers: ['2101234567'] };
  assert.deepEqual(cardSmsLinks([a, b], ['+302101234567'], []), []);
  const [joined] = [cardSmsLinks([a], ['+302101234567'], [])];
  assert.deepEqual(joined, [{ owner: 'sealed:aaaaaaaa', row: 'sms:+302101234567' }]);
  // Another country's number with the same last ten digits is not hers.
  assert.deepEqual(cardSmsLinks([{ key: 'sealed:cccccccc', numbers: ['+1 698 123 4567'] }], ['+306981234567'], []), []);
  assert.deepEqual(cardSmsLinks([{ key: 'sealed:cccccccc', numbers: ['0030 698 123 4567'] }], ['+306981234567'], []), [{ owner: 'sealed:cccccccc', row: 'sms:+306981234567' }]);
  // Two cards already one person still do not share it by themselves: joined by hand, it is.
  assert.deepEqual(cardSmsLinks([a, b], ['6981234567'], []), []);
});
