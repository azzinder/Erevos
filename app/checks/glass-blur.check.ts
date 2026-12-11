// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Real glass on the phone (#165, components/glass-blur.tsx, theme/glass.ts): from Android 12 on,
// under the glass look, the bottom bar, the message bar, the chat headers, the home cards and the
// sheets blur what is behind them; elsewhere the glass stays a colour as before.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { phoneBlurs, PHONE_BLUR_GROUND, PHONE_BLUR_INTENSITY, PHONE_BLUR_REDUCTION } from '../theme/glass';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the phone blurs only on Android 12 and later, under the glass look', () => {
  assert.equal(phoneBlurs('android', 31, 'glass'), true);
  assert.equal(phoneBlurs('android', 35, 'glass'), true);
  assert.equal(phoneBlurs('android', 30, 'glass'), false);
  assert.equal(phoneBlurs('android', 34, 'flat'), false);
  assert.equal(phoneBlurs('ios', 18, 'glass'), false);
  assert.equal(phoneBlurs('web', 0, 'glass'), false);
  assert.equal(phoneBlurs('android', Number.NaN, 'glass'), false);
});

test('the blur strengths and the glass ground stay in range', () => {
  // The radius the phone blurs at: intensity / reduction × Dimezis' scale 4, about 20-30 px (#171).
  for (const n of Object.values(PHONE_BLUR_INTENSITY)) {
    const px = (n / PHONE_BLUR_REDUCTION) * 4;
    assert.ok(px >= 15 && px <= 30, String(px));
  }
  for (const n of Object.values(PHONE_BLUR_INTENSITY)) assert.ok(n >= 1 && n <= 100);
  for (const c of Object.values(PHONE_BLUR_GROUND)) {
    const alpha = Number(/,\s*([\d.]+)\)$/.exec(c)?.[1]);
    // See-through enough that the blur shows (#171: at 0.5, over the blur's own tint, it did not).
    assert.ok(alpha >= 0.15 && alpha <= 0.35, c);
  }
});

test('every glass surface is wired to the blur', () => {
  const blur = read('components/glass-blur.tsx');
  assert.match(blur, /from 'expo-blur'/);
  assert.match(blur, /blurMethod="dimezisBlurViewSdk31Plus"/);
  assert.match(read('components/backdrop.tsx'), /<BlurScreen>/);
  assert.match(read('components/backdrop.tsx'), /<WallTarget layers=/);
  assert.match(read('components/bottom-bar.tsx'), /<GlassFloat>/);
  assert.match(read('components/bottom-bar.tsx'), /<GlassUnder /);
  assert.match(read('components/composer.tsx'), /<GlassUnder radius=\{barRadius\} \/>/);
  assert.match(read('components/ui.tsx'), /<GlassBeside>\s*<GlassUnder strong \/>/);
  for (const screen of ['app/chat.tsx', 'components/group-chat.tsx', 'components/myself-chat.tsx']) {
    assert.match(read(screen), /<GlassUnder \/>/, screen);
    assert.match(read(screen), /useGlassGround\(\)/, screen);
  }
  assert.equal(read('components/home-top.tsx').match(/<GlassUnder radius=\{radius\.xl\} \/>/g)?.length, 2);
});

test('the blurred screen keeps one tree, so turning the look on or off never remounts what is on it', () => {
  const blur = read('components/glass-blur.tsx');
  assert.match(blur, /<BlurTargetView ref=\{target\}/);
  assert.doesNotMatch(blur, /blurs \? <BlurTargetView/);
});

test('the blur mounts only once its glass is placed, and the log says whether the phone blurs (#165 on 130)', () => {
  const blur = read('components/glass-blur.tsx');
  assert.match(blur, /if \(!target \|\| !placed\) return null;/);
  assert.match(blur, /noteOnce\(blurs \? 'glass-blur-on' : 'glass-blur-off'/);
  assert.match(blur, /noteOnce\(target\.current \? 'glass-blur-placed' : 'glass-no-target'\)/);
  assert.match(blur, /noteWhileLocked\('look', what, more\)/);
});

test('the blur shows through: default tint in light, its own radius, thin grounds over it (#171)', () => {
  const blur = read('components/glass-blur.tsx');
  assert.match(blur, /blurReductionFactor=\{PHONE_BLUR_REDUCTION\}/);
  assert.match(blur, /tint=\{scheme === 'dark' \? 'dark' : 'default'\}/);
  assert.match(read('components/bottom-bar.tsx'), /withAlpha\(colors\.background, blurs \? 0\.22 : 0\.96\)/);
  assert.match(read('components/home-top.tsx'), /glass \? withAlpha\(colors\.surface, GLASS_PANE_ALPHA\)/);
  assert.match(read('theme/glass.ts'), /export const GLASS_PANE_ALPHA = 0\.25;/);
});

test('glass cards catch light on their upper edge, with no shadow (his «glow?» on 131)', () => {
  assert.match(read('components/glass-blur.tsx'), /borderTopColor: withAlpha\('#FFFFFF', scheme === 'dark' \? 0\.28 : 0\.9\)/);
  assert.match(read('components/home-top.tsx'), /borderTopColor: on \? withAlpha\(colors\.primary, 0\.7\) : \(glass\?\.borderTopColor \?\? colors\.border\)/);
});

test('glass everywhere as on the Unread and Ways tiles, with no blur of their own (#173, FABLE! φ1 φ2)', async () => {
  const { paneColor } = await import('../theme/glass');
  // Light: white tint 0.22, a white pane at 0.25 over it: white at 0.415.
  assert.equal(paneColor('light', '#FFFFFF'), 'rgba(255, 255, 255, 0.415)');
  // Dark: a see-through surface counts its own alpha.
  assert.equal(paneColor('dark', 'rgba(25, 25, 25, 1)'), 'rgba(25, 25, 25, 0.509)');
  const row = read('components/chat-row.tsx');
  assert.match(row, /pane && glass,/);
  assert.doesNotMatch(row, /GlassUnder/);
  const ui = read('components/ui.tsx');
  assert.match(ui, /glass && \{ \.\.\.glass, borderWidth: Math\.max\(1, shape\.cardBorder\) \}/);
  assert.doesNotMatch(ui.slice(ui.indexOf('export function Card('), ui.indexOf('type ButtonKind')), /GlassUnder/);
  assert.match(read('components/services.tsx'), /\[styles\.button, glass, pressed && styles\.pressed\]/);
  assert.match(read('app/index.tsx'), /\[styles\.searchButton, glassPane,/);
  assert.doesNotMatch(read('components/glass-blur.tsx').slice(read('components/glass-blur.tsx').indexOf('export function useGlassPane')), /overflow: 'hidden', backgroundColor: paneColor/);
});
