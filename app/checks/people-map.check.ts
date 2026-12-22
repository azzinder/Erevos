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

import { boxesMeet, byRing, faceBox, faceSize, keyAngle, MAP_MOST, MAP_RINGS, mapHeight, mapRows, placeFaces } from '../lib/people-map';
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
  const today = placeFaces([one], NOW, 388).faces[0];
  const week = placeFaces([{ ...one, at: NOW - 3 * DAY }], NOW, 388).faces[0];
  assert.equal(today.band, 'today');
  assert.equal(week.band, 'week');
  const angle = (f: { x: number; y: number }) => Math.atan2(f.y - 194, f.x - 194);
  assert.ok(Math.abs(Math.sin(angle(today) - angle(week))) < 1e-9, 'the same angle on another ring');
  // The same rows give the same places, in whatever order they come.
  const rows = Array.from({ length: 9 }, (_, i) => ({ identity: key(i), at: NOW - i * 5 * HOUR }));
  assert.deepEqual(placeFaces(rows, NOW, 388), placeFaces([...rows].reverse(), NOW, 388));
  // One more, older than all, moves none of those there.
  const before = placeFaces(rows, NOW, 388).faces;
  const after = placeFaces([...rows, { identity: key(99), at: NOW - 40 * DAY }], NOW, 388).faces;
  for (const face of before) assert.deepEqual(after.find((f) => f.key === face.key), face);
});

// A random number from a seed, the same on every run (mulberry32).
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const RING_OF = (at: number) => (at >= new Date(2026, 11, 12).getTime() ? 0 : at >= new Date(2026, 11, 6).getTime() ? 1 : 2);

