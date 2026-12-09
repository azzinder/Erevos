// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The new structure's home screen (#139): a greeting by the hour, the Unread and Reminder cards,
// the pinned chats as faces, the bar at the foot by edition and modules, and one switch for motion.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { barTabs, listWidth, PANEL_WIDTH } from '../lib/bottom-bar';
import { greeting, shownReminder, splitPinned, unreadSummary } from '../lib/home-summary';
import { moves, riseDelay } from '../lib/motion';
import { checkedLook, DEFAULT_LOOK } from '../theme/look';
import type { Note } from '../lock/myself-data';

test('a greeting by the hour', () => {
  assert.equal(greeting(4), 'Good evening');
  assert.equal(greeting(5), 'Good morning');
  assert.equal(greeting(11), 'Good morning');
  assert.equal(greeting(12), 'Good afternoon');
  assert.equal(greeting(18), 'Good evening');
});

test('the Unread card counts what the app counts: muted chats left out', () => {
  assert.deepEqual(unreadSummary([{ unread: 3 }, { unread: 2, muted: true }, { unread: 0 }, { unread: 5 }]), { messages: 8, chats: 2 });
});

test('the Reminder card: one whose time came first, else the next to come', () => {
  const now = 1_000_000;
  const note = (id: string, due?: number, told?: true): Note => ({ id, at: 1, text: id, due, ...(told ? { told } : {}) });
  assert.equal(shownReminder([note('a'), note('b', now + 5000), note('c', now + 1000)], now)?.note.id, 'c');
  assert.equal(shownReminder([note('a', now - 10), note('b', now + 1000)], now)?.due, true);
  assert.equal(shownReminder([note('a')], now), null);
});

test('pinned chats are faces on All, and out of the list there; elsewhere rows as before', () => {
  const rows = [{ id: 1, pinned: true }, { id: 2 }, { id: 3, pinned: true, invited: true }];
  const on = splitPinned(rows, true);
  assert.deepEqual(on.faces.map((r) => r.id), [1]);
  assert.deepEqual(on.rest.map((r) => r.id), [2, 3]);
  assert.deepEqual(splitPinned(rows, false).rest.length, 3);
});

test('the bar has only what the edition and modules have: Lite three tabs', () => {
  assert.deepEqual(barTabs({ phone: true, collection: true, web: false }), ['messages', 'calls', 'contacts', 'collection', 'devices']);
  assert.deepEqual(barTabs({ phone: false, collection: false, web: false }), ['messages', 'contacts', 'devices']);
  assert.deepEqual(barTabs({ phone: true, collection: true, web: true }), ['messages', 'contacts', 'collection', 'devices']);
});

test('motion: on by default, kept off when chosen off, and never while the phone asks for less', () => {
  assert.equal(DEFAULT_LOOK.motion, true);
  assert.equal(checkedLook({}).motion, true);
  assert.equal(checkedLook({ ...DEFAULT_LOOK, motion: false }).motion, false);
  assert.equal(checkedLook({ ...DEFAULT_LOOK, liveWhere: false }).liveWhere, false);
  assert.equal(moves(true, false), true);
  assert.equal(moves(true, true), false);
  assert.equal(moves(true, null), false);
  assert.equal(moves(false, false), false);
  assert.equal(riseDelay(20), riseDelay(8));
});

