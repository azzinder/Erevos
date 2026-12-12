// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The People map and the Thread (his card 12-12 «Ναι, και τα δύο», erevos-ui-preview/people-map/
// ΥΛΟΠΟΙΗΣΗ-ΧΑΡΤΗΣ-ΝΗΜΑ.md Χ1-Χ3): two choices of the look, kept per space, List and Bubbles until
// chosen; faces that keep their place and never sit on each other; the Thread's inks on the ground.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { byRing, faceSize, keyAngle, MAP_MOST, MAP_RINGS, mapRows, placeFaces } from '../lib/people-map';
import { greekTo } from '../lib/greet-name';
import { bubbleStyles, softBubble, THREAD_FLAT } from '../theme/bubbles';
import { buildColors, contrast, PALETTE_CHOICES, STYLES } from '../theme/colors';
import { checkedLook, DEFAULT_LOOK } from '../theme/look';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

const NOW = new Date(2026, 11, 12, 12, 0, 0).getTime();
const HOUR = 3600_000;
const DAY = 24 * HOUR;
const key = (i: number) => (i * 2654435761).toString(16).padStart(8, '0').repeat(8);

test('List and Bubbles until chosen; Map and Thread kept as chosen; anything else the default', () => {
  assert.equal(DEFAULT_LOOK.homeView, 'list');
  assert.equal(DEFAULT_LOOK.chatView, 'bubbles');
  assert.equal(checkedLook({}).homeView, 'list');
  assert.equal(checkedLook({}).chatView, 'bubbles');
  const kept = checkedLook({ ...DEFAULT_LOOK, homeView: 'map', chatView: 'thread' });
  assert.equal(kept.homeView, 'map');
  assert.equal(kept.chatView, 'thread');
  const junk = checkedLook({ ...DEFAULT_LOOK, homeView: 'orbit', chatView: 7 });
  assert.equal(junk.homeView, 'list');
  assert.equal(junk.chatView, 'bubbles');
});

test('the map holds the 15 latest, and says how many more', () => {
  const rows = Array.from({ length: 22 }, (_, i) => ({ identity: key(i), at: NOW - i * HOUR }));
  const { shown, more } = mapRows([...rows].reverse());
  assert.equal(MAP_MOST, 15);
  assert.equal(shown.length, 15);
  assert.equal(more, 7);
  assert.deepEqual(
    shown.map((row) => row.identity),
    rows.slice(0, 15).map((row) => row.identity),
  );
  assert.deepEqual(mapRows(rows.slice(0, 3)), { shown: rows.slice(0, 3), more: 0 });
});

test('a face keeps its angle: from its key, the same every time; only its ring moves with time', () => {
  assert.equal(keyAngle('abc'), keyAngle('abc'));
  assert.notEqual(keyAngle('abc'), keyAngle('abd'));
  const one = { identity: key(1), at: NOW - HOUR };
  const today = placeFaces([one], NOW, 388)[0];
  const week = placeFaces([{ ...one, at: NOW - 3 * DAY }], NOW, 388)[0];
  assert.equal(today.band, 'today');
  assert.equal(week.band, 'week');
  const angle = (f: { x: number; y: number }) => Math.atan2(f.y - 194, f.x - 194);
  assert.ok(Math.abs(Math.sin(angle(today) - angle(week))) < 1e-9, 'the same angle on another ring');
  // A message coming changes nothing for the others: the same rows give the same places.
  const rows = Array.from({ length: 9 }, (_, i) => ({ identity: key(i), at: NOW - i * 5 * HOUR }));
  assert.deepEqual(placeFaces(rows, NOW, 388), placeFaces([...rows].reverse(), NOW, 388));
});

test('faces never sit on each other or on a ring’s word, on a narrow phone and a wide one', () => {
  for (const side of [336, 388, 420]) {
    for (let seed = 0; seed < 40; seed++) {
      // Five on each ring, as a busy day has it.
      const rows = Array.from({ length: 15 }, (_, i) => ({ identity: key(seed * 31 + i), at: NOW - (i < 5 ? i * HOUR : i < 10 ? 2 * DAY + i * HOUR : 20 * DAY + i * DAY) }));
      const faces = placeFaces(rows, NOW, side);
      assert.equal(faces.length, 15);
      for (let a = 0; a < faces.length; a++) {
        const f = faces[a];
        assert.equal(f.size, faceSize(f.band, side < 376));
        for (let b = a + 1; b < faces.length; b++) {
          const g = faces[b];
          const apart = Math.hypot(f.x - g.x, f.y - g.y);
          assert.ok(apart >= (f.size + g.size) / 2, `side ${side} seed ${seed}: ${a} and ${b} overlap (${apart.toFixed(1)})`);
        }
        // Inside the map.
        assert.ok(f.x - f.size / 2 >= 0 && f.x + f.size / 2 <= side, `side ${side}: ${a} out at the side`);
      }
    }
  }
});

