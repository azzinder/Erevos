// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A message read aloud (lib/read-aloud.ts): only by a voice that is on the phone or computer, one at
// a time, stopped as the chat is left, and saying why when nothing could be read.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { device } from '../modules/erevos-device';
import { canOpenVoices, openVoices } from '../lib/read-voices';
import { speaksIn, spokenOf } from '../lib/read-words';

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

test('a voice is found however its app writes the language, and one of another language is not (#310)', () => {
  for (const tag of ['el', 'el-GR', 'el_GR', 'EL-gr', 'ell', 'ell-GRC', 'ell_GRC']) assert.ok(speaksIn(tag, 'el'), tag);
  for (const tag of ['en-GR', 'eng', 'es', '', '-', 'x!']) assert.ok(!speaksIn(tag, 'el'), tag);
  assert.match(source('lib/read-aloud.ts'), /v\.localService && speaksIn\(v\.lang, language\)/);
  const kotlin = source('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/ReadAloud.kt');
  assert.match(kotlin, /filter \{ speaks\(it\.locale, wanted\) && !it\.isNetworkConnectionRequired && TextToSpeech\.Engine\.KEY_FEATURE_NOT_INSTALLED !in/);
  assert.match(kotlin, /threeLetters\(voice\) == threeLetters\(wanted\)/);
});

test('with no voice, a button opens where one is put in: of the app that reads, then Android\'s own (#310)', () => {
  const kotlin = source('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/ReadAloud.kt');
  assert.match(kotlin, /ACTION_INSTALL_TTS_DATA\)\.setPackage\(it\)[\s\S]*com\.android\.settings\.TTS_SETTINGS[\s\S]*Settings\.ACTION_SETTINGS/);
  // Each that does not open gives way to the next, and nothing of the message goes along.
  assert.match(kotlin, /tries\.any \{ runCatching \{ context\.startActivity/);
  assert.match(kotlin, /fun voices\(context: Context\): Boolean/);
  // No app that speaks at all is a missing voice too; an app that did not answer is not.
  assert.match(kotlin, /engines\.isEmpty\(\) \}\.getOrDefault\(false\)\) "voice" else "failed"/);
  assert.match(kotlin, /now\.voices \}\.getOrNull\(\) \?: return@post say\("failed"\)/);
  // With a button under it, the note stays longer; a group's stays until the next thing is done there.
  assert.match(source('app/chat.tsx'), /wantsVoice\(note\) \? NOTE_WITH_BUTTON : NOTE_SHOWN\)/);
  for (const screen of ['app/chat.tsx', 'components/group-chat.tsx']) assert.match(source(screen), /<AddVoice note=\{note\} onNote=\{setNote\} inset=/, screen);
});

test('a build without that screen, or a phone that opens none, leaves the words that say where to look (#310)', () => {
  const phone = device as unknown as { readVoices?: () => boolean };
  assert.equal(canOpenVoices(), false);
  assert.equal(openVoices(), false);
  try {
    phone.readVoices = () => true;
    assert.equal(canOpenVoices(), true);
    assert.equal(openVoices(), true);
    phone.readVoices = () => false;
    assert.equal(openVoices(), false);
    phone.readVoices = () => {
      throw new Error('gone');
    };
    assert.equal(openVoices(), false);
  } finally {
    delete phone.readVoices;
  }
  assert.match(source('components/read-aloud.tsx'), /openVoices\(\) \|\| onNote\(inSettings\(\)\)/);
});
