// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { EL } from '../i18n/el/index';
import { giveToAndroid, readKept } from '../lib/install-way';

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

test('#293: with Erevos out of sight, the installer screen waits until it is back, as Android would open nothing', async () => {
  const done: string[] = [];
  let back: () => void = () => undefined;
  const given = giveToAndroid({
    session: async () => false,
    inSight: () => new Promise((resolve) => (back = resolve)),
    screen: async () => void done.push('screen'),
  });
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.deepEqual(done, []);
  back();
  assert.equal(await given, 'screen');
  assert.deepEqual(done, ['screen']);
  assert.match(read('lib', 'android-installer.ts'), /if \(AppState\.currentState !== 'background'\) return Promise\.resolve\(\);[^]*?if \(state !== 'active'\) return;[^]*?\n    inSight,/);
});

test('#293: the package of a move is installed again only when it is the one kept for that edition, whole', () => {
  const kept = { to: 'erevos', version: '3.0.5', size: 10, sha256: 'a'.repeat(64) } as const;
  assert.deepEqual(readKept(JSON.stringify(kept), 'erevos'), kept);
  assert.equal(readKept(JSON.stringify(kept), 'lite'), null);
  // Cut short as it was written, or not as Erevos writes it.
  assert.equal(readKept(JSON.stringify(kept).slice(0, 40), 'erevos'), null);
  for (const text of ['', 'null', '[]', '"x"']) assert.equal(readKept(text, 'erevos'), null, text);
  for (const wrong of [{ version: '../3.0.5' }, { version: '' }, { size: 0 }, { size: 1.5 }, { size: '10' }, { sha256: 'a' }, { sha256: undefined }]) assert.equal(readKept(JSON.stringify({ ...kept, ...wrong }), 'erevos'), null, JSON.stringify(wrong));
  const update = read('lib', 'install-update.ts');
  const again = update.slice(update.indexOf('export async function installKept'));
  assert.match(again, /if \(\(await fileSha256\(target\)\) !== kept\.sha256\) \{\s*target\.delete\(\);\s*throw [^]*?\}\s*return installPackage\(target\);/);
  // Kept before anything is handed over, so it is there however Erevos stops after.
  const updates = read('app', 'updates.tsx');
  assert.ok(updates.indexOf('keepForMove(release, edition)') > updates.indexOf('install(release, true)') && updates.indexOf('keepForMove(release, edition)') < updates.indexOf('await prepareMove('));
  const screen = read('components', 'moved-out.tsx');
  assert.match(screen, /!taken && !editionInstalled\(to\) && keptForMove\(to\) !== null/);
  assert.match(screen, /if \(state === 'active'\) setInstallable\(look\.current\(\)\)/);
  assert.match(screen, /\{installable \? <Button title=\{t\('Install'\)\} disabled=\{installing\} onPress=\{install\} \/> : null\}/);
});

test('#293: Android\'s question that comes with Erevos out of sight waits, and shows as it is back', () => {
  const part = (from: string, to: string) => installs.slice(installs.indexOf(from), installs.indexOf(to, installs.indexOf(from)));
  assert.match(part('fun answered(', 'forget(context)'), /STATUS_PENDING_USER_ACTION\) \{[^}]*?if \(away && question != null\) now\.question = question else show\(context, now, question\)\s*return/);
  const back = part('override fun onActivityResumed', 'override fun onActivityStopped');
  assert.match(back, /away = false\s*val now = waiting \?: return/);
  assert.match(back, /if \(question != null\) \{\s*now\.question = null\s*show\(/);
  assert.match(back, /else if \(now\.late\) \{\s*now\.late = false\s*watch\(/);
  assert.match(part('override fun onActivityStopped', 'override fun onActivityCreated'), /inSight\.remove\(activity\)\s*away = inSight\.isEmpty\(\)/);
  // Its minute to ask runs out only while Erevos is in sight, and never with the question here.
  assert.match(part('private fun watch(', 'private fun show('), /now\.question != null\) return@postDelayed\s*if \(away\) \{\s*now\.late = true\s*return@postDelayed/);
  assert.match(read(...NATIVE, 'java', 'expo', 'modules', 'erevosdevice', 'ErevosDeviceModule.kt'), /OnCreate \{[^}]*Installs\.register\(/);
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
  assert.match(installs, /Android did not ask about an install"\)\s*forget\(context\)\s*runCatching \{ context\.packageManager\.packageInstaller\.abandonSession\(now\.session\) \}\s*now\.told = true\s*now\.asked\(false\)\s*\}, ASK_WITHIN\)/);
  assert.match(installs, /catch \(e: Exception\) \{[^]*?if \(id >= 0\) runCatching \{ installer\.abandonSession\(id\) \}[^]*?say\(false\)/);
  const begin = installs.slice(installs.indexOf('fun begin('));
  assert.ok(begin.indexOf('mySessions.forEach') < begin.indexOf('createSession('));
});

test('the notice of the new version comes once, only for an update begun here, and never with the calculator in place of the icon', () => {
  const updated = installs.slice(installs.indexOf('fun updated('));
  assert.match(updated, /if \(began == 0L\) return\s*kept\.edit\(\)\.clear\(\)\.commit\(\)/);
  // The very line that stops it, before anything of the notice is made.
  const guard = /getComponentEnabledSetting\(front\) \}\.getOrNull\(\) == PackageManager\.COMPONENT_ENABLED_STATE_ENABLED\) return\n/.exec(updated);
  assert.match(updated, /val front = ComponentName\(context\.packageName, "\$\{context\.packageName\}\.ErevosFront"\)/);
  assert.ok(guard && guard.index < updated.indexOf('createNotificationChannel(') && guard.index < updated.indexOf('notifications.notify('));
});

test('#293: wherever a notice of the new version is promised, it says when none comes', () => {
  const none = { en: 'calculator', el: 'αριθμομηχανή', de: 'Taschenrechner', es: 'calculadora', fr: 'calculatrice', it: 'calcolatrice', pt: 'calculadora', sh: 'kalkulatorom' };
  for (const [lang, word] of Object.entries(none)) {
    const guide = read('guide', `${lang}.ts`);
    // The step of an update on Android 14 and later: the last of the guide's two mentions of it.
    const at = guide.search(/^3\. .*\n(?:   .*\n)*?.*Android[aoς]? 14/m);
    assert.ok(at > 0, lang);
    assert.ok(guide.slice(at, at + 1600).includes(word), lang);
  }
  const note = Object.keys(EL).find((words) => words.startsWith('Android asks whether to install it: say yes.'));
  assert.match(note ?? '', /no notice comes/);
  assert.match(EL[note!], /αριθμομηχανή/);
});
