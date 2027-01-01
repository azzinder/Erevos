// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Touch phones (#216, lib/nfc-touch.ts, NfcTouch.kt): what two phones give each other when they
// touch reads back as given, only of the kinds the screen asks for, never too long, and the Android
// side answers only Erevos's own application, with the phone unlocked.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { MAX_TOUCH, readTouched, touchText, utf8Length } from '../lib/nfc-touch-text';

import { ROOT } from './words';

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const native = 'modules/erevos-device/android/src/main';

test('a contact, a check code and a device code read back as given', () => {
  const link = 'https://erevos.app/c#abc123';
  assert.deepEqual(readTouched(touchText('c', link, 'Νεκτάριος')), { kind: 'c', what: link, name: 'Νεκτάριος' });
  assert.deepEqual(readTouched(touchText('v', '12345 67890')), { kind: 'v', what: '12345 67890', name: '' });
  assert.deepEqual(readTouched(touchText('d', 'erevos-link:xyz')), { kind: 'd', what: 'erevos-link:xyz', name: '' });
  assert.deepEqual(readTouched(touchText('p', '')), { kind: 'p', what: '', name: '' });
  // A name that says ':' or '{' stays only a name.
  assert.equal(readTouched(touchText('c', link, 'a:b {"l":"x"}'))?.name, 'a:b {"l":"x"}');
  assert.equal(readTouched(touchText('c', link, 'x'.repeat(200)))?.name.length, 64);
});

test('anything else reads as nothing', () => {
  for (const wrong of [
    '',
    'hello',
    'EREVOST1:',
    'EREVOST1:x:abc',
    'EREVOST2:v:123',
    'EREVOST1:v:',
    'EREVOST1:d:',
    'EREVOST1:c:',
    'EREVOST1:c:not json',
    'EREVOST1:c:null',
    'EREVOST1:c:{"n":"no link"}',
    'EREVOST1:c:{"l":""}',
    'EREVOST1:c:{"l":5}',
    'EREVOST1:vv:123',
  ]) {
    assert.equal(readTouched(wrong), null, wrong);
  }
  assert.equal(readTouched(touchText('v', 'x'.repeat(MAX_TOUCH))), null);
  assert.ok(readTouched(touchText('v', 'x'.repeat(MAX_TOUCH - 11))));
});

