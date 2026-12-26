// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The three sounds a chat can have of its own (#274: lock/chat-notify.ts, lib/call-tone.ts): its
// messages', its voice calls' and its video calls'. In hidden chats one counts only when chosen
// there after the warning; one the chat brought along, a closed place, or a screen that calls with no
// name play what every chat does.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { callTone, chatOfCall, inPlace } from '../lib/call-tone';
import { mutedNotify } from '../lib/chat-list';
import { chatNotify } from '../lib/chat-notices';
import { addNetwork } from '../lib/network-notices';
import { ALWAYS, checkedChatNotify, ringtoneOf, soundsOf, withNotifyLevel, withoutHidden, withSounds, type ChatNotify } from '../lock/chat-notify';
import { setCurrentSpace } from '../lock/keys';

const A = 'content://media/a';
const B = 'content://media/b';
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('voice and video calls each ring with their own; a video call with none rings as a voice call', () => {
  assert.equal(ringtoneOf(null, true, false), undefined);
  assert.equal(ringtoneOf({ ring: A }, false, false), A);
  // As chats kept before the two were apart.
  assert.equal(ringtoneOf({ ring: A }, true, false), A);
  assert.equal(ringtoneOf({ ring: A, video: B }, true, false), B);
  assert.equal(ringtoneOf({ ring: A, video: B }, false, false), A);
  assert.equal(ringtoneOf({ video: B }, false, false), undefined);
  // Without sound is a choice, not a missing one.
  assert.equal(ringtoneOf({ ring: A, video: '' }, true, false), '');
});

test('what is kept keeps the new fields, and drops what is not a sound', () => {
  assert.deepEqual(checkedChatNotify({ video: A, hidden: true }), { video: A, hidden: true });
  assert.deepEqual(checkedChatNotify({ video: 'no address', ring: A }), { ring: A });
  // The warning's mark alone, or in another shape, is nothing.
  assert.equal(checkedChatNotify({ hidden: true }), null);
  assert.deepEqual(checkedChatNotify({ sound: A, hidden: 'yes' }), { sound: A });
});

test('a sound a chat had before it was a hidden one does not play there, and choosing one there does not bring it back', () => {
  const before: ChatNotify = { sound: A, ring: A, until: 5 };
  assert.deepEqual(soundsOf(before, true), {});
  assert.equal(ringtoneOf(before, true, true), undefined);
  const chosen = withSounds(before, { video: B }, true);
  assert.deepEqual(chosen, { until: 5, video: B, hidden: true });
  assert.deepEqual(soundsOf(chosen, true), { video: B });
  // The same choice twice changes nothing more.
  assert.deepEqual(withSounds(chosen, { video: B }, true), chosen);
  // The last one taken off: the next asks again.
  assert.deepEqual(withSounds(chosen, { video: undefined }, true), { until: 5 });
  assert.equal(withSounds({ sound: A, hidden: true }, { sound: undefined }, true), null);
  // Moved out, its sounds go on without the mark (checks/e2e.check.ts moves one); moved back, they wait for the warning anew.
  assert.deepEqual(withoutHidden(chosen), { until: 5, video: B });
  assert.deepEqual(soundsOf(withoutHidden(chosen), true), {});
  assert.equal(withoutHidden(null), null);
  assert.deepEqual(soundsOf(withSounds(chosen, { video: A }, false), true), {});
});

test('muting, and a group\'s level, keep the sounds and the mark', () => {
  const chosen: ChatNotify = { sound: A, video: B, hidden: true };
  assert.deepEqual(mutedNotify(mutedNotify(chosen, true), false), chosen);
  assert.deepEqual(withNotifyLevel(withNotifyLevel(chosen, 'none'), 'all'), chosen);
  assert.deepEqual(checkedChatNotify({ ...chosen, until: ALWAYS }), { ...chosen, until: ALWAYS });
});

test('a call finds its chat where it belongs; one whose hidden place closed, or that shows no name, none', () => {
  const hidden = (pocket: number | null) => ({ pocket: () => pocket });
  assert.deepEqual(chatOfCall({}, 'contact:aa'), { chat: 'chat:aa' });
  assert.deepEqual(chatOfCall({}, 'xmpp:ann@example.org'), { chat: 'xmpp:ann@example.org' });
  assert.deepEqual(chatOfCall({}, 'matrix-voip:!r:example.org'), { chat: 'matrix:!r:example.org' });
  assert.deepEqual(chatOfCall({}, 'other:aa'), { chat: '' });
  assert.deepEqual(chatOfCall(hidden(2), 'contact:aa'), { chat: 'chat:aa', pocket: 2 });
  assert.deepEqual(chatOfCall(hidden(null), 'contact:aa'), { chat: '' });
  assert.deepEqual(chatOfCall({ ...hidden(2), nameless: true }, 'contact:aa'), { chat: '' });
  assert.deepEqual(inPlace(hidden(0), 'group:g'), { chat: 'group:g', pocket: 0 });
  assert.equal(callTone(false, ''), undefined);
});

test('a hidden place\'s chat rings with the place\'s choice, never the space\'s for the same person, and with the phone\'s once it is gone', () => {
  const place: Record<string, ChatNotify> = { 'xmpp:ann': { ring: B, hidden: true }, 'xmpp:bob': { ring: B } };
  let runs = true;
  addNetwork('xmpp:', {
    unread: () => new Map(),
    notifyOf: () => ({ ring: A }),
    placeNotifyOf: (space, pocket, where) => (runs && space === 4 && pocket === 1 ? (place[where] ?? null) : null),
  });
  setCurrentSpace(4, new Uint8Array(32));
  try {
    assert.equal(callTone(false, 'xmpp:ann'), A);
    assert.equal(callTone(true, 'xmpp:ann', 1), B);
    // Never chosen there.
    assert.equal(callTone(false, 'xmpp:bob', 1), undefined);
    assert.equal(callTone(false, 'xmpp:ann', 2), undefined);
    runs = false;
    assert.equal(callTone(false, 'xmpp:ann', 1), undefined);
    runs = true;
    setCurrentSpace(null);
    assert.equal(chatNotify('xmpp:ann', 1), null);
  } finally {
    setCurrentSpace(null);
    addNetwork('xmpp:', { unread: () => new Map(), notifyOf: () => null });
  }
});

test('the notice of a hidden chat\'s own sound is one without sound to Android, and a hidden call\'s never says video', () => {
  const background = read('lib/background.ts');
  assert.ok(background.includes("tellMessagesAs(unseenCount(), false, sound, 'hidden')"));
  assert.ok(!/callAudio\?\.ring\?\.\(video/.test(background));
  const notices = read('modules/erevos-call/android/src/main/java/expo/modules/erevoscall/Notices.kt');
  assert.ok(notices.includes('level == "hidden" -> on ?: QUIET_CHANNEL'));
  assert.ok(notices.includes('if (level == "hidden") MESSAGES_CHANNEL else OWN_CHANNEL, buzz = true'));
  // Android's picker comes over Erevos: hidden chats would close under it (lib/picking.ts).
  assert.ok(read('components/chat-notify-sheet.tsx').includes('whilePicking(() => callAudio!.pickSound!('));
});
