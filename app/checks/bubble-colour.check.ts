// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { bubbleStyles, mineOf, oursSoftTile, THEIRS_INKS, theirsInks, theirsNeed, theirsTile, withOwnBubbles } from '../theme/bubbles';
import { buildColors, contrast, SWATCHES, type Colors } from '../theme/colors';
import { checkedLook } from '../theme/look';

const looks: Colors[] = (['light', 'dark'] as const).flatMap((scheme) =>
  (['classic', 'modernist', 'custom'] as const).map((style) => buildColors(style, scheme, 'auto', { customAccent: '#0EA5E9', frameText: 'palette' } as never)),
);

test('#178: the colours of our bubbles and theirs are kept with the look, as #RRGGBB or none', () => {
  const look = checkedLook({ mineColour: '#e11d48', theirsColour: 'red' });
  assert.equal(look.mineColour, '#E11D48');
  assert.equal(look.theirsColour, '');
  assert.equal(checkedLook({}).mineColour, '');
  const colors = looks[0];
  assert.equal(withOwnBubbles(colors, { mineColour: '', theirsColour: '' }), colors, 'none chosen: the same colours');
  const own = withOwnBubbles(colors, { mineColour: '#E11D48', theirsColour: '' });
  assert.equal(own.bubbleMine, '#E11D48');
  assert.equal(own.bubbleTheirs, undefined);
});

test('#178: any swatch chosen for ours or theirs, the words read on it in every look', () => {
  const near: number[] = [];
  for (const base of looks) {
    for (const raw of SWATCHES) {
      const hex = raw.toUpperCase();
      const colors = withOwnBubbles(base, { mineColour: hex, theirsColour: hex });
      const mine = mineOf(colors);
      assert.ok(contrast(mine.ink, mine.fill) >= 4.5, `${hex}: ours ${contrast(mine.ink, mine.fill).toFixed(2)}`);
      // Its own colour, or only a little darker or lighter.
      assert.ok(contrast(mine.fill, hex) < 1.5, `${hex} kept near: ${mine.fill}`);
      const b = bubbleStyles('round', colors);
      assert.equal(b.mine.backgroundColor, mine.fill);
      assert.equal(b.mineText.color, mine.ink);
      const dark = contrast(colors.text, '#000000') > contrast(colors.text, '#FFFFFF');
      const tile = theirsTile(colors)!;
      assert.ok(tile, hex);
      // Theirs stays near the colour chosen (FABLE! φ1): only the words were asked of it.
      assert.ok(contrast(tile.tile, hex) < 1.5, `${hex} theirs kept near: ${tile.tile} ${contrast(tile.tile, hex).toFixed(2)}`);
      near.push(contrast(tile.tile, hex));
      assert.ok(contrast(theirsInks(colors).text, tile.tile) >= 4.5, `${hex} words on theirs ${tile.tile}`);
      assert.equal(b.theirsText.color, theirsInks(colors).text);
      // Every other ink drawn inside theirs is stepped on its tile (theirsInks, TheirsChosenInks).
      const inside = theirsInks(colors);
      for (const k of THEIRS_INKS) {
        const ink = inside[k];
        if (!/^#[0-9A-Fa-f]{6}$/.test(ink)) continue;
        assert.ok(contrast(ink, tile.tile) >= Math.min(4.5, theirsNeed(colors[k], dark)) - 0.6, `${hex} ${k} ${ink} on theirs ${tile.tile}: ${contrast(ink, tile.tile).toFixed(2)}`);
      }
      const soft = oursSoftTile(colors)!;
      assert.ok(contrast(colors.text, soft.tile) >= theirsNeed(colors.text, dark) - 0.01, `${hex} words on ours (other networks)`);
    }
  }
  near.sort((x, y) => x - y);
  console.log(`theirs from chosen: median ${near[near.length >> 1].toFixed(2)}:1, most ${near[near.length - 1].toFixed(2)}:1`);
});

test('#178: Appearance → Messages offers both, with Automatic, and the menu draws ours in its colour', () => {
  const page = readFileSync('app/appearance.tsx', 'utf8');
  assert.match(page, /<BubbleColour title=\{t\('Colour of your messages'\)\} chosen=\{look\.mineColour\}/);
  assert.match(page, /<BubbleColour title=\{t\('Colour of their messages'\)\} chosen=\{look\.theirsColour\}/);
  assert.match(page, /<Chip label=\{t\('Automatic'\)\} selected=\{!chosen\} onPress=\{\(\) => choose\(''\)\} \/>/);
  assert.match(readFileSync('theme/context.tsx', 'utf8'), /withOwnBubbles\(withLook\(/);
  assert.match(readFileSync('components/message-menu.tsx', 'utf8'), /const own = mineOf\(colors\);/);
  assert.match(readFileSync('components/chat-thread-lines.tsx', 'utf8'), /<TheirsChosenInks on=\{!message\.mine && !!colors\.bubbleTheirs && !thread && !clear\}>/);
  assert.match(readFileSync('components/group-chat.tsx', 'utf8'), /<TheirsChosenInks on=\{!mine && !!colors\.bubbleTheirs\} colour=\{mine \? '' : their\.filled\}>/);
  // Matrix: «N answers in the thread» takes the accent's ink from inside the bubble (FABLE! on 7a06cc33).
  const matrix = readFileSync('components/matrix-message.tsx', 'utf8');
  assert.match(matrix, /<InsideAccent>\{plural\(message\.threadCount/);
  assert.doesNotMatch(matrix, /color=\{mine \? colors\.text : colors\.accentText\}/);
});
