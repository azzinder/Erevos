// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #200: a chat that is not Erevos's own has the same face as one that is, with the network's sign.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { faceOf } from '../lib/face-of';
import { faceKey, faceName, netSignSize, SIGN_FROM } from '../lib/net-face';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('#200: the sign fits the face at every size the app draws, and a long one takes smaller letters', () => {
  for (const size of [40, 50, 52, 64, 72]) {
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
  assert.match(row, /const drawn = <KeyFace identity=\{faceKey\(row\.identity\)\} name=\{faceName\(row\.name\)\} size=\{size\} \/>;/);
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

test('#200: faces on other networks are spread over the colours, the same on every device; an Erevos identity is left as it is (FABLE! φ1)', () => {
  // An Erevos identity is hex already: drawn from its own first bytes, as ever.
  const erevos = 'a3f09c1e5b7d2244aa10ffee0099887766554433221100ffeeddccbbaa998877';
  assert.equal(faceKey(erevos), erevos);
  assert.equal(faceKey(erevos.toUpperCase()), erevos.toUpperCase());
  const names: Record<string, string[]> = { sms: [], matrix: [], xmpp: [], nostr: [] };
  for (let i = 0; i < 20; i++) {
    names.sms.push(`sms:+30691${String(1000000 + i * 7919).slice(1)}`);
    names.matrix.push(`matrix:!room${i}abcXYZ:matrix.org`);
    names.xmpp.push(`xmpp:user${i}@example.org`);
    names.nostr.push(`nostr:npub1${'qpzry9x8gf2tvdw0s3jn54khce6mua7l'.slice(i % 20)}${i}`);
  }
  for (const [network, list] of Object.entries(names)) {
    const keys = list.map(faceKey);
    // Twelve hex letters each, the same each time, and no two alike.
    assert.ok(keys.every((k) => /^[0-9a-f]{12}$/.test(k)), network);
    assert.deepEqual(keys, list.map(faceKey));
    assert.equal(new Set(keys).size, 20, network);
    const hues = keys.map((k) => faceOf(k).hue);
    // Not one colour: many different hues, over more than half the wheel, in every third of it.
    assert.ok(new Set(hues.map((h) => Math.floor(h / 10))).size >= 12, `${network} hues ${hues.join(' ')}`);
    assert.ok(Math.max(...hues) - Math.min(...hues) > 180, `${network} span`);
    for (const third of [0, 1, 2]) assert.ok(hues.some((h) => Math.floor((h % 360) / 120) === third), `${network} third ${third}`);
    // The second colour and the moon's place vary too.
    assert.ok(new Set(keys.map((k) => faceOf(k).turn)).size >= 10, `${network} turns`);
  }
  // Without the hash they were all one: the prefix is no hex.
  assert.equal(new Set(names.sms.map((n) => faceOf(n).hue)).size, 1);
  // A face under 40 carries no sign.
  assert.equal(SIGN_FROM, 40);
  assert.match(read('components/net-face.tsx'), /if \(size < SIGN_FROM\) return null;/);
});
