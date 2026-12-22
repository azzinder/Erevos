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
import { heavyAsked } from '../lib/font-weight';
import { BODY_WEIGHTS, changeLook, checkedLook, DEFAULT_LOOK, STRONG_WEIGHTS, type Look } from '../theme/look';
import { READIES, READY_NAMES, readyOf, shownFont, shownTitleWeight, shownWallpaper, twinGround } from '../theme/readies';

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
      // At night the papers take a night accent, lively on the dark paper (FABLE! φ2).
      assert.ok(contrast(c.primary, c.background) >= (r.darkAccent && scheme === 'dark' ? 4.5 : 3), `${n} ${scheme} accent`);
      if (r.darkAccent) assert.equal(c.primary.toUpperCase(), (scheme === 'dark' ? r.darkAccent : r.accent).toUpperCase(), n);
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
  assert.match(ui, /if \(variant === 'display' \|\| variant === 'title' \|\| variant === 'heading'\) return heavy\(w\.title\);/);
  assert.match(ui, /if \(variant === 'bodyStrong'\) return heavy\(w\.name\);/);
  assert.match(ui, /if \(variant === 'body' \|\| variant === 'caption'\) return heavy\(w\.body\);/);
  // A weight a screen set by itself still wins over the look's.
  assert.match(ui, /\?\? lookWeight\(variant\) \?\? variants\[variant\]\.fontWeight;/);
  assert.match(read('components/home-top.tsx'), /fontStyle\(titleWeight\('800'\)\)/);
  const fonts = read('theme/fonts.ts');
  assert.match(fonts, /const letters = shownFont\(look\);\n\s+applyStyle\(look\.style, styleFonts\(look\.style\), look\.look, letters\);/);
  assert.match(fonts, /if \(letters === 'tight'\) shape\.fonts = tightFonts\(\);\n  if \(letters === 'round'\) shape\.fonts = roundFonts\(\);/);
  // The letters are there before the look that asks for them is kept.
  assert.match(read('theme/context.tsx'), /await ensureChosenFonts\(shownFont\(changeLook\(current\.current, patch\)\)\);\n\s+const next = changeLook/);
  // And at a start, as the style's own are (FABLE! ν3).
  assert.match(read('app/_layout.tsx'), /await Promise\.all\(\[ensureStyleFonts\(next\.style\), ensureChosenFonts\(shownFont\(next\)\)\]\);/);
  assert.match(read('components/backdrop.tsx'), /const wallpaper = shownWallpaper\(look\);\n\s+const kind = backdropKind\(look\.style, look\.look, wallpaper, look\.glassBehind\);/);
  assert.match(fonts, /if \(look\.clear\) \{\n[^\n]*\n\s+shape\.fonts = clearFonts\(\);\n\s+shape\.weights = \{ name: null, title: null, body: null \};/);
});

test('Appearance: one list of cards, each with its colours and a line; no second «Paper»', () => {
  const screen = read('app/appearance.tsx');
  assert.match(screen, /setLook\(\{ style: 'custom', customGround: r\.ground, customAccent: r\.accent \}\)/);
  assert.doesNotMatch(screen, /Warm paper/);
  // Their names are shared with the first start's Theme (#197).
  assert.match(read('lib/ready-labels.ts'), /offset: 'Offset'/);
  for (const row of ['nameWeight', 'titleWeight', 'bodyWeight']) assert.match(screen, new RegExp(`setLook\\(\\{ ${row}: w \\}\\)`));
  // «The style's own» says which letters it means now.
  assert.match(screen, /letters: t\(ready && READIES\[ready\]\.font !== 'style' \? FONT_LABELS\[READIES\[ready\]\.font\] : STYLE_LETTERS\[look\.style\]\)/);
});

const pick = (look: Look, name: keyof typeof READIES) => changeLook(look, { style: 'custom', customGround: READIES[name].ground, customAccent: READIES[name].accent });

