// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The one list of a chat's messages (components/message-list.tsx, lib/message-list.ts,
// lib/thread-rows.ts): only what is near the screen is drawn, from the newest up; what is read keeps
// its place as messages come; the staircase, where it was left and the jumps to a message, to the
// first and to the last are its own. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { FIRST_LINES } from '../lib/first-paint';
import { AFTER_ROWS, afterRows, AT_END, awayOf, drawnIndex, drawnMore, drawnTo, FIRST_ROWS, guessOffset, heldOffset, isNear, jumpRows, keepsPlace, KEPT_MOST, KEPT_PAST, keptRows, KEY_LINE, KEY_PAGE, keyStep, MORE_ROWS, NEAR_ROWS, nearRows, ROW_LEAST, offsetAfterMore, oursCame, SCROLL_SAID_PHONE, SCROLL_SAID_WEB, stillComes, wantsMore } from '../lib/message-list';
import { groupKey, groupRows } from '../lib/group-rows';
import { FRESH_MS, justSent, networkKey, networkRows } from '../lib/network-rows';
import { smsThreadRows } from '../lib/sms-thread';
import type { ChatLine } from '../lib/sms-chat';
import { lineKey, messageKey, rowKeyOf, threadRows } from '../lib/thread-rows';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('the list counts its scrolling from its end: the arrows show away from an end', () => {
  // At its end (0): not away from it; a long list is away from its start.
  assert.deepEqual(awayOf(0, 600, 6000), { start: true, end: false });
  // Half a screen up: not yet away from the end; more: away.
  assert.deepEqual(awayOf(300, 600, 6000), { start: true, end: false });
  assert.deepEqual(awayOf(301, 600, 6000), { start: true, end: true });
  // At its start (the oldest at the top).
  assert.deepEqual(awayOf(5400, 600, 6000), { start: false, end: true });
  // A short chat is away from neither.
  assert.deepEqual(awayOf(0, 600, 400), { start: false, end: false });
});

test('a row is drawn by its place from the newest', () => {
  assert.equal(drawnIndex(99, 100), 0);
  assert.equal(drawnIndex(0, 100), 99);
  // Drawn short of its end (up to row 40): the last drawn is the list's first.
  assert.equal(drawnIndex(39, 40), 0);
  assert.equal(drawnIndex(40, 40), -1);
});

test('the staircase has all its rows laid out as the chat opens', () => {
  assert.ok(FIRST_ROWS >= FIRST_LINES);
});

test('a jump near what shows scrolls there; a far one draws the list around the row', () => {
  assert.equal(isNear(50, 45, 52), true);
  assert.equal(isNear(45 - NEAR_ROWS, 45, 52), true);
  assert.equal(isNear(45 - NEAR_ROWS - 1, 45, 52), false);
  assert.equal(isNear(52 + NEAR_ROWS + 1, 45, 52), false);
  // Nothing in sight yet: nothing is near.
  assert.equal(isNear(3, 0, -1), false);
  // Far: drawn up to a few rows after it, so it is among the first rows the list lays out.
  assert.equal(drawnTo(100, 5000), 100 + 1 + AFTER_ROWS);
  assert.ok(AFTER_ROWS + 1 < FIRST_ROWS);
  // The first message of the chat.
  assert.equal(drawnTo(0, 5000), 1 + AFTER_ROWS);
  // Near the end anyway: all of it.
  assert.equal(drawnTo(4995, 5000), 5000);
  // In a tall window more rows after it, so it can go where it is to at once: as many as fill what
  // shows under it, were each one line. On a phone, to the middle: as few as ever.
  assert.equal(afterRows(700, 0.5), AFTER_ROWS);
  assert.equal(afterRows(1400, 0.5), Math.ceil(700 / ROW_LEAST));
  assert.equal(afterRows(1400, 1), Math.ceil(1400 / ROW_LEAST));
  assert.equal(afterRows(0, 1), AFTER_ROWS);
  assert.equal(drawnTo(100, 5000, 39), 140);
  assert.equal(drawnTo(4995, 5000, 39), 5000);
  // The row is among those the list lays out at once then too, with a few before it.
  assert.equal(jumpRows(AFTER_ROWS), FIRST_ROWS);
  assert.equal(jumpRows(39), 39 + 1 + AFTER_ROWS);
  assert.match(read('components/message-list.tsx'), /const after = afterRows\(at\.current\.seen, place\);\n\s+drawTo\(drawnTo\(row, n, after\), jumpRows\(after\)\);/);
  // Scrolled towards the rows after it: more of them, to the end at most.
  assert.equal(drawnMore(113, 5000), 113 + MORE_ROWS);
  assert.equal(drawnMore(4990, 5000), 5000);
});

