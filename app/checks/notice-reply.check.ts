// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Reply from the notice (lib/notice-reply.ts, SignedNotice.kt): only for a chat the owner gave a
// sign, never hidden ones, never with a name; what could not be sent is said, never sent elsewhere.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { checkedChatNotify, checkedSign, MAX_SIGN, withSign } from '../lock/chat-notify';

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const kotlin = (name: string) => source(`modules/erevos-call/android/src/main/java/expo/modules/erevoscall/${name}.kt`);

test('a sign is one short line, kept with the chat, and an empty one turns it off', () => {
  assert.equal(checkedSign('  🌻  '), '🌻');
  assert.equal(checkedSign('a\nb'), 'a b');
  assert.equal(Array.from(checkedSign('🌻'.repeat(40))).length, MAX_SIGN);
  assert.equal(checkedSign('\u202e \u2066'), '');
  assert.deepEqual(withSign({ level: 'quiet' }, '🌻'), { level: 'quiet', sign: '🌻' });
  assert.deepEqual(withSign({ level: 'quiet', sign: '🌻' }, ' '), { level: 'quiet' });
  assert.equal(withSign({ sign: '🌻' }, ''), null);
  assert.deepEqual(checkedChatNotify({ sign: '🌻' }), { sign: '🌻' });
  assert.equal(checkedChatNotify({ sign: 5 }), null);
});

test('only a chat of the open space with its own sign, never a hidden one or one locked with a PIN', () => {
  assert.match(source('lib/background.ts'), /if \(pocket === undefined && where === chat && !appShown\(\)\) signedCame\(chat, times\)/);
  const reply = source('lib/notice-reply.ts');
  assert.match(reply, /!c\.locked && !c\.request/);
  assert.match(reply, /!g\.locked/);
  assert.match(source('components/chat-notify-sheet.tsx'), /answers && !hidden && canSign\(\)/);
});

test('the phone is told the sign and a number, never the chat or who', () => {
  assert.match(source('lib/notice-reply.ts'), /tellSigned!\(one\.id, sign, one\.n\)/);
  assert.match(source('lib/notice-reply.ts'), /getRandomValues/);
  assert.match(kotlin('Notices'), /fun signed\(context: Context, id: String, sign: String, count: Int\)/);
});

test('the phone’s lock is asked for, before Android 12 too', () => {
  assert.match(kotlin('SignedNotice'), /setAuthenticationRequired\(true\)/);
  assert.match(kotlin('SignedNotice'), /isDeviceLocked/);
});

test('with Erevos gone, an answer not known, or one that fails, the notice says it was not sent; tapped twice, it goes once', () => {
  assert.match(kotlin('SignedNotice'), /take == null\) Notices\.signedDone\(context, id, false\)/);
  const reply = source('lib/notice-reply.ts');
  assert.match(reply, /if \(!one\) return void callAudio\?\.signedDone\?\.\(id, false\)/);
  assert.match(reply, /signed = signed\.filter\(\(c\) => c !== one\);\s*answer\(/);
  // Its notices go with the space's own, so none stays to answer from once it closed.
  assert.match(source('lib/background.ts'), /function clearMessages\(\) \{\s*signedGone\(\);/);
});
