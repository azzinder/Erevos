// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// When a call's signals left and came, in the log for testing (lib/call-notes.ts, #265).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { callNow } from '../lib/call';
import { sendNoted } from '../lib/call-notes';
import type { CallSignal } from '../lib/call-signal';
import { callSignal, type CallPlace } from '../lib/calls';
import { randomBytes } from '../lib/crypto';
import { debugLogEntries, debugLogHidden, openDebugLog, setDebugLog } from '../lib/debug-log';
import { spaceCalls } from '../lib/space-calls';
import { setCurrentSpace } from '../lock/keys';
import { fakeRtc } from './fake-rtc';

const settle = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));
const ID = '0123456789abcdef';
const WHO = '11'.repeat(32);
const offer = (at = callNow()): CallSignal => ({ id: ID, kind: 'offer', video: false, sdp: 'v=0', at });
const lines = () => debugLogEntries().filter(([, area]) => area === 'call').map(([, , what, more]) => [what, more ?? ''].join(' ').trim().replace(/\b(ms|age)=\d+/, '$1=#'));

async function logged(space: number, run: () => Promise<void>): Promise<void> {
  setCurrentSpace(space, randomBytes(32));
  const close = openDebugLog();
  await settle();
  try {
    await setDebugLog(true);
    await run();
  } finally {
    debugLogHidden(false);
    await setDebugLog(false);
    close();
    setCurrentSpace(null);
  }
}

test('a signal is noted as it is ready and once it went, with its way; a hang-up is not', () =>
  logged(1, async () => {
    await sendNoted(offer(), async () => 'relay');
    await sendNoted({ id: ID, kind: 'ringing' }, async () => 'nostr');
    await sendNoted({ id: ID, kind: 'end', reason: 'hangup' }, async () => 'relay');
    assert.deepEqual(lines(), ['offer-ready', 'offer-went way=relay ms=#', 'ringing-ready', 'ringing-went way=nostr ms=#']);
    const said = JSON.stringify(debugLogEntries());
    assert.ok(!said.includes(ID) && !said.includes(WHO));
  }));

test('a silent server leaves the first line alone; one that breaks off is said, and still fails; tried twice is said twice', () =>
  logged(2, async () => {
    let answer = () => {};
    const silent = sendNoted(offer(), () => new Promise<string>((resolve) => (answer = () => resolve('relay'))));
    await settle();
    assert.deepEqual(lines(), ['offer-ready']);
    answer();
    await silent;
    const cut = () => sendNoted(offer(), () => Promise.reject(new Error('cut')));
    await assert.rejects(cut(), /cut/);
    await assert.rejects(cut(), /cut/);
    assert.deepEqual(lines().slice(1), ['offer-went way=relay ms=#', 'offer-ready', 'offer-not-went ms=#', 'offer-ready', 'offer-not-went ms=#']);
  }));

test('what comes is noted for the space, with the age of an offer; nothing for a hidden place, nor while hidden chats are open', () =>
  logged(3, async () => {
    const place = { send: async () => {}, callRelay: async () => null, line: () => {}, name: () => '' } as CallPlace;
    const peer = `contact:${WHO}`;
    // Too old to ring: it is noted all the same, as one that came late is what is looked for.
    const late = offer(callNow() - 90_000);
    await callSignal({ ...place, came: spaceCalls.came }, peer, late, false, fakeRtc().rtc);
    await callSignal({ ...place, came: spaceCalls.came }, peer, { id: ID, kind: 'ringing' }, false, fakeRtc().rtc);
    assert.deepEqual(lines(), ['offer-came age=#', 'ringing-came']);
    assert.ok(Number(/age=(\d+)/.exec(debugLogEntries().find(([, , what]) => what === 'offer-came')![3]!)![1]) >= 90_000);
    await callSignal(place, peer, late, false, fakeRtc().rtc);
    debugLogHidden(true);
    await callSignal({ ...place, came: spaceCalls.came }, peer, late, false, fakeRtc().rtc);
    await sendNoted(offer(), async () => 'relay');
    assert.equal(lines().length, 2);
    // The hidden chats' own calls (app/chat.tsx) have none of it.
    const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
    const hidden = chat.slice(chat.indexOf('const hiddenCalls = useRef<CallPlace>('), chat.indexOf('hiddenCalls.current.nameless'));
    assert.ok(hidden.length > 100);
    assert.doesNotMatch(hidden, /came|sendNoted|noteCame/);
  }));

test('a log that cannot be written never stops a call', async () => {
  setCurrentSpace(null);
  let went = 0;
  await sendNoted(offer(), async () => {
    went += 1;
    return 'relay';
  });
  assert.equal(went, 1);
});
