// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #195: a chat opens as before (the last ones rise in), with no flash at the end: what a message's
// wrapper is, is fixed as it is put up, so nothing in it is drawn anew when the opening's 1.5 s end.
// And the empty chat's «No messages yet» waits until the chats are read.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { threadRiseDelay, THREAD_STAIR, THREAD_STEP_MS } from '../lib/motion';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('#195: the message wrapper is fixed when put up; the empty chat waits for the chats', () => {
  const rise = read('components/rise.tsx');
  assert.match(rise, /const kind = useRef\(!moving \? null : fresh \? 'sent' : opening && order < FIRST_LINES \? 'open' : null\)\.current;/);
  // #222 «σκάλα για όλα»: every message first drawn rises, from the newest up, none before its turn.
  assert.match(rise, /delay: threadRiseDelay\(order\)/);
  const chat = read('app/chat.tsx');
  assert.match(chat, /\{selected && loaded && visible\.length === 0 && imported\.length === 0 && chatSms\.messages\.length === 0 \? \(/);
});

test('a chat of the space shows its name and messages with its first picture, from the chats the home screen has open (#211)', () => {
  const chat = read('app/chat.tsx');
  assert.match(chat, /useLayoutEffect\(\(\) => \{\n\s+if \(hiddenKey\) return;\n\s+const open = spaceChatsNow\(\);\n\s+if \(!open\) return;/);
  // The contacts before the messages, so a chat locked with its PIN asks first.
  assert.match(chat, /setEarlyE2E\(open\.e2e\);\n\s+\/\/ The contacts first[^\n]*\n\s+setContacts\(open\.e2e\.contacts\(\)\);\n\s+setMessages\(\(list\) => \[\.\.\.firsts, \.\.\.list\]\);/);
  // Not shown twice: the held opening takes what was seeded.
  assert.match(chat, /if \(seeded\.current\) \{\n\s+\/\/ Shown already as the chat opened \(#211\)\.\n\s+early = \{ kept: seeded\.current\.kept, ids: seeded\.current\.ids \};\n\s+\} else if \(held \|\| placeHeld\) \{/);
});

test('#222: as a chat opens its thread goes to its end at once, and a photo being read is a quiet box', () => {
  const chat = read('app/chat.tsx');
  // What is read in the opening's second step comes above: no slide back down while it opens.
  assert.match(chat, /toEndBySelf\(endShown\.current && !threadOpening && grew < readAt\.current\.seen\);/);
  const attachment = read('components/attachment.tsx');
  // Marked as read before the screen is drawn, unmarked once read or failed.
  assert.match(attachment, /useLayoutEffect\(\(\) => \{\n\s+const wanted = new Set/);
  assert.match(attachment, /loading\.current\.add\(ref\.id\);\n\s+markReading\(ref\.id, true\);/);
  assert.match(attachment, /\.finally\(\(\) => \{\n\s+loading\.current\.delete\(ref\.id\);\n\s+markReading\(ref\.id, false\);/);
  // No words while it is read, and the same box behind the picture until it is drawn.
  assert.match(attachment, /if \(!uri && beingRead && !status\) return <View style=\{\{ width, height, borderRadius: radius\.md, backgroundColor: quiet \}\}/);
  assert.match(attachment, /<Image source=\{\{ uri \}\} style=\{\{ width, height, borderRadius: radius\.md, backgroundColor: quiet \}\}/);
});

test('#222: a sticker of a chat being read and a link preview\'s picture are quiet boxes too', () => {
  const stickers = read('components/stickers.tsx');
  assert.match(stickers, /const beingRead = usePhotoReading\(!uri \? id : undefined\);/);
  assert.match(stickers, /if \(beingRead && !status\) return <View accessibilityLabel=\{t\('Sticker'\)\} style=\{\{ width: size, height: size, borderRadius: size \/ 8, backgroundColor: withAlpha\(colors\.text, 0\.06\) \}\} \/>;/);
  const lines = read('components/chat-thread-lines.tsx');
  assert.match(lines, /<PhotoSticker uri=\{photo\} status=\{comingText\(message\.file, taking\)\} id=\{message\.file\.id\} \/>/);
  assert.match(lines, /<PhotoSticker uri=\{photos\[file\.id\]\} id=\{file\.id\} \/>/);
  assert.match(read('components/group-media.tsx'), /<PhotoSticker uri=\{photos\[file\.id\]\} status=\{coming\} id=\{file\.id\} \/>/);
  assert.match(read('components/message-parts.tsx'), /style=\{\{ width: 56, height: 56, borderRadius: radius\.sm, backgroundColor: withAlpha\(colors\.text, 0\.08\) \}\}/);
});

test('#222: a chat opens as a staircase of all it shows, from the newest up, done within a second', () => {
  for (let order = 1; order < 40; order++) assert.ok(threadRiseDelay(order) >= threadRiseDelay(order - 1));
  assert.equal(threadRiseDelay(0), 0);
  assert.equal(threadRiseDelay(29), threadRiseDelay(THREAD_STAIR));
  // The last step starts in time for the whole to be up within about a second (420 ms each).
  assert.ok(THREAD_STAIR * THREAD_STEP_MS + 420 <= 1000);
});
