// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Clear view (Καθαρή όψη, Κ1 of erevos-ui-preview/clear-view/ΥΛΟΠΟΙΗΣΗ-ΚΑΘΑΡΗ-ΟΨΗ.md): every text
// reads at 7:1, every edge at 3:1, and it draws over every other choice of the look.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { CLEAR, CLEAR_EDITION, CLEAR_TEXT_SCALE, clearColors, clearLook } from '../theme/clear';
import { contrast } from '../theme/colors';
import { checkedLook, DEFAULT_LOOK } from '../theme/look';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('every text reads at 7:1 on every ground, every edge at 3:1, in light and in dark', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const c = CLEAR[scheme];
    for (const ink of ['text', 'textMuted', 'textFaint', 'accentText', 'success', 'danger', 'warning'] as const) {
      for (const ground of ['background', 'surface', 'surfaceAlt', 'surfacePressed', 'primarySoft'] as const) {
        assert.ok(contrast(c[ink], c[ground]) >= 7, `${scheme}: ${ink} ${c[ink]} on ${ground} ${c[ground]}: ${contrast(c[ink], c[ground]).toFixed(2)}`);
      }
    }
    assert.ok(contrast(c.onPrimary, c.primary) >= 7, `${scheme}: on the main button`);
    assert.ok(contrast(c.heroText, c.hero) >= 7, `${scheme}: on the hero`);
    for (const ground of ['background', 'surface'] as const) {
      assert.ok(contrast(c.border, c[ground]) >= 3, `${scheme}: border on ${ground}`);
      assert.ok(contrast(c.primary, c[ground]) >= 3, `${scheme}: main button on ${ground}`);
    }
    const all = clearColors(scheme);
    assert.equal(all.ground, c.background);
    assert.equal(all.popover, c.surface);
  }
  for (const badge of Object.values(CLEAR_EDITION)) assert.ok(contrast('#FFFFFF', badge) >= 7, badge);
});

test('it draws over the rest of the look, which stays kept as chosen', () => {
  assert.equal(DEFAULT_LOOK.clear, false);
  assert.equal(checkedLook({ clear: true }).clear, true);
  assert.equal(checkedLook({ clear: 'yes' }).clear, false);
  const chosen = { ...DEFAULT_LOOK, look: 'glass' as const, wallpaper: 'photo' as const, motion: true, style: 'neon' as const };
  assert.equal(clearLook(chosen), chosen);
  const clear = clearLook({ ...chosen, clear: true });
  assert.equal(clear.look, 'flat');
  assert.equal(clear.wallpaper, 'plain');
  assert.equal(clear.motion, false);
  assert.equal(clear.style, 'classic');
  assert.ok(CLEAR_TEXT_SCALE >= 1.2);
  const context = read('theme/context.tsx');
  assert.match(context, /const look = useMemo\(\(\) => clearLook\(kept\), \[kept\]\);/);
  assert.match(context, /colors: look\.clear \? clearColors\(scheme\) :/);
  // A chat's own look gives way to Clear view.
  assert.match(read('theme/chat-theme.tsx'), /look && !outer\.clear \?/);
  assert.match(read('components/ui.tsx'), /clear \? clearSized\(variants\[variant\]\) : null/);
  assert.match(read('app/appearance.tsx'), /title=\{t\('Clear view'\)\}[\s\S]*?onPress=\{\(\) => void setLook\(\{ clear: !look\.clear \}\)\}/);
});
