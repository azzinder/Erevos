// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A colour chosen for one person's bubbles in a group (#298): kept only when it is one, drawn so that
// every word in the bubble reads, on this device only, and lost by nothing that remakes the group.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { checkedPersonColours, MAX_PERSON_COLOURS, personDrawn, personInk, pickedColour, pickedEdge, withPersonColour } from '../lib/person-colour';
import { checkedGroup } from '../lock/group-data';
import { bubbleStyles, fillsTheirs, softBubble, theirsFor, theirsInks, THEIRS_INKS, theirsNeed, theirsTile } from '../theme/bubbles';
import { clearColors } from '../theme/clear';
import { applyStyle, buildColors, contrast, SWATCHES } from '../theme/colors';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const BOB = 'b0'.repeat(32);
const look = { bubbles: 'round', chatView: 'bubbles' } as const;
const looks = (['light', 'dark'] as const).flatMap((scheme) => (['classic', 'modernist', 'custom'] as const).map((style) => buildColors(style, scheme, 'auto', { customAccent: '#0EA5E9', frameText: 'palette' } as never)));

test('the colours kept are #RRGGBB by person; anything else is let go of', () => {
  assert.deepEqual(checkedPersonColours({ [BOB]: '#e11d48', a: 'red', b: 5, '': '#111111', c: '#12345' }), { [BOB]: '#E11D48' });
  for (const wrong of [null, undefined, 'x', [], ['#111111'], {}, { a: 'url(x)' }]) assert.equal(checkedPersonColours(wrong), undefined);
  // Chosen twice is once; Automatic takes it back, and the last one leaves nothing behind.
  const one = withPersonColour(undefined, BOB, '#E11D48');
  const again = withPersonColour(one, BOB, '#0EA5E9');
  assert.deepEqual(again, { [BOB]: '#0EA5E9' });
  assert.deepEqual(one, { [BOB]: '#E11D48' }, 'the one before is not changed');
  assert.equal(withPersonColour(again, BOB, ''), undefined);
  assert.equal(withPersonColour(undefined, BOB, ''), undefined);
  // Past the most, the first chosen go, never the one just chosen.
  let many: Record<string, string> | undefined;
  for (let i = 0; i <= MAX_PERSON_COLOURS; i++) many = withPersonColour(many, `m${i}`, '#0EA5E9');
  assert.equal(Object.keys(many!).length, MAX_PERSON_COLOURS);
  assert.equal(pickedColour(many, 'm0'), '');
  assert.equal(pickedColour(many, `m${MAX_PERSON_COLOURS}`), '#0EA5E9');
});

test('a name in an XMPP group that is a word of the language is nobody\'s colour, and can have one', () => {
  for (const name of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    assert.equal(pickedColour({ [BOB]: '#E11D48' }, name), '', name);
    assert.equal(pickedColour(withPersonColour(undefined, name, '#E11D48'), name), '#E11D48', name);
  }
});

