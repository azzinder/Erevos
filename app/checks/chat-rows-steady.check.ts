// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A chat's rows are not drawn again while someone types (app/chat.tsx, lib/typing-shown.ts): their
// «typing…» redraws the chat only as it starts and as it stops, never for each word; what this phone
// types redraws nothing but the message bar; and the rows are drawn by parts that draw again only
// when what they show changes.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock, test } from 'node:test';

import { typingShown } from '../lib/typing-shown';

const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('their typing: told as it starts and as it stops, not for each word', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  try {
    let flips = 0;
    const typing = typingShown(() => flips++, 6000);
    typing.set('c:ann', true);
    assert.equal(flips, 1);
    assert.equal(typing.now('c:ann'), true);
    // A word every 3 s for 30 s: still typing, nothing drawn again.
    for (let i = 0; i < 10; i++) {
      mock.timers.tick(3000);
      typing.set('c:ann', true);
    }
    assert.equal(flips, 1);
    assert.equal(typing.now('c:ann'), true);
    assert.equal(typing.now('c:bob'), false);
    // The last word 6 s ago: no longer, told once.
    mock.timers.tick(6100);
    assert.equal(typing.now('c:ann'), false);
    assert.equal(flips, 2);
    // A message from them ends it at once; another that they write does not tell again.
    typing.set('c:ann', true);
    typing.set('c:ann', false);
    typing.set('c:ann', false);
    assert.equal(flips, 4);
    mock.timers.tick(10_000);
    assert.equal(flips, 4);
    // Two at once, each its own; gone with the screen, its timers too.
    typing.set('c:ann', true);
    typing.set('c:bob', true);
    assert.equal(flips, 6);
    typing.stop();
    mock.timers.tick(10_000);
    assert.equal(flips, 6);
    assert.equal(typing.now('c:ann'), false);
  } finally {
    mock.timers.reset();
  }
});

test('the chat: their typing kept aside, what is typed here redraws nothing, the rows drawn by steady parts', () => {
  const chat = src('app/chat.tsx');
  assert.doesNotMatch(chat, /useState<Record<string, number>>\(\{\}\);\n\s+const typingSaid/);
  assert.match(chat, /const \[typing\] = useState\(\(\) => typingShown\(\(\) => setTypingFlip\(\(n\) => n \+ 1\), TYPING_SHOWS\)\);/);
  assert.match(chat, /if \(received\.more\.typing\) typing\.set\(peer, true\);/);
  assert.match(chat, /const selectedTyping = !!selected && !selectedHidden && typing\.now\(selected\);/);
  // What is typed here: kept in the draft (components/composer.tsx), and `typed` sets nothing of the screen.
  assert.match(chat, /onChangeText=\{typed\}/);
  const typed = chat.slice(chat.indexOf('  function typed(text: string) {'), chat.indexOf('\n  }\n', chat.indexOf('  function typed(text: string) {')));
  assert.ok(typed.length > 0);
  assert.doesNotMatch(typed, /\bset[A-Z]\w*\(/);
  // The rows' parts draw again only when what they are given changes, their acts the same each time.
  const lines = src('components/chat-thread-lines.tsx');
  for (const name of ['MessageLine', 'SmsLine']) assert.match(lines, new RegExp(`export const ${name} = memo\\(function ${name}\\(`));
  assert.match(lines, /export const ImportedLine = memo\(/);
  assert.match(chat, /const rowActs = useMemo\(\(\) => steadyActs\(rowDo\), \[\]\);/);
  // Whether a row just came up: the same function each time, outside the screen.
  assert.match(chat, /\nconst freshRow = \(row: ThreadRow<Message, LinkedMessage>\) =>/);
  assert.ok(chat.indexOf('\nconst freshRow = ') < chat.indexOf('export default function ChatScreen('));
});
