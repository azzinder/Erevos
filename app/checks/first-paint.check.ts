// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A chat opens drawing its latest messages first and the rest two frames later, and what a space
// runs starts one after another as it opens, not all in the same moment. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { FIRST_LINES, latestOf } from '../lib/first-paint';
import { LATER_STEP_MS, startLater } from '../lib/space-running';

const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the latest messages, all when there are no more', () => {
  const list = Array.from({ length: 100 }, (_, i) => i);
  assert.deepEqual(latestOf(list, FIRST_LINES), list.slice(100 - FIRST_LINES));
  assert.equal(latestOf(list, Infinity), list);
  const few = [1, 2, 3];
  assert.equal(latestOf(few, FIRST_LINES), few);
});

test('each chat screen draws its latest first', () => {
  // The space's own chat, an SMS conversation and the chats with Matrix, XMPP and Nostr draw only
  // what is near the screen, from its end (components/message-list.tsx, components/network-list.tsx).
  for (const screen of ['app/chat.tsx', 'app/sms.tsx']) assert.match(src(screen), /<MessageList\n/, screen);
  for (const screen of ['app/xmpp-chat.tsx', 'app/nostr-chat.tsx', 'app/matrix-chat.tsx']) {
    assert.match(src(screen), /<NetworkListScreen\n/, screen);
    assert.doesNotMatch(src(screen), /latestOf\(/, screen);
  }
  assert.match(src('components/network-list.tsx'), /<MessageList\n/);
  // As it opens FIRST_ROWS of them are laid out at once (more only as it is drawn around a row far away).
  const list = src('components/message-list.tsx');
  assert.match(list, /const \[firstRows, setFirstRows\] = useState\(FIRST_ROWS\);/);
  assert.match(list, /initialNumToRender=\{firstRows\}/);
});

test('started later, in its step; stopped before, never started', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const said: string[] = [];
  const stop = startLater(2, () => {
    said.push('start');
    return () => said.push('stop');
  });
  t.mock.timers.tick(LATER_STEP_MS * 2 - 1);
  assert.deepEqual(said, []);
  t.mock.timers.tick(1);
  assert.deepEqual(said, ['start']);
  stop();
  assert.deepEqual(said, ['start', 'stop']);

  let started = false;
  const never = startLater(1, () => {
    started = true;
    return () => undefined;
  });
  never();
  t.mock.timers.tick(LATER_STEP_MS * 5);
  assert.equal(started, false);
});

test('the networks start one after another as a space opens', () => {
  const layout = src('app/_layout.tsx');
  for (const start of ['startMatrix', 'startXmpp', 'startNostrChats', 'startChatLater']) assert.match(layout, new RegExp(`startLater\\(\\d, ${start}\\)`), start);
});
