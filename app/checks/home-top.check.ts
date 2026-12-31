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

import { greekCalled, greetedName } from '../lib/greet-name';

import { barEdge, barTabs, FABS_NAMED_WIDTH, listWidth, PANEL_WIDTH } from '../lib/bottom-bar';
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
  assert.match(home, /<GradientWords words=\{greetingLine\}/);
  assert.match(home, /t\(greeting\(new Date\(now\)\.getHours\(\)\)\)/);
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
  // A shut row takes a swipe to the right only with something to do (read, or mark not read) and away from the edge.
  // Where it started, from where the finger is: `x0` is 0 until a row has the swipe (#148).
  assert.match(row, /!!now\.current\.onRight && !tabsSwipe\(g\.moveX - g\.dx\)/);
  assert.doesNotMatch(row, /tabsSwipe\(g\.x0\)/);
  // Held down, the same: Mark as read, or Mark as not read (#148).
  const home = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.match(home, /readMark=\{chatTarget \? readMarkOf\(chatTarget\) : null\}/);
  assert.match(readFileSync(new URL('../components/chat-actions.tsx', import.meta.url), 'utf8'), /if \(readMark\) \{/);
  const chatRow = readFileSync(new URL('../components/chat-row.tsx', import.meta.url), 'utf8');
  assert.match(chatRow, /const lit = \(row\.unread > 0 \|\| !!row\.marked\) && !row\.muted;/);
});

