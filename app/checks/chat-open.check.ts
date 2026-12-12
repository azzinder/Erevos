// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #195: a chat opens as before (the last ones rise in), with no flash at the end: what a message's
// wrapper is, is fixed as it is put up, so nothing in it is drawn anew when the opening's 1.5 s end.
// And the empty chat's «No messages yet» waits until the chats are read.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('#195: the message wrapper is fixed when put up; the empty chat waits for the chats', () => {
  const rise = read('components/rise.tsx');
  assert.match(rise, /const kind = useRef\(!moving \? null : fresh \? 'sent' : opening && order < 8 \? 'open' : null\)\.current;/);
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
