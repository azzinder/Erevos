// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #182 (from Offset): typewriter times and section titles, faces in the shapes chosen for people and
// for groups, a thin accent bar at unread chats, one accent only, the ready-made «Warm paper»; #183
// the greeting fits the computer's column.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { DEFAULT_GROUP_SHAPE, DEFAULT_PERSON_SHAPE, FACE_SHAPES, faceCorners } from '../lib/face-shape';
import { webGreetingSize } from '../lib/home-summary';
import { accentTint } from '../lib/tile-tint';
import { buildColors, contrast, isWarmPaper, resolveScheme, WARM_PAPER } from '../theme/colors';
import { checkedLook, DEFAULT_LOOK } from '../theme/look';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('faces: people and groups each in their own shape, four shapes', () => {
  assert.deepEqual(FACE_SHAPES, ['circle', 'soft', 'square', 'leaf']);
  assert.equal(DEFAULT_LOOK.personShape, 'circle');
  assert.equal(DEFAULT_LOOK.groupShape, 'soft');
  assert.equal(checkedLook({}).personShape, DEFAULT_PERSON_SHAPE);
  assert.equal(checkedLook({ groupShape: 'leaf' }).groupShape, 'leaf');
  assert.equal(checkedLook({ groupShape: 'star' }).groupShape, DEFAULT_GROUP_SHAPE);
  assert.equal(faceCorners(40, 'circle').borderTopLeftRadius, 20);
  assert.equal(faceCorners(40, 'soft').borderBottomRightRadius, 12);
  const leaf = faceCorners(40, 'leaf');
  assert.ok(leaf.borderTopLeftRadius > leaf.borderTopRightRadius && leaf.borderBottomRightRadius === leaf.borderTopLeftRadius);
  const face = read('components/key-face.tsx');
  assert.match(face, /const corner = faceCorners\(size, group \? look\.groupShape : look\.personShape\);/);
  assert.match(read('components/chat-row.tsx'), /group=\{row\.identity\.startsWith\('group:'\)\}/);
  assert.match(read('components/contact-face.tsx'), /faceCorners\(size, look\.personShape\)/);
  // What is drawn around a face takes its shape; a group is the same shape everywhere (FABLE! φ1).
  const top = read('components/home-top.tsx');
  assert.match(top, /\.\.\.faceCorners\(big \+ 2 \* \(2 \+ ringEdge\), shape\)/);
  assert.match(top, /\(\) => onLong\(row\), rowShape\(row, look\)\)\)\}/);
  assert.match(read('components/group-call-screen.tsx'), /<KeyFace identity=\{call\.group\} name=\{groupName\} size=\{96\} group \/>/);
  assert.match(read('components/group-chat.tsx'), /<KeyFace identity=\{id\} name=\{info\.name\} size=\{narrow \? 36 : 40\} group \/>/);
});

test('one accent: the lock takes the tile colour nearest the accent', () => {
  assert.equal(accentTint('#0EA5E9'), 'blue');
  assert.equal(accentTint(WARM_PAPER.accent), 'orange');
  assert.equal(accentTint('#22A559'), 'green');
  assert.equal(accentTint('#8B3FE6'), 'violet');
  assert.equal(accentTint('#777777'), 'blue');
  const home = read('app/index.tsx');
  assert.match(home, /const lockTint = accentTint\(colors\.primary\);/);
  assert.match(home, /<LockSign tint=\{lockTint\} \/>/);
});

