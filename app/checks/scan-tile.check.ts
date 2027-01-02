// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Scan on its own (#238, #242, #243): the Quick Settings tile «Scan QR» and erevos://scan open
// Erevos's scanner (app/scan.tsx); what it read goes only into Chat with myself or to an Erevos
// contact, and of Erevos's own links only the screens that ask first are opened (lib/scan-result.ts).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { linkHref } from '../lib/open-link';
import { joinable, SCAN_OPENS, scanWhat } from '../lib/scan-result';

import { ROOT } from './words';

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

test('words are words, a web address is offered to open, a card fills a contact', () => {
  assert.deepEqual(scanWhat('hello there'), { kind: 'text' });
  assert.deepEqual(scanWhat(''), { kind: 'text' });
  assert.deepEqual(scanWhat('https://example.org/a?b=1'), { kind: 'web', url: 'https://example.org/a?b=1' });
  assert.deepEqual(scanWhat('see https://example.org'), { kind: 'text' }, 'only a code that is an address alone');
  const card = scanWhat('BEGIN:VCARD\nVERSION:3.0\nFN:Anna\nTEL:+302100000000\nEND:VCARD');
  assert.equal(card.kind, 'card');
  assert.ok(card.kind === 'card' && card.href.startsWith('/contact-edit?fill='));
});

test('of Erevos’s own links, only the screens that ask first open', () => {
  const contact = scanWhat('erevos://contact?n=Anna&k=abc');
  assert.equal(contact.kind, 'erevos');
  for (const acting of ['erevos://panic?now=1', 'erevos://settings', 'erevos://forget-me', 'erevos://dead-switch', 'erevos://sos', 'erevos://chat?contact=x', 'erevos://scan']) {
    assert.notEqual(scanWhat(acting).kind, 'erevos', acting);
    assert.ok(!SCAN_OPENS.has(linkHref(acting).split('?')[0]), acting);
  }
  assert.deepEqual([...SCAN_OPENS].sort(), ['/channel', '/contact', '/relay-invite', '/text-invite']);
});

