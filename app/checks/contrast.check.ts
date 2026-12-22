// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Contrast (#145 Ζ): every theme's and every look's small inks, the muted and the faint ones too
// (times, delivery words, labels, hints), read at 4.5:1 where they lie; the dark side is a dark
// grey, not near-black, and its text is not pure white.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildColors, contrast, CUSTOM_GROUNDS, glossColors, greetingMid, inkOn, timeInk, PALETTE_CHOICES, rawAccent, resolveScheme, STYLES, takesGlass, type FrameText } from '../theme/colors';
import { barColor, glassEdge, GLASS_KINDS, glassSide, inkGround, shownGlassKind, wallLayers, withLook } from '../theme/glass';
import { clearColors } from '../theme/clear';
import { DEFAULT_LOOK } from '../theme/look';
import { readFileSync } from 'node:fs';

const SCHEMES = ['light', 'dark'] as const;
const FRAMES: FrameText[] = ['palette', 'white'];
const ACCENTS = ['#0EA5E9', '#D9A441', '#94A3B8'];

test('flat: the muted and faint inks read at 4.5:1 on the ground, the cards and their bubbles', () => {
  for (const style of STYLES) {
    for (const scheme of SCHEMES) {
      for (const palette of PALETTE_CHOICES) {
        for (const frameText of FRAMES) {
          for (const customAccent of ACCENTS) {
            const grounds = style === 'custom' ? CUSTOM_GROUNDS : [undefined];
            for (const customGround of grounds) {
              const c = buildColors(style, scheme, palette, { customAccent, frameText, customGround });
              const where = `${style} ${scheme} ${palette} ${frameText} ${customAccent} ${customGround ?? ''}`;
              for (const ground of [c.background, c.surface, c.surfaceAlt]) {
                assert.ok(contrast(c.text, ground) >= 4.5, `${where}: text on ${ground}`);
                assert.ok(contrast(c.textMuted, ground) >= 4.5, `${where}: muted on ${ground}`);
                assert.ok(contrast(c.textFaint, ground) >= 4.5, `${where}: faint on ${ground}`);
              }
              // A message's time on our bubble and on theirs.
              assert.ok(contrast(timeInk(c.onPrimary, c.primary, c.textMuted), c.primary) >= 4.5 || contrast(c.onPrimary, c.primary) < 4.5, `${where}: our time`);
              assert.ok(contrast(timeInk(c.text, c.surfaceAlt, c.textMuted), c.surfaceAlt) >= 4.5, `${where}: their time`);
            }
          }
        }
      }
    }
  }
});

// SOS, the outing's SOS and the panic sign lie on the danger colour, a light pink in the dark styles
// (white on it read at 1.6 to 2.5), and on the text colour while pressed; a count on the warning one.
test('a label on the danger, warning and pressed colours reads at 4.5:1 in every style, glass and Clear view', () => {
  const reads = (c: { danger: string; warning: string; text: string }, where: string) => {
    for (const fill of [c.danger, c.warning, c.text]) assert.ok(contrast(inkOn(fill), fill) >= 4.5, `${where}: label on ${fill}`);
  };
  for (const style of STYLES) {
    for (const scheme of SCHEMES) {
      for (const palette of PALETTE_CHOICES) {
        const customAccent = '#0EA5E9';
        for (const customGround of style === 'custom' ? CUSTOM_GROUNDS : [undefined]) reads(buildColors(style, scheme, palette, { customAccent, frameText: 'palette', customGround }), `${style} ${scheme} ${palette} ${customGround ?? ''}`);
        if (!takesGlass(style)) continue;
        const c = buildColors(style, scheme, palette, { customAccent, frameText: 'palette' });
        for (const glassKind of GLASS_KINDS) reads(withLook(c, { look: 'glass', style, scheme, palette, customAccent, glassKind, glassBehind: 'wall', blur: false }), `${style} ${scheme} ${palette} ${glassKind}`);
      }
    }
  }
  for (const scheme of SCHEMES) for (const strong of [false, true]) reads(clearColors(scheme, strong), `clear ${scheme}`);
  assert.equal(inkOn('#FFBAB3'), '#000000');
  assert.equal(inkOn('#8A1A13'), '#FFFFFF');
  // And those three take it, pressed or not.
  const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  for (const screen of ['app/sos.tsx', 'app/outing.tsx']) assert.match(read(screen), /color: inkOn\(pressed \? colors\.text : colors\.danger\)/);
  assert.match(read('app/index.tsx'), /color=\{inkOn\(colors\.danger\)\} style=\{styles\.panicMark\}/);
});

