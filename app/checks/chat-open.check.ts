// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #195: a chat opens as before (the last ones rise in), with no flash at the end: what a message's
// wrapper is, is fixed as it is put up, so nothing in it is drawn anew when the opening's 1.5 s end.
// And the empty chat's «No messages yet» waits until the chats are read.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { threadRiseDelay, threadRiseWindow, THREAD_RISE_MS, THREAD_RISE_ONE_MS, THREAD_STAIR, THREAD_STEP_MS } from '../lib/motion';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('#195: the message wrapper is fixed when put up; the empty chat waits for the chats', () => {
  const rise = read('components/rise.tsx');
  assert.match(rise, /kind: !moving \? null : fresh \? 'sent' : rise\.opening && order < FIRST_LINES \? 'open' : null, step: order \};/);
  // #222 «σκάλα για όλα»: every message first drawn rises, from the newest up, none before its turn,
  // each at its own place on the thread's one clock (APK 146).
  assert.match(rise, /const \{ at, shown \} = threadRiseWindow\(step\);\n\s+const opacity = rise\.clock\.interpolate\(\{ inputRange: at, outputRange: shown, extrapolate: 'clamp' \}\);/);
  const chat = read('app/chat.tsx');
  assert.match(chat, /selected && loaded && visible\.length === 0 && imported\.length === 0 && chatSms\.messages\.length === 0 \? \(/);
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
  // Drawn from its end up: it opens there, and what is read in the opening's second step comes above
  // without moving it (components/message-list.tsx).
  assert.match(chat, /<MessageList\n/);
  assert.match(read('components/message-list.tsx'), /<FlatList\n\s+ref=\{list\}\n\s+data=\{data\}\n\s+inverted\n/);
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

test('#222: a chat opens as a staircase of all it shows, from the newest up, done in about a second', () => {
  for (let order = 1; order < 40; order++) assert.ok(threadRiseDelay(order) >= threadRiseDelay(order - 1));
  assert.equal(threadRiseDelay(0), 0);
  assert.equal(threadRiseDelay(29), threadRiseDelay(THREAD_STAIR));
  // Steps a card's rise apart (APK 145's 30 ms was a wipe), the whole up in about a second.
  assert.ok(THREAD_STEP_MS >= 60);
  assert.equal(THREAD_RISE_MS, THREAD_STAIR * THREAD_STEP_MS + THREAD_RISE_ONE_MS);
  assert.ok(THREAD_RISE_MS <= 1100);
  // On the one clock: each window in order, within 0 to 1, from not shown to shown, eased out; the
  // newest starts at once, the last step ends with the clock.
  for (let order = 0; order < 40; order++) {
    const { at, shown } = threadRiseWindow(order);
    assert.equal(at.length, shown.length);
    for (let k = 1; k < at.length; k++) {
      assert.ok(at[k] >= at[k - 1] && shown[k] > shown[k - 1]);
      assert.ok(at[k] >= 0 && at[k] <= 1);
    }
    assert.equal(shown[0], 0);
    assert.equal(shown[shown.length - 1], 1);
    if (order > 0) assert.ok(threadRiseWindow(order).at[0] >= threadRiseWindow(order - 1).at[0]);
  }
  assert.equal(threadRiseWindow(0).at[0], 0);
  assert.ok(Math.abs(threadRiseWindow(THREAD_STAIR).at.at(-1)! - 1) < 1e-9);
  // Eased: more than half shown by a third of its time.
  assert.ok(threadRiseWindow(0).shown[2] > 0.5);
});

test('#222 (APK 146): one clock per thread, the quote goes to its message, the SMS before it shows, no key for a name', () => {
  const rise = read('components/rise.tsx');
  // The clock is followed in the app too, so a message drawn anew while it runs takes its value.
  assert.match(rise, /const follow = clock\.addListener\(\(\) => undefined\);\n\s+const run = Animated\.timing\(clock, \{ toValue: 1, duration: THREAD_RISE_MS, easing: Easing\.linear/);
  // Opening from the very frame another chat shows.
  assert.match(rise, /if \(state\.key !== key\) setState\(\{ key, done: false \}\);/);
  // Fixed as it is put up (#195), and again only on a new clock: a line kept as a thread of answers
  // opens takes its place on the new staircase, not its old one (#222 φ1).
  assert.match(rise, /if \(!fixed\.current \|\| fixed\.current\.clock !== rise\.clock\) \{\n\s+fixed\.current = \{ clock: rise\.clock, kind: [^\n]+, step: order \};\n\s+\}/);
  assert.doesNotMatch(rise, /useRef\(order\)\.current/);
  assert.match(rise, /\}, \[kind, step, rise\.clock\]\);/);
  // The clock is new for each opening, and so is the key a thread of answers opens with.
  assert.match(rise, /const clock = useMemo\(\(\) => new Animated\.Value\(0\), \[key\]\);/);
  // Where it is, said by the wrapper, not by the line in it (which says 0 there).
  assert.match(rise, /<Lifted\.Provider value=\{!!onLayout\}>/);
  const lines = read('components/chat-thread-lines.tsx');
  assert.equal((lines.match(/onLayout=\{lifted \? undefined : /g) ?? []).length, 4);
  const chat = read('app/chat.tsx');
  // Every row of the chat's list rises so, counted from the newest: messages, SMS, what was imported.
  assert.match(read('components/message-list.tsx'), /<Arrive order=\{index\} rise=\{rise\} fresh=\{freshOf\?\.\(item\) \?\? false\}>/);
  assert.match(chat, /rise=\{rise\}\n\s+freshOf=\{freshRow\}\n\s+shown=\{settled\}/);
  // Waits for what it shows: the chats and the SMS with their number; anew with a PIN typed, a thread alone.
  assert.match(chat, /settleCan\.current = loaded && chatSms\.ready;/);
  assert.match(chat, /const openKey = selected \? `\$\{selected\}\|\$\{gated \? 'pin' : ''\}\|\$\{threadRoot \?\? ''\}` : '';/);
  assert.match(chat, /const rise = useThreadRise\(openKey, !settled\);/);
  assert.match(read('components/sms-message.tsx'), /\(looked === identity && \(number \? read\.number === number && order\.number === number : !access \|\| !!phone \|\| card\.identity === identity\)\)/);
  // No «contact 27cb1d55» at the top before the contacts are read.
  assert.match(chat, /\{!namesKnown \? ' ' : threadRoot \? t\('Thread · \{name\}', \{ name: selectedName \}\) : selectedName\}/);
  // Every chat of every service rises so (his word 09:47Z).
  for (const file of ['components/group-chat.tsx', 'app/matrix-chat.tsx', 'app/xmpp-chat.tsx', 'app/nostr-chat.tsx', 'app/sms.tsx', 'components/myself-chat.tsx']) {
    const screen = read(file);
    assert.match(screen, /const rise = useListRise\(/, file);
    // Each line in its place, or the one message list that rises so itself (components/message-list.tsx).
    assert.match(screen, /<Arrive[^>]* rise=\{rise\}|<(?:MessageList|NetworkListScreen)\n(?:[^\n]*\n){1,8}?\s+rise=\{rise\}/, file);
  }
});

test('an empty list (no notes, an empty folder, a search with nothing) is shown the right way up', () => {
  const list = read('components/message-list.tsx');
  // The turned-over list turns its empty part back only when it is given a View: a Fragment it leaves upside down.
  assert.match(list, /ListEmptyComponent=\{empty \? <View style=\{EMPTY_CELL\}>\{empty\}<\/View> : undefined\}/);
  assert.doesNotMatch(list, /ListEmptyComponent=\{empty \? <>/);
  const lists = read('node_modules/@react-native/virtualized-lists/Lists/VirtualizedList.js');
  assert.match(lists, /if \(isFragment\) \{\n\s+return element;\n\s+\}/);
});
