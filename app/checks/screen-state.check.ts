// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// One look for reading, not read and nothing there (#144, lib/screen-state.ts): an error first,
// never its own words on a sensitive screen, and the screens that were blank while reading use it.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { screenErrorLine, screenStateOf } from '../lib/screen-state';

test('the state: an error first, then reading, then nothing there', () => {
  assert.equal(screenStateOf({ loading: true, error: new Error('x') }), 'error');
  assert.equal(screenStateOf({ loading: true }), 'loading');
  assert.equal(screenStateOf({ loading: false, empty: true }), 'empty');
  assert.equal(screenStateOf({ loading: false }), 'ready');
  assert.equal(screenStateOf({ loading: false, error: null }), 'ready');
});

test('a sensitive screen never shows the error’s words; others show its first line, kept short', () => {
  const secret = new Error('cannot open /data/space-3/keys.bin with password hint "dog"\nstack…');
  assert.equal(screenErrorLine(secret, true), '');
  assert.equal(screenErrorLine(secret, false), 'cannot open /data/space-3/keys.bin with password hint "dog"');
  assert.equal(screenErrorLine(new Error('a'.repeat(500)), false).length, 200);
});

test('security and linked devices show the state, not a blank screen', () => {
  const security = readFileSync(new URL('../app/security.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(security, /if \(!config\) return <View style=\{\{ flex: 1, backgroundColor: colors\.ground \}\} \/>;/);
  assert.match(security, /<ScreenState state=\{readError \? 'error' : 'loading'\}[^\n]* sensitive onRetry=\{firstRead\} \/>/);
  const devices = readFileSync(new URL('../app/devices.tsx', import.meta.url), 'utf8');
  assert.match(devices, /\{links \? null : <ScreenState state=\{linksError \? 'error' : 'loading'\}[^\n]* sensitive onRetry=/);
});