test('Android answers only Erevos’s own application, unlocked, and only Android’s NFC service reaches it', () => {
  const xml = read(`${native}/res/xml/erevos_nfc_touch.xml`);
  assert.match(xml, /requireDeviceUnlock="true"/);
  assert.match(xml, /<aid-filter android:name="F0455245564F5354" \/>/);
  const manifest = read(`${native}/AndroidManifest.xml`);
  assert.match(
    manifest,
    /android:name="expo\.modules\.erevosdevice\.NfcTouch"\s+android:exported="true"\s+android:permission="android\.permission\.BIND_NFC_SERVICE"/,
  );
  assert.match(manifest, /android:resource="@xml\/erevos_nfc_touch"/);
  const kt = read(`${native}/java/expo/modules/erevosdevice/NfcTouch.kt`);
  // The same application on both sides, and the same steps: PUT in pieces, the last marked, then GET.
  assert.match(kt, /AID = byteArrayOf\(0xF0\.toByte\(\), 0x45, 0x52, 0x45, 0x56, 0x4F, 0x53, 0x54\)/);
  assert.match(kt, /PUT = 0x10\.toByte\(\)/);
  assert.match(kt, /PUT_LAST = 0x11\.toByte\(\)/);
  assert.match(kt, /GET = 0x20\.toByte\(\)/);
  // As long as lib/nfc-touch.ts takes, and nothing held after the screen goes or time runs out.
  assert.match(kt, new RegExp(`MAX = ${MAX_TOUCH}\\b`));
  assert.match(kt, /fun stop\(\) \{\s+held = null/);
  assert.match(kt, /SystemClock\.elapsedRealtime\(\) > until/);
  // With Erevos, Lite and Erevos+ side by side, the one in front takes the touch, not a chooser.
  assert.match(kt, /setPreferredService\(from, ComponentName\(from, NfcTouch::class\.java\)\)/);
  assert.match(kt, /unsetPreferredService\(from\)/);
  // Nothing answered while not held.
  assert.match(kt, /current\(\)/);
});

test('the screens take only the kind each asks for', () => {
  const chat = read('app/chat.tsx');
  assert.match(chat, /touchText\('c'/);
  assert.match(chat, /touchText\('v'/);
  const devices = read('app/devices.tsx');
  assert.match(devices, /touchText\('d'/);
  assert.match(devices, /touchText\('p'/);
  const lib = read('lib/nfc-touch.ts');
  assert.match(lib, /wanted\.current\.includes\(/);
});

test('what came is told as come, not as verified, until it is checked; and ten minutes end with a way to start again', () => {
  const chat = read('app/chat.tsx');
  assert.doesNotMatch(chat, /You verified|is verifying you/);
  assert.match(chat, /mine=\{\(\) => t\('Their code came'\)\}/);
  const flow = read('components/touch-phones.tsx');
  assert.match(flow, /state === 'ended' && !half/);
  assert.match(flow, /t\('Touch again'\)/);
  const lib = read('lib/nfc-touch.ts');
  assert.match(lib, /TOUCH_LASTS_MS = 10 \* 60_000/);
  assert.match(read('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/NfcTouch.kt'), /LASTS_MS = 10 \* 60_000L/);
});

test('the limit is in UTF-8 bytes, as Android counts them; a start that fails is said, not waited on', () => {
  assert.equal(utf8Length('aΑ€😀'), 1 + 2 + 3 + 4);
  const greek = touchText('c', `https://e/${'a'.repeat(3980)}`, 'Α'.repeat(64));
  assert.ok(greek.length <= MAX_TOUCH);
  assert.ok(utf8Length(greek) > MAX_TOUCH);
  assert.equal(readTouched(greek), null);
  const lib = read('lib/nfc-touch.ts');
  assert.match(lib, /device\?\.nfcTouchStart\?\.\(text\) !== true\) setState\('failed'\)/);
  assert.match(read('components/touch-phones.tsx'), /state === 'failed' && !half/);
});

test('a contact by touch is marked so, its note says touching, and one way only is said', () => {
  const chat = read('app/chat.tsx');
  assert.match(chat, /onDone=\{\(touched, both\) => addNear\(touched\.what, touched\.name, 'touch', !both\)\}/);
  assert.match(chat, /e2e\.markVerified\(identity, Date\.now\(\), by\)/);
  assert.match(chat, /seen === 'touch'\s+\? t\('Contact added and verified by touching the phones\./);
  assert.match(chat, /t\('Verified by touch'\)/);
  assert.match(read('lib/e2e.ts'), /verifiedBy\(identity: string\): 'touch' \| 'call' \| ''/);
  assert.match(read('lock/e2e-data.ts'), /v\.verifiedBy === 'touch' \|\| v\.verifiedBy === 'call'\) \? \{ verifiedBy: v\.verifiedBy \}/);
});

test('You are connected says by touch, not «surely them», and one way only on the page itself (FABLE! φ1)', () => {
  const doors = read('components/new-chat-doors.tsx');
  assert.match(doors, /by === 'touch' \? t\('Verified by touch'\) : by === 'call' \? t\('Verified on a call'\) : t\('Verified'\)/);
  assert.match(doors, /verified && by === 'touch'\s+\? t\('Its link came from the phone you touched\./);
  assert.match(doors, /\{oneWay \? \(/);
  assert.match(doors, /t\('Touch again'\)/);
  const chat = read('app/chat.tsx');
  assert.match(chat, /by=\{e2e\?\.verifiedBy\(joined\) \|\| undefined\}\s+oneWay=\{joinedOneWay\}/);
  assert.match(read('lib/nfc-touch.ts'), /now === 'failed' \? now : 'ended'/);
});
