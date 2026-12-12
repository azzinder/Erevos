// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #198: the styles and the ready-made looks as one list of cards, «Offset» and eight more, narrow
// letters, and a weight each for names, titles and the text.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { applyStyle, buildColors, contrast, resolveScheme, shape, WARM_PAPER } from '../theme/colors';
import { BODY_WEIGHTS, checkedLook, DEFAULT_LOOK, STRONG_WEIGHTS } from '../theme/look';
import { READIES, READY_NAMES, readyOf, twinGround } from '../theme/readies';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('nine ready-made looks, each told by its two colours alone', () => {
  assert.deepEqual(READY_NAMES, ['offset', 'riso', 'kraft', 'newsprint', 'blueprint', 'amber', 'frost', 'eink', 'redroom']);
  const pairs = new Set(READY_NAMES.map((n) => `${READIES[n].ground}/${READIES[n].accent}`.toUpperCase()));
  assert.equal(pairs.size, READY_NAMES.length);
  for (const n of READY_NAMES) {
    assert.equal(readyOf('custom', READIES[n].ground.toLowerCase(), READIES[n].accent), n);
    assert.equal(readyOf('classic', READIES[n].ground, READIES[n].accent), null);
  }
  assert.equal(readyOf('custom', '#FFFFFF', '#000000'), null);
  // «Offset» is the «Warm paper» of #182, so whoever chose that keeps it.
  assert.equal(READIES.offset.ground, WARM_PAPER.light);
  assert.equal(READIES.offset.dark, WARM_PAPER.dark);
  assert.equal(READIES.offset.accent, WARM_PAPER.accent);
});

test('the print looks follow the Theme with a dark paper of their own; the others stay as their ground is', () => {
  for (const n of READY_NAMES) {
    const r = READIES[n];
    if (r.dark) {
      assert.equal(twinGround(r.ground.toLowerCase()), r.dark);
      assert.equal(resolveScheme('custom', 'system', 'dark', r.ground), 'dark', n);
      assert.equal(resolveScheme('custom', 'system', 'light', r.ground), 'light', n);
      assert.equal(resolveScheme('custom', 'light', 'dark', r.ground), 'light', n);
    } else {
      assert.equal(twinGround(r.ground), undefined);
      assert.equal(resolveScheme('custom', 'system', 'light', r.ground), resolveScheme('custom', 'system', 'dark', r.ground), n);
    }
  }
  assert.equal(twinGround('#FFFFFF'), undefined);
  assert.equal(twinGround(undefined), undefined);
});

test('every ready-made look reads: text 7:1, accent words 4.5:1, the accent seen on the ground', () => {
  for (const n of READY_NAMES) {
    const r = READIES[n];
    for (const scheme of r.dark ? (['light', 'dark'] as const) : ([resolveScheme('custom', 'system', 'light', r.ground)] as const)) {
      const c = buildColors('custom', scheme, DEFAULT_LOOK.palette, { ...DEFAULT_LOOK, customGround: r.ground, customAccent: r.accent });
      if (r.dark) assert.equal(c.background.toUpperCase(), (scheme === 'dark' ? r.dark : r.ground).toUpperCase(), n);
      assert.ok(contrast(c.text, c.background) >= 7, `${n} ${scheme} text`);
      // A terminal writes in its own colour, as Matrix does; any other Custom on the same ground does not.
      if (r.ink) {
        assert.equal(c.text.toUpperCase(), r.ink.toUpperCase(), n);
        assert.notEqual(buildColors('custom', scheme, DEFAULT_LOOK.palette, { ...DEFAULT_LOOK, customGround: r.ground, customAccent: '#123456' }).text.toUpperCase(), r.ink.toUpperCase());
      }
      assert.ok(contrast(c.textMuted, c.background) >= 4.5, `${n} ${scheme} muted`);
      assert.ok(contrast(c.accentText, c.background) >= 4.5, `${n} ${scheme} accent text`);
      assert.ok(contrast(c.primary, c.background) >= 3, `${n} ${scheme} accent`);
      assert.ok(contrast(c.onPrimary, c.primary) >= 4.5, `${n} ${scheme} on accent`);
    }
  }
});

test('weights: one each for names, titles and the text, «The style\'s own» unless chosen', () => {
  assert.deepEqual(STRONG_WEIGHTS, ['style', '500', '700', '800']);
  assert.deepEqual(BODY_WEIGHTS, ['style', '300', '400', '500', '700']);
  for (const k of ['nameWeight', 'titleWeight', 'bodyWeight'] as const) {
    assert.equal(DEFAULT_LOOK[k], 'style');
    assert.equal(checkedLook({})[k], 'style');
    assert.equal(checkedLook({ [k]: '700' })[k], '700');
    assert.equal(checkedLook({ [k]: '950' })[k], 'style');
  }
  // 300 is for the text only: a name or a title is never thinner than plain.
  assert.equal(checkedLook({ nameWeight: '300' }).nameWeight, 'style');
  assert.equal(checkedLook({ bodyWeight: '300' }).bodyWeight, '300');
  assert.equal(checkedLook({ font: 'tight' }).font, 'tight');
  assert.equal(checkedLook({ font: 'round' }).font, 'round');
  // Choosing a style again starts from its own weights.
  shape.weights = { name: '800', title: '800', body: '300' };
  applyStyle('classic');
  assert.deepEqual(shape.weights, { name: null, title: null, body: null });
});

test('the weights reach the letters: names by bodyStrong, titles, the text; Clear view keeps its own', () => {
  const ui = read('components/ui.tsx');
  assert.match(ui, /if \(variant === 'display' \|\| variant === 'title' \|\| variant === 'heading'\) return w\.title \?\? undefined;/);
  assert.match(ui, /if \(variant === 'bodyStrong'\) return w\.name \?\? undefined;/);
  assert.match(ui, /if \(variant === 'body' \|\| variant === 'caption'\) return w\.body \?\? undefined;/);
  // A weight a screen set by itself still wins over the look's.
  assert.match(ui, /\?\? lookWeight\(variant\) \?\? variants\[variant\]\.fontWeight;/);
  assert.match(read('components/home-top.tsx'), /fontStyle\(titleWeight\('800'\)\)/);
  const fonts = read('theme/fonts.ts');
  assert.match(fonts, /if \(look\.font === 'tight'\) shape\.fonts = tightFonts\(\);\n  if \(look\.font === 'round'\) shape\.fonts = roundFonts\(\);/);
  // The letters are there before the look that asks for them is kept.
  assert.match(read('theme/context.tsx'), /await ensureChosenFonts\(patch\.font\);\n\s+const next = changeLook/);
  assert.match(fonts, /if \(look\.clear\) \{\n[^\n]*\n\s+shape\.fonts = clearFonts\(\);\n\s+shape\.weights = \{ name: null, title: null, body: null \};/);
});

test('Appearance: one list of cards, each with its colours and a line; no second «Paper»', () => {
  const screen = read('app/appearance.tsx');
  assert.match(screen, /setLook\(\{ style: 'custom', look: 'flat', customGround: r\.ground, customAccent: r\.accent, font: r\.font, bubbles: r\.bubbles, wallpaper: r\.wallpaper \}\)/);
  assert.doesNotMatch(screen, /Warm paper/);
  assert.match(screen, /offset: 'Offset'/);
  for (const row of ['nameWeight', 'titleWeight', 'bodyWeight']) assert.match(screen, new RegExp(`setLook\\(\\{ ${row}: w \\}\\)`));
  // «The style's own» says which letters it means now.
  assert.match(screen, /letters: t\(STYLE_LETTERS\[look\.style\]\)/);
});
