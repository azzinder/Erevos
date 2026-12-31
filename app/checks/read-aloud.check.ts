// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A message read aloud (lib/read-aloud.ts): only by a voice that is on the phone or computer, one at
// a time, stopped as the chat is left, and saying why when nothing could be read.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { spokenOf } from '../lib/read-words';

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('a link is said as a word, and the marks of how words look are not said', () => {
  assert.equal(spokenOf('Look https://example.org/a?b=1 now', 'link'), 'Look link now');
  assert.equal(spokenOf('*Bold* and _this_ ~gone~ `x`', 'link'), 'Bold and this gone x');
  assert.equal(spokenOf('2 * 3 = 6', 'link'), '2 * 3 = 6');
});

test('a voice that asks a server is never used, on the phone or in a browser', () => {
  const kotlin = source('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/ReadAloud.kt');
  assert.match(kotlin, /!it\.isNetworkConnectionRequired/);
  assert.match(kotlin, /KEY_FEATURE_NOT_INSTALLED !in/);
  // No voice found is said: the engine's own choice, which may be of a server, is not fallen back to.
  assert.match(kotlin, /\?: return@post say\("voice"\)/);
  assert.match(kotlin, /setVoice\(voice\) != TextToSpeech\.SUCCESS\) return@post say\("voice"\)/);
  assert.match(source('lib/read-aloud.ts'), /find\(\(v\) => v\.localService &&/);
});

test('it stops as the chat or the group is left, as the hidden chats close, and as Erevos leaves the screen', () => {
  assert.match(source('app/chat.tsx'), /useEffect\(\(\) => stopReading, \[selected, hiddenKey\]\)/);
  assert.match(source('components/group-messages.tsx'), /useEffect\(\(\) => stopReading, \[id\]\)/);
  assert.match(source('lib/read-aloud.ts'), /state !== 'active'\) stopReading\(\)/);
});

test('it stops as a call rings or starts, of a contact, a group or Matrix, as a voice message does', () => {
  const bar = source('components/voice-bar.tsx');
  assert.match(bar, /if \(!currentCall\(\) && !currentGroupCall\(\) && !inMatrixCall\(\)\) return;\s*stopVoice\(\);\s*stopReading\(\);/);
  assert.match(bar, /\[onCallChange\(quiet\), onGroupCallChange\(quiet\), onMatrixCallChange\(quiet\)\]/);
});

test('an engine that never answers, or answers late, cannot speak over the next message', () => {
  const kotlin = source('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/ReadAloud.kt');
  assert.match(kotlin, /if \(mine != turn \|\| now == null\) return@post/);
  assert.match(kotlin, /fun stop\(\) \{\s*main\.post \{\s*turn\+\+/);
});
