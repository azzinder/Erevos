// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The panic button (lib/panic.ts, app/panic.tsx, Panic.kt, PanicActivity.kt): where it shows, how
// Android lets panic apps reach it, that only the app trusted, signed as it was, may wipe, and that
// the web app's wipe leaves nothing in the browser's database.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { groupsHere, itemsHere, type SettingsPlace } from '../lib/settings';

const ROOT = join(import.meta.dirname, '..');
const ANDROID = join(ROOT, 'modules', 'erevos-device', 'android', 'src', 'main');
const KOTLIN = join(ANDROID, 'java', 'expo', 'modules', 'erevosdevice');
const read = (...parts: string[]) => readFileSync(join(...parts), 'utf8');

const PHONE: SettingsPlace = { web: false, webApp: false, push: false, background: true, checks: true, launcher: true, widget: true, sims: true };
const WEB_APP: SettingsPlace = { web: true, webApp: true, push: true, background: false, checks: true, launcher: false, widget: false, sims: false };
const DESKTOP: SettingsPlace = { web: true, webApp: false, push: false, background: true, checks: false, launcher: false, widget: false, sims: false };

const shows = (place: SettingsPlace) => groupsHere(place).some((group) => itemsHere(group, place).some((item) => item.id === 'panic'));

test('the panic button shows everywhere: the phone, the web app, a computer and Sailfish OS', () => {
  assert.ok(shows(PHONE));
  assert.ok(shows(WEB_APP));
  assert.ok(shows(DESKTOP));
  assert.ok(shows({ ...DESKTOP, background: false }));
});

