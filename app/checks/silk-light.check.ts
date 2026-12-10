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

import { forgetSealedPhotos, keepSealedPhoto, OPENED_MOST, sealedPhotosKept } from '../components/sealed-photo';
import { dotsXml, gridXml, starsXml } from '../lib/wallpaper-svg';

const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function pngSize(path: string): { width: number; height: number } {
  const bytes = readFileSync(new URL(`../${path}`, import.meta.url));
  assert.equal(bytes.subarray(1, 4).toString('latin1'), 'PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

test('the grain is a small picture repeated, one per light and dark', () => {
  for (const name of ['grain-dark', 'grain-light']) assert.deepEqual(pngSize(`assets/silk/${name}.png`), { width: 80, height: 80 });
  const silk = src('components/silk.tsx');
  assert.match(silk, /resizeMode="repeat"/);
  assert.doesNotMatch(silk, /<SvgXml xml=\{grainOf/);
});

test('ribbons are kept as a layer and move only on the screen in front', () => {
  const silk = src('components/silk.tsx');
  assert.match(silk, /renderToHardwareTextureAndroid/);
  assert.match(silk, /useScreenInFront\(\)/);
  assert.match(silk, /moving && front/);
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
  assert.match(walls, /renderToHardwareTextureAndroid/);
});

test('opened sealed photos are kept to a limit, the least shown going first', () => {
  forgetSealedPhotos();
  for (let i = 0; i < OPENED_MOST + 50; i++) keepSealedPhoto(`p${i}`, `data:${i}`);
  assert.equal(sealedPhotosKept(), OPENED_MOST);
  forgetSealedPhotos();
  assert.equal(sealedPhotosKept(), 0);
});

test('opened sealed photos go on lock, on close and when hidden chats close', () => {
  const layout = src('app/_layout.tsx');
  assert.ok((layout.match(/forgetSealedPhotos\(\)/g) ?? []).length >= 2);
  assert.match(src('app/chat.tsx'), /forgetSealedPhotos\(\)/);
});
