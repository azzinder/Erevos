// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// One protection label in every chat's header, in words and colour (#136), and one set of words for
// where a message of ours is now. Whether a chat is post-quantum now, by its real state: «PQ» beside
// the label, and tapped, why or why not; a group says it under its name.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { pqTold, PROTECTION_TONE, protectionLabel, protectionTold, whereNow, whereSaysWay, type Protection } from '../lib/protection';

const LEVELS: Protection[] = ['verified', 'unverified', 'unchecked', 'e2e', 'server', 'none'];

test('each level has words, short and shorter, and a colour that never flatters it', () => {
  for (const l of LEVELS) {
    assert.ok(protectionLabel(l).length > 0);
    assert.ok(protectionLabel(l, true).length > 0);
  }
  assert.equal(protectionLabel('verified'), 'Encrypted · Verified');
  assert.equal(protectionLabel('unverified'), 'Encrypted · Not verified');
  assert.equal(PROTECTION_TONE.unverified, 'warning');
  assert.equal(PROTECTION_TONE.server, 'muted');
  // Keys taken as the server gave them are never shown green (an XMPP OMEMO chat, a Matrix room).
  assert.equal(PROTECTION_TONE.unchecked, 'warning');
  assert.match(protectionTold('unchecked', 'X').bad[0], /server could add one/);
  assert.equal(PROTECTION_TONE.none, 'danger');
});

test('what a tap says: the server and SMS say who can read, unverified says how to check', () => {
  assert.deepEqual(protectionTold('verified', 'Maria').bad, []);
  assert.match(protectionTold('unverified', 'Maria').bad[0], /Maria.*code.*safety number/s);
  assert.match(protectionTold('server', 'X').bad[0], /server.*can read/);
  assert.equal(protectionTold('none', 'X').good.length, 0);
  assert.match(protectionTold('none', 'X').bad[0], /phone company/);
});

test('where a message is, by its mark, said once', () => {
  assert.match(whereNow({ mark: -1, route: 'relay' }), /^Waits on this phone/);
  assert.equal(whereNow({ mark: 0, route: 'relay' }), 'On the server, encrypted.');
  assert.equal(whereNow({ mark: 0, nostr: true }), 'On the Nostr relays, encrypted.');
  assert.equal(whereNow({ mark: 0, route: 'nearby' }), 'Sent from this phone.');
  assert.equal(whereNow({ mark: 1, route: 'relay' }), 'Reached their phone.');
  assert.equal(whereNow({ mark: 2, nostr: true }), 'Read.');
  // The server and Nostr are not said twice; LoRa still is.
  assert.equal(whereSaysWay({ mark: 0, route: 'relay' }), true);
  assert.equal(whereSaysWay({ mark: 0, nostr: true }), true);
  assert.equal(whereSaysWay({ mark: 0, route: 'relay-lora' }), false);
  assert.equal(whereSaysWay({ mark: 1, route: 'relay' }), false);
});

test('every chat screen shows the label in its header', () => {
  const read = (f: string) => readFileSync(new URL(`../app/${f}`, import.meta.url), 'utf8');
  assert.match(read('chat.tsx'), /<ProtectionLabel level=\{selectedProtection\}/);
  assert.match(read('chat.tsx'), /onLinkedDevice\(\)\s*\?\s*'e2e'/);
  assert.match(read('matrix-chat.tsx'), /<ProtectionLabel/);
  assert.match(read('xmpp-chat.tsx'), /<ProtectionLabel level=\{channel \|\| plain \? 'server' : 'unchecked'\}/);
  assert.match(read('matrix-chat.tsx'), /: 'unchecked'\}/);
  assert.match(read('nostr-chat.tsx'), /<ProtectionLabel level="e2e"/);
  assert.match(read('sms.tsx'), /<ProtectionLabel level="none"/);
});

test('with «Where the message is, live» on, a message of ours says where it is in a word or two (#139)', async () => {
  const { groupWord, whereWord } = await import('../lib/protection');
  assert.equal(whereWord({ mark: -1 }), 'waits here');
  assert.equal(whereWord({ mark: 0, route: 'relay' }), 'reached the server');
  assert.equal(whereWord({ mark: 0, nostr: true }), 'reached the Nostr relays');
  assert.equal(whereWord({ mark: 0, route: 'nearby' }), 'sent');
  assert.equal(whereWord({ mark: 1 }), 'reached their device');
  assert.equal(whereWord({ mark: 2 }), 'was read');
  assert.deepEqual([0, 1, 2].map(groupWord), ['sent', 'reached all their devices', 'read by all']);
});

test('post-quantum or not, by the real state: «PQ» only when it is, tapped, why not yet, nothing while not known', () => {
  assert.deepEqual(pqTold(null), { good: [], bad: [] });
  assert.deepEqual(pqTold(undefined), { good: [], bad: [] });
  assert.equal(pqTold(true).good.length, 1);
  assert.equal(pqTold(true).bad.length, 0);
  assert.match(pqTold(false).bad[0], /^Post-quantum only at its start: .*their app is new enough/);
  // No edition named: Erevos+ and Lite rename Erevos in their words (lib/edition.ts).
  assert.doesNotMatch(pqTold(false).bad[0] + pqTold(true).good[0], /Erevos/);
  const label = readFileSync(new URL('../components/protection-label.tsx', import.meta.url), 'utf8');
  assert.match(label, /const pqMark = pq === true && !changed && level !== 'server' && level !== 'none';/);
  assert.match(label, /\{pqMark \? \(/);
  assert.match(label, /const quantum = pqTold\(pq\);/);
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  assert.match(chat, /\.pqWith\(selectedIdentity\)/);
  assert.match(chat, /\}, \[e2e, selectedIdentity, messages\.length, contacts\]\);/);
  assert.match(chat, /devicesAt=\{selectedDevicesAt\} pq=\{pqNow\} onCall=\{selectedOnCall\} \/>/);
  // Asked after the screen's last early return, so the hooks keep their order.
  assert.ok(chat.indexOf('const [selectedPq, setSelectedPq]') > chat.indexOf('const selectedProtection: Protection'));
  const group = readFileSync(new URL('../components/group-chat.tsx', import.meta.url), 'utf8');
  assert.match(group, /info\.pq \? t\('Group · encrypted · PQ'\) : t\('Group · encrypted'\)/);
});