test('glass: the text, muted and faint inks read at 4.5:1 on their hardest point, at noon and at dusk', () => {
  for (const style of STYLES.filter(takesGlass)) {
    for (const scheme of SCHEMES) {
      // A style of one scheme only (Neon is dark, Paper light) is never drawn in the other.
      if (style !== 'custom' && resolveScheme(style, scheme, scheme) !== scheme) continue;
      for (const palette of PALETTE_CHOICES) {
        for (const kept of GLASS_KINDS) {
          // Over a style's own scene the glass is in panes, whichever kind is kept (12-22).
          const glassKind = shownGlassKind(style, 'glass', kept, 'auto', 'wall');
          const customAccent = '#0EA5E9';
          const c = buildColors(style, scheme, palette, { customAccent, frameText: 'palette' });
          const g = withLook(c, { look: 'glass', style, scheme, palette, customAccent, glassKind, glassBehind: 'wall', blur: false });
          const ground = inkGround(glassSide(scheme), rawAccent(style, scheme, palette, customAccent), true, glassKind);
          const where = `${style} ${scheme} ${palette} ${glassKind}`;
          for (const key of ['text', 'textMuted', 'textFaint'] as const) assert.ok(contrast(g[key], ground) >= 4.5, `${where}: ${key} on ${ground}`);
        }
      }
    }
  }
});

test('the dark side is a dark grey (#131118), not near-black, and its text is not pure white', () => {
  for (const accent of ACCENTS) assert.equal(wallLayers('dusk', accent).base, '#131118');
  assert.equal(barColor('dusk'), '#131118');
  // Near-black reads under 1.1:1 against black; #131118 at 1.13.
  assert.ok(contrast(barColor('dusk'), '#000000') >= 1.12);
  const c = buildColors(DEFAULT_LOOK.style, 'dark', DEFAULT_LOOK.palette, DEFAULT_LOOK);
  const g = withLook(c, { look: 'glass', style: DEFAULT_LOOK.style, scheme: 'dark', palette: DEFAULT_LOOK.palette, customAccent: DEFAULT_LOOK.customAccent, glassKind: DEFAULT_LOOK.glassKind, blur: false });
  for (const ink of [c.text, g.text]) assert.notEqual(ink.toUpperCase(), '#FFFFFF');
});

test('our glossy bubble: its lighter top keeps the words as readable as the plain accent (#145 Η)', () => {
  for (const style of STYLES) {
    for (const scheme of SCHEMES) {
      for (const palette of PALETTE_CHOICES) {
        const c = buildColors(style, scheme, palette, { customAccent: '#0EA5E9', frameText: 'palette' });
        const { top, css } = glossColors(c.primary, c.onPrimary);
        assert.ok(css.startsWith(`linear-gradient(160deg, ${top} 0%`), `${style} ${scheme} ${palette}: gradient`);
        assert.ok(contrast(c.onPrimary, top) >= Math.min(4.5, contrast(c.onPrimary, c.primary)) - 0.001, `${style} ${scheme} ${palette}: top`);
      }
    }
  }
  // The deep glass's edge: lit from the top left, brighter than the plain edge.
  for (const side of ['noon', 'dusk'] as const) {
    const e = glassEdge(side);
    assert.notEqual(e.lit, e.plain);
  }
});

test('the greeting\'s middle colour reads as large text (3:1) on the ground, light or dark', () => {
  for (const style of STYLES) {
    for (const scheme of SCHEMES) {
      for (const palette of PALETTE_CHOICES) {
        for (const customAccent of ACCENTS) {
          const grounds = style === 'custom' ? CUSTOM_GROUNDS : [undefined];
          for (const customGround of grounds) {
            const c = buildColors(style, scheme, palette, { customAccent, frameText: 'palette', customGround });
            assert.ok(contrast(greetingMid(c), c.background) >= 3, `${style} ${scheme} ${palette} ${customAccent} ${customGround ?? ''}: ${greetingMid(c)} on ${c.background}`);
          }
        }
      }
    }
  }
});