test('on a computer and on Sailfish OS the shell wipes: only by the page with its token, its own folder whole, backups only by their names', () => {
  const desktop = read(ROOT, '..', 'desktop', 'main.js');
  const handle = desktop.slice(desktop.indexOf('function handle('));
  // Behind the token, as every shell path.
  assert.ok(handle.indexOf("request.headers.get('x-erevos-token') !== TOKEN") < handle.indexOf("'/__wipe'"));
  const wipe = desktop.slice(desktop.indexOf('async function wipe('), desktop.indexOf('function handle('));
  assert.match(wipe, /request\.method !== 'POST'/);
  assert.match(wipe, /chosenFolders\(\)\.includes\(where\)/, 'backups only in a folder chosen for them');
  assert.match(wipe, /if \(!isBackupFile\(name\)\) continue;/, "only the files Erevos named, a backup's and its parts'");
  assert.match(wipe, /'secrets\.json', 'files'/);
  assert.match(wipe, /clearStorageData\(\)/);
  // The portable AppImage starts again from its file, not from the folder it ran from (gone as it quits).
  // The one started deletes once more what this one still held open (12-21 review).
  assert.match(wipe, /app\.relaunch\(process\.env\.APPIMAGE \? \{ execPath: process\.env\.APPIMAGE, args: \[WIPED\] \} : \{ args \}\)/);

  const sailfish = read(ROOT, '..', 'sailfish', 'src', 'shellserver.cpp');
  assert.match(sailfish, /path == "\/__wipe"\) wipe\(socket, request, query\)/);
  const swipe = sailfish.slice(sailfish.indexOf('void ShellServer::wipe('), sailfish.indexOf('void ShellServer::lan('));
  assert.match(swipe, /request\.method != "POST"/);
  assert.match(swipe, /m_watch->takeBack\(\)/, 'the helper stops waiting at the relay');
  assert.match(swipe, /BackupName\.match\(entry\)\.hasMatch\(\)/);
  assert.match(swipe, /data == home \|\| !data\.startsWith\(home/, 'never the home folder, nor outside it');
  assert.match(swipe, /m_data\.removeRecursively\(\)/);

  const lib = read(ROOT, 'lib', 'panic.ts');
  assert.match(lib, /shellFetch\(`\/__wipe\?/);
});

test('panic apps reach one activity, exported for PanicKit and showing nothing', () => {
  const manifest = read(ANDROID, 'AndroidManifest.xml');
  const start = manifest.indexOf('android:name="expo.modules.erevosdevice.PanicActivity"');
  assert.ok(start > 0);
  const activity = manifest.slice(manifest.lastIndexOf('<activity', start), manifest.indexOf('</activity>', start));
  assert.match(activity, /android:exported="true"/);
  assert.match(activity, /android:noHistory="true"/);
  assert.match(activity, /android:excludeFromRecents="true"/);
  assert.match(activity, /Theme\.Translucent/);
  for (const action of ['TRIGGER', 'CONNECT', 'DISCONNECT']) assert.ok(activity.includes(`<action android:name="info.guardianproject.panic.action.${action}" />`), action);
  // No other component answers PanicKit, so nothing else can be made to wipe. The <queries> only
  // let Erevos see the apps it tells as it wipes (Panic.kt, tellAll): an intent, no component.
  const queries = /<queries>([\s\S]*?)<\/queries>/.exec(manifest);
  assert.ok(queries && !/<(activity|receiver|service|provider|package)\b/.test(queries[1]));
  assert.equal(manifest.replace(/<queries>[\s\S]*?<\/queries>/, '').split('info.guardianproject.panic.action.TRIGGER').length, 2);
});

test('only the app trusted, named by Android and signed as when trusted, may wipe', () => {
  const activity = read(KOTLIN, 'PanicActivity.kt');
  const code = activity.slice(activity.indexOf('class PanicActivity'));
  // Who asks comes from Android (startActivityForResult), never from the request's extras.
  assert.match(code, /callingActivity\?\.packageName/);
  assert.doesNotMatch(code, /getStringExtra|getParcelableExtra|\.extras/);
  assert.match(code, /Panic\.ACTION_TRIGGER -> if \(caller != null && Panic\.trusted\(this, caller\)\) \{/);
  assert.equal(code.split('Panic.wipe(').length, 2, 'one wipe, under the trusted check');
  // Asking to be the one trusts nothing: the owner says yes in Erevos, after its password.
  const connect = code.slice(code.indexOf('Panic.ACTION_CONNECT'), code.indexOf('Panic.ACTION_DISCONNECT'));
  assert.doesNotMatch(connect, /allow|set\(/);
  assert.match(code, /Panic\.ACTION_DISCONNECT -> if \(caller != null && caller == Panic\.trigger\(this\)\)/);

  const panic = read(KOTLIN, 'Panic.kt');
  const trusted = panic.slice(panic.indexOf('fun trusted('), panic.indexOf('\n  }\n', panic.indexOf('fun trusted(')));
  for (const needed of ['getBoolean(ON, false)', 'TRIGGER', 'CERT', 'if (caller != trigger) return false', 'signedAsTrusted(context, caller, cert)']) assert.ok(trusted.includes(needed), needed);
  // Signed as trusted: the same certificates, or a key the app rotated to, which Android proves
  // with the old key (hasSigningCertificate searches the signing history); nothing else.
  const signed = panic.slice(panic.indexOf('private fun signedAsTrusted('), panic.indexOf('\n  }\n', panic.indexOf('private fun signedAsTrusted(')));
  assert.match(signed, /if \(now == cert\) return true/);
  assert.match(signed, /hasSigningCertificate\(pkg, unhex\(it\), PackageManager\.CERT_INPUT_SHA256\)/);
  assert.match(signed, /\.all \{/, 'every certificate trusted must still be there');
  // A refusal is kept for the panic screen, and shown nowhere else.
  assert.match(trusted, /if \(!on \|\| !signed\) prefs\.edit\(\)\.putLong\(REFUSED/);
  assert.match(trusted, /return on && signed/);
  const renew = panic.slice(panic.indexOf('fun renew('), panic.indexOf('\n  }\n', panic.indexOf('fun renew(')));
  assert.match(renew, /getString\(TRIGGER, null\) \?: return false/, 'renews only the app already trusted');
  assert.match(panic, /clearApplicationUserData\(\)/);
  const allow = panic.slice(panic.indexOf('fun allow('), panic.indexOf('\n  }\n', panic.indexOf('fun allow(')));
  assert.match(allow, /getString\(PENDING, null\) != pkg \|\| cert == null \|\| certOf\(context, pkg\) != cert\) return false/, 'yes only to the app that asked, signed as when it asked');
});

test('the web wipe deletes the whole database and forgets the key that sealed it', () => {
  const store = read(ROOT, 'lib', 'web-store.ts');
  const wipe = store.slice(store.indexOf('export async function webWipe'));
  assert.match(wipe, /indexedDB\.deleteDatabase\(DB\)/);
  assert.match(wipe, /sealKey = null/);
  assert.match(wipe, /opened = null/);
  const lib = read(ROOT, 'lib', 'panic.ts');
  assert.match(lib, /unsubscribe\(\)/);
  assert.match(lib, /location\?\.replace\?\.\('\/'\)/);
  // The data before the push services are asked anything, and those for a few seconds at most.
  const now = lib.slice(lib.indexOf('export async function wipeNow'));
  const web = now.slice(now.indexOf('const wiped = webWipe();'));
  assert.ok(now.indexOf('const wiped = webWipe();') > 0 && web.indexOf('stopWebPush()') > 0 && now.indexOf('stopWebPush()') > now.indexOf('const wiped = webWipe();'));
  assert.match(web, /Promise\.race\(\[stopWebPush\(\)\.catch\(\(\) => undefined\), new Promise<void>\(\(resolve\) => setTimeout\(resolve, PUSH_WAIT\)\)\]\)/);
  // What the workers counted for the notices goes too (pwa/sw.js).
  assert.match(lib, /postMessage\(\{ erevos: 'forget' \}\)/);
  const worker = read(ROOT, '..', 'pwa', 'sw.js');
  assert.match(worker, /const META = 'erevos-meta';/);
  assert.match(worker, /const NOTICE_STATE = '\/__erevos\/notice';/);
  assert.match(lib, /caches\?\.open\('erevos-meta'\)\.then\(\(meta\) => meta\.delete\('\/__erevos\/notice'\)\)/);
});

/** As much of the browser's IndexedDB as lib/web-store.ts uses, one database for every tab. */
function oneDatabase() {
  let stores: Map<string, Map<string, unknown>> | null = null;
  type Tab = { onversionchange?: (event: { newVersion: number | null }) => void };
  const tabs = new Set<Tab>();
  const later = (run: () => void) => void setTimeout(run, 0);
  const open = () => {
    const db: Tab & Record<string, unknown> = {
      createObjectStore: (name: string) => void stores!.set(name, new Map()),
      close: () => void tabs.delete(db),
      transaction: (name: string) => {
        const transaction: { oncomplete?: () => void; objectStore?: unknown } = {};
        const answer = (result: unknown) => {
          const request: { result: unknown; onsuccess?: () => void } = { result };
          later(() => (request.onsuccess?.(), later(() => transaction.oncomplete?.())));
          return request;
        };
        const kept = stores!.get(name)!;
        transaction.objectStore = () => ({ transaction, get: (key: string) => answer(kept.get(key)), put: (value: unknown, key: string) => answer(void kept.set(key, value)) });
        return transaction;
      },
    };
    const request: { result: typeof db; onupgradeneeded?: () => void; onsuccess?: () => void } = { result: db };
    later(() => {
      if (!stores) {
        stores = new Map();
        request.onupgradeneeded?.();
      }
      tabs.add(db);
      request.onsuccess?.();
    });
    return request;
  };
  const deleteDatabase = () => {
    const request: { onsuccess?: () => void } = {};
    later(() => {
      for (const tab of [...tabs]) tab.onversionchange?.({ newVersion: null });
      stores = null;
      request.onsuccess?.();
    });
    return request;
  };
  return { api: { open, deleteDatabase }, files: () => (stores ? [...stores.get('files')!.keys()] : null) };
}

test('the web wipe leaves no tab with its chats open, and none writes back what it held', async () => {
  const browser = oneDatabase();
  const went: string[] = [];
  const page = globalThis as { indexedDB?: unknown; location?: unknown };
  page.indexedDB = browser.api;
  page.location = { replace: (to: string) => void went.push(to) };
  // Two tabs: the module twice, each with its own memory.
  const here = (await import(`../lib/web-store.ts?tab=${1}`)) as typeof import('../lib/web-store');
  const other = (await import(`../lib/web-store.ts?tab=${2}`)) as typeof import('../lib/web-store');
  await here.webWriteFile('erevos-myself', 'notes');
  assert.equal(await other.webReadFile('erevos-myself'), 'notes');
  await here.webWipe();
  assert.deepEqual(went, ['/'], 'the other tab starts again');
  assert.equal(browser.files(), null);
  // What either still held in memory: a message that came just then, a note being written.
  void here.webWriteFile('erevos-conversation-1', 'late');
  void other.webWriteFile('erevos-myself', 'late');
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(browser.files(), null, 'no database is made again before the page starts again');
  delete page.indexedDB;
  delete page.location;
});

test('every word on the panic screen is translated', async () => {
  const { setLang, t } = await import('../lib/i18n');
  const screen = read(ROOT, 'app', 'panic.tsx') + read(ROOT, 'lib', 'panic.ts');
  const keys = [...screen.matchAll(/\bt\('((?:[^'\\]|\\.)+)'/g)].map((m) => m[1]);
  assert.ok(keys.length > 15);
  for (const lang of ['el', 'de', 'es', 'fr', 'it', 'pt', 'sh'] as const) {
    setLang(lang);
    for (const key of keys) assert.notEqual(t(key, { app: 'x', folder: 'y', when: 'z' }), key.replace('{app}', 'x').replace('{folder}', 'y').replace('{when}', 'z'), `${lang}: ${key}`);
  }
  setLang('en');
});
