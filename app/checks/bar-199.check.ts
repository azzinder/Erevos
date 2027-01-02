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

import { BAR_COLOURS, BAR_DESIGNS, BAR_GROUNDED, BAR_ICONS, BAR_WORDS, EREVOS_TINTS, FIRST_BAR, SIGN_CONTRAST, bareInk, barStops, oneColour, paleStop, signOn, wordShown } from '../lib/bar-look';
import type { BarTab } from '../lib/bottom-bar';
import { GROUNDED, PALETTES, SHAPES } from '../lib/widget-look';
import { buildColors, contrast, CUSTOM_GROUNDS, PALETTE_CHOICES, STYLES, takesGlass, type Colors } from '../theme/colors';
import { GLASS_KINDS, withLook } from '../theme/glass';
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

test('the sign on an Erevos tile is white on every tab, as the Lock on home is; on another palette dark where it is pale', () => {
  for (const tab of TABS) {
    const s = barStops('erevos', tab, '#000000');
    assert.equal(signOn('erevos', s.top, '#123456'), '#FFFFFF', tab);
  }
  // The tops of the green, the orange and the rose are pale by the rule the other palettes go by: not here.
  assert.ok(paleStop(EREVOS_TINTS.green.top) && paleStop(EREVOS_TINTS.orange.top) && paleStop(EREVOS_TINTS.rose.top));
  assert.equal(signOn('pastel', '#FFE9A8', '#123456'), '#2A2533');
  assert.equal(signOn('sea', '#2463EB', '#123456'), '#FFFFFF');
  assert.equal(signOn('accent', '#FFE9A8', '#123456'), '#123456');
  assert.equal(paleStop('rgba(0,0,0,1)'), false);
  // What is drawn: the bar's tile and circle ask signOn, and the widget draws white in «Erevos» on both sides.
  assert.match(read('components/bar-sign.tsx'), /const onGround = signOn\(colours, stops\.top, colors\.onPrimary\);/);
  assert.match(read('components/widget-order.tsx'), /const onGround = veil \|\| look\.palette === 'erevos' \? '#FFFFFF' : pale\(/);
  assert.match(read('modules/erevos-widget/android/src/main/java/expo/modules/erevoswidget/WidgetLook.kt'), /val onGround = if \(veil \|\| palette == "erevos"\) Color\.WHITE else if \(pale\(a\)\)/);
  // The colours are those of the tiles on the home screen, kept as they are. A white sign has 3:1
  // on the lower half of each but the orange, which has 2.4:1 there as its tile on home has; none
  // may fall under that.
  for (const [name, s] of Object.entries(EREVOS_TINTS)) assert.ok(contrast('#FFFFFF', s.bottom.toUpperCase()) >= (name === 'orange' ? 2.3 : 3), name);
});

test('a sign drawn bare reads on the bar in every look and every palette, chosen or not', () => {
  const hex = /^#[0-9a-fA-F]{6}$/;
  let looks = 0;
  const tryLook = (c: Colors, glass: boolean, where: string) => {
    looks++;
    // The ground the bar's signs are stepped against (components/bar-sign.tsx).
    const ground = glass ? c.background : c.surface;
    assert.match(ground, hex, `${where}: the bar's ground`);
    for (const { id } of BAR_COLOURS) {
      if (id === 'accent') continue;
      for (const tab of TABS) {
        const top = barStops(id, tab, c.primary).top;
        for (const back of [false, true]) {
          const ink = bareInk(top, ground, back);
          assert.ok(contrast(ink, ground) >= SIGN_CONTRAST, `${where}: ${id} ${tab} ${back ? 'not chosen' : 'chosen'} ${ink} on ${ground}`);
        }
      }
    }
  };
  for (const style of STYLES) {
    for (const scheme of ['light', 'dark'] as const) {
      for (const palette of PALETTE_CHOICES) {
        for (const customGround of style === 'custom' ? CUSTOM_GROUNDS : [undefined]) {
          tryLook(buildColors(style, scheme, palette, { customAccent: '#0EA5E9', frameText: 'palette', customGround }), false, `${style} ${scheme} ${palette} ${customGround ?? ''}`);
        }
        if (!takesGlass(style)) continue;
        const c = buildColors(style, scheme, palette, { customAccent: '#0EA5E9', frameText: 'palette' });
        for (const glassKind of GLASS_KINDS) tryLook(withLook(c, { look: 'glass', style, scheme, palette, customAccent: '#0EA5E9', glassKind, blur: false }), true, `${style} ${scheme} ${palette} glass ${glassKind}`);
      }
    }
  }
  assert.ok(looks > 100);
  // A colour that already reads is left as it is, and one that is not a plain colour is passed on.
  assert.equal(bareInk('#2463EB', '#FFFFFF', false), '#2463EB');
  assert.equal(bareInk('rgba(1,2,3,0.5)', '#FFFFFF', false), 'rgba(1,2,3,0.5)');
  // Only a sign on a ground of its own fades when it is not chosen; a bare one is never dimmed.
  const sign = read('components/bar-sign.tsx');
  assert.match(sign, /const back = !on && grounded;/);
  assert.match(sign, /bareInk\(stops\.top, ground, !on\)/);
});

test('floating buttons are never see-through, a small capsule gives way, and the unread count has a ring', () => {
  const bar = read('components/bottom-bar.tsx');
  assert.match(bar, /const buttonGround = glass \? withAlpha\(colors\.background, 0\.96\) : colors\.surface;/);
  assert.match(bar, /float \? \{ backgroundColor: buttonGround,/);
  assert.match(bar, /flexShrink: dock \? 1 : undefined,/);
  assert.match(bar, /maxWidth: flat \? undefined : dock \? '100%' : 520,/);
  assert.match(bar, /backgroundColor: colors\.primary, borderWidth: 1\.5, borderColor: glass \? colors\.background : colors\.surface,/);
  // A sign in a box of its own takes no room above and below, so the bar is as high as it was.
  assert.match(bar, /paddingVertical: boxed \? 0 : 4,/);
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
  assert.match(bar, /look\.clear \? <OutlineSign [^]*?: <BarSign tab=\{tab\} on=\{tab === current\} icons=\{look\.barIcons\} colours=\{look\.barColours\} house=\{house\} \/>/);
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
