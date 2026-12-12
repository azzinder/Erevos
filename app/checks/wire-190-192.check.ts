// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Ideas from Wire: Screenshots off / with a password lock / always, kept in every activity of
// Erevos, a call's too (#190, lib/screen-privacy.ts, SecureScreens.kt); What's new told once after
// an update (#191, lib/whats-new-told.ts); the nudge (#192, lib/nudge.ts).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { carriedOf, contentOf, PING_STICKER, toCarry } from '../lib/chat-parts';
import { messageLine } from '../lib/message-line';
import { nudgeContent, nudgeFree, nudgeFresh, NUDGE_EVERY, NUDGE_FRESH } from '../lib/nudge-rules';
import { lockKeeps, screenPrivacyOf } from '../lib/screen-privacy';
import { stickerOf } from '../lib/stickers';
import { builtAs, onOpen, toldOf } from '../lib/whats-new-told';

import { ROOT } from './words';

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

test('#190 Screenshots: as kept before Always came, it reads as it did', () => {
  assert.equal(screenPrivacyOf(null), 'locked');
  assert.equal(screenPrivacyOf('on'), 'locked');
  assert.equal(screenPrivacyOf('off'), 'off');
  assert.equal(screenPrivacyOf('always'), 'always');
  assert.equal(screenPrivacyOf('nonsense'), 'locked');
});

test('#190 Always keeps every screen out, before a space opens too; with a password lock only such a space', () => {
  for (const open of [false, true]) for (const lock of [false, true]) {
    assert.equal(lockKeeps('always', open, lock), true);
    assert.equal(lockKeeps('off', open, lock), false);
    assert.equal(lockKeeps('locked', open, lock), open && lock);
  }
});

test('#190 an Erevos from before reads Always as on, and Locked is still kept as on', () => {
  const lib = read('lib/screen-privacy.ts');
  assert.match(lib, /secureSet\(KEY, mode === 'locked' \? 'on' : mode\)/);
  // An Erevos before #190 kept the screens out unless the value was 'off' (loadScreenPrivacy).
  assert.notEqual(screenPrivacyOf('always'), 'off');
});