test('no face or name sits on another, or on a ring’s word, for any spread of 15, on a narrow phone, a wide one and a computer', () => {
  const spreads: Record<string, (r: () => number, i: number) => number> = {
    'all today': (r) => NOW - r() * 11 * HOUR,
    'all this week': (r) => NOW - (1 + r() * 4) * DAY,
    'all older': (r) => NOW - (8 + r() * 300) * DAY,
    'five each': (r, i) => (i < 5 ? NOW - r() * 11 * HOUR : i < 10 ? NOW - (1 + r() * 4) * DAY : NOW - (8 + r() * 300) * DAY),
    'any': (r) => NOW - r() * 30 * DAY,
  };
  for (const side of [336, 388, 480]) {
    for (const [name, at] of Object.entries(spreads)) {
      let least = 15;
      for (let seed = 0; seed < 200; seed++) {
        const r = random(seed * 7919 + side);
        const rows = Array.from({ length: 15 }, (_, i) => ({ identity: Math.floor(r() * 2 ** 52).toString(16) + i, at: at(r, i) }));
        const { faces, left } = placeFaces(rows, NOW, side);
        assert.equal(faces.length + left.length, 15);
        least = Math.min(least, faces.length);
        const boxes = faces.map((f) => faceBox(f.x, f.y, f.size));
        for (let a = 0; a < faces.length; a++) {
          const f = faces[a];
          assert.equal(f.size, faceSize(f.band, side < 376));
          for (let b = a + 1; b < faces.length; b++) assert.ok(!boxesMeet(boxes[a], boxes[b], 0), `${side} ${name} ${seed}: ${a} and ${b} meet`);
          assert.ok(boxes[a].left >= -10 && boxes[a].right <= side + 10 && boxes[a].top >= 0 && boxes[a].bottom <= mapHeight(side), `${side} ${name} ${seed}: ${a} off the map`);
          for (const ring of MAP_RINGS) {
            const y = side / 2 - ring.radius * side;
            const word = { left: side / 2 - 64, right: side / 2 + 64, top: y - 12, bottom: y + 12 };
            assert.ok(!boxesMeet(boxes[a], word, 0), `${side} ${name} ${seed}: ${a} on the word of ${ring.band}`);
          }
          // Never on a ring nearer the middle than its time says.
          const row = rows.find((one) => one.identity === f.key)!;
          assert.ok(MAP_RINGS.findIndex((ring) => ring.band === f.band) >= RING_OF(row.at), `${f.key} nearer than its time`);
        }
      }
      // Room for most of them even when all are on one ring: the rest are «+N more».
      assert.ok(least >= 9, `${side} ${name}: only ${least} of 15 found room`);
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
  // The card of the face picked stands above the bar, over the list, wherever the map is scrolled.
  assert.match(home, /mapPickedRow \? \(\s*<View style=\{\[styles\.mapCard, \{ bottom: insets\.bottom \+ barRoom/);
  assert.match(read('components/people-map.tsx'), /row\.verified \? `✓ \$\{t\('Verified contact'\)\}`/);
  assert.match(read('app/appearance.tsx'), /appWide && !look\.clear && more \? <ViewChoices/);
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

test('home: Unread, the Ways and the pinned faces move up out of sight a moment after they show (his word 12-13)', async () => {
  const { TOP_HIDES_AFTER, topHidesRoom, reachesTop } = await import('../lib/home-top-hides');
  assert.equal(TOP_HIDES_AFTER, 1500);
  // FABLE! φ1: with few chats, or the map on a tall phone, the list could stop short and cut the
  // faces in half. With the room given, it reaches them whatever the content.
  for (const high of [560, 690, 760, 900]) {
    for (const ends of [120, 180, 240, 320]) {
      for (const content of [0, 300, high, high + ends / 2, high + ends - 1, high + 2 * ends, 3000]) {
        const room = topHidesRoom(high, ends).minHeight;
        assert.ok(reachesTop(Math.max(content, room), high, ends), `${high} ${ends} ${content}`);
      }
    }
  }
  assert.equal(reachesTop(690 + 200, 690, 240), false); // what FABLE! found without it
  const home = read('app/index.tsx');
  // In the map and in the list, never in Clear view nor with a screen reader on.
  assert.match(home, /const topHides = !clear && !reader && \(tilesOn \|\| facesShown\);/);
  // Not if the list was touched first, nor when it is already at them or past them (FABLE! φ2).
  // Where the lines end is read when the time comes, never as it was when the time began: just
  // unlocked, they are not measured yet (#219); a time that came too early is owed, and paid once they are.
  assert.match(home, /topEndsNow\.current = topEnds;/);
  assert.match(home, /const ends = topEndsNow\.current;\s*if \(listTouched\.current\) return;\s*if \(ends <= 0\) \{\s*hideOwed\.current = true;\s*return;\s*\}\s*if \(listAt\.current >= ends - 1\) return;\s*listRef\.current\?\.scrollToOffset\(\{ offset: ends, animated: moving \}\);/);
  assert.match(home, /const settle = setTimeout\(hideTop, TOP_HIDES_AFTER\);/);
  assert.match(home, /if \(!hideOwed\.current \|\| topEnds <= 0 \|\| listHigh <= 0\) return;/);
  // Owed until its moment has passed: measured again within it, the moment begins again and is not lost (FABLE! φ1).
  assert.match(home, /const soon = setTimeout\(\(\) => \{\s*hideOwed\.current = false;\s*hideTop\(\);\s*\}, 60\);\s*return \(\) => clearTimeout\(soon\);/);
  assert.doesNotMatch(home, /listHigh <= 0\) return;\s*hideOwed\.current = false;/);
  assert.match(home, /onScrollBeginDrag=\{\(\) => \{\s*listTouched\.current = true;/);
  assert.match(home, /listAt\.current = event\.nativeEvent\.contentOffset\.y;/);
  // As a scroll of the list, with room to go up that far: a pull down brings them back.
  assert.match(home, /<FlatList<InboxRow \| PublicItem \| Section>\s*ref=\{listRef\}/);
  assert.match(home, /paddingBottom: insets\.bottom \+ barRoom \+ 120 \}, topRoom\]/);
  assert.match(home, /onLayout=\{\(event\) => setTopEnds\(Math\.round\(event\.nativeEvent\.layout\.y \+ event\.nativeEvent\.layout\.height\)\)\}/);
});

test('#214: a scroll bar coming and going on a computer does not make the map flicker', async () => {
  const { mapSide, mapHeight, GROW_AFTER } = await import('../lib/people-map');
  // The loop of his video: the list is too tall with the map at full width, so a bar of 15 comes;
  // without the bar it is short enough, so the bar goes. The map must settle, not swing.
  const pane = 400;
  const bar = 15;
  const view = 900;
  const above = 380;
  let side = 0;
  let width = pane;
  const sides: number[] = [];
  for (let i = 0; i < 12; i++) {
    side = mapSide(side, width);
    sides.push(side);
    const tall = above + mapHeight(side) + 120 > view + 8; // taller than the pane by a little, at full width only
    width = tall ? pane - bar : pane;
  }
  assert.equal(new Set(sides.slice(4)).size, 1, sides.join(' '));
  assert.ok(sides.includes(pane - bar), 'the bar did come once'); // else the case above would prove nothing
  // A real change of the window still reaches it, both ways.
  assert.equal(mapSide(380, 380 + GROW_AFTER + 1), 380 + GROW_AFTER + 1);
  assert.equal(mapSide(380, 300), 300);
  assert.match(read('components/people-map.tsx'), /setSide\(\(was\) => mapSide\(was, width\)\)/);
});

test('panes on a computer: their edges make them wider or narrower, the chat keeps its room (his word 12-13)', async () => {
  const { paneWidth, PANE_LEAST, CHAT_LEAST, RAIL_ROOM, DETAILS_MOST } = await import('../lib/pane-widths');
  for (const window of [1000, 1280, 1440, 1920, 3840]) {
    for (const wanted of [0, 200, 320, 500, 900, 5000]) {
      const list = paneWidth(wanted, window, 0, RAIL_ROOM);
      assert.ok(list >= PANE_LEAST);
      if (window - RAIL_ROOM - CHAT_LEAST >= PANE_LEAST) assert.ok(window - RAIL_ROOM - list >= CHAT_LEAST, `${window} ${wanted}`);
      const details = paneWidth(wanted, window, list, RAIL_ROOM, DETAILS_MOST);
      assert.ok(details <= Math.max(PANE_LEAST, DETAILS_MOST));
    }
  }
  // Not moved: as before.
  assert.equal(paneWidth(320, 1000, 0, RAIL_ROOM), 320);
  assert.equal(paneWidth(340, 1440, 400, RAIL_ROOM, DETAILS_MOST), 340);
  const home = read('app/index.tsx');
  assert.match(home, /<PaneEdge side="left" width=\{shownListWidth\}/);
  assert.match(read('app/chat.tsx'), /<PaneEdge side="right" width=\{shownDetailsWidth\}/);
  // Only on a computer or a browser; kept as a width alone, never a name.
  const edge = read('components/pane-edge.tsx');
  assert.match(edge, /if \(Platform\.OS !== 'web'\) return null;/);
  assert.match(read('lib/pane-widths.ts'), /localStorage\?\.setItem\(KEY\[key\], String\(Math\.round\(width\)\)\)/);
});

test('the bar at the left on a computer: whole, icons only, hidden, whole again (his card 12-13)', async () => {
  const { nextRail, RAIL_WIDTHS } = await import('../lib/pane-widths');
  assert.equal(nextRail('whole'), 'signs');
  assert.equal(nextRail('signs'), 'hidden');
  assert.equal(nextRail('hidden'), 'whole');
  assert.ok(RAIL_WIDTHS.whole > RAIL_WIDTHS.signs && RAIL_WIDTHS.signs > RAIL_WIDTHS.hidden && RAIL_WIDTHS.hidden >= 12);
  const rail = read('components/bottom-bar.tsx');
  // Hidden, its button stays, to bring it back; with icons only, the names stay for a screen reader.
  assert.match(rail, /if \(shape === 'hidden'\) \{\s*return \(\s*<View[^>]*>\s*\{turn\}/);
  assert.match(rail, /\{signsOnly \? null : \(/);
  assert.match(rail, /accessibilityLabel=\{badge > 0 \? `\$\{label\}, \$\{badge\}` : label\}/);
  // The panes leave the rail's room as it is now.
  assert.match(read('app/index.tsx'), /const railRoom = RAIL_WIDTHS\[useRailShape\(\)\];/);
  assert.match(read('app/chat.tsx'), /const railRoom = RAIL_WIDTHS\[useRailShape\(\)\];/);
});

test('the details beside a chat on a computer hide too, but for a thin edge that brings them back (his word 12-13)', async () => {
  const { detailsRoomOf, DETAILS_HIDDEN_WIDTH, DETAILS_WIDTH, RAIL_WIDTHS } = await import('../lib/pane-widths');
  assert.equal(DETAILS_HIDDEN_WIDTH, RAIL_WIDTHS.hidden);
  assert.equal(detailsRoomOf(true, 500), DETAILS_HIDDEN_WIDTH);
  assert.equal(detailsRoomOf(false, 500), 500);
  assert.equal(detailsRoomOf(false, undefined), DETAILS_WIDTH);
  const chat = read('app/chat.tsx');
  assert.match(chat, /\{panel && detailsHidden \? \(/);
  assert.match(chat, /onPress=\{\(\) => setDetailsHidden\(false\)\} accessibilityRole="button" accessibilityLabel=\{t\('Show the details'\)\}/);
  assert.match(chat, /onPress=\{\(\) => setDetailsHidden\(true\)\} accessibilityRole="button" accessibilityLabel=\{t\('Hide the details'\)\}/);
  // A tap on the name or on Details brings them back, never the sheet over the chat.
  assert.match(chat, /setDetails\(false\);\s*if \(detailsHidden\) setDetailsHidden\(false\);/);
  // The list leaves only the thin edge for them while hidden.
  assert.match(read('app/index.tsx'), /detailsRoomOf\(detailsHidden, keptDetails\)/);
  assert.match(read('lib/pane-widths.ts'), /const DETAILS_KEY = 'erevos\.pane\.detailsHidden';/);
});

test('#215: on a computer every chat opens in the pane beside the list, and back closes it there', async () => {
  const { paneRouteOf } = await import('../lib/pane-paths');
  assert.deepEqual(paneRouteOf('/matrix-chat?room=%21a%3Ab.c&hidden=1'), { path: '/matrix-chat', params: { room: '!a:b.c', hidden: '1' } });
  assert.deepEqual(paneRouteOf('/sms?to=%2B30690'), { path: '/sms', params: { to: '+30690' } });
  assert.deepEqual(paneRouteOf('/group?id=abc'), { path: '/group', params: { id: 'abc' } });
  assert.equal(paneRouteOf('/matrix'), null); // an invitation keeps its own screen
  const home = read('app/index.tsx');
  // One person's row (#245) opens its one view, not a pane.
  assert.match(home, /if \(!split \|\| row\.invited \|\| row\.person\) return undefined;/);
  assert.match(home, /const route = paneRouteOf\(rowHref\(row\)\);/);
  // The SMS rows too, read as they are tapped (HomeChatRow, rowActs).
  assert.match(home, /open: \(row\) => openOf\(row\),/);
  assert.match(home, /if \(kind === 'sms'\) return <ChatRow row=\{row\} now=\{now\} onOpen=\{open\}/);
  assert.match(home, /onOpen=\{openMarked\}/); // the pinned faces too
  // Each screen reads what it shows from the pane, and its back closes the pane.
  for (const file of ['app/sms.tsx', 'app/matrix-chat.tsx', 'app/xmpp-chat.tsx', 'app/nostr-chat.tsx', 'app/group.tsx']) {
    const screen = read(file);
    assert.match(screen, /useScreenParams</, file);
    assert.doesNotMatch(screen, /router\.back\(\)|useLocalSearchParams/, file);
  }
  // No bare way out of the home either (FABLE! φ1): neither these screens nor what they are drawn
  // with replace the screen or go back by the router; a contact's chat opens in the pane instead.
  for (const file of ['app/sms.tsx', 'app/matrix-chat.tsx', 'app/xmpp-chat.tsx', 'app/nostr-chat.tsx', 'app/group.tsx', 'components/sms-own.tsx', 'components/chat-look.tsx']) {
    assert.doesNotMatch(read(file), /router\.(back|replace|canGoBack|dismiss)\(/, file);
  }
  const { paneChatOf } = await import('../lib/pane-paths');
  const id = 'a'.repeat(64);
  assert.deepEqual(paneChatOf(`/chat?contact=${id}`), { contact: id });
  assert.deepEqual(paneChatOf(`/chat?contact=${id}&phone=%2B30690`), { contact: id, phone: '+30690' });
  assert.equal(paneChatOf('/chat?contact=nothex'), null);
  assert.equal(paneChatOf(`/sms?contact=${id}`), null);
  assert.match(home, /value=\{\{ params: paneRoute\.params, close: \(\) => setPaneRoute\(null\), open: openInPane \}\}/);
  assert.match(home, /<ChatView key=\{paneContact\.contact\} params=\{paneContact\}/);
  assert.match(read('lib/pane-route.ts'), /if \(!pane\) router\.replace\(href[^\n]*\n\s+else if \(!pane\.open\(href\)\) router\.push\(href/);
  assert.match(read('components/chat-look.tsx'), /\{header && !paneClose \? <HeaderInLook \/> : null\}/);
});

test('#229: opening a chat from the map lets the picked face go, so its card is gone back on Home', () => {
  const map = read('components/people-map.tsx');
  // A second tap on a face (or one with the screen reader on) opens and lets the face go.
  assert.match(map, /const open = \(row: InboxRow\) => \{\s*openRow\(row, onOpen\(row\)\);\s*onPick\(null\);/);
  // The card's «Open the chat» and «Call» close it after opening.
  const card = map.slice(map.indexOf('export function PickedCard'));
  assert.equal(card.match(/openRow\(row, onOpen\);\s*onClose\(\);/g)?.length, 2);
  assert.equal(card.match(/openRow\(/g)?.length, 2);
  // Home gives the card the way to close it: the picked face set to none.
  assert.match(read('app/index.tsx'), /<PickedCard [^>]*onClose=\{\(\) => setMapPicked\(null\)\}/);
});