test('drawn short of its end, the rows after the last come by themselves while those drawn are few', () => {
  // How much of the list shows is not known yet: none.
  assert.equal(wantsMore(0, 0), false);
  // Those drawn do not fill what shows, so nothing can be scrolled (it is at 0): more.
  assert.equal(wantsMore(0, 600), true);
  // Read within a screen and a half of the last drawn: more. Farther: none.
  assert.equal(wantsMore(899, 600), true);
  assert.equal(wantsMore(900, 600), false);
  // The list is held to its length as it grows shorter than where it was read.
  assert.equal(heldOffset(500, 600, 800), 200);
  assert.equal(heldOffset(500, 600, 400), 0);
  assert.equal(heldOffset(100, 600, 2000), 100);
  // Gone to the first message of 500 one-line ones in a tall window (22 px each, 1400 px showing):
  // 13 rows are drawn, 286 px of them. More come until a screen and a half lies after what shows,
  // not all of the chat.
  const far = (count: number) => {
    const seen = 1400;
    const row = 22;
    let to = drawnTo(0, count);
    while (to < count && wantsMore(Math.max(0, to * row - seen), seen)) to = drawnMore(to, count);
    return { to, after: to * row - seen, seen };
  };
  const long = far(500);
  assert.ok(long.to < 500);
  assert.ok(long.after >= long.seen * 1.5);
  assert.ok(long.after < long.seen * 1.5 + MORE_ROWS * 22);
  // Fewer than fill it: all of them.
  assert.equal(far(60).to, 60);
  const list = read('components/message-list.tsx');
  assert.match(list, /\|\| !wantsMore\(at\.current\.offset, at\.current\.seen\) \|\|/);
  // How much shows comes from the list's own layout, not only from its scrolling; and where it is
  // is looked at as it is laid out, as a jump ends, and a frame after more rows are drawn (rows that
  // do not fill what shows change neither its size nor its scrolling).
  assert.match(list, /onLayout=\{\(event\) => \{\n\s+at\.current = \{ \.\.\.at\.current, seen: event\.nativeEvent\.layout\.height \};\n\s+placed\(\);/);
  assert.match(list, /jump\.current = null;\n\s+placedNow\.current\(\);\n\s+return;/);
  assert.match(list, /useEffect\(\(\) => \{\n\s+const frame = requestAnimationFrame\(\(\) => placedNow\.current\(\)\);\n\s+return \(\) => cancelAnimationFrame\(frame\);\n\s+\}, \[end\]\);/);
  // The arrows go by where it is then too.
  assert.match(list, /const placed = \(\) => \{\n[^}]*const \{ offset, seen, height \} = at\.current;\n\s+const next = awayOf\(offset, seen, height\);/);
});

test('on a phone, rows that came after the last drawn are counted before the list says where it is, so the next are not asked for at once', () => {
  // Read 300 px from the last drawn in a list 800 px tall showing 600: more rows are asked for.
  assert.equal(wantsMore(300, 600), true);
  // 40 rows of 50 px come: the list scrolls by as much to keep what is read in place, and says so
  // after its new size, or not at all. Counted as it grows: 2300 px from its end, and no more asked for.
  const after = offsetAfterMore(300, 2000, 600, 2800);
  assert.equal(after, 2200);
  assert.equal(wantsMore(after, 600), false);
  // Not counted, it would still read 300, and the rows after those would be drawn for nothing.
  assert.equal(wantsMore(offsetAfterMore(300, 0, 600, 2800), 600), true);
  // Few rows came, short ones: less than a screen and a half lies after what shows, and more are asked for, rightly.
  assert.equal(wantsMore(offsetAfterMore(0, 440, 600, 1300), 600), true);
  // Held to its length: with rows that still do not fill what shows it stays at 0, and more come (φ5).
  assert.equal(offsetAfterMore(0, 200, 600, 500), 0);
  // Growing shorter moves nothing further.
  assert.equal(offsetAfterMore(300, -100, 600, 2000), 300);
  const list = read('components/message-list.tsx');
  // Only rows the list asked for itself, on a phone; on the web it is put back by hand (keep).
  assert.match(list, /drawTo\(more, Platform\.OS === 'web' \? keptRows\([^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*moreComes\.current = Platform\.OS !== 'web';/);
  // Counted once, as its size is said; what the list says itself after is taken as it is.
  assert.match(list, /const grew = moreComes\.current \? height - at\.current\.height : 0;\n\s*if \(grew > 0\) moreComes\.current = false;/);
  assert.match(list, /offset: at\.current\.seen > 0 \? offsetAfterMore\(at\.current\.offset, grew, at\.current\.seen, height\) : at\.current\.offset \};\n\s*placed\(\);/);
  assert.match(list, /at\.current = \{ offset: contentOffset\.y, seen: layoutMeasurement\.height, height: contentSize\.height \};\n(?:\s*\/\/[^\n]*\n)*\s*moreComes\.current = stillComes\(moreComes\.current, moreHeight\.current, contentSize\.height\);\n\s*placed\(\);/);
});

test('the thread goes to its end as one of ours comes, not as one of theirs goes or earlier ones come (FABLE! σ2)', () => {
  // Ours written: newest, and one more.
  assert.equal(oursCame({ newest: 'a', count: 10 }, { newest: 'b', count: 11 }), true);
  // Theirs came: the newest is not ours.
  assert.equal(oursCame({ newest: 'b', count: 11 }, { newest: null, count: 12 }), false);
  // Their later one deleted or gone by its timer: ours is the newest again, but nothing came.
  assert.equal(oursCame({ newest: null, count: 12 }, { newest: 'b', count: 11 }), false);
  // Earlier ones came above, ours still the newest.
  assert.equal(oursCame({ newest: 'b', count: 11 }, { newest: 'b', count: 311 }), false);
  // A message's id is a number in a contact's chat.
  assert.equal(oursCame<number>({ newest: 4, count: 4 }, { newest: 5, count: 5 }), true);
});

test('rows asked for after the last drawn are still counted as they come, though a finger scrolls the list the while (FABLE! ν8)', () => {
  // Asked for at 800 px tall: a scroll said at that height says nothing of them; they are still counted.
  assert.equal(stillComes(true, 800, 800), true);
  // One said at its new height says where they left it: nothing more to count.
  assert.equal(stillComes(true, 800, 2800), false);
  // None asked for, nothing counted, at any height.
  assert.equal(stillComes(false, 800, 800), false);
  // Asked for at 1000 px tall, read 300 px from its end; a scroll said before they came, with the
  // finger 20 px further: once they come (2000 px), the list is read 2000 px further from its end,
  // and the rows after those are not asked for at once.
  assert.equal(stillComes(true, 1000, 1000), true);
  const before = 320;
  const counted = offsetAfterMore(before, 3000 - 1000, 600, 3000);
  assert.equal(counted, 2320);
  assert.equal(wantsMore(counted, 600), false);
  // As it was (cleared by that scroll), they were not counted, and more were asked for at once: a second 40.
  assert.equal(wantsMore(offsetAfterMore(before, 0, 600, 3000), 600), true);
  const list = read('components/message-list.tsx');
  // The height at the ask is kept with it.
  assert.match(list, /moreComes\.current = Platform\.OS !== 'web';\n\s*moreHeight\.current = at\.current\.height;/);
});

test('on a phone every scroll is said, so the list knows where its own scrolls left it (↓ in a list drawn short of its end)', () => {
  // React Native lets go of a scroll said sooner after the last than the throttle: `throttle >= max(17, since)`.
  const letGo = (throttle: number, since: number) => throttle >= Math.max(17, since);
  // At 100 ms, the list's own scroll back to its end, 30 ms after keeping its place said one, was let go (FABLE! φ6).
  assert.equal(letGo(100, 30), true);
  // At 16 none is, however soon after the last.
  for (const since of [0, 1, 8, 16, 17, 30, 99]) assert.equal(letGo(SCROLL_SAID_PHONE, since), false, String(since));
  assert.equal(SCROLL_SAID_PHONE, 16);
  // In a browser the rows in sight are read from the page at each one, and the last is always said: not each frame.
  assert.ok(SCROLL_SAID_WEB >= 50);
  const list = read('components/message-list.tsx');
  assert.match(list, /scrollEventThrottle=\{Platform\.OS === 'web' \? SCROLL_SAID_WEB : SCROLL_SAID_PHONE\}/);
  assert.doesNotMatch(list, /scrollEventThrottle=\{\d+\}/);
  // Rows that came are counted only for rows the list asked for itself: drawn anew for a jump or to its end, not.
  assert.match(list, /const drawTo = useCallback\(\(to: number, kept = FIRST_ROWS\) => \{\n\s+const \{ rows: all, count: n, keyOf: key \} = now\.current;\n\s+moreComes\.current = false;/);
  assert.match(list, /toEnd\.current = true;\n\s+moreComes\.current = false;\n\s+endUntil\.current = Date\.now\(\) \+ 500;/);
  assert.ok(list.indexOf('const moreComes = useRef(false);') < list.indexOf('const drawTo = useCallback('));
});

test('on the web the rows in sight stay laid out as more are drawn after the last', () => {
  // From the last drawn back to the first in sight, and a few past it.
  assert.equal(keptRows(53, 0), 53 + KEPT_PAST);
  assert.equal(keptRows(213, 16), 213 - 16 + KEPT_PAST);
  // Never fewer than the list opens with, nor more than it may lay out at once.
  assert.equal(keptRows(540, 530), FIRST_ROWS);
  assert.equal(keptRows(5000, 0), KEPT_MOST);
  // What is in sight is not known: as it opens.
  assert.equal(keptRows(53, -1), FIRST_ROWS);
  // A screen and a half after what shows, what shows, and the rows that come: within what it may lay out.
  assert.ok(KEPT_MOST >= 2.5 * 60 + MORE_ROWS + KEPT_PAST);
  const list = read('components/message-list.tsx');
  assert.match(list, /drawTo\(more, Platform\.OS === 'web' \? keptRows\(more, seen\.to < seen\.from \? -1 : seen\.from\) : FIRST_ROWS\);/);
  assert.match(list, /initialNumToRender=\{firstRows\}/);
  // A jump, and going to the end, lay out as few as it opens with.
  assert.match(list, /const drawTo = useCallback\(\(to: number, kept = FIRST_ROWS\) => \{/);
  assert.match(list, /setFirstRows\(FIRST_ROWS\);\n\s+setLastKey\(null\);/);
  // Which rows show is read from the page there, each time the list looks where it is: the list
  // itself knows a row's place only as it was when the row was drawn.
  assert.match(list, /const page = scrollerOf\(list\.current\);\n\s+if \(page\) saw\(shownKeys\(page, cells\)\);/);
  assert.match(list, /onViewableItemsChanged=\{Platform\.OS === 'web' \? undefined : viewable\}/);
  assert.match(list, /if \(part > 0 && \(part >= \(at\.bottom - at\.top\) \* 0\.1 \|\| part >= bottom - top\)\) keys\.push\(key\);/);
  // Back where it was read only once the row is there: not while the list is too short for it.
  assert.match(list, /return Math\.abs\(aboveBottom\(node, cell\) - before\.above\) < 1;/);
  // And it stops trying once nothing in the list moves any more (shorter than what shows, it cannot be scrolled there).
  assert.match(list, /if \(!jump\.current && frames < KEEP_FRAMES && settled < 3 && still < KEEP_STILL\) requestAnimationFrame\(again\);/);
  // Rows read earlier that come at the chat's start move every row's place among them: said again, though the same rows show.
  assert.match(list, /\} else if \(seenRows\.current\.from === from && seenRows\.current\.to === to\) return;/);
});

test('a row not laid out yet is looked for where rows of the average height would put it', () => {
  assert.equal(guessOffset(10, 80), 800);
  assert.equal(guessOffset(10, 0), 800);
  assert.equal(guessOffset(-1, 80), 0);
});

test('on the web the list keeps what is read in place itself, but shows a new message at its end', () => {
  assert.equal(keepsPlace(0, true), false);
  assert.equal(keepsPlace(AT_END, true), false);
  assert.equal(keepsPlace(AT_END + 1, true), true);
  // Drawn short of its end: what is read stays even at the last row drawn.
  assert.equal(keepsPlace(0, false), true);
});

test('on the web the keys scroll the list the way they say, though it is drawn turned over', () => {
  // Up is towards the earlier messages: over 0.
  assert.equal(keyStep('ArrowUp', false, 600), KEY_LINE);
  assert.equal(keyStep('ArrowDown', false, 600), -KEY_LINE);
  assert.equal(keyStep('PageUp', false, 600), 600 * KEY_PAGE);
  assert.equal(keyStep('PageDown', false, 600), -600 * KEY_PAGE);
  // Space goes down a page, with Shift up.
  assert.equal(keyStep(' ', false, 600), -600 * KEY_PAGE);
  assert.equal(keyStep(' ', true, 600), 600 * KEY_PAGE);
  // Home is the first message, End the last.
  assert.equal(keyStep('Home', false, 600), 'start');
  assert.equal(keyStep('End', false, 600), 'end');
  assert.equal(keyStep('a', false, 600), null);
  assert.equal(keyStep('Enter', false, 600), null);
  // With Shift the arrows, Page Up and Down, Home and End choose text: the browser's.
  for (const key of ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']) assert.equal(keyStep(key, true, 600), null);
  const list = read('components/message-list.tsx');
  assert.match(list, /const step = keyStep\(event\.key, event\.shiftKey, node\.clientHeight\);/);
  // Not while writing, and Space on a button stays the button's.
  assert.match(list, /if \(on && \(on\.isContentEditable \|\| \/\^\(INPUT\|TEXTAREA\|SELECT\)\$\/\.test\(on\.tagName \?\? ''\)\)\) return;/);
  assert.match(list, /if \(event\.key === ' ' && on && on !== page\.body && \(on\.tabIndex \?\? -1\) >= 0\) return;/);
  // Only while the list is what shows there (a menu or another screen over it takes the keys away
  // until it is clicked again), with the focus on nothing or inside it.
  assert.match(list, /const top = page\.elementFromPoint\(\(box\.left \+ box\.right\) \/ 2, \(box\.top \+ box\.bottom\) \/ 2\);/);
  assert.match(list, /if \(!top \|\| !inside\.call\(node, top\) \|\| \(focus && focus !== page\.body && !inside\.call\(node, focus\)\)\) \{\n\s+here = false;\n\s+return;/);
});

test('the rows near those in sight, the nearest first', () => {
  assert.deepEqual(nearRows(4, 5, 10, 2), [4, 5, 3, 6, 2, 7]);
  assert.deepEqual(nearRows(0, 1, 3, 5), [0, 1, 2]);
  assert.deepEqual(nearRows(0, -1, 10, 5), []);
  assert.deepEqual(nearRows(0, 0, 0, 5), []);
});

type M = { id: number; at: number; mine: boolean };
const chat = (id: number): ChatLine<M> => ({ kind: 'chat', at: id, mine: false, message: { id, at: id, mine: false } });
const sms = (id: number): ChatLine<M> => ({ kind: 'sms', at: id, mine: false, sms: { id, at: id, mine: false } as never });

test('the rows of a contact\'s chat: what was imported first, then its messages and SMS, each with its own key', () => {
  const rows = threadRows(['a', 'b'], [chat(1), sms(7), chat(2)]);
  assert.deepEqual(
    rows.map((row) => row.key),
    ['imported-head', 'imported:0', 'imported:1', 'continued', 'm:1', 'sms:7', 'm:2'],
  );
  assert.equal(new Set(rows.map((row) => row.key)).size, rows.length);
  // Nothing imported: no lines about it.
  assert.deepEqual(threadRows([], [chat(1)]).map((row) => row.key), ['m:1']);
  assert.deepEqual(threadRows([], []), []);
  // A row keeps its place among its own kind, for the day marks and the bubbles' tails.
  const last = rows[rows.length - 1];
  assert.ok(last.kind === 'line' && last.index === 2);
  assert.equal(lineKey(chat(5)), messageKey(5));
});

test('what goes to a message finds its row: a message by its id, an SMS or an imported one by its tag', () => {
  assert.equal(rowKeyOf('abc', 12), 'm:12');
  assert.equal(rowKeyOf('abc', undefined), null);
  assert.equal(rowKeyOf('sms:7', undefined), 'sms:7');
  assert.equal(rowKeyOf('mms:9', undefined), 'mms:9');
  assert.equal(rowKeyOf('imported:3', undefined), 'imported:3');
});

test('the list keeps place, rises as a staircase, and has the arrows and the jumps in it', () => {
  const list = read('components/message-list.tsx');
  // Read at its end a new message shows; read higher, what is read stays.
  assert.match(list, /follows \? \{ minIndexForVisible: 0, autoscrollToTopThreshold: AT_END \} : \{ minIndexForVisible: 0 \}/);
  assert.match(list, /maintainVisibleContentPosition=\{keeps\}/);
  // No line says where it is: the list finds its rows.
  assert.match(list, /<Unplaced>\n\s+<Arrive order=\{index\} rise=\{rise\}/);
  // To the start, to where it was left, to the end with how many came: none over a thread not shown
  // yet, and where it was left is out of sight only once the list has said what is in sight.
  assert.match(list, /\{shown \? <ThreadArrows start=\{away\.start\} end=\{awayEnd\} seen=\{seenAway\} onSeen=\{onLeft\} fresh=\{fresh\} onStart=\{toOldest\} onEnd=\{\(\) => toNewest\(true\)\} \/> : null\}/);
  // And it stays as it was in the moment a far jump leaves nothing in sight.
  assert.match(list, /if \(inSight\.size > 0 \|\| !leftKey \|\| !leftRow\) seenWas\.current = !!leftKey && leftRow && inSight\.size > 0 && !inSight\.has\(leftKey\);\n\s+const seenAway = seenWas\.current;/);
  // Android's clipping of rows off the screen is off, as in every list of the app (Fabric).
  assert.match(list, /removeClippedSubviews=\{false\}/);
  // The screen hears of its size only as rows at its end are laid out, not of each batch above them.
  assert.match(list, /if \(sizedFor\.current === newestKey\) return;\n\s+sizedFor\.current = newestKey;\n\s+onSizeChange\?\.\(\);/);
  // The person's own scrolling ends a jump under way.
  assert.match(list, /onScrollBeginDrag=\{\(\) => \{\n\s+measures\.begin\(count\);\n\s+jump\.current = null;\n\s+endUntil\.current = 0;/);
  const chat = read('app/chat.tsx');
  // The chat's thread is that list, a new one each time it opens; no paging of its own any more.
  assert.match(chat, /<MessageList\n[^\n]*\n\s+key=\{openKey\}\n\s+ref=\{thread\}\n\s+rows=\{rows\}\n\s+keyOf=\{keyOfRow\}\n\s+renderRow=\{drawRow\}/);
  assert.doesNotMatch(chat, /threadShown|setStretch|holdScroll|toEndBySelf|showEarlier/);
  // A quote tapped, one found, a pinned or starred one, a day: all through the list, a photo of an album at its first.
  assert.match(chat, /const key = albumHomeNow\.current\.get\(tag\) \?\? rowKeyOf\(tag, id\);\n\s+if \(key === null \|\| !thread\.current\?\.toKey\(key\)\) \{/);
  // What is written here shows: the thread goes to its end (as ours comes only, FABLE! σ2).
  assert.match(chat, /const came = oursCame\(mineWas\.current, now\);\n\s+mineWas\.current = now;\n\s+if \(came\) thread\.current\?\.toNewest\(true\);\n\s+\}, \[newestMine, lines\.length\]\);/);
  // Few messages stay at the top, as they were.
  assert.match(chat, /const FROM_TOP = \{ flexGrow: 1, justifyContent: 'flex-end' \} as const;/);
  assert.match(chat, /contentStyle=\{\[styles\.threadContent, FROM_TOP\]\}/);
});

test('the rows of a group\'s chat: a message by its tag, a note by when it came, each key its own as more come', () => {
  type G = { tag: string; at: number; note?: boolean };
  const messages: G[] = [
    { tag: '', at: 10, note: true },
    { tag: 'a1', at: 20 },
    { tag: 'b2', at: 30 },
    { tag: '', at: 40, note: true },
    { tag: '', at: 40, note: true },
    { tag: 'b2', at: 30 },
  ];
  const rows = groupRows(messages);
  assert.deepEqual(
    rows.map((row) => row.key),
    ['n:10', 'g:a1', 'g:b2', 'n:40', 'n:40~1', 'g:b2~1'],
  );
  assert.equal(new Set(rows.map((row) => row.key)).size, rows.length);
  assert.equal(rows[1].message, messages[1]);
  // More come: those before keep their keys.
  const more = groupRows([...messages, { tag: 'c3', at: 50 }]);
  assert.deepEqual(more.slice(0, rows.length).map((row) => row.key), rows.map((row) => row.key));
  assert.equal(more[more.length - 1].key, 'g:c3');
  // What goes to a message finds its row by its tag.
  assert.equal(groupKey('a1'), rows[1].key);
  assert.deepEqual(groupRows([]), []);
});

test('a group\'s thread is the same list: it keeps place, rises, has the arrows, and goes to a message through it', () => {
  const group = read('components/group-chat.tsx');
  // A list of its own for the group and for each thread of it shown alone.
  assert.match(group, /const opening = `\$\{id\}\|\$\{parts\.thread \?\? ''\}`;\n\s+const rise = useListRise\(opening, lines\.length > 0\);/);
  assert.match(group, /<MessageList\n(?:\s*\/\/[^\n]*\n)*\s+key=\{opening\}\n\s+ref=\{list\}\n\s+rows=\{rows\}\n\s+keyOf=\{keyOfRow\}\n\s+renderRow=\{drawRow\}\n\s+rise=\{rise\}\n\s+freshOf=\{freshRow\}\n\s+leftKey=\{left\.current \? \(albumHome\.get\(left\.current\) \?\? groupKey\(left\.current\)\) : null\}\n\s+onLeft=\{\(\) => left\.current && parts\.goTo\(left\.current\)\}\n\s+theirs=\{theirs\}\n\s+chat=\{opening\}/);
  // No scrolling, arrows or paging of its own any more; no line says where it is.
  assert.doesNotMatch(group, /useThreadAway|useFreshAway|<ThreadArrows|scrollToEnd|placedAt|<Arrive/);
  // What is written here shows: the thread goes to its end, as ours comes only (FABLE! σ2).
  assert.match(group, /const came = oursCame\(mineWas\.current, now\);\n\s+mineWas\.current = now;\n\s+if \(came\) list\.current\?\.toNewest\(true\);\n\s+\}, \[newestMine, lines\.length\]\);/);
  // The thread shown alone is made once for what it is drawn from, not at each draw (FABLE! σ3).
  // With ours on their way (#308), made again only as either changes.
  assert.match(group, /const lines = useMemo\(\(\) => withGoing\(parts\.lines, [^\n]+\), \[parts\.lines, parts\.thread, goesHere\]\);/);
  assert.match(read('components/group-messages.tsx'), /const lines = useMemo\(\(\) => \(thread \? messages\.filter\(\(m\) => !m\.note && roots\.get\(m\.tag\) === thread\) : messages\), \[messages, thread, roots\]\);/);
  // One outside the thread shown alone: the thread closes, then the group's list goes to it (FABLE! σ1).
  assert.match(read('components/group-messages.tsx'), /if \(tag && thread && messages\.some\(\(m\) => m\.tag === tag && \(m\.note \|\| roots\.get\(m\.tag\) !== thread\)\)\) \{\n\s+setThread\(null\);\n\s+clearTimeout\(goalTimer\.current \?\? undefined\);\n\s+goalTimer\.current = setTimeout\(\(\) => goNow\.current\(tag\), THREAD_CLOSE_MS\);\n\s+return;/);
  // Few messages stay at the top, as they were.
  assert.match(group, /contentStyle=\{\[styles\.list, FROM_TOP\]\}/);
  const parts = read('components/group-messages.tsx');
  // A quote tapped, one found, a pinned one, where it was left: all through the list, by the message's tag.
  assert.match(parts, /if \(!tag \|\| !list\.current\?\.toKey\(albumHome\.current\.get\(tag\) \?\? groupKey\(tag\)\)\) \{\n\s+onNote\(t\('That message is not on this phone\.'\)\);/);
  // Opened at a message (starred, found): gone to a moment after it is there; once.
  assert.match(parts, /if \(!wanted \|\| !messages\.some\(\(m\) => m\.tag === wanted\)\) return;\n\s+goal\.current = null;\n\s+goalTimer\.current = setTimeout\(\(\) => goNow\.current\(wanted\), GOAL_AFTER_MS\);/);
  assert.doesNotMatch(parts, /stays\.current|scrollTo\(/);
});

test('the rows of an SMS conversation: how it is protected first, then the SMS, then what is still to go, each key its own', () => {
  const rows = smsThreadRows({
    messages: [{ id: 'sms:1' }, { id: 'mms:2' }, { id: 'sms:3' }],
    idOf: (m) => m.id,
    trash: true,
    carrier: [{ location: 'http://mms/7' }],
    later: [{ id: 'l1' }],
    going: [{ item: { id: 'g1' } }],
  });
  assert.deepEqual(
    rows.map((row) => row.key),
    ['head', 'trash', 'sms:1', 'mms:2', 'sms:3', 'carrier:http://mms/7', 'later:l1', 'going:g1'],
  );
  assert.equal(new Set(rows.map((row) => row.key)).size, rows.length);
  // An SMS keeps its place among the SMS, and its key is its id, as what goes to it has it.
  const last = rows[4];
  assert.ok(last.kind === 'sms' && last.index === 2 && last.key === 'sms:3');
  // Nothing in the Trash before, nothing waiting: the head and the SMS alone.
  assert.deepEqual(
    smsThreadRows({ messages: [{ id: 'sms:1' }], idOf: (m) => m.id, trash: false, carrier: [], later: [], going: [] }).map((row) => row.key),
    ['head', 'sms:1'],
  );
});

test('an SMS conversation is the same list: it goes to a message through it, and reads earlier SMS as it nears its start', () => {
  const sms = read('app/sms.tsx');
  assert.match(sms, /<MessageList\n(?:\s*\/\/[^\n]*\n)*\s+key=\{to\}\n\s+ref=\{list\}\n\s+rows=\{rows\}\n\s+keyOf=\{keyOfRow\}\n\s+renderRow=\{drawRow\}\n\s+rise=\{rise\}\n\s+freshOf=\{freshRow\}\n\s+leftKey=\{leftKey\}\n\s+onLeft=\{\(\) => left\.current && goTo\(left\.current\)\}\n\s+theirs=\{theirs\}\n\s+chat=\{to\}\n\s+onOlder=\{readEarlier\}/);
  // No scrolling, arrows, places or first paint of its own any more.
  assert.doesNotMatch(sms, /useThreadAway|<ThreadArrows|scrollToEnd|keepsPlace|placed\.current|useFirstPaint|latestOf|<Arrive/);
  // A pin, one found, a starred one: through the list; false while it is not read, so the search reads further back.
  assert.match(sms, /function goTo\(id: string\): boolean \{\n\s+return list\.current\?\.toKey\(id\) \?\? false;\n\s+\}/);
  assert.match(sms, /goTo=\{goTo\}/);
  // Earlier SMS: SMS_DRAWN more, only while as many as asked for came, once for each.
  assert.match(sms, /if \(messages\.length < drawn\.current \|\| earlierAsked\.current === drawn\.current\) return;\n\s+earlierAsked\.current = drawn\.current;\n\s+drawn\.current \+= SMS_DRAWN;\n\s+load\(\);/);
  // What is written or scheduled here shows: the thread goes to its end.
  assert.equal((sms.match(/\n\s+list\.current\?\.toNewest\(true\);/g) ?? []).length, 2);
  // Opened at a starred message: gone to once it is read, once; older than those read, earlier ones
  // are read until it is, as far back as the search reads (FABLE! σ7).
  assert.match(sms, /if \(!messages\.some\(\(m\) => smsLineId\(m\) === wanted\)\) \{\n(?:\s*\/\/[^\n]*\n)*\s+if \(messages\.length > 0 && messages\.length >= drawn\.current && drawn\.current < SMS_KEPT\) \{\n\s+drawn\.current = Math\.min\(SMS_KEPT, drawn\.current \+ SMS_DRAWN\);\n\s+load\(\);\n\s+\}\n\s+return;\n\s+\}\n\s+goal\.current = '';\n\s+goalTimer\.current = setTimeout\(\(\) => goNow\.current\(wanted\), GOAL_AFTER_MS\);/);
  // Where it was left is drawn as it is known, after the conversation is (FABLE! σ5).
  assert.match(sms, /left\.current = id;\n\s+setLeftKey\(id\);/);
  // Its rows are made again only as what they come from changes, not at each second's count (σ6).
  assert.match(sms, /const rowsFrom = \[messages, order, going, timedOut\.length, atCarrier, later, pending, to\];\n\s+const kept = rowsKept\.current;\n\s+const rows = kept && sameAll\(kept\.from, rowsFrom\) \? kept\.rows : smsThreadRows\(/);
  assert.ok(sms.indexOf('const rowsKept = useRef') < sms.indexOf('  if (!to) {'));
  // The hooks stay above the early return (#154).
  assert.ok(sms.indexOf('const goalTimer = useRef') < sms.indexOf('  if (!to) {'));
  assert.ok(sms.indexOf('const earlierAsked = useRef(0);') < sms.indexOf('  if (!to) {'));
});

test('the guide no longer names a button for later messages: they come by themselves (FABLE! φ7)', () => {
  const gone = ['Show later messages', 'Προβολή νεότερων μηνυμάτων', 'Spätere Nachrichten zeigen', 'Mostrar mensajes posteriores', 'Afficher les messages suivants', 'Mostra i messaggi successivi', 'Mostrar mensagens posteriores', 'Prikaži kasnije poruke'];
  const said: Record<string, string> = {
    en: 'later messages come by themselves as you scroll down',
    el: 'τα νεότερα μηνύματα έρχονται μόνα τους καθώς κυλάς προς τα κάτω',
    de: 'kommen spätere Nachrichten von selbst, während du nach unten scrollst',
    es: 'los mensajes posteriores llegan solos al desplazarte hacia abajo',
    fr: 'les messages suivants arrivent tout seuls quand tu\nfais défiler vers le bas',
    it: 'i messaggi successivi arrivano da soli mentre scorri verso il basso',
    pt: 'as mensagens posteriores chegam sozinhas conforme você\nrola para baixo',
    sh: 'kasnije poruke dolaze same dok listate prema dolje',
  };
  for (const [lang, words] of Object.entries(said)) {
    const guide = read(`guide/${lang}.ts`);
    assert.ok(guide.includes(words), lang);
    for (const word of gone) assert.equal(guide.includes(word), false, `${lang}: ${word}`);
  }
  // Nor does the app: the words went with the button.
  for (const file of ['app/chat.tsx', 'components/message-list.tsx', 'i18n/el/screens.ts']) assert.equal(read(file).includes('Show later messages'), false, file);
});

test('a chat with Matrix, XMPP or Nostr has its rows by the messages’ ids, each its own', () => {
  const rows = networkRows([{ id: 'a' }, { id: 'b' }, { id: 'a' }], (m) => m.id);
  assert.deepEqual(
    rows.map((row) => row.key),
    [networkKey('a'), networkKey('b'), `${networkKey('a')}~1`],
  );
  // One of ours comes up from the field only just after it was sent.
  assert.equal(justSent(true, 1000, 1000 + FRESH_MS - 1), true);
  assert.equal(justSent(true, 1000, 1000 + FRESH_MS), false);
  assert.equal(justSent(false, 1000, 1000), false);
  // The three screens draw their thread with the one list, and go to their end only as one of ours comes.
  const list = read('components/network-list.tsx');
  assert.match(list, /<MessageList\n/);
  assert.match(list, /const came = oursCame\(mineWas\.current, now\);/);
  assert.match(list, /const goTo = useCallback\(\(id: string\) => !!id && !!list\.current\?\.toKey\(networkKey\(id\)\), \[\]\);/);
  for (const screen of ['app/matrix-chat.tsx', 'app/xmpp-chat.tsx', 'app/nostr-chat.tsx']) {
    const source = read(screen);
    assert.match(source, /const parts = useNetworkList\(\{/, screen);
    assert.match(source, /<NetworkListScreen\n/, screen);
    assert.doesNotMatch(source, /<ScrollView\n\s+ref=\{scroll\}/, screen);
  }
});

test('the notes (Chat with myself) are the one message list too, each folder a list of its own', () => {
  const notes = read('components/myself-chat.tsx');
  assert.match(notes, /<MessageList\n\s+\/\/[^\n]*\n\s+key=\{opening\}/);
  assert.match(notes, /const opening = finding \? 'notes\|found' : `notes\|\$\{folder \?\? ''\}`;/);
  assert.match(notes, /const came = oursCame\(noteWas\.current, now\);/);
  // Its own scrolling, following and arrows are gone.
  assert.doesNotMatch(notes, /useThreadAway|scrollToEnd|<ThreadArrows/);
});

test('the pages of the Matrix, XMPP and Nostr accounts draw their chats only near the screen', () => {
  const ui = read('components/ui.tsx');
  assert.match(ui, /export function ListPage<T>\(/);
  // Through the page's own scrolling, so a field in it stays above the keyboard; no clipping on Android.
  assert.match(ui, /renderScrollComponent=\{\(props\) => <KeyboardAwareScrollView \{\.\.\.props\} bottomOffset=\{space\.xl\} \/>\}/);
  assert.match(ui, /<FlatList\n\s+data=\{rows\}[\s\S]*?removeClippedSubviews=\{false\}/);
  for (const page of ['app/matrix.tsx', 'app/xmpp.tsx', 'app/nostr-chats.tsx']) {
    const source = read(page);
    assert.match(source, /<ListPage\n\s+head=\{/, page);
    assert.doesNotMatch(source, /\{(rooms|chats|contacts)\.map\(\((room|chat|contact)\) => \(/, page);
  }
});