test('#190 every activity takes the flag as it is made and comes to the front, a call screen too', () => {
  const dir = 'modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/';
  const secure = read(`${dir}SecureScreens.kt`);
  assert.match(secure, /Application\.ActivityLifecycleCallbacks/);
  for (const hook of ['onActivityPreCreated', 'onActivityCreated', 'onActivityResumed']) assert.match(secure, new RegExp(`override fun ${hook}\\([^)]*\\) \\{?[\\s\\S]{0,80}apply\\(activity\\)`), hook);
  assert.match(secure, /FLAG_SECURE/);
  const module = read(`${dir}ErevosDeviceModule.kt`);
  assert.match(module, /SecureScreens\.register\(/);
  // The app's own activity takes it as it is made, before the app's code runs (FABLE! ν3).
  assert.match(read(`${dir}ErevosDevicePackage.kt`), /class ErevosDevicePackage : Package \{[\s\S]*createReactActivityLifecycleListeners[\s\S]*listOf\(FirstScreen\)/);
  assert.match(read(`${dir}ErevosDevicePackage.kt`), /override fun onCreate\(activity: Activity\?, savedInstanceState: Bundle\?\) \{\s*activity\?\.let \{ SecureScreens\.made\(it\) \}/);
  assert.match(secure, /fun made\(activity: Activity\) \{\s*register\(activity\.application\)\s*live\[activity\] = true\s*apply\(activity\)/);
  assert.match(module, /Function\("setSecure"\)[\s\S]{0,200}SecureScreens\.ask\(on, activity\)/);
  assert.match(module, /Function\("setSecureAlways"\)/);
  // The phone's call screen may start before the app's code: it reads Always itself, by the same names.
  const names = /const val PREFS = "([^"]+)"[\s\S]*const val ALWAYS = "([^"]+)"/.exec(secure);
  assert.ok(names);
  const call = read('modules/erevos-phone/android/src/main/java/expo/modules/erevosphone/CallActivity.kt');
  assert.ok(call.includes(`getSharedPreferences("${names[1]}", Context.MODE_PRIVATE).getBoolean("${names[2]}", false)`));
  assert.match(call, /getBoolean\("always", false\)\) \{\s*window\.addFlags\(WindowManager\.LayoutParams\.FLAG_SECURE\)/);
});

test('#191 told once after an update, never on a new install, again for another test build', () => {
  assert.equal(onOpen(null, '3.0.0-rc.13', 140), 'keep');
  assert.equal(onOpen({ at: builtAs('3.0.0-rc.12', 135), off: false }, '3.0.0-rc.13', 140), 'tell');
  assert.equal(onOpen({ at: builtAs('3.0.0-rc.13', 140), off: false }, '3.0.0-rc.13', 140), 'same');
  assert.equal(onOpen({ at: builtAs('3.0.0-rc.13', 139), off: false }, '3.0.0-rc.13', 140), 'tell');
  assert.equal(onOpen({ at: builtAs('3.0.0-rc.12', 135), off: true }, '3.0.0-rc.13', 140), 'keep');
  assert.equal(onOpen({ at: '3.0.0', off: false }, 'not a version', 0), 'same');
  assert.equal(builtAs('3.0.0', 0), '3.0.0');
});

test('#191 what is kept is checked as it is read', () => {
  assert.deepEqual(toldOf('{"at":"3.0.0-rc.12#135","off":true}'), { at: '3.0.0-rc.12#135', off: true });
  assert.equal(toldOf('{"at":"<script>"}'), null);
  assert.equal(toldOf('nonsense'), null);
  assert.equal(toldOf(null), null);
});

test('#192 a nudge is the bell, its emoji as its words, and the flag goes only with the bell', () => {
  const nudge = nudgeContent();
  assert.equal(nudge.sticker, PING_STICKER);
  assert.equal(nudge.text, stickerOf(PING_STICKER)?.emoji);
  assert.deepEqual(contentOf(nudge), { sticker: 'bell', ping: true });
  assert.deepEqual(toCarry(contentOf(nudge), true), { ping: true, sticker: 'bell' });
  // Without words, no nudge: an Erevos from before would show nothing of it.
  assert.deepEqual(toCarry(contentOf(nudge), false), {});
  // A lone flag, or a flag on another sticker, is none.
  assert.deepEqual(carriedOf({ ping: true }), {});
  assert.deepEqual(carriedOf({ ping: true, sticker: 'moon-happy' }).ping, undefined);
  assert.deepEqual(carriedOf({ ping: 'yes', sticker: 'bell' }), { sticker: 'bell' });
});

test('#192 one nudge at most every few seconds, sent or felt', () => {
  assert.equal(nudgeFree(0, 5), true);
  assert.equal(nudgeFree(1000, 1000 + NUDGE_EVERY - 1), false);
  assert.equal(nudgeFree(1000, 1000 + NUDGE_EVERY), true);
  // A clock set back does not stop them for good.
  assert.equal(nudgeFree(50_000, 1000), true);
});

test('#192 its line says it is a nudge, and the chat offers it only with a contact', () => {
  assert.notEqual(messageLine({ text: '🔔', sticker: 'bell', ping: true }), messageLine({ text: '🔔', sticker: 'bell' }));
  const chat = read('app/chat.tsx');
  assert.match(chat, /if \(selectedContact\) tiles\.push\(\{ key: 'nudge'/);
  // Only for a message that is kept, with its words, sent just now (FABLE! ν1, ν2): inside the news branch.
  assert.match(chat, /if \(!twice && isNews\(received\)\) \{\n(?:\s*\/\/[^\n]*\n)+\s*if \(received\.more\.ping && received\.text && !received\.request && appShown\(\) && nudgeFresh\(received\.sent, Date\.now\(\)\)\) nudgeCame\(peer, received\.quiet \|\| mutedNow\(/);
  assert.equal(nudgeFresh(0, 1_000_000), false);
  assert.equal(nudgeFresh(1_000_000, 1_000_000 + NUDGE_FRESH), true);
  assert.equal(nudgeFresh(1_000_000, 1_000_000 + NUDGE_FRESH + 1), false);
  // A clock far ahead is not fresh either.
  assert.equal(nudgeFresh(1_000_000 + NUDGE_FRESH + 1, 1_000_000), false);
});
