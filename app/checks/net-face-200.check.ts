// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #200: a chat that is not Erevos's own has the same face as one that is, with the network's sign.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { faceName, netSignSize } from '../lib/net-face';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('#200: the sign fits the face at every size the app draws, and a long one takes smaller letters', () => {
  for (const size of [32, 36, 40, 50, 52, 64, 72]) {
    for (const sign of ['SMS', '[m]', 'xmpp', 'nostr', 'TG']) {
      const s = netSignSize(size, sign);
      assert.ok(s.height >= 14 && s.height <= size * 0.5 + 1, `${sign} at ${size}`);
      assert.ok(s.letters >= 7 && s.letters + 2 <= s.height, `${sign} letters at ${size}`);
      // About 0.62 of the letters' size per letter: the whole sign stays within the face's width.
      assert.ok([...sign].length * s.letters * 0.62 + 2 * (s.pad + s.ring) <= size, `${sign} width at ${size}`);
    }
  }
  assert.ok(netSignSize(52, 'nostr').letters < netSignSize(52, 'SMS').letters);
});

test('#200: the face shows a letter or digit of the name, and nothing for a name that begins with a sign', () => {
  assert.equal(faceName('Telekom'), 'Telekom');
  assert.equal(faceName(' Άννα'), ' Άννα');
  assert.equal(faceName('6912345678'), '6912345678');
  assert.equal(faceName('+306912345678'), undefined);
  assert.equal(faceName('@anna:matrix.org'), undefined);
  assert.equal(faceName(''), undefined);
  assert.equal(faceName(undefined), undefined);
});

test('#200: a row on another network draws the key face in the look\'s shape with its sign; no grey tile', () => {
  const row = read('components/chat-row.tsx');
  // People's shape or groups', on every network: Matrix and XMPP are no longer always round.
  assert.match(row, /return row\.identity\.startsWith\('group:'\) \? look\.groupShape : look\.personShape;/);
  assert.doesNotMatch(row, /row\.network === 'matrix' \|\| row\.network === 'xmpp'\) return 'circle'/);
  assert.match(row, /if \(row\.sms\) return 'SMS';/);
  assert.match(row, /const drawn = <KeyFace identity=\{row\.identity\} name=\{faceName\(row\.name\)\} size=\{size\} \/>;/);
  assert.match(row, /<SignedFace sign=\{sign\} size=\{size\}>/);
  // The picture, where there is one, takes the same corners; the drawn face stands until it comes.
  assert.match(row, /corner=\{corner\}\s+empty=\{drawn\}/);
  assert.doesNotMatch(row, /backgroundColor: colors\.surfaceAlt, borderWidth: 1/);
  const picture = read('components/network-picture.tsx');
  assert.match(picture, /if \(empty !== undefined\) return <>\{empty\}<\/>;/);
  assert.match(picture, /corner \?\? \{ borderRadius: size \/ 2 \}/);
  // The sign is not read out: the row names the network in words.
  const face = read('components/net-face.tsx');
  assert.match(face, /accessibilityElementsHidden\s+importantForAccessibility="no-hide-descendants"/);
  assert.match(face, /maxFontSizeMultiplier=\{1\}/);
});