test('rows: typewriter times, a thin accent bar when unread; section titles spaced capitals', () => {
  const row = read('components/chat-row.tsx');
  assert.match(row, /<Text variant="mono" color=\{row\.unread \? colors\.accentText : colors\.textFaint\} style=\{styles\.time\}>/);
  // A straight bar drawn over the row, moving nothing in it (FABLE! ν1).
  assert.match(row, /\{lit \? <View pointerEvents="none" style=\{\[styles\.litBar, \{ backgroundColor: colors\.primary, \.\.\.barEnds\(pane \? PANE_RADIUS : radius\.lg\) \}\]\} \/> : null\}/);
  // It starts and ends where the side is straight, below and above the corners (FABLE! φ2).
  assert.match(row, /export const barEnds = \(corner: number\) => \(\{ top: Math\.max\(10, corner\), bottom: Math\.max\(10, corner\) \}\);/);
  assert.match(row, /borderRadius: PANE_RADIUS,/);
  assert.match(row, /litBar: \{\n\s+position: 'absolute',/);
  assert.match(row, /export const UNREAD_BAR = 3;/);
  const services = read('components/services.tsx');
  assert.match(services, /<Text variant="mono" tone="muted" accessibilityRole="header" style=\{SECTION_LETTERS\}>\n\s+\{greekUpper\(title\)\}/);
});

test('«Warm paper»: one tap, follows the Theme, its dark paper at night, words at 4.5:1', () => {
  assert.ok(isWarmPaper('#f4f3ef'));
  assert.equal(resolveScheme('custom', 'system', 'dark', WARM_PAPER.light), 'dark');
  assert.equal(resolveScheme('custom', 'system', 'light', WARM_PAPER.light), 'light');
  assert.equal(resolveScheme('custom', 'light', 'dark', WARM_PAPER.light), 'light');
  // Any other Custom ground still decides by itself.
  assert.equal(resolveScheme('custom', 'system', 'dark', '#FFFFFF'), 'light');
  for (const scheme of ['light', 'dark'] as const) {
    const c = buildColors('custom', scheme, DEFAULT_LOOK.palette, { ...DEFAULT_LOOK, customGround: WARM_PAPER.light, customAccent: WARM_PAPER.accent });
    assert.equal(c.background.toUpperCase(), WARM_PAPER[scheme].toUpperCase());
    assert.ok(contrast(c.text, c.background) >= 7);
    assert.ok(contrast(c.accentText, c.background) >= 4.5, `${scheme} accent text`);
  }
  assert.match(read('app/appearance.tsx'), /setLook\(\{ style: 'custom', look: 'flat', customGround: r\.ground, customAccent: r\.accent, font: r\.font, bubbles: r\.bubbles, wallpaper: r\.wallpaper \}\)/);
});

test('#183: the greeting shrinks to the computer\'s column instead of breaking a word', () => {
  assert.equal(webGreetingSize('Καλησπέρα', 52, 0), 52);
  assert.equal(webGreetingSize('Καλησπέρα', 52, 2000), 52);
  const narrow = webGreetingSize('Καλησπέρα,\nΝεκτάριε', 52, 240);
  assert.ok(narrow < 52 && narrow * 0.66 * 9 <= 240);
  assert.match(read('components/home-top.tsx'), /const shown = Math\.max\(least, Math\.round\(webGreetingSize\(words, size, room\) \* fit\)\);/);
});

test('#193: on a phone the greeting gets a step smaller only while a word breaks, never under half', async () => {
  const { greetingTooWide, GREETING_STEP, GREETING_SMALLEST } = await import('../lib/home-summary');
  assert.equal(greetingTooWide(2, 2, 38, 19), false);
  assert.equal(greetingTooWide(3, 2, 38, 19), true);
  assert.equal(greetingTooWide(3, 2, 19, 19), false);
  assert.ok(GREETING_STEP < 1 && GREETING_STEP > 0.8);
  assert.ok(GREETING_SMALLEST <= 0.5);
  const top = read('components/home-top.tsx');
  assert.doesNotMatch(top, /adjustsFontSizeToFit/);
  assert.match(top, /numberOfLines=\{shown <= least \? lines : undefined\}/);
  // Big enough to be the page's title: on a phone 38, and the name «ΝΕΚΤΑΡΙΕ» fits 250 dp at it.
  assert.match(read('app/index.tsx'), /<GradientWords words=\{greetingLine\} size=\{wide \? 46 : 38\} lines=\{2\} \/>/);
  assert.equal(webGreetingSize('Καλημέρα,\nΝΕΚΤΑΡΙΕ', 38, 250), 38);
});
