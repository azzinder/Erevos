// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #199: the bottom bar's icon set, colours, design and words are chosen as the widget's are, and
// both have the set «Erevos tiles». The bar changes only when its owner asks.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { BAR_COLOURS, BAR_DESIGNS, BAR_GROUNDED, BAR_ICONS, BAR_WORDS, EREVOS_TINTS, FIRST_BAR, barStops, oneColour, paleStop, wordShown } from '../lib/bar-look';
import type { BarTab } from '../lib/bottom-bar';
import { GROUNDED, PALETTES, SHAPES } from '../lib/widget-look';
import { changeLook, checkedLook, DEFAULT_LOOK } from '../theme/look';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const TABS: BarTab[] = ['messages', 'calls', 'contacts', 'collection', 'devices', 'more'];

test('a look that never chose has the bar as it was, and so has one kept before #199', () => {
  for (const [key, value] of Object.entries(FIRST_BAR)) assert.equal((DEFAULT_LOOK as unknown as Record<string, unknown>)[key], value);
  const old = { ...DEFAULT_LOOK } as Record<string, unknown>;
  for (const key of Object.keys(FIRST_BAR)) delete old[key];
  const kept = checkedLook(old);
  assert.deepEqual({ barIcons: kept.barIcons, barColours: kept.barColours, barDesign: kept.barDesign, barWords: kept.barWords }, FIRST_BAR);
});

test('a choice no build knows falls back to the first, each on its own', () => {
  const odd = checkedLook({ ...DEFAULT_LOOK, barIcons: 'stars', barColours: 'sea', barDesign: 7, barWords: 'chosen' });
  assert.equal(odd.barIcons, 'line');
  assert.equal(odd.barColours, 'sea');
  assert.equal(odd.barDesign, 'pill');
  assert.equal(odd.barWords, 'chosen');
});

test('every choice on offer is one a look keeps', () => {
  for (const { id } of BAR_ICONS) assert.equal(checkedLook({ ...DEFAULT_LOOK, barIcons: id }).barIcons, id);
  for (const { id } of BAR_COLOURS) assert.equal(checkedLook({ ...DEFAULT_LOOK, barColours: id }).barColours, id);
  for (const { id } of BAR_DESIGNS) assert.equal(checkedLook({ ...DEFAULT_LOOK, barDesign: id }).barDesign, id);
  for (const { id } of BAR_WORDS) assert.equal(checkedLook({ ...DEFAULT_LOOK, barWords: id }).barWords, id);
  assert.deepEqual(BAR_ICONS.map((i) => i.id), ['line', 'filled', 'erevos', 'circle', 'ring', 'glass', 'neon']);
  assert.deepEqual(BAR_COLOURS.map((c) => c.id), ['accent', 'erevos', 'rainbow', 'pastel', 'neon', 'sunset', 'sea']);
});

test('changing the style, the colours or a ready-made look leaves the bar as chosen', () => {
  const mine = changeLook(DEFAULT_LOOK, { barIcons: 'erevos', barColours: 'erevos', barDesign: 'dock', barWords: 'none' });
  const after = changeLook(changeLook(mine, { style: 'custom', customGround: '#F3EFE6', customAccent: '#D4380D' }), { style: 'classic' });
  assert.deepEqual([after.barIcons, after.barColours, after.barDesign, after.barWords], ['erevos', 'erevos', 'dock', 'none']);
});

