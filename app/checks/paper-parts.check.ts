// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A message on paper in 2-4 smaller codes (#235, lib/paper.ts paperParts): the one code's bytes in
// parts with a header of Erevos's own, each a medium code of version 22 at most; read back in any
// order, any number of times, from a scanner or photos, they are the one code's bytes as they were,
// and parts of two papers do not mix. Each part, and the sheet that prints them all, reads back with
// the web app's reader (jsQR, which knows no QR Structured Append). An Erevos from before them says
// a part is from a newer one. The screens and the native reader are read in the source.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { inflateSync } from 'node:zlib';

import { packetsOfPaper, paperGatherer, paperIsNewer, paperOf, paperPartOf, paperParts, PART_MOST, type Gathered } from '../lib/paper';
import { qrMatrix, qrSheetPng } from '../lib/qr';
import { decodeQrBytes } from '../lib/qr-decode';
import { scanLive, setScanHost, type ScanAsk, type Scanned } from '../lib/scan-live';

import { ROOT } from './words';

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const ONE = paperOf([randomBytes(1082)]);
const TWO = paperOf([randomBytes(1472), randomBytes(1082)]);
const isWhole = (g: Gathered): g is Uint8Array => g instanceof Uint8Array;

afterEach(() => setScanHost(null));

test('a message alone goes in 2 codes, one with its first packet in 4, each a medium code of version 22 at most', () => {
  for (const [code, count] of [[ONE, 2], [TWO, 4]] as const) {
    const parts = paperParts(code);
    assert.equal(parts.length, count);
    for (const [i, part] of parts.entries()) {
      assert.ok(part.length <= PART_MOST + 9);
      assert.ok((qrMatrix(part, 'M').size - 17) / 4 <= 22);
      const read = paperPartOf(part);
      assert.equal(read?.count, count);
      assert.equal(read?.index, i);
      // Not one code alone, and from a newer Erevos for one from before parts (it reads version 1 only).
      assert.equal(packetsOfPaper(part), null);
      assert.equal(paperIsNewer(part), false);
      assert.equal(part[2] > 1, true);
    }
    assert.deepEqual(Buffer.concat(parts.map((p) => p.subarray(9))), Buffer.from(code));
  }
  assert.throws(() => paperParts(new TextEncoder().encode('no paper')));
  assert.equal(paperPartOf(ONE), null);
  assert.equal(paperPartOf(null), null);
});

test('read in any order and more than once, the parts are the one code again', () => {
  const parts = paperParts(TWO);
  const gather = paperGatherer();
  const said: Gathered[] = [3, 1, 3, 0, 1].map((i) => gather(parts[i]));
  assert.deepEqual(said, [
    { have: 1, of: 4 },
    { have: 2, of: 4 },
    { have: 2, of: 4 },
    { have: 3, of: 4 },
    { have: 3, of: 4 },
  ]);
  const whole = gather(parts[2]);
  assert.ok(isWhole(whole));
  assert.deepEqual(whole, TWO);
  assert.equal(packetsOfPaper(whole)?.length, 2);
  // A code that is no part is said as it is: a paper in one code, or anything else.
  assert.equal(paperGatherer()(ONE), ONE);
});

test('parts of two papers do not mix, and parts that do not make their paper are dropped', () => {
  const a = paperParts(ONE);
  const b = paperParts(paperOf([randomBytes(1082)]));
  const gather = paperGatherer();
  assert.deepEqual(gather(a[0]), { have: 1, of: 2 });
  assert.deepEqual(gather(b[1]), { have: 1, of: 2 });
  const whole = gather(a[1]);
  assert.ok(isWhole(whole));
  assert.deepEqual(whole, ONE);
  const other = gather(b[0]);
  assert.ok(isWhole(other));
  assert.notDeepEqual(other, ONE);
  // A part changed on the way: the paper's bytes do not match its parts' mark.
  const bad = a[1].slice();
  bad[bad.length - 1] ^= 1;
  const again = paperGatherer();
  again(a[0]);
  assert.deepEqual(again(bad), { have: 0, of: 2 });
});

