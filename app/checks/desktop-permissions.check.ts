// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What the desktop app's pages may use (desktop/permissions.js), by where it is asked from: the
// same rule when asked and when checked, nothing to a page from elsewhere or from nowhere said.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { permissions } = require('../../desktop/permissions.js') as {
  permissions: (app: string, call: string, screen?: () => boolean) => (permission: string, details?: Record<string, unknown>) => boolean;
};

const allowed = permissions('app://erevos', 'app://element-call');
const app = { requestingUrl: 'app://erevos/#chat', securityOrigin: 'app://erevos/' };
const call = { requestingUrl: 'app://element-call/room', securityOrigin: 'app://element-call/', embeddingOrigin: 'app://erevos' };

test('Erevos’s own page: the microphone, the camera, notices and copying; nothing else', () => {
  assert.equal(allowed('media', { ...app, mediaTypes: ['audio'] }), true);
  assert.equal(allowed('media', { ...app, mediaTypes: ['audio', 'video'] }), true);
  assert.equal(allowed('notifications', app), true);
  assert.equal(allowed('clipboard-sanitized-write', app), true);
  for (const other of ['geolocation', 'midi', 'clipboard-read', 'display-capture', 'openExternal', 'fullscreen', 'unknown']) assert.equal(allowed(other, app), false, other);
  // Checked, as Chromium does with the origin alone.
  assert.equal(allowed('media', { requestingOrigin: 'app://erevos', mediaType: 'audio' }), true);
  assert.equal(allowed('media', { requestingOrigin: 'app://erevos', mediaType: 'unknown' }), true);
  assert.equal(allowed('notifications', { requestingOrigin: 'app://erevos' }), true);
});

test('Element Call’s frame: the microphone, the camera and copying, but no notices', () => {
  assert.equal(allowed('media', { ...call, mediaTypes: ['audio', 'video'] }), true);
  assert.equal(allowed('clipboard-sanitized-write', call), true);
  assert.equal(allowed('notifications', call), false);
  assert.equal(allowed('geolocation', call), false);
});

test('a screen (#284): to Erevos’s own page alone, and only while one its person chose waits', () => {
  let waiting = false;
  const with_ = permissions('app://erevos', 'app://element-call', () => waiting);
  assert.equal(with_('display-capture', app), false);
  waiting = true;
  assert.equal(with_('display-capture', app), true);
  assert.equal(with_('display-capture', call), false);
  assert.equal(with_('display-capture', {}), false);
  assert.equal(with_('display-capture', { requestingUrl: 'https://evil.example/', embeddingOrigin: 'app://erevos' }), false);
});

test('anything asked from another place, or from nowhere said, is refused, the microphone and notices too', () => {
  const elsewhere = [
    {},
    { requestingUrl: '' },
    { requestingUrl: 'https://evil.example/', securityOrigin: 'https://evil.example/' },
    { requestingOrigin: 'https://evil.example' },
    { requestingOrigin: 'null' },
    { requestingUrl: 'app://erevos.evil/x', securityOrigin: 'app://erevos.evil/' },
    { requestingUrl: 'blob:app://erevos/1234', securityOrigin: 'app://erevos/' },
    // A frame from elsewhere inside Erevos's page.
    { requestingUrl: 'https://evil.example/', securityOrigin: 'https://evil.example/', embeddingOrigin: 'app://erevos' },
  ];
  for (const details of elsewhere) {
    for (const permission of ['media', 'notifications', 'clipboard-sanitized-write']) assert.equal(allowed(permission, { ...details, mediaTypes: ['audio'] }), false, `${permission} ${JSON.stringify(details)}`);
  }
});

test('the window asks and checks through that one rule, and the package carries it', () => {
  const main = readFileSync(new URL('../../desktop/main.js', import.meta.url), 'utf8');
  assert.match(main, /setPermissionRequestHandler\(\(_contents, permission, callback, details\) => callback\(allowed\(permission, details\)\)\)/);
  assert.match(main, /setPermissionCheckHandler\(\(_contents, permission, requestingOrigin, details\) => allowed\(permission, \{ \.\.\.details, requestingOrigin \}\)\)/);
  assert.match(main, /const allowed = permissions\(ORIGIN, CALL_ORIGIN, \(\) => screens\.waiting\);/);
  const files = (JSON.parse(readFileSync(new URL('../../desktop/package.json', import.meta.url), 'utf8')) as { build: { files: string[] } }).build.files;
  assert.ok(files.includes('permissions.js'));
  assert.ok(files.includes('screen.js'));
});

test('the spell checker fetches no dictionary from Google: it has no language before anything else', () => {
  const main = readFileSync(new URL('../../desktop/main.js', import.meta.url), 'utf8');
  const start = main.slice(main.indexOf('app.whenReady().then('));
  const none = start.indexOf('session.defaultSession.setSpellCheckerLanguages([])');
  assert.ok(none > 0);
  assert.ok(none < start.indexOf('vpnAtStart()'));
  assert.ok(none < start.indexOf('session.defaultSession.setPermissionRequestHandler'));
  // No other session, and nothing that gives it a language back.
  assert.equal(main.match(/setSpellChecker/g)?.length, 1);
  assert.doesNotMatch(main, /session\.from(Partition|Path)|partition:/);
});