test('each tab has a colour in every palette, and the look\'s colour is the accent itself', () => {
  const hex = /^#[0-9a-fA-F]{6}$/;
  for (const { id } of BAR_COLOURS) {
    for (const tab of TABS) {
      const s = barStops(id, tab, '#22D3EE');
      for (const c of [s.top, s.bottom, s.deep]) assert.match(c, hex, `${id}/${tab}`);
    }
    assert.equal(oneColour(id), id === 'accent');
  }
  assert.equal(barStops('accent', 'calls', '#22D3EE').top, '#22D3EE');
  // A colour that is not six hex digits is passed on as it is, never broken.
  assert.equal(barStops('accent', 'calls', 'rgba(1,2,3,0.5)').deep, 'rgba(1,2,3,0.5)');
  // «Erevos»: calls green and contacts violet, as their tiles on the home screen.
  assert.deepEqual(barStops('erevos', 'calls', '#000000'), EREVOS_TINTS.green);
  assert.deepEqual(barStops('erevos', 'contacts', '#000000'), EREVOS_TINTS.violet);
  // The widget's palettes are the bar's, colour for colour.
  const sea = PALETTES.find((p) => p.id === 'sea')!;
  assert.equal(barStops('sea', 'messages', '#000000').top, sea.colours[0][0]);
  assert.equal(barStops('sea', 'devices', '#000000').bottom, sea.colours[4][1]);
});

test('a white sign reads on every Erevos tile, and a pale ground is told apart', () => {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  // The colours are those of the tiles on the home screen, kept as they are. A white sign has 3:1
  // on the lower half of each but the orange, which has 2.4:1 there as its tile on home has; none
  // may fall under that.
  for (const [name, s] of Object.entries(EREVOS_TINTS)) assert.ok(1.05 / (lum(s.bottom) + 0.05) >= (name === 'orange' ? 2.3 : 3), name);
  assert.equal(paleStop('#FFE9A8'), true);
  assert.equal(paleStop('#2463EB'), false);
  assert.equal(paleStop('rgba(0,0,0,1)'), false);
});

test('the words show under every icon, only under the chosen one, or not at all', () => {
  assert.deepEqual([wordShown('all', true), wordShown('all', false)], [true, true]);
  assert.deepEqual([wordShown('chosen', true), wordShown('chosen', false)], [true, false]);
  assert.deepEqual([wordShown('none', true), wordShown('none', false)], [false, false]);
});

test('Clear view keeps its own bar: its signs, its capsule and its words', () => {
  const bar = read('components/bottom-bar.tsx');
  assert.match(bar, /const design = clear \? 'pill' : look\.barDesign;/);
  assert.match(bar, /clear \? <OutlineSign tab=\{tab\} color=\{color\} \/> : <BarSign /);
  assert.match(bar, /clear \|\| wordShown\(look\.barWords, on\)/);
  // The side rail of a wide window takes the set and the colours too.
  assert.match(bar, /look\.clear \? <OutlineSign [^]*?: <BarSign tab=\{tab\} on=\{tab === current\} icons=\{look\.barIcons\} colours=\{look\.barColours\} \/>/);
});

test('the choice is under Appearance and found from Settings', () => {
  assert.match(read('app/appearance.tsx'), /<BarChoice titled=\{!part\} \/>/);
  assert.match(read('lib/settings.ts'), /id: 'bar', title: mark\('Bottom bar'\)[^\n]*href: '\/appearance\?part=bar'/);
  // «First look» puts back all four at once.
  assert.match(read('components/bar-choice.tsx'), /setLook\(\{ \.\.\.FIRST_BAR \}\)|setLook\(FIRST_BAR\)/);
});

test('the widget has the set «Erevos tiles» and the colours «Erevos», in the app and in Kotlin alike', () => {
  assert.ok(SHAPES.some((s) => s.id === 'erevos'));
  assert.ok(GROUNDED.includes('erevos'));
  assert.ok(BAR_GROUNDED.includes('erevos'));
  const erevos = PALETTES.find((p) => p.id === 'erevos')!;
  assert.equal(erevos.colours.length, 5);
  const kt = read('modules/erevos-widget/android/src/main/java/expo/modules/erevoswidget/WidgetLook.kt');
  assert.match(kt, /val SHAPES = listOf\([^)]*"erevos"/);
  assert.match(kt, /GROUNDED = setOf\("erevos"/);
  assert.match(kt, new RegExp(`"erevos" to listOf\\(${erevos.colours.flat().map((c) => `"${c}"`).join(', ')}\\)`));
});