test('the home screen: greeting, cards, faces, the bar; hidden chats never there', () => {
  const home = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.match(home, /t\(greeting\(/);
  assert.match(home, /<SummaryCards\s/);
  assert.match(home, /<GradientWords words=\{t\(greeting\(/);
  assert.match(home, /<LiveIsland \/>/);
  assert.match(home, /<PinnedFaces/);
  assert.match(home, /<BottomBar current="messages"/);
  for (const [file, tab] of [['contacts', 'contacts'], ['phone', 'calls'], ['collection', 'collection'], ['devices', 'devices']])
    assert.match(readFileSync(new URL(`../app/${file}.tsx`, import.meta.url), 'utf8'), new RegExp(`<BottomBar current="${tab}"`));
});

test('a row swiped to the left opens on Mute and Archive past half of them, or by a flick', async () => {
  const { SWIPE_ACTIONS, swipeOffset, swipeOpens } = await import('../lib/motion');
  assert.equal(swipeOpens(-SWIPE_ACTIONS / 2 - 1, 0, false), true);
  assert.equal(swipeOpens(-SWIPE_ACTIONS / 2 + 1, 0, false), false);
  assert.equal(swipeOpens(-20, -0.8, false), true);
  assert.equal(swipeOpens(30, 0, true), true);
  assert.equal(swipeOpens(30, 0.8, true), false);
  assert.equal(swipeOpens(SWIPE_ACTIONS, 0, true), false);
  // It never goes to the right of where it lies, and past its actions it gives slowly.
  assert.equal(swipeOffset(40, false), 0);
  assert.equal(swipeOffset(-60, false), -60);
  assert.equal(swipeOffset(-SWIPE_ACTIONS - 100, false), -SWIPE_ACTIONS - 30);
});

test('screens come in from the right with the effects on, the bar\'s own by fading, and at once with them off', async () => {
  const { screenAnimation } = await import('../lib/motion');
  assert.equal(screenAnimation(true, 'chat'), 'slide_from_right');
  assert.equal(screenAnimation(true, 'contacts'), 'fade');
  assert.equal(screenAnimation(true, 'devices'), 'fade');
  assert.equal(screenAnimation(false, 'chat'), 'none');
});

test('beside the details, the chat keeps room: the list narrows below 1440', () => {
  assert.equal(listWidth(1000), 320);
  assert.equal(listWidth(1439), 320);
  assert.equal(listWidth(1440), 400);
  // rail 88, list, details 340: at 1280 the chat has at least 500 points.
  assert.ok(PANEL_WIDTH - 88 - listWidth(PANEL_WIDTH) - 340 >= 500);
});

test('a row swiped to the right marks its chat read past READ_SWIPE, or by a flick past half; from the edge it is the tabs\'', async () => {
  const { READ_SWIPE, TABS_EDGE, readOffset, readSwiped, tabsSwipe } = await import('../lib/motion');
  assert.equal(readSwiped(READ_SWIPE, 0), true);
  assert.equal(readSwiped(READ_SWIPE - 1, 0), false);
  assert.equal(readSwiped(READ_SWIPE / 2, 0.8), true);
  assert.equal(readSwiped(READ_SWIPE / 2 - 1, 0.8), false);
  assert.equal(readOffset(-30), 0);
  assert.equal(readOffset(50), 50);
  assert.equal(readOffset(READ_SWIPE + 100), READ_SWIPE + 30);
  assert.equal(tabsSwipe(TABS_EDGE), true);
  assert.equal(tabsSwipe(TABS_EDGE + 1), false);
  const row = readFileSync(new URL('../components/swipe-row.tsx', import.meta.url), 'utf8');
  // A shut row takes a swipe to the right only with something to read and away from the edge.
  assert.match(row, /!!now\.current\.onRead && !tabsSwipe\(g\.x0\)/);
  const chatRow = readFileSync(new URL('../components/chat-row.tsx', import.meta.url), 'utf8');
  assert.match(chatRow, /const lit = row\.unread > 0 && !row\.muted;/);
});

test('a message held down lifts with the motion effects on, and is the sheet with them off', () => {
  const menu = readFileSync(new URL('../components/message-menu.tsx', import.meta.url), 'utf8');
  assert.match(menu, /if \(moving\) \{/);
  assert.match(menu, /<Sheet visible=\{visible\} onClose=\{onClose\}>/);
});

test('a chat swiped read waits for its Undo before it is read; a long greeting is fitted on phones', () => {
  const home = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.match(home, /onRead=\{toRead\(\[item\]\)\.length > 0 \? \(\) => swipeRead\(item\) : null\}/);
  assert.match(home, /offerUndo\(\{\s*text: t\('Marked read in a moment, as if you opened it\.'\)/);
  assert.match(home, /\}, UNDO_SHOWS \* 1000\);/);
  const top = readFileSync(new URL('../components/home-top.tsx', import.meta.url), 'utf8');
  assert.match(top, /const fit = room > 0 && natural > room \?/);
});