test('each part, and the sheet with all of them, reads back with the web app\'s reader', () => {
  const parts = paperParts(TWO);
  for (const part of parts) {
    const { size, dark } = qrMatrix(part, 'M');
    const cell = 3;
    const width = (size + 8) * cell;
    const pixels = new Uint8ClampedArray(width * width * 4).fill(255);
    for (let y = 0; y < width; y++) {
      for (let x = 0; x < width; x++) {
        const row = Math.floor(y / cell) - 4;
        const col = Math.floor(x / cell) - 4;
        if (row >= 0 && col >= 0 && row < size && col < size && dark[row * size + col]) pixels.fill(0, (y * width + x) * 4, (y * width + x) * 4 + 3);
      }
    }
    assert.deepEqual(decodeQrBytes(pixels, width, width), part);
  }
  // The sheet: 2 by 2, each in its place, the quiet zone around and between them.
  const { png, width, height } = qrSheetPng(parts, 1200);
  const place = Math.max(...parts.map((p) => qrMatrix(p, 'M').size));
  const cols = 2 * place + 3 * 4;
  assert.equal(width % cols, 0);
  assert.equal(height, width);
  const cell = width / cols;
  const raw = inflatePng(png);
  const line = Math.ceil(width / 8) + 1;
  for (const [i, part] of parts.entries()) {
    const left = (i % 2) * (place + 4) * cell;
    const top = Math.floor(i / 2) * (place + 4) * cell;
    const side = (place + 8) * cell;
    const pixels = new Uint8ClampedArray(side * side * 4);
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const white = (raw[(top + y) * line + 1 + ((left + x) >> 3)] >> (7 - ((left + x) & 7))) & 1;
        pixels.fill(white ? 255 : 0, (y * side + x) * 4, (y * side + x) * 4 + 3);
        pixels[(y * side + x) * 4 + 3] = 255;
      }
    }
    assert.deepEqual(decodeQrBytes(pixels, side, side), part);
  }
});

// The rows of a PNG as qrSheetPng makes it (one chunk of each kind, 1 bit a pixel).
function inflatePng(png: Uint8Array): Uint8Array {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  for (let at = 8; at < png.length; ) {
    const length = view.getUint32(at);
    if (String.fromCharCode(...png.subarray(at + 4, at + 8)) === 'IDAT') return inflateSync(png.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  throw new Error('no IDAT');
}

test('the scanner stays while gathering, and says only the whole', async () => {
  let shown: ScanAsk | null = null;
  setScanHost((ask) => {
    shown = ask;
  });
  const parts = paperParts(ONE);
  const gather = paperGatherer();
  const asked = scanLive((code) => {
    const whole = gather(code.bytes);
    return isWhole(whole) ? { ...code, bytes: whole } : whole;
  });
  const code = (bytes: Uint8Array): Scanned => ({ text: '', bytes, count: -1, index: -1, id: '' });
  const ask = shown as ScanAsk | null;
  assert.ok(ask?.gather);
  assert.deepEqual(ask.gather(code(parts[1])), { have: 1, of: 2 });
  const whole = ask.gather(code(parts[0]));
  assert.ok(!('have' in whole));
  ask.done(whole);
  const answer = await asked;
  assert.ok(answer && answer !== 'photo');
  assert.deepEqual(answer.bytes, ONE);
});

test('the screens, the scanner and the photo reader gather the parts', () => {
  const host = read('components/qr-scan.tsx');
  assert.match(host, /ask\.gather \? ask\.gather\(read\) : read/);
  assert.match(host, /if \('have' in whole\) setSoFar\(whole\);\s*else ask\.done\(whole\);/);
  const reader = read('lib/read-qr.ts');
  assert.match(reader, /export async function readQrPhotoParts/);
  assert.match(reader, /readQrCodesBytes\(uri\)/);
  assert.match(read('lib/read-qr.web.ts'), /export async function readQrPhotoParts/);
  const paper = read('app/paper.tsx');
  assert.match(paper, /useRef\(paperGatherer\(\)\)/);
  assert.match(paper, /readQrPhotoParts\(from, gather\.current\)/);
  assert.match(paper, /qrSheetPng\(parts, 2400\)/);
  assert.doesNotMatch(paper, /readQrPhotoBytes/);
  const kotlin = read('modules/erevos-contacts/android/src/main/java/expo/modules/erevoscontacts/QrReader.kt');
  assert.match(kotlin, /fun readAllBytes\(context: Context, address: String\): List<String>/);
  assert.match(kotlin, /out\.none \{ it\.first\.contentEquals\(bytes\) \}/);
  assert.match(read('modules/erevos-contacts/android/src/main/java/expo/modules/erevoscontacts/ErevosContactsModule.kt'), /AsyncFunction\("readQrAllBytes"\)/);
  assert.match(read('modules/erevos-contacts/index.ts'), /native\?\.readQrAllBytes/);
});
