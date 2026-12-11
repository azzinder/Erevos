// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The greeting on two lines (#179) and panes that stand off the wallpaper, with the photo's blur on a
// bar (#180), his words on APK 133.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { sliderValue } from '../lib/slider';
import { paneColor, PANE_VEIL } from '../theme/glass';
import { checkedBlur, checkedLook, DEFAULT_LOOK, wallpaperBlurRadius, WALLPAPER_BLUR_MOST, WALLPAPER_BLUR_STEP } from '../theme/look';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const alphaOf = (rgba: string) => Number(/,\s*([\d.]+)\)$/.exec(rgba)![1]);

test('the greeting: the greeting by the hour on one line, the name on the next, both large (#179)', () => {
  const index = read('app/index.tsx');
  assert.match(index, /t\('\{greeting\},\\n\{name\}'/);
  assert.match(index, /<GradientWords words=\{greetingLine\} size=\{wide \? 40 : 30\} lines=\{2\} \/>/);
  for (const lang of ['de', 'el', 'es', 'fr', 'it', 'pt', 'sh']) assert.match(read(`i18n/${lang}/screens.ts`), /"\{greeting\},\\n\{name\}": "\{greeting\},\\n\{name\}"/, lang);
  const top = read('components/home-top.tsx');
  assert.match(top, /numberOfLines=\{lines\} adjustsFontSizeToFit/);
  assert.match(top, /accessibilityLabel=\{words\.replace\(\/\\n\/g, ' '\)\}/);
});

test('panes frosted about half, and the tiles\' blur veiled to match (#180)', () => {
  assert.equal(alphaOf(paneColor('light')), 0.45);
  assert.equal(alphaOf(paneColor('dark')), 0.5);
  // The blur's own tint (white 0.22 in light, 25,25,25 at 0.345 in dark) under the veil comes out as the pane.
  assert.ok(Math.abs(1 - (1 - 0.22) * (1 - alphaOf(PANE_VEIL.light)) - 0.45) < 0.01);
  assert.ok(Math.abs(1 - (1 - 0.345) * (1 - alphaOf(PANE_VEIL.dark)) - 0.5) < 0.01);
  assert.match(read('components/glass-blur.tsx'), /\{strong \? null : <View pointerEvents="none" style=\{\[StyleSheet\.absoluteFill, \{ borderRadius: radius, backgroundColor: PANE_VEIL\[scheme\] \}\]\} \/>\}/);
  // No shadow on the panes: it hid a lit row's glow and fell on the next row of a joined pane (FABLE! φ1 φ2).
  assert.doesNotMatch(read('components/glass-blur.tsx'), /boxShadow: paneShadow/);
});

test('the photo wallpaper\'s blur: kept as a step from 0 to 100, drawn once by the photo (#180)', () => {
  assert.equal(DEFAULT_LOOK.wallpaperBlur, 25);
  assert.equal(WALLPAPER_BLUR_STEP, 5);
  assert.equal(checkedBlur(37), 35);
  assert.equal(checkedBlur(-10), 0);
  assert.equal(checkedBlur(300), 100);
  assert.equal(checkedBlur('x'), 25);
  assert.equal(checkedLook({ wallpaperBlur: 60 }).wallpaperBlur, 60);
  // A look kept before the bar takes the default.
  assert.equal(checkedLook({ style: 'classic' }).wallpaperBlur, 25);
  assert.equal(wallpaperBlurRadius(0), 0);
  assert.equal(wallpaperBlurRadius(100), WALLPAPER_BLUR_MOST);
  assert.equal(wallpaperBlurRadius(25), 6);
  assert.match(read('components/wallpapers.tsx'), /blurRadius=\{wallpaperBlurRadius\(blur\) \|\| undefined\}/);
  assert.match(read('components/backdrop.tsx'), /photo: look\.wallpaperPhoto, blur: look\.wallpaperBlur \}/);
});

test('the bar: where a finger puts the value, in steps, held to 0 and 100', () => {
  // 300 wide, a 28 thumb: 272 of room.
  assert.equal(sliderValue(14, 300, 28, 5), 0);
  assert.equal(sliderValue(286, 300, 28, 5), 100);
  assert.equal(sliderValue(150, 300, 28, 5), 50);
  assert.equal(sliderValue(-40, 300, 28, 5), 0);
  assert.equal(sliderValue(900, 300, 28, 5), 100);
  assert.equal(sliderValue(80, 300, 28, 5) % 5, 0);
  const appearance = read('app/appearance.tsx');
  assert.match(appearance, /<Slider value=\{look\.wallpaperBlur\} step=\{WALLPAPER_BLUR_STEP\}/);
  assert.match(read('components/slider.tsx'), /accessibilityRole="adjustable"/);
});
