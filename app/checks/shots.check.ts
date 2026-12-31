// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Screenshots told of in a chat (lib/shot-told.ts, Contact.shotsTell), and Erevos's window kept out of them on Windows.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { carriedOf, contentOf, toCarry } from '../lib/chat-parts';
import { messageLine } from '../lib/message-line';
import { CAN_TELL_SHOTS, shotContent, watchShots } from '../lib/shot-told';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('a screenshot is told of as a message with words an Erevos from before shows, and keeps what it is when it goes again', () => {
  const content = shotContent();
  assert.equal(content.text, '📸');
  assert.deepEqual(toCarry(content, true), { shot: true });
  assert.deepEqual(toCarry({ shot: true }, false), {}, 'never a signal with no words');
  assert.deepEqual(contentOf({ shot: true }), { shot: true });
  assert.deepEqual(carriedOf({ shot: 'yes' } as never), {});
  assert.match(messageLine({ text: '📸', shot: true } as never), /Screenshot/);
});

test('a phone that cannot tell says nothing and watches nothing', () => {
  assert.equal(CAN_TELL_SHOTS, false);
  let told = 0;
  watchShots(() => (told += 1))();
  assert.equal(told, 0);
});

test('told of or blocked, never both; what was kept wrong is as if it was not set', () => {
  assert.match(read('lock/e2e-data.ts'), /v\.shots === true \? \{ shots: true as const \} : v\.shotsTell === true \? \{ shotsTell: true as const \} : \{\}/);
  const e2e = read('lib/e2e.ts');
  assert.match(e2e, /tell === true && !v\.on \?/);
  assert.match(e2e, /withShots\(contact, \{ on: false, at: Math\.max\(Date\.now\(\), \(contact\.shotsAt \?\? 0\) \+ 1\), \.\.\.\(tell/);
});

test('only while the chat shows, and never in a message request; stopped as it closes', () => {
  const chat = read('app/chat.tsx');
  assert.match(chat, /const shotsTold = shown && !!selectedContact && selectedShotsTell && ![\s\S]{0,80}\.request;/);
  assert.match(chat, /useEffect\(\(\) => \(shotsTold \? watchShots\(/);
  const shots = read('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/Shots.kt');
  assert.match(shots, /unregisterScreenCaptureCallback/);
});

test('on Windows: the end of a call does not show again what the setting hides, nor the other way', () => {
  const main = read('../desktop/main.js');
  assert.match(main, /if \(url\.searchParams\.has\('on'\)\) keptOut\.sharing/);
  assert.match(main, /if \(url\.searchParams\.has\('private'\)\) keptOut\.private/);
  assert.match(main, /setContentProtection\(keptOut\.sharing \|\| keptOut\.private\)/);
});
