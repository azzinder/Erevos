// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { giveToAndroid } from '../lib/install-way';

// An update by a session of Erevos's own, so that Android's installer screen does not turn calls over
// the lock screen off each time (#290). The Kotlin half runs only on a phone: its rules are read.

const read = (...path: string[]) => readFileSync(join(import.meta.dirname, '..', ...path), 'utf8');
const NATIVE = ['modules', 'erevos-device', 'android', 'src', 'main'];
const installs = read(...NATIVE, 'java', 'expo', 'modules', 'erevosdevice', 'Installs.kt');

test('a session that Android asks about opens no installer screen', async () => {
  let screens = 0;
  assert.equal(await giveToAndroid({ session: async () => true, screen: async () => void screens++ }), 'session');
  assert.equal(screens, 0);
});

test('a session that cannot begin, or fails, leaves the installer screen, as before', async () => {
  for (const session of [async () => false, async () => Promise.reject(new Error('no room'))]) {
    let screens = 0;
    assert.equal(await giveToAndroid({ session, screen: async () => void screens++ }), 'screen');
    assert.equal(screens, 1);
  }
});

test('a second tap while the first is on its way begins no second install, and one after it does', async () => {
  let begun = 0;
  let answer: (asked: boolean) => void = () => undefined;
  const ways = {
    session: () => {
      begun++;
      return new Promise<boolean>((resolve) => (answer = resolve));
    },
    screen: async () => assert.fail('no screen'),
  };
  const both = [giveToAndroid(ways), giveToAndroid(ways)];
  answer(true);
  assert.deepEqual(await Promise.all(both), ['session', 'session']);
  assert.equal(begun, 1);
  const again = giveToAndroid(ways);
  answer(true);
  await again;
  assert.equal(begun, 2);
});

test('when neither way opens, it says so, and the next tap tries anew', async () => {
  const no = { session: async () => false, screen: async () => Promise.reject(new Error('no installer')) };
  await assert.rejects(giveToAndroid(no), /no installer/);
  assert.equal(await giveToAndroid({ ...no, session: async () => true }), 'session');
});

test('updates, and Erevos from a phone nearby, go that way; the session does not touch the switch', () => {
  assert.match(read('lib', 'install-update.ts'), /installPackage\(target\)/);
  assert.match(read('lib', 'give-app.ts'), /installPackage\(apk\)/);
  for (const file of ['install-update.ts', 'give-app.ts']) assert.doesNotMatch(read('lib', file), /package-archive/);
  // Neither granted nor denied: it stays as the owner left it.
  assert.doesNotMatch(installs, /setPermissionState|setGrantedRuntimePermissions/);
});

test('no other app reaches the receiver, which opens what it is given', () => {
  const manifest = read(...NATIVE, 'AndroidManifest.xml');
  assert.match(manifest, /<receiver android:name="expo\.modules\.erevosdevice\.InstallReceiver" android:exported="false">/);
  assert.match(installs, /setComponent\(ComponentName\(app, InstallReceiver::class\.java\)\)/);
  assert.match(installs, /getIntExtra\(PackageInstaller\.EXTRA_SESSION_ID, -1\) != now\.session\) return/);
});

test('a silent Android, and an install stopped on the way, leave no copy behind', () => {
  assert.match(installs, /postDelayed\(\{\s*if \(waiting === now && !now\.told\) \{[^]*?abandonSession\(now\.session\)[^]*?now\.asked\(false\)/);
  assert.match(installs, /catch \(e: Exception\) \{[^]*?if \(id >= 0\) runCatching \{ installer\.abandonSession\(id\) \}[^]*?say\(false\)/);
  const begin = installs.slice(installs.indexOf('fun begin('));
  assert.ok(begin.indexOf('mySessions.forEach') < begin.indexOf('createSession('));
});

test('the notice of the new version comes once, only for an update begun here, and never with the calculator in place of the icon', () => {
  const updated = installs.slice(installs.indexOf('fun updated('));
  assert.match(updated, /if \(began == 0L\) return\s*kept\.edit\(\)\.clear\(\)\.commit\(\)/);
  assert.ok(updated.indexOf('.ErevosFront') < updated.indexOf('notifications.notify('));
});