test('the rings: Today, This week, Older, from the middle out, at 20%, 32%, 43%; sizes 52/46/42, 46/42/38 narrow', () => {
  assert.deepEqual(
    MAP_RINGS.map((ring) => [ring.band, ring.radius]),
    [
      ['today', 0.2],
      ['week', 0.32],
      ['older', 0.43],
    ],
  );
  assert.deepEqual([faceSize('today', false), faceSize('week', false), faceSize('older', false)], [52, 46, 42]);
  assert.deepEqual([faceSize('today', true), faceSize('week', true), faceSize('older', true)], [46, 42, 38]);
  const rows = [
    { identity: 'a', at: NOW - 30 * DAY },
    { identity: 'b', at: NOW - HOUR },
    { identity: 'c', at: NOW - 2 * DAY },
  ];
  assert.deepEqual(
    byRing(rows, NOW).map((ring) => [ring.band, ring.rows.map((row) => row.identity)]),
    [
      ['today', ['b']],
      ['week', ['c']],
      ['older', ['a']],
    ],
  );
});

test('the Thread: no bubble, the words in the page’s own inks, at 4.5:1 on the ground in every look', () => {
  for (const style of STYLES) {
    for (const scheme of ['light', 'dark'] as const) {
      for (const palette of PALETTE_CHOICES) {
        const c = buildColors(style, scheme, palette, { customAccent: '#0EA5E9', frameText: 'palette' });
        const b = bubbleStyles('round', c, 'normal', 'thread');
        assert.equal(b.mine, THREAD_FLAT);
        assert.equal(b.theirs, THREAD_FLAT);
        assert.equal(b.mineText.color, c.text);
        assert.equal(b.theirsText.color, c.text);
        assert.equal(softBubble('square', c, true, 'thread'), THREAD_FLAT);
        const where = `${style} ${scheme} ${palette}`;
        for (const ink of ['text', 'textMuted', 'textFaint'] as const) assert.ok(contrast(c[ink], c.background) >= 4.5, `${where}: ${ink}`);
      }
    }
  }
  // Bubbles are as they were.
  const c = buildColors('modernist', 'dark', 'auto', { customAccent: '#0EA5E9', frameText: 'palette' });
  assert.notEqual(bubbleStyles('round', c).mine, THREAD_FLAT);
  assert.notEqual(bubbleStyles('round', c, 'normal', 'bubbles').mine, THREAD_FLAT);
});

test('«Γράψε στην Άννα»: the article from the name’s ending, or the plain words', () => {
  assert.equal(greekTo('Άννα'), 'στην Άννα');
  assert.equal(greekTo('Άννα Παππά'), 'στην Άννα Παππά');
  assert.equal(greekTo('Μαρία'), 'στη Μαρία');
  assert.equal(greekTo('Κατερίνα'), 'στην Κατερίνα');
  assert.equal(greekTo('Γιώργος'), 'στον Γιώργο');
  assert.equal(greekTo('Γιάννης Παππάς'), 'στον Γιάννη Παππά');
  assert.equal(greekTo('Κώστας'), 'στον Κώστα');
  assert.equal(greekTo('Γείτονες'), null);
  assert.equal(greekTo('Anna'), null);
  assert.equal(greekTo('Μαμά'), 'στη Μαμά');
  assert.equal(greekTo(''), null);
});

test('the screens: Clear view keeps its own; the map only on the home, from what the list would show', () => {
  const home = read('app/index.tsx');
  assert.match(home, /const mapChosen = !clear && look\.homeView === 'map'/);
  assert.match(home, /mapShown = mapChosen && !query\.trim\(\) && !archiveOn/);
  assert.match(home, /<PeopleMap rows=\{mapPeople\}/);
  assert.match(read('app/appearance.tsx'), /!look\.clear \? <ViewChoices/);
  assert.match(read('components/thread-row.tsx'), /look\.chatView === 'thread' && !look\.clear/);
  // One Svg for the rings and the line, no blur per face (#173).
  const map = read('components/people-map.tsx');
  assert.equal((map.match(/<Svg /g) ?? []).length, 1);
  assert.doesNotMatch(map, /BlurView|useGlassPane/);
  // Every chat screen reads as a Thread.
  for (const file of ['components/chat-thread-lines.tsx', 'components/group-chat.tsx', 'components/myself-chat.tsx', 'app/sms.tsx', 'app/xmpp-chat.tsx', 'app/nostr-chat.tsx', 'components/matrix-message.tsx']) {
    assert.match(read(file), /InThread|ThreadRow/, file);
  }
});
