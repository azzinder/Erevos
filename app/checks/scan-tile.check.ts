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
import { SCAN_OPENS, scanWhat } from '../lib/scan-result';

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
  assert.deepEqual([...SCAN_OPENS].sort(), ['/contact', '/relay-invite', '/text-invite']);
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
