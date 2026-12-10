// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A lighter Silk and lighter wallpapers: the grain is one small picture repeated, the ribbons are
// drawn once and moved as a kept layer only on the screen in front, dots, grid and stars are one
// picture each, and opened sealed photos are kept to a limit and dropped on lock and when hidden
// chats close. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { forgetSealedPhotos, keepSealedPhoto, OPENED_MOST, sealedPhotosKept, sealedPhotoTurn } from '../components/sealed-photo';
import { dotsXml, gridXml, starsXml } from '../lib/wallpaper-svg';

const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function pngSize(path: string): { width: number; height: number } {
  const bytes = readFileSync(new URL(`../${path}`, import.meta.url));
  assert.equal(bytes.subarray(1, 4).toString('latin1'), 'PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

test('the grain is a small picture repeated, one per light and dark', () => {
  // At each density: Android repeats a picture at its own pixels.
  for (const name of ['grain-dark', 'grain-light'])
    for (const scale of [1, 2, 3, 4]) assert.deepEqual(pngSize(`assets/silk/${name}${scale > 1 ? `@${scale}x` : ''}.png`), { width: 80 * scale, height: 80 * scale });
  const silk = src('components/silk.tsx');
  assert.match(silk, /resizeMode="repeat"/);
  // Not on Android, where «repeat» paints a whole-screen picture in software for each screen (#156).
  assert.match(silk, /Platform\.OS === 'android' \? null : <Image source=\{dark \? GRAIN_DARK/);
  assert.doesNotMatch(silk, /<SvgXml xml=\{grainOf/);
});

test('ribbons are kept as a layer and move only on the screen in front', () => {
  const silk = src('components/silk.tsx');
  // No Android layer of its own (#156): a texture larger than the screen for each, on each screen.
  assert.doesNotMatch(silk, /renderToHardwareTextureAndroid/);
  assert.match(silk, /useScreenInFront\(\)/);
  assert.match(silk, /if \(!front\) \{\n\s+t\.stopAnimation\(\);\n\s+return;/, 'behind, they stop where they are, not back at the start');
});

test('the screen in front changes only once the slide has ended, not as it starts (#156)', () => {
  const front = src('lib/screen-front.ts');
  assert.match(front, /'transitionEnd', settle/);
  assert.match(front, /addListener\('focus', later\)/);
  assert.match(front, /addListener\('blur', later\)/);
  assert.doesNotMatch(front, /addListener\('(focus|blur)', \(\) => setFront/);
});

test('dots, grid and stars are one picture each', () => {
  const dots = dotsXml('#123456');
  assert.match(dots, /<pattern/);
  assert.equal((dots.match(/<circle/g) ?? []).length, 2);
  assert.match(gridXml('#123456'), /<pattern/);
  const stars = starsXml(400, 800, '#abcdef', true);
  assert.ok((stars.match(/<circle/g) ?? []).length > 10);
  assert.equal(starsXml(400, 800, '#abcdef', true), stars, 'the same stars each time');
  const walls = src('components/wallpapers.tsx');
  assert.doesNotMatch(walls, /function Dots\(|function Stars\(|function Grid\(/);
  assert.doesNotMatch(walls, /renderToHardwareTextureAndroid/);
});

test('opened sealed photos are kept to a limit, the least shown going first', () => {
  forgetSealedPhotos();
  for (let i = 0; i < OPENED_MOST + 50; i++) keepSealedPhoto(`p${i}`, `data:${i}`);
  assert.equal(sealedPhotosKept(), OPENED_MOST);
  forgetSealedPhotos();
  assert.equal(sealedPhotosKept(), 0);
});

test('a photo still being read as all go is not kept after', () => {
  forgetSealedPhotos();
  const since = sealedPhotoTurn();
  forgetSealedPhotos();
  keepSealedPhoto('late', 'data:late', since);
  assert.equal(sealedPhotosKept(), 0);
  keepSealedPhoto('now', 'data:now');
  assert.equal(sealedPhotosKept(), 1);
  forgetSealedPhotos();
});

test('opened sealed photos go on lock, on close and when hidden chats close', () => {
  const layout = src('app/_layout.tsx');
  assert.ok((layout.match(/forgetSealedPhotos\(\)/g) ?? []).length >= 2);
  assert.match(src('app/chat.tsx'), /forgetSealedPhotos\(\)/);
});