test('what was read goes only into Chat with myself or to an Erevos contact', () => {
  const screen = read('app/scan.tsx');
  assert.match(screen, /forwardTo\(`contact:\$\{contact\.identity\}`/);
  assert.match(screen, /writeNote\(/);
  for (const out of [/Share\./, /Clipboard/, /setStringAsync/, /fetch\(/, /sms:/, /matrix|xmpp|nostr/i, /group:/]) assert.doesNotMatch(screen, out);
  assert.match(screen, /e2e\.contacts\(\)/, 'Erevos contacts only');
  assert.match(screen, /!c\.request/);
});

test('the tile opens erevos://scan, bound only by Quick Settings, in every edition', () => {
  const tile = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/ScanTileService.kt');
  assert.match(tile, /Uri\.parse\("erevos:\/\/scan"\)/);
  assert.match(tile, /setPackage\(packageName\)/);
  assert.match(tile, /unlockAndRun/);
  const manifest = read('modules/erevos-collection/android/src/main/AndroidManifest.xml');
  assert.match(manifest, /android:name="expo\.modules\.erevoscollection\.ScanTileService"[\s\S]*?android:permission="android\.permission\.BIND_QUICK_SETTINGS_TILE"/);
  assert.doesNotMatch(read('plugins/with-edition-modules.js'), /ScanTileService/, 'Erevos Lite keeps it');
  assert.equal(linkHref('erevos://scan'), '/scan');
});

test('a Wi-Fi code gives its name, password and kind, its escapes kept as the character (#239)', () => {
  assert.deepEqual(scanWhat('WIFI:T:WPA;S:Home net;P:pa\\;ss\\:w\\\\d;;'), { kind: 'wifi', wifi: { ssid: 'Home net', password: 'pa;ss:w\\d', kind: 'WPA', hidden: false } });
  assert.deepEqual(scanWhat('WIFI:S:Cafe;T:SAE;P:12345678;H:true;;'), { kind: 'wifi', wifi: { ssid: 'Cafe', password: '12345678', kind: 'SAE', hidden: true } });
  assert.deepEqual(scanWhat('WIFI:S:Open;T:nopass;P:;;'), { kind: 'wifi', wifi: { ssid: 'Open', password: '', kind: 'nopass', hidden: false } });
  assert.deepEqual(scanWhat('wifi:T:WEP;S:Old;P:abcde;;'), { kind: 'wifi', wifi: { ssid: 'Old', password: 'abcde', kind: 'WEP', hidden: false } });
  assert.deepEqual(scanWhat('WIFI:T:WPA;P:nameless;;'), { kind: 'text' }, 'no name, no Wi-Fi');
  // Handed only to Android's own screen, which asks; nothing kept, no permission.
  const kotlin = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/ErevosScanModule.kt');
  assert.match(kotlin, /Intent\(Settings\.ACTION_WIFI_ADD_NETWORKS\)/);
  assert.match(kotlin, /Build\.VERSION\.SDK_INT < Build\.VERSION_CODES\.R\) return@AsyncFunction "old"/);
  assert.doesNotMatch(read('modules/erevos-collection/android/src/main/AndroidManifest.xml'), /WIFI_STATE/);
  const page = read('app/scan.tsx');
  assert.match(page, /\{canJoinWifi\(\) && joinable\(what\.wifi\) \? <Button title=\{t\('Join this Wi-Fi'\)\} onPress=\{\(\) => void join\(\)\} \/> : null\}/);
  assert.match(kotlin, /catch \(_: ActivityNotFoundException\) \{\n\s+return@AsyncFunction "missing"/);
  // In double quotes, as the format allows; EAP and a WPA with no password are shown, not joined.
  assert.deepEqual(scanWhat('WIFI:S:"Home";T:WPA;P:"secret12";;'), { kind: 'wifi', wifi: { ssid: 'Home', password: 'secret12', kind: 'WPA', hidden: false } });
  const eap = scanWhat('WIFI:S:Work;T:WPA2-EAP;P:x;;');
  assert.ok(eap.kind === 'wifi' && eap.wifi.kind === 'EAP' && !joinable(eap.wifi));
  const empty = scanWhat('WIFI:S:Home;T:WPA;P:;;');
  assert.ok(empty.kind === 'wifi' && !joinable(empty.wifi));
  const open = scanWhat('WIFI:S:Open;T:nopass;;');
  assert.ok(open.kind === 'wifi' && joinable(open.wifi));
});

test('a geo: code shows on Erevos’s own map (#240)', () => {
  assert.deepEqual(scanWhat('geo:37.9715,23.7257'), { kind: 'place', lat: 37.9715, lon: 23.7257, label: '' });
  assert.deepEqual(scanWhat('geo:37.9715,23.7257,70;u=35'), { kind: 'place', lat: 37.9715, lon: 23.7257, label: '' });
  assert.deepEqual(scanWhat('geo:0,0?q=40.6401,22.9444(White%20Tower)'), { kind: 'place', lat: 40.6401, lon: 22.9444, label: 'White Tower' });
  assert.deepEqual(scanWhat('geo:0,0?q=Syntagma'), { kind: 'text' }, 'a name alone is no place on the map');
  assert.deepEqual(scanWhat('geo:95,10'), { kind: 'text' });
  assert.match(read('app/scan.tsx'), /<OfflineMap points=\{\[\{ lat: what\.lat, lon: what\.lon/);
});

test('a calendar event code becomes reminders, as a calendar file does (#241)', () => {
  const code = 'BEGIN:VEVENT\nSUMMARY:Concert\nLOCATION:Odeon\nDTSTART:20991231T200000Z\nEND:VEVENT';
  const what = scanWhat(code);
  assert.equal(what.kind, 'events');
  if (what.kind === 'events') {
    assert.equal(what.events.length, 1);
    assert.equal(what.events[0].title, 'Concert');
    assert.equal(what.events[0].place, 'Odeon');
    assert.equal(what.events[0].start, Date.UTC(2099, 11, 31, 20));
  }
  assert.deepEqual(scanWhat('BEGIN:VEVENT\nSUMMARY:No time\nEND:VEVENT'), { kind: 'text' });
  const page = read('app/scan.tsx');
  assert.match(page, /\{what\?\.kind === 'events' && myself \? <Button title=\{t\('Add to reminders'\)\}/);
  assert.match(page, /<IcsSheet events=\{events\} at=\{myself\} onClose=\{\(\) => setEvents\(null\)\} say=\{setNote\} \/>/);
});

test('the guide says what a Wi-Fi, a place and an event code do, in every language', () => {
  const said: [string, string][] = [
    ['en', '**Join this Wi-Fi**'],
    ['el', '**Σύνδεση σε αυτό το Wi-Fi**'],
    ['de', '**Mit diesem WLAN verbinden**'],
    ['es', '**Conectarse a esta red Wi-Fi**'],
    ['fr', '**Rejoindre ce Wi-Fi**'],
    ['it', '**Connettiti a questa rete Wi-Fi**'],
    ['pt', '**Conectar a esta rede Wi-Fi**'],
    ['sh', '**Povežite se na ovu Wi-Fi mrežu**'],
  ];
  for (const [lang, words] of said) {
    const guide = read(`guide/${lang}.ts`);
    assert.ok(guide.includes(words), lang);
    assert.ok(guide.includes('(geo:)'), lang);
  }
});