test('a message held down lifts with the motion effects on, and is the sheet with them off', () => {
  const menu = readFileSync(new URL('../components/message-menu.tsx', import.meta.url), 'utf8');
  assert.match(menu, /if \(moving\) \{/);
  assert.match(menu, /<Sheet visible=\{visible\} onClose=\{onClose\}>/);
});

test('a chat swiped read waits for its Undo before it is read; a long greeting is fitted on phones', async () => {
  const home = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.match(home, /onRead=\{toRead\(\[row\]\)\.length > 0 \? \(\) => acts\.current\.read\(row\)/);
  assert.match(home, /read: \(row\) => swipeRead\(row\),/);
  assert.match(home, /onUnread=\{place && !\(row\.sms && !row\.person\) && !\(row\.person && row\.person\.rows\.every\(\(part\) => part\.sms\)\) && !row\.marked/);
  assert.match(home, /offerUndo\(\{\s*text: t\('Marked read in a moment, as if you opened it\.'\)/);
  assert.match(home, /\}, UNDO_SHOWS \* 1000\);/);
  const top = readFileSync(new URL('../components/home-top.tsx', import.meta.url), 'utf8');
  // On a phone the laid-out lines tell whether the greeting fitted, letter by letter in the
  // gradient's colours: no SVG text, which cut the name (#172), no adjustsFontSizeToFit, which
  // shrank it to half (#193).
  assert.match(top, /onTextLayout=\{\(e\) => \{\n\s+if \(greetingTooWide\(e\.nativeEvent\.lines\.length, wanted, shown, least\)\) setFit/);
  assert.doesNotMatch(top, /SvgText|textLength/);
  const { gradientAt, GREETING_SMALLEST } = await import('../lib/home-summary');
  assert.equal(gradientAt('#000000', '#808080', '#FFFFFF', 0), '#000000');
  assert.equal(gradientAt('#000000', '#808080', '#FFFFFF', 0.6), '#808080');
  assert.equal(gradientAt('#000000', '#808080', '#FFFFFF', 1), '#FFFFFF');
  assert.ok(GREETING_SMALLEST <= 0.5);
});

test('the search narrowed: by kind, words or none, how far back, chat and who; the words lit as written', async () => {
  const { findMessages, markOf, findKind } = await import('../lib/message-search');
  const now = Date.UTC(2026, 11, 9, 12);
  const day = 24 * 60 * 60 * 1000;
  const photo = { kind: 'photo' as const, name: 'a.jpg', id: 'f1', mime: 'image/jpeg', size: 1, key: '', chunk: 1, count: 1 };
  const messages = [
    { peer: 'contact:anna', tag: 't1', at: now - 1000, mine: false, text: 'Καλημέρα, δες https://erevos.app' },
    { peer: 'contact:anna', tag: 't2', at: now - 2 * day, mine: true, text: '', file: photo },
    { peer: 'group:g1', tag: 't3', at: now - 40 * day, mine: false, from: 'nikos', text: 'Η καλημέρα αργεί' },
    { peer: 'group:g1', tag: 't4', at: now - 3000, mine: false, from: 'nikos', text: '', voice: { ms: 2000 } },
  ];
  assert.equal(findKind(messages[0]), 'link');
  assert.equal(findKind(messages[3]), 'voice');
  // Words or none: with no kind, nothing; with one, all of that kind.
  assert.deepEqual(findMessages(messages, '', {}, now), []);
  const photos = findMessages(messages, '', { kind: 'photo' }, now);
  assert.deepEqual(photos.map((f) => f.tag), ['t2']);
  assert.equal(photos[0].photo?.id, 'f1');
  // Accents and case ignored; narrowed by time, chat and who.
  assert.deepEqual(findMessages(messages, 'καλημερα', {}, now).map((f) => f.tag), ['t1', 't3']);
  assert.deepEqual(findMessages(messages, 'καλημερα', { when: 'month' }, now).map((f) => f.tag), ['t1']);
  assert.deepEqual(findMessages(messages, 'καλημερα', { peer: 'group:g1' }, now).map((f) => f.tag), ['t3']);
  assert.deepEqual(findMessages(messages, 'καλημερα', { by: 'nikos' }, now).map((f) => f.tag), ['t3']);
  assert.deepEqual(findMessages(messages, '', { kind: 'photo', by: '' }, now).map((f) => f.tag), ['t2']);
  // Lit as written: the accent kept, the words before cut short.
  assert.deepEqual(markOf('Η Καλημέρα αργεί', 'καλημερα'), { before: 'Η ', hit: 'Καλημέρα', after: ' αργεί' });
  const long = markOf(`${'λέξη '.repeat(20)}στόχος`, 'στοχος');
  assert.ok(long && long.before.startsWith('…') && long.before.length <= 30 && long.hit === 'στόχος');
  assert.equal(markOf('τίποτα', 'άλλο'), null);
});

test('photos found are read a few at a time, never one to see once; a chat, person or time alone says what to do', () => {
  const grid = readFileSync(new URL('../components/search-filters.tsx', import.meta.url), 'utf8');
  assert.match(grid, /useState\(SHOWN_PHOTOS\)/);
  assert.match(grid, /shown\.flatMap\(\(hit\) => \(hit\.photo && !hit\.photo\.once && !hit\.photo\.from/);
  const home = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.match(home, /t\('Type what to find, or choose Photos, Links, Voice messages or Files\.'\)/);
});

test('threads: who answered, latest first, each once and four at most; «↓ N new» and the thread\'s own words in place', async () => {
  const { threadRoots, threadWriters } = await import('../lib/chat-parts');
  const at: Record<string, number> = { r: 1, a: 2, b: 3, c: 4, d: 5, e: 6, f: 7 };
  const who: Record<string, string> = { r: 'x', a: 'anna', b: '', c: 'anna', d: 'nikos', e: 'eleni', f: 'maria' };
  const roots = threadRoots([{ tag: 'r' }, { tag: 'a', re: 'r' }, { tag: 'b', re: 'a' }, { tag: 'c', re: 'r' }, { tag: 'd', re: 'r' }, { tag: 'e', re: 'r' }, { tag: 'f', re: 'r' }]);
  const writers = threadWriters(roots, (tag) => who[tag], (tag) => at[tag]);
  assert.deepEqual(writers.get('r'), ['maria', 'eleni', 'nikos', 'anna']);
  const arrows = readFileSync(new URL('../components/thread-arrows.tsx', import.meta.url), 'utf8');
  assert.match(arrows, /export function useFreshAway\(/);
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  assert.match(chat, /placeholder=\{threadRoot \? t\('Answer in the thread…'\)/);
  assert.match(chat, /<ThreadTop/);
  const group = readFileSync(new URL('../components/group-chat.tsx', import.meta.url), 'utf8');
  assert.match(group, /'\{a\} and \{b\} are typing…'/);
});

test('a text that did not go: back in the field with Try again over the bar; a strip while the server is out, not in hidden chats', () => {
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  assert.match(chat, /draft\.set\(text\);\n\s+if \(answered\) setReplying\(answered\);\n(\s+\/\/.*\n)*\s+setProblem\(\{ to, reason: notSentReason\(error\) \}\);/);
  assert.match(chat, /problem && problem\.to === selectedContact/);
  assert.match(chat, /const goesRead = !hiddenKey && waysRead \? whatGoes\(waysRead\.input\) : null;/);
  const composer = readFileSync(new URL('../components/composer.tsx', import.meta.url), 'utf8');
  assert.match(composer, /t\('Not sent: the words are back in the field'\)/);
  assert.match(composer, /input\.current\?\.focus\(\);/);
});

test('empty screens: a chat with nothing yet offers a first word, home with no chats Add a contact', () => {
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  assert.match(chat, /title=\{t\('Say hello 👋'\)\}/);
  const home = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.match(home, /<Button title=\{t\('Add a contact'\)\} compact onPress=\{\(\) => router\.push\(newChat\)\} \/>/);
});

test("a contact's details: round Mute and Search beside Call and Video, and a tab for each kind of media", () => {
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  assert.match(chat, /changeNotify\(mutedNotify\(selectedNotify, !selectedMuted\)\)/);
  assert.match(chat, /setMediaStart\(tab\.kinds\[0\]\);/);
  const media = readFileSync(new URL('../components/chat-media.tsx', import.meta.url), 'utf8');
  assert.match(media, /if \(visible && start && counts\[start\] > 0\) setTab\(start\);/);
});

test('a voice message: a wave the same for the same message, a touch goes to its part, speeds 1, 1.5, 2 and back', async () => {
  const { waveOf, waveAt, nextRate, WAVE_BARS } = await import('../lib/voice-wave');
  assert.deepEqual(waveOf('a1'), waveOf('a1'));
  assert.notDeepEqual(waveOf('a1'), waveOf('b2'));
  assert.equal(waveOf('x').length, WAVE_BARS);
  assert.ok(waveOf('x').every((h) => h >= 0.25 && h <= 1));
  assert.deepEqual([waveAt(-5, 100), waveAt(50, 100), waveAt(150, 100), waveAt(10, 0)], [0, 0.5, 1, 0]);
  assert.deepEqual([nextRate(1), nextRate(1.5), nextRate(2)], [1.5, 2, 1]);
  // Played by lib/voice-now.ts, at the speed chosen, from where it was touched.
  assert.match(readFileSync(new URL('../lib/voice-now.ts', import.meta.url), 'utf8'), /\{ from, rate \}/);
});

test('who reacted: a tab per emoji, the most used first; newest first, those with no time last; times kept as reactions come', async () => {
  const { reactionTabs, reactedIn } = await import('../lib/reactions-list');
  const list = [
    { who: 'a', emoji: '👍', at: 10 },
    { who: 'b', emoji: '❤️', at: 30 },
    { who: 'c', emoji: '👍' },
    { who: '', emoji: '👍', at: 20 },
  ];
  assert.deepEqual(reactionTabs(list), [{ emoji: '👍', n: 3 }, { emoji: '❤️', n: 1 }]);
  assert.deepEqual(reactedIn(list, null, 'time').map((r) => r.who), ['b', '', 'a', 'c']);
  assert.deepEqual(reactedIn(list, null, 'count').map((r) => r.who), ['', 'a', 'c', 'b']);
  assert.deepEqual(reactedIn(list, '❤️', 'time').map((r) => r.who), ['b']);
  const { withMarked } = await import('../lib/group-parts');
  const base = [{ tag: 't1', from: 'f'.repeat(64), text: 'hi', at: 1 }] as never[];
  const after = withMarked(base, '', { t: 'react', tag: 't1', emoji: '👍' }, 500) as { reactedAt?: Record<string, number> }[];
  assert.deepEqual(after[0].reactedAt, { '': 500 });
  const gone = withMarked(after as never[], '', { t: 'react', tag: 't1', emoji: '' }, 600) as { reactedAt?: Record<string, number> }[];
  assert.equal(gone[0].reactedAt, undefined);
});

test('a voice message slid up records on locked; Stop keeps it to listen to, sent or dropped, never for the walkie-talkie', () => {
  const composer = readFileSync(new URL('../components/composer.tsx', import.meta.url), 'utf8');
  assert.match(composer, /const LOCK_SLIDE = \d+;/);
  assert.match(composer, /if \(dy < -LOCK_SLIDE\) lock\(\);/);
  assert.match(composer, /if \(held\.current\.stopPress\) \{\s+held\.current\.stopPress = false;\s+end\(false\);/);
  assert.match(composer, /locked && voice\.keep \?/);
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  assert.match(chat, /keep: talkie \? undefined : \(\) => void stopTalking\(false, true\)/);
  assert.match(chat, /if \(keep && !talk\) \{\s+setHeard\(\{ audio: recorded\.audio, ms: recorded\.ms, peer \}\);/);
  assert.match(chat, /if \(heard && heard\.peer !== selectedContact\) \{\s+if \(!hiddenKey\) keepHeard\(heard\.peer, heard, heardTurn\(\)\);\s+dropHeard\(\);/);
  // FABLE! θ1: it goes only to the chat it was started in; a chat closed or changed lets it go.
  assert.match(chat, /talkingTo\.current = selectedContact;/);
  assert.match(chat, /await sendVoice\(recorded\.audio, recorded\.ms, talk, peer, false, takeVanish\(\)\);/);
  assert.doesNotMatch(chat, /sendVoice\(recorded\.audio, recorded\.ms, talk, selectedContact/);
  assert.match(chat, /if \(recording\.current && talkingTo\.current !== selectedContact\) setNote\(abandonTalking\(\) \?/);
  assert.match(chat, /abandonNow\.current = abandonTalking;[\s\S]{0,200}abandonNow\.current\(\);/);
  // θ2: at the minute it waits to be listened to, never sent unasked; the walkie-talkie's goes.
  assert.match(chat, /countLongest\(talk, MAX_VOICE_MS\);/);
  assert.match(chat, /void stopTalking\(false, !talk\)/);
  // ν8: not playing, the wave takes no touch, so the bubble's tap, hold and slide work.
  const wave = readFileSync(new URL('../components/voice-wave.tsx', import.meta.url), 'utf8');
  assert.match(wave, /onStartShouldSetPanResponder: \(\) => now\.current\.playing,/);
});

test('group rules: the later wins, the stricter at once; a photo or video, not a sticker nor a voice message, is kept out from members', async () => {
  const { laterRules, ruledOut } = await import('../lib/group-rules');
  assert.deepEqual(laterRules(undefined, { photos: 'admin', at: 5 }), { photos: 'admin', at: 5 });
  assert.equal(laterRules({ photos: 'admin', at: 5 }, { photos: 'all', at: 4 }), null);
  assert.equal(laterRules({ photos: 'admin', at: 5 }, { photos: 'all', at: 5 }), null);
  assert.deepEqual(laterRules({ photos: 'all', at: 5 }, { photos: 'admin', at: 5 }), { photos: 'admin', at: 5 });
  assert.deepEqual(laterRules({ photos: 'admin', at: 5 }, { photos: 'all', at: 6 }), { photos: 'all', at: 6 });
  const only = { photos: 'admin' as const, at: 1 };
  assert.equal(ruledOut(only, false, { kind: 'photo', mime: 'image/jpeg' }), true);
  assert.equal(ruledOut(only, false, { kind: 'file', mime: 'video/mp4' }), true);
  assert.equal(ruledOut(only, true, { kind: 'photo', mime: 'image/jpeg' }), false);
  assert.equal(ruledOut(only, false, { kind: 'photo', mime: 'image/png', sticker: true }), false);
  assert.equal(ruledOut(only, false, { kind: 'file', mime: 'audio/mp4' }, 3000), false);
  assert.equal(ruledOut(only, false, { kind: 'file', mime: 'application/pdf' }), false);
  assert.equal(ruledOut(undefined, false, { kind: 'photo', mime: 'image/jpeg' }), false);
  // FABLE! λ1: a picture sent as a file, a video known by its ending only.
  assert.equal(ruledOut(only, false, { kind: 'file', mime: 'image/jpeg' }), true);
  assert.equal(ruledOut(only, false, { kind: 'file', mime: 'application/octet-stream', name: 'clip.MOV' }), true);
  assert.equal(ruledOut(only, false, { kind: 'file', mime: 'application/octet-stream', name: 'notes.txt' }), false);
  const groups = readFileSync(new URL('../lib/groups.ts', import.meta.url), 'utf8');
  assert.match(groups, /if \(said\.t === 'rules'\) \{\s+\/\/ And only the admin says its rules\.\s+if \(opened\.sender === \(await this\.keeperLeaf\(id\)\)\)/);
  assert.match(groups, /if \(ruledOut\(now\.rules, opened\.sender === \(await this\.keeperLeaf\(id\)\), said\.file, said\.ms\)\) return;/);
});

test("a group's notifications in three: everything, only names with @, or nothing; its own sounds stay", async () => {
  const { notifyLevel, withNotifyLevel, tellsThrough, checkedChatNotify, ALWAYS } = await import('../lock/chat-notify');
  assert.equal(notifyLevel(null), 'all');
  assert.equal(notifyLevel({ until: ALWAYS }), 'named');
  assert.equal(notifyLevel({ until: ALWAYS, named: false }), 'none');
  assert.deepEqual(withNotifyLevel({ sound: '' }, 'none'), { sound: '', until: ALWAYS, named: false });
  assert.deepEqual(withNotifyLevel({ sound: '', until: ALWAYS, named: false }, 'all'), { sound: '' });
  assert.equal(withNotifyLevel({ until: ALWAYS }, 'all'), null);
  assert.equal(tellsThrough({ until: ALWAYS }, true), true);
  assert.equal(tellsThrough({ until: ALWAYS, named: false }, true), false);
  assert.equal(tellsThrough({ until: ALWAYS }, false), false);
  assert.equal(tellsThrough(null, false), true);
  assert.deepEqual(checkedChatNotify({ until: ALWAYS, named: false }), { until: ALWAYS, named: false });
  assert.deepEqual(checkedChatNotify({ until: ALWAYS, named: true }), { until: ALWAYS });
});

test('a chat in five levels; quiet hours over midnight; urgent and important sound through them, on channels of their own', async () => {
  const { chatLevel, withChatLevel, soundsInQuiet, ALWAYS } = await import('../lock/chat-notify');
  assert.equal(chatLevel(null), 'normal');
  assert.equal(chatLevel({ until: ALWAYS }), 'list');
  assert.equal(chatLevel({ until: Date.now() + 1000, level: 'quiet' }), 'quiet');
  assert.deepEqual(withChatLevel({ sound: '', until: ALWAYS, named: false }, 'important'), { sound: '', level: 'important' });
  assert.deepEqual(withChatLevel({ level: 'urgent' }, 'list'), { until: ALWAYS });
  assert.equal(withChatLevel({ level: 'quiet' }, 'normal'), null);
  assert.deepEqual(withChatLevel({ until: 5 }, 'quiet'), { until: 5, level: 'quiet' });
  assert.equal(soundsInQuiet({ level: 'urgent' }) && soundsInQuiet({ level: 'important' }) && !soundsInQuiet({ level: 'quiet' }) && !soundsInQuiet(null), true);
  const { inQuietHours, readQuietHours, quietLabel } = await import('../lib/quiet-hours');
  const at = (h: number, m = 0) => new Date(2026, 0, 1, h, m);
  const night = { from: 22 * 60, to: 7 * 60 };
  assert.deepEqual([inQuietHours(night, at(23)), inQuietHours(night, at(6, 59)), inQuietHours(night, at(7)), inQuietHours(night, at(12))], [true, true, false, false]);
  assert.deepEqual([inQuietHours({ from: 0, to: 480 }, at(0)), inQuietHours({ from: 0, to: 480 }, at(8))], [true, false]);
  assert.equal(inQuietHours(null, at(23)), false);
  assert.deepEqual(readQuietHours('1320-420'), night);
  assert.equal(readQuietHours('off'), null);
  assert.equal(readQuietHours('420-420'), null);
  assert.equal(quietLabel(night), '22:00–07:00');
  const background = readFileSync(new URL('../lib/background.ts', import.meta.url), 'utf8');
  assert.match(background, /const hush = inQuietHours\(quietHours, new Date\(\)\) && !\(pocket === undefined && soundsInQuiet\(notify\)\);/);
  assert.match(background, /if \(loud && callAudio\?\.tellMessagesAs\) callAudio\.tellMessagesAs\(unseenCount\(\), false, null, loud\);/);
  // Android's question for notices waits for the first message or call, not the opening.
  assert.doesNotMatch(background, /\n\s+await askNotices\(\);/);
  const notices = readFileSync(new URL('../modules/erevos-call/android/src/main/java/expo/modules/erevoscall/Notices.kt', import.meta.url), 'utf8');
  assert.match(notices, /setBypassDnd\(true\)/);
  assert.match(notices, /"urgent" -> URGENT_CHANNEL/);
});

test('a strip inside Erevos for a message in another chat of the space: never the open one, a hidden one, nor where nothing is open; never its words, as the row may be older than the message', async () => {
  const { inAppWanted, rowOf, noticeLine } = await import('../lib/in-app-notice');
  assert.equal(inAppWanted(true, 'chat:aa', 'chat:aa', 'chat:bb'), true);
  assert.equal(inAppWanted(true, 'group:g1', 'group:g1', 'chat:bb'), true);
  assert.equal(inAppWanted(true, 'chat:aa', 'chat:aa', 'chat:aa'), false);
  assert.equal(inAppWanted(true, 'chat:aa', 'chat:aa', null), false);
  assert.equal(inAppWanted(false, 'chat:aa', 'chat:aa', 'chat:bb'), false);
  assert.equal(inAppWanted(true, 'hidden:1', 'chat:aa', 'chat:bb'), false);
  assert.equal(inAppWanted(true, 'sms:1', 'sms:1', 'chat:bb'), false);
  const row = (identity: string, extra = {}) => ({ identity, name: 'N', last: 'hello', mine: false, mark: 0, at: 1, unread: 1, timer: 0, imported: false, avatar: null, sms: '', lastSms: false, ...extra }) as never;
  const rows = [row('aa'), row('group:g1')];
  assert.equal((rowOf('chat:aa', rows) as { identity: string }).identity, 'aa');
  assert.equal((rowOf('group:g1', rows) as { identity: string }).identity, 'group:g1');
  assert.equal(rowOf('chat:zz', rows), null);
  // FABLE! ο1: the row is read for who only; the home screen's rows can be older than the message.
  for (const extra of [{}, { locked: true }, { fades: true }, { mine: true }]) assert.equal(noticeLine(row('aa', extra)), 'New message');
  assert.equal(noticeLine(null), '');
  const background = readFileSync(new URL('../lib/background.ts', import.meta.url), 'utf8');
  assert.match(background, /if \(inAppWanted\(appShown\(\), where, chat, onScreen\)\) noticeInApp\(chat\);/);
});

test('the chat over a 1:1 video call: its latest lines with words, kept on the screen, at least its smallest; only for a contact', async () => {
  const { lastLines, keptPanel, PANEL_LEAST } = await import('../lib/call-chat');
  const m = (id: number, peer: string, text: string, mine = false) => ({ id, peer, text, mine, at: id });
  const lines = lastLines([m(1, 'contact:a', 'hi'), m(2, 'contact:b', 'other'), m(3, 'contact:a', '  '), m(4, 'contact:a', 'yes', true)], 'contact:a');
  assert.deepEqual(lines.map((l) => l.id), [1, 4]);
  // FABLE! ξ2: only plain words; nothing that disappears, is seen once, or is a file, place or poll.
  const odd = [{ ...m(5, 'contact:a', 'x'), until: 9 }, { ...m(6, 'contact:a', 'x'), lasts: 60 }, { ...m(7, 'contact:a', 'x'), seenOnce: 1 }, { ...m(8, 'contact:a', '[here]'), place: {} }, { ...m(9, 'contact:a', 'q'), poll: {} }, { ...m(10, 'contact:a', 'f'), file: {} }];
  assert.deepEqual(lastLines(odd, 'contact:a'), []);
  // ξ3: by place, the latest that has the contact; ξ1: a closed chat shows nothing.
  const { setCallChat, callChatNow } = await import('../lib/call-chat');
  const chat = (who: string) => ({ has: (peer: string) => peer === who, closed: () => false, lines: () => [], send: async () => undefined });
  const main = chat('contact:a');
  const hidden = chat('contact:h');
  const offMain = setCallChat(main);
  const offHidden = setCallChat(hidden);
  assert.equal(callChatNow('contact:a'), main);
  assert.equal(callChatNow('contact:h'), hidden);
  offHidden();
  assert.equal(callChatNow('contact:a'), main);
  assert.equal(callChatNow('contact:h'), null);
  offMain();
  const chatScreen = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  assert.match(chatScreen, /lines: \(peer\) => \(closed\(peer\) \? \[\] : lastLines\(/);
  assert.match(chatScreen, /send: \(peer, text\) => \(closed\(peer\) \? Promise\.reject/);
  assert.equal(lastLines(Array.from({ length: 50 }, (_, i) => m(i, 'contact:a', 'x')), 'contact:a').length, 30);
  assert.deepEqual(keptPanel({ x: -50, y: -50, w: 10, h: 10 }, 400, 800, 40, 100), { x: 8, y: 48, w: PANEL_LEAST.w, h: PANEL_LEAST.h });
  assert.deepEqual(keptPanel({ x: 390, y: 790, w: 2000, h: 2000 }, 400, 800, 40, 100), { x: 8, y: 48, w: 384, h: 644 });
  const screen = readFileSync(new URL('../components/call-screen.tsx', import.meta.url), 'utf8');
  assert.match(screen, /const canChat = call\.video && !covering && call\.peer\.startsWith\(CONTACT_PREFIX\) && !nameless && state === 'connected';/);
  const group = readFileSync(new URL('../components/group-call-screen.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(group, /CallChatPanel/);
});

test('#157: the bar is lit glass with an edge from the accent, a plain one for odd colours', () => {
  const edge = barEdge('#2E9BFF');
  assert.match(edge, /^linear-gradient\(120deg, #[0-9a-f]{6} 0%, #2E9BFF 45%, #[0-9a-f]{6} 100%\)$/i);
  assert.equal(barEdge('tomato'), 'linear-gradient(120deg, tomato 0%, tomato 100%)');
  assert.equal(barEdge('#2E9BFF80'), 'linear-gradient(120deg, #2E9BFF80 0%, #2E9BFF80 100%)');
  const bar = readFileSync(new URL('../components/bottom-bar.tsx', import.meta.url), 'utf8');
  assert.match(bar, /barEdge\(/);
  assert.match(bar, /BAR_ROOM/);
});

test('#157: search behind a magnifier, the server line only when not ready', () => {
  const home = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.match(home, /searchShown = messagesOn && \(searchOpen \|\| !!query \|\| finding\)/);
  // Back closes the search only while home is in view, not from a chat opened over it (FABLE! π1).
  assert.match(home, /usePanelBack\(searchShown, closeSearch\)/);
  assert.match(home, /styles\.searchFrame/);
  assert.match(home, /!\(relay === 'ready' && waysInTiles\)/);
});

test('#159-#161: no Reminder card on the home; Unread as low as the Ways', () => {
  const top = readFileSync(new URL('../components/home-top.tsx', import.meta.url), 'utf8');
  const cards = top.slice(top.indexOf('export function SummaryCards('), top.indexOf('export function PinnedFaces('));
  assert.doesNotMatch(cards, /t\('Reminder'\)/);
  assert.doesNotMatch(cards, /minHeight: 176/);
  assert.match(cards, /<LitRing n=\{unread\.messages\} size=\{UNREAD_RING\} \/>/);
  const home = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(home, /onRemind=/);
});

test('#163: on a phone Remind me is round and the row stands in the middle, so none runs off', () => {
  const home = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.equal(FABS_NAMED_WIDTH, 600);
  assert.match(home, /const fabsNamed = windowWidth >= FABS_NAMED_WIDTH;/);
  assert.equal(home.match(/!fabsNamed && styles\.remindRound/g)?.length, 1);
  assert.match(home, /styles\.fabs, !split && styles\.fabsCentred/);
  // A long «Add a contact» (de/es/fr/it/pt) gives way, cut short, rather than push the row off (FABLE! ν1).
  assert.match(home, /\{ flexShrink: 1, minWidth: 0 \},\n\s+\/\/ Neon and Matrix/);
  assert.match(home, /numberOfLines=\{1\} style=\{\{ flexShrink: 1 \}\}>\n\s+\{newChat === 'sms' \? t\('New SMS'\) : t\('Add a contact'\)\}/);
  // Round 56 + 56, Add a contact (about 170 dp named, as on his phone) and two gaps fit in 360 less the sides.
  assert.ok(56 + 56 + 170 + 2 * 8 <= 360 - 2 * 12);
});

test('the greeting says your first name, in Greek as one calls a person (#166)', () => {
  assert.equal(greetedName('', 'el'), '');
  assert.equal(greetedName('Anna Smith', 'en'), 'Anna');
  assert.equal(greetedName('Νεκτάριος Παπαδόπουλος', 'el'), 'Νεκτάριε');
  assert.equal(greetedName('Νεκτάριος', 'en'), 'Νεκτάριος');
  for (const [name, called] of [
    ['Γιώργος', 'Γιώργο'],
    ['Νικόλαος', 'Νικόλαε'],
    ['Κώστας', 'Κώστα'],
    ['Γιάννης', 'Γιάννη'],
    ['Μαρία', 'Μαρία'],
    ['Anna', 'Anna'],
    // In capitals, called in capitals where the ending tells (his choice on APK 130); -ος stays.
    ['ΝΕΚΤΑΡΙΟΣ', 'ΝΕΚΤΑΡΙΕ'],
    ['ΓΙΑΝΝΗΣ', 'ΓΙΑΝΝΗ'],
    ['ΚΩΣΤΑΣ', 'ΚΩΣΤΑ'],
    ['ΓΙΩΡΓΟΣ', 'ΓΙΩΡΓΟΣ'],
    ['ΣΤΕΛΙΟΣ', 'ΣΤΕΛΙΟ'],
    ['ΚΩΝΣΤΑΝΤΙΝΟΣ', 'ΚΩΝΣΤΑΝΤΙΝΕ'],
    ['ΜΑΡΙΑ', 'ΜΑΡΙΑ'],
    ['Κωνσταντίνος', 'Κωνσταντίνε'],
    ['Στέλιος', 'Στέλιο'],
  ]) {
    assert.equal(greekCalled(name), called, name);
  }
  const index = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.match(index, /greetedName\(myName, lang\(\)\)/);
  assert.match(index, /t\('\{greeting\},\\n\{name\}'/);
  assert.match(index, /<GradientWords words=\{greetingLine\}/);
});

test('#196: each letter of the greeting has the greeting\'s size and weight, and the lock and ⋯ stand at the top', () => {
  const top = readFileSync(new URL('../components/home-top.tsx', import.meta.url), 'utf8');
  const words = top.slice(top.indexOf('export function GradientWords'), top.indexOf('function LitRing'));
  // The app's Text puts the body's size and weight on what it draws, so a letter drawn with it is small and thin.
  assert.doesNotMatch(words, /<Text key=\{i\}/);
  assert.match(words, /<RNText key=\{i\} style=\{\[look, font,/);
  const home = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.match(home, /topBar: \{\s*flexDirection: 'row',\s*alignItems: 'flex-start'/);
});

test('#250: no Invite button on the home, as it is one of Add a contact\'s ways; Remind me looks as Add a contact', () => {
  const home = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(home, /setup=invite/);
  assert.doesNotMatch(home, /sideFab/);
  const remind = home.slice(home.indexOf("accessibilityLabel={t('Remind me')}"), home.indexOf("accessibilityLabel={t('New post')}"));
  assert.match(remind, /styles\.fab,\n\s+!fabsNamed && styles\.remindRound/);
  assert.match(remind, /BellIcon color=\{colors\.onPrimary\}/);
  assert.match(remind, /color=\{colors\.onPrimary\}>/);
});
