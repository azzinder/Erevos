// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The line on home that says whether this phone is ready to receive with Erevos closed
// (lib/receive-ready.ts, components/receive-ready.tsx): ready, what is missing, or off by choice.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { setLang } from '../lib/i18n';
import type { Check } from '../lib/permission-checks';
import { missingLine, receiveReady } from '../lib/receive-ready';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

const ok = (id: Check['id'], needed = true): Check => ({ id, state: 'ok', needed });

test('ready only when receiving in the background is on and nothing calls and messages need is missing', () => {
  const checks: Check[] = [ok('notices'), ok('calls'), ok('battery'), ok('maker'), { id: 'camera', state: 'missing', needed: false }, { id: 'saver', state: 'note', needed: false }];
  assert.deepEqual(receiveReady(true, checks), { kind: 'ready' });
  // Nothing to check (a phone that has none of them) is ready too.
  assert.deepEqual(receiveReady(true, []), { kind: 'ready' });
});

test('what is missing: needed and not allowed, or only the owner can look; in the order checked', () => {
  const checks: Check[] = [
    ok('notices'),
    { id: 'battery', state: 'missing', needed: true },
    { id: 'contacts', state: 'missing', needed: false },
    { id: 'maker', state: 'yours', needed: true },
    { id: 'data', state: 'missing', needed: true },
    // Asked when first used, or how the phone is set now, is nothing missing.
    { id: 'microphone', state: 'ask', needed: true },
    { id: 'ringer', state: 'note', needed: false },
  ];
  assert.deepEqual(receiveReady(true, checks), { kind: 'needs', missing: ['battery', 'maker', 'data'] });
});

test('off by choice says so, whatever is missing: none of it matters then', () => {
  assert.deepEqual(receiveReady(false, [{ id: 'battery', state: 'missing', needed: true }]), { kind: 'off' });
  assert.deepEqual(receiveReady(false, []), { kind: 'off' });
});

test('what is missing, by name: one, two, then the first and how many more', async () => {
  await setLang('en');
  assert.equal(missingLine(['Running on battery']), 'What is missing: Running on battery.');
  assert.equal(missingLine(['Running on battery', 'Mobile data in the background']), 'What is missing: Running on battery and Mobile data in the background.');
  assert.equal(missingLine(['Running on battery', 'Mobile data in the background', 'Microphone']), 'What is missing: Running on battery and 2 more.');
  await setLang('el');
  assert.equal(missingLine(['Α', 'Β']), 'Τι λείπει: Α και Β.');
  assert.equal(missingLine(['Α', 'Β', 'Γ', 'Δ']), 'Τι λείπει: Α και 3 ακόμα.');
  await setLang('en');
});

test('the line: read on each showing and back from Android, Fix opens Permissions, off opens its setting; Android only', () => {
  const line = read('../components/receive-ready.tsx');
  assert.match(line, /export const RECEIVE_LINE = HAS_CHECKS && canRingInBackground;/);
  assert.match(line, /useFocusEffect\(/);
  assert.match(line, /Promise\.all\(\[loadRingInBackground\(\), readChecks\(\)\]\)/);
  assert.match(line, /AppState\.addEventListener\('change', \(state\) => \{\s*if \(state === 'active'\) read\(\);/);
  assert.match(line, /<Button title=\{t\('Fix'\)\} compact onPress=\{\(\) => router\.push\('\/permissions'\)\}/);
  assert.match(line, /router\.push\(off \? '\/security\?part=background' : '\/permissions'\)/);
  // Every check's name is the permissions screen's own.
  assert.match(line, /missingLine\(ready\.missing\.map\(checkTitle\)\)/);
});

test('home shows it above the chats, with a module that receives in the background on, never in a search, the archive or one network, nor in Clear view (its card says it)', () => {
  const home = read('../app/index.tsx');
  assert.match(home, /const receivesAway = erevosOn \|\| modules\.has\('nostr'\) \|\| modules\.has\('matrix'\) \|\| modules\.has\('xmpp'\);/);
  assert.match(home, /\{receivesAway && !clear && listed\.length > 0 && !query\.trim\(\) && !archiveOn && \(show === 'all' \|\| show === 'erevos'\) \? <ReceiveReadyLine served=\{!erevosOn \|\| relay === 'ready'\} \/> : null\}/);
  // Clear view says the same in its own card, from the same reading.
  assert.match(home, /const receive = useReceiveReady\(clear && receivesAway\);/);
  // Above the new Erevos and Chat with myself.
  assert.ok(home.indexOf('<ReceiveReadyLine served') > 0 && home.indexOf('<ReceiveReadyLine served') < home.indexOf('<ReleaseRow release={release} />'));
  // Ready is not said while Erevos has no server yet: what is missing, and off, still are.
  const line = read('../components/receive-ready.tsx');
  assert.match(line, /if \(ready\.kind === 'ready' && !served\) return null;/);
});