test('a ready-made look keeps its letters, wallpaper and bubbles to itself: a style chosen after it finds its own as before (FABLE! φ1)', () => {
  const photo = { id: 'p', key: 'k' } as unknown as Look['wallpaperPhoto'];
  const classic: Look = { ...DEFAULT_LOOK, style: 'classic', look: 'glass', font: 'serif', bubbles: 'round', wallpaper: 'photo', wallpaperPhoto: photo };
  const amber = pick(classic, 'amber');
  // The look says nothing of typewriter letters or stripes: they are Amber's while it stands.
  assert.equal(amber.font, 'style');
  assert.equal(amber.wallpaper, 'auto');
  assert.equal(shownFont(amber), 'mono');
  assert.equal(shownWallpaper(amber), 'stripes');
  assert.equal(amber.bubbles, 'square');
  assert.equal(amber.look, 'flat');
  assert.deepEqual(amber.before, { font: 'serif', wallpaper: 'photo', bubbles: 'round', look: 'glass' });
  // The photo itself was never dropped.
  assert.equal(amber.wallpaperPhoto, photo);
  // To another ready-made look: what stood before the first still does.
  const riso = pick(amber, 'riso');
  assert.equal(shownWallpaper(riso), 'dots');
  assert.equal(riso.bubbles, 'round');
  assert.deepEqual(riso.before, amber.before);
  // And a style after it: letters, wallpaper, bubbles and glass as before.
  const back = changeLook(riso, { style: 'classic' });
  assert.deepEqual([back.font, back.wallpaper, back.bubbles, back.look, back.before], ['serif', 'photo', 'round', 'glass', null]);
  assert.equal(shownFont(back), 'serif');
  // A photo deleted meanwhile is not put back.
  assert.equal(changeLook({ ...riso, wallpaperPhoto: null }, { style: 'classic' }).wallpaper, 'auto');
});

test('a choice made while a ready-made look stands is the owner\'s; a colour changed makes it their Custom, looking as it did', () => {
  const classic: Look = { ...DEFAULT_LOOK, style: 'classic', look: 'flat', font: 'sans', bubbles: 'round', wallpaper: 'auto' };
  const amber = pick(classic, 'amber');
  // Letters chosen over Amber's are shown, and kept when a style is chosen after.
  const tight = changeLook(amber, { font: 'tight' });
  assert.equal(shownFont(tight), 'tight');
  assert.deepEqual(tight.before, { wallpaper: 'auto', bubbles: 'round', look: 'flat' });
  const left = changeLook(tight, { style: 'modernist' });
  assert.deepEqual([left.font, left.bubbles, left.wallpaper], ['tight', 'round', 'auto']);
  // A ground of the owner's: no longer Amber, but the typewriter letters and stripes stay, now in the look itself.
  const own = changeLook(amber, { customGround: '#121417' });
  assert.equal(readyOf(own.style, own.customGround, own.customAccent), null);
  assert.deepEqual([own.font, own.wallpaper, own.bubbles, own.before], ['mono', 'stripes', 'square', null]);
  // Kept and read back, the memory of what stood before survives; nonsense in it does not.
  assert.deepEqual(checkedLook(JSON.parse(JSON.stringify(amber))).before, amber.before);
  assert.equal(checkedLook({ before: { font: 'comic', look: 7 } }).before, null);
  assert.equal(checkedLook({}).before, null);
});

test('a newspaper\'s headline is heavy unless a weight is chosen; «Bold» is never thinner than a style\'s own (FABLE! φ3)', () => {
  const news = pick({ ...DEFAULT_LOOK, style: 'classic' }, 'newsprint');
  assert.equal(shownTitleWeight(news), '800');
  assert.equal(shownTitleWeight({ ...news, titleWeight: '500' }), '500');
  assert.equal(shownTitleWeight({ ...DEFAULT_LOOK, style: 'classic' }), 'style');
  // Nocturne: its «bold» face is Inter 500, lighter than its semibold 600.
  const nocturne = { regular: 'Inter_400Regular', semibold: 'Inter_600SemiBold', bold: 'Inter_500Medium' };
  assert.equal(heavyAsked('700', nocturne), '600');
  assert.equal(heavyAsked('800', nocturne), '600');
  assert.equal(heavyAsked('500', nocturne), '500');
  const modernist = { regular: 'InterTight_400Regular', semibold: 'InterTight_600SemiBold', bold: 'InterTight_800ExtraBold' };
  assert.equal(heavyAsked('700', modernist), '700');
  assert.equal(heavyAsked('800', null), '800');
  const ui = read('components/ui.tsx');
  assert.match(ui, /return heavyAsked\(weight, own\);/);
});