test('in any swatch and look the bubble is near the colour, and its words and every ink in it read', () => {
  for (const colors of looks) {
    for (const raw of SWATCHES) {
      const hex = raw.toUpperCase();
      const drawn = personDrawn(colors, look, BOB, hex);
      assert.ok(drawn.filled);
      const tile = theirsTile(drawn.colors)!;
      assert.ok(contrast(tile.tile, hex) < 1.5, `${hex}: ${tile.tile}`);
      const b = bubbleStyles('round', drawn.colors);
      assert.equal(b.theirs.backgroundColor, tile.tile);
      assert.equal(softBubble('round', drawn.colors, false).backgroundColor, tile.tile);
      for (const ground of [tile.tile, tile.top, tile.foot]) {
        assert.ok(contrast(String(b.theirsText.color), ground) >= 4.5, `${hex} words on ${ground}`);
        assert.ok(contrast(drawn.ink, ground) >= 4.5, `${hex} name on ${ground}`);
        assert.ok(contrast(String(b.theirsTime.color), ground) >= 4.4, `${hex} time on ${ground}: ${contrast(String(b.theirsTime.color), ground).toFixed(2)}`);
      }
      const dark = contrast(colors.text, '#000000') > contrast(colors.text, '#FFFFFF');
      const inside = theirsInks(drawn.colors);
      for (const k of THEIRS_INKS) if (/^#[0-9A-Fa-f]{6}$/.test(inside[k])) assert.ok(contrast(inside[k], tile.tile) >= Math.min(4.5, theirsNeed(colors[k], dark)) - 0.6, `${hex} ${k}`);
    }
    // Nobody else's bubble changes, nor ours, and one colour is one object however many rows ask.
    assert.equal(personDrawn(colors, look, BOB, '').colors, colors);
    assert.equal(personDrawn(colors, look, BOB, '').ink, personInk(BOB, colors));
    assert.equal(theirsFor(colors, '#E11D48'), theirsFor(colors, '#E11D48'));
    assert.deepEqual(bubbleStyles('round', theirsFor(colors, '#E11D48')).mine, bubbleStyles('round', colors).mine);
  }
});

test('where no bubble is filled, only the name and the edge take the colour; Clear view keeps its inks', () => {
  const colors = looks[0];
  for (const other of [{ bubbles: 'line', chatView: 'bubbles' }, { bubbles: 'round', chatView: 'thread' }] as const) {
    const drawn = personDrawn(colors, other, BOB, '#E11D48');
    assert.equal(drawn.filled, false);
    assert.equal(drawn.colors, colors, 'no ink is stepped on a tile that is not there');
    assert.notEqual(drawn.ink, personInk(BOB, colors));
    assert.deepEqual(pickedEdge(colors, other, drawn, '#E11D48'), other.chatView === 'thread' ? null : { borderLeftWidth: 4, borderLeftColor: drawn.ink });
    assert.equal(pickedEdge(colors, other, drawn, ''), null);
  }
  const clear = clearColors('light', 'blue' as never);
  assert.equal(personDrawn(clear, look, BOB, '#E11D48').ink, clear.accentText);
  applyStyle('neon');
  try {
    assert.equal(fillsTheirs(buildColors('neon', 'dark', 'auto'), look), false);
  } finally {
    applyStyle('classic');
  }
});

test('a group keeps the colours as it is read again, and a broken list loses only itself', () => {
  const group = { id: 'ab'.repeat(16), name: 'Walks', status: 'in' };
  assert.deepEqual(checkedGroup({ ...group, colours: { [BOB]: '#E11D48' } })?.colours, { [BOB]: '#E11D48' });
  const broken = checkedGroup({ ...group, colours: ['#E11D48'] });
  assert.equal(broken?.name, 'Walks');
  assert.equal(broken && 'colours' in broken, false);
});

test('the colours stay here: not handed on with the groups, and kept as a group is joined again or taken back', () => {
  const groups = read('lib/groups.ts');
  assert.match(groups, /look: _look, colours: _colours, \.\.\.g \}\) => \(\{ \.\.\.g, messages: \[\] \}\)/);
  assert.match(groups, /kept\?\.colours \? \{ colours: kept\.colours \}/);
  assert.match(read('lib/public-groups.ts'), /group\?\.colours \? \{ colours: group\.colours \}/);
});

test('a message in a group takes its words, its time and its ground all from its writer\'s bubble', () => {
  const group = read('components/group-chat.tsx');
  assert.doesNotMatch(group, /[^.\w]b\.theirs/, 'the time once kept the ink of everyone else\'s, unread on the colour');
  assert.equal(group.match(/their\.b\.theirsTime/g)?.length, 2);
});

test('every group offers it from a message that is not ours, and only groups', () => {
  assert.match(read('components/group-messages.tsx'), /if \(m\.from && !clear\) actions\.push\(\{ title: t\('Colour for \{name\}'/);
  assert.match(read('app/matrix-chat.tsx'), /if \(!room\?\.direct && message\.sender !== me && !look\.clear\) actions\.push\(\{ title: t\('Colour for \{name\}'/);
  assert.match(read('app/matrix-chat.tsx'), /colour=\{room\.direct \? '' : pickedColour\(room\.colours, message\.sender\)\}/);
  assert.match(read('app/xmpp-chat.tsx'), /const by = chat\?\.room && !message\.mine \? message\.by : undefined;/);
  for (const file of ['components/matrix-message.tsx', 'app/xmpp-chat.tsx']) assert.match(read(file), /<BubbleInks mine=\{mine\} colour=\{their\.filled \? colour : ''\}>/, file);
});
