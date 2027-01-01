// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Their messages stand off the wallpaper (#176) and the bar's coloured frame is thinner (#177).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { oursInks, oursSoftTile, theirsInks, OURS_INKS, softBubble, theirsGround, theirsHardest, theirsNeed, theirsTile, THEIRS_GROUND_ALPHA, THEIRS_INKS } from '../theme/bubbles';
import { buildColors, contrast, CUSTOM_GROUNDS, PALETTE_CHOICES, STYLES, takesGlass, timeInk, type Colors, type FrameText } from '../theme/colors';
import { GLASS_KINDS, withLook } from '../theme/glass';

const SCHEMES = ['light', 'dark'] as const;
const FRAMES: FrameText[] = ['palette', 'white'];
const ACCENTS = ['#0EA5E9', '#D9A441', '#94A3B8'];
import { BAR_EDGE } from '../lib/bottom-bar';

test('their bubbles are nearly solid over a see-through surface, their own colour kept (#176)', () => {
  assert.equal(THEIRS_GROUND_ALPHA, 0.92);
  assert.equal(theirsGround('rgba(255, 255, 255, 0.4)'), 'rgba(255, 255, 255, 0.92)');
  assert.equal(theirsGround('rgba(30, 32, 42, 0.5)'), 'rgba(30, 32, 42, 0.92)');
  // A solid surface stays as it is.
  assert.equal(theirsGround('#F2F2F2'), '#F2F2F2');
  assert.equal(theirsGround('rgba(10, 10, 10, 0.95)'), 'rgba(10, 10, 10, 0.95)');
  const bubbles = readFileSync(new URL('../theme/bubbles.ts', import.meta.url), 'utf8');
  assert.match(bubbles, /backgroundColor: theirsGround\(colors\.surfaceAlt\), borderRadius: corner, \.\.\.theirsEdge\(colors\)/);
});

test('their bubbles are tiles like ours, and every ink in them reads on the tile, its top and its foot, in every look (#176)', () => {
  let tiles = 0;
  const tryLook = (c: Colors, where: string, flat = false) => {
    const t = theirsTile(c);
    assert.ok(t, where);
    tiles++;
    const dark = contrast(c.text, '#000000') > contrast(c.text, '#FFFFFF');
    assert.notEqual(t.tile, c.primary, where);
    // Theirs keeps a distance from a flat dark ground (FABLE! φ1 on 72b076f6).
    if (flat && dark) assert.ok(contrast(t.tile, c.background) >= 1.15, `${where}: their tile ${t.tile} on ${c.background}`);
    // On other networks the faint status line is stepped on their tile, which is not darkened for it.
    const theirsInside = theirsInks(c);
    for (const ground of [t.tile, t.top, t.foot]) assert.ok(contrast(theirsInside.textFaint, ground) >= theirsNeed(theirsInside.textFaint, dark), `${where}: faint inside theirs on ${ground}`);
    // Ours on other networks: a tile of the accent, every ink but the accent's own reads on it, and inside
    // it the accent's ink is the words'.
    const o = oursSoftTile(c);
    assert.ok(o, where);
    const inside = oursInks(c);
    assert.equal(inside.accentText, c.text);
    for (const ground of [o.tile, o.top, o.foot]) {
      for (const key of OURS_INKS) assert.ok(contrast(c[key], ground) >= 4.5, `${where}: ours ${key} ${c[key]} on ${ground}`);
      for (const key of THEIRS_INKS) assert.ok(contrast(inside[key], ground) >= theirsNeed(inside[key], dark), `${where}: inside ours ${key} ${inside[key]} on ${ground}`);
    }
    for (const ground of [t.tile, t.top, t.foot]) {
      for (const key of THEIRS_INKS) {
        assert.ok(contrast(c[key], ground) >= theirsNeed(c[key], dark), `${where}: ${key} ${c[key]} on ${ground}`);
        if (key !== 'danger' && key !== 'success') assert.ok(contrast(c[key], ground) >= 4.5, `${where}: ${key} ${c[key]} on ${ground} under 4.5`);
      }
      // The time, made from the words, reads where it is hardest.
      assert.ok(contrast(timeInk(c.text, theirsHardest(t, c.text), c.textMuted), ground) >= 4.5, `${where}: time on ${ground}`);
    }
  };
  for (const style of STYLES) {
    for (const scheme of SCHEMES) {
      for (const palette of PALETTE_CHOICES) {
        for (const customAccent of ACCENTS) {
          for (const frameText of FRAMES) {
            for (const customGround of style === 'custom' ? CUSTOM_GROUNDS : [undefined]) {
              tryLook(buildColors(style, scheme, palette, { customAccent, frameText, customGround }), `${style} ${scheme} ${palette} ${customAccent} ${frameText} ${customGround ?? ''}`, true);
            }
          }
          if (!takesGlass(style)) continue;
          const c = buildColors(style, scheme, palette, { customAccent, frameText: 'palette' });
          for (const glassKind of GLASS_KINDS) {
            tryLook(withLook(c, { look: 'glass', style, scheme, palette, customAccent, glassKind, blur: false }), `${style} ${scheme} ${palette} ${customAccent} glass ${glassKind}`);
          }
        }
      }
    }
  }
  assert.ok(tiles > 300);
  // A colour we cannot step leaves the glass ground.
  assert.equal(theirsTile({ text: 'rgba(0, 0, 0, 0.9)', primary: '#7C5CFF', textMuted: '#666666', accentText: '#7C5CFF', danger: '#C00000', success: '#008000' }), null);
  const bubbles = readFileSync(new URL('../theme/bubbles.ts', import.meta.url), 'utf8');
  assert.match(bubbles, /backgroundColor: tile\.tile, borderRadius: corner, \.\.\.theirsGloss\(tile, colors\)/);
  assert.match(bubbles, /timeInk\(theirsWords, tile && !shape\.glow \? theirsHardest\(tile, theirsWords\)/);
});

test('the chats on other networks draw both sides as tiles too, and ours with the words\' ink inside (his card «Ναι, παντού ίδια»)', () => {
  const c = buildColors('classic', 'dark', 'auto', { customAccent: '#0EA5E9', frameText: 'palette' });
  assert.equal(softBubble('round', c, true).backgroundColor, oursSoftTile(c)!.tile);
  assert.equal(softBubble('round', c, false).backgroundColor, theirsTile(c)!.tile);
  assert.equal(softBubble('line', c, false).borderLeftWidth, 3);
  for (const file of ['../app/xmpp-chat.tsx', '../app/nostr-chat.tsx', '../components/matrix-message.tsx', '../components/chat-writing.tsx']) {
    const code = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.match(code, /<BubbleInks mine=/, file);
  }
});

test('the bar at the foot has a thin coloured frame (#177)', () => {
  assert.ok(BAR_EDGE < 1.5 && BAR_EDGE > 0);
  const bar = readFileSync(new URL('../components/bottom-bar.tsx', import.meta.url), 'utf8');
  // Clear view draws a plain frame of 2 dp instead (Κ2); the other designs of #199 have their own.
  assert.match(bar, /padding: clear \? 2 : pill \? BAR_EDGE : dock \? 1 : 0,\n\s+borderRadius: flat \? 0 : radius\.lg \+ 6\.5 \+ BAR_EDGE,/);
  assert.match(bar, /clear \|\| !pill \? null : gradientStyle\(barEdge\(colors\.primary\)\)/);
});
