// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How fast things go, in the log for testing (lib/debug-log.ts measured): one note a minute for each
// thing that ran, with how many times, the middle time, the least and the most; nothing while the
// log is off or hidden chats are open, nothing of one space in another's log, and for what other
// queues add to, never how many. A time not a time, or of a message that waited, is not counted.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { randomBytes } from '../lib/crypto';
import { debugLogEntries, debugLogHidden, debugLogText, measured, measuredSince, MEASURED_WITHIN_MS, notePlace, openDebugLog, setDebugLog, setSpeedExtra, slowStep, speedNotesNow, writeDebugLogNow } from '../lib/debug-log';
import { History, WAITING } from '../lock/history';
import { setCurrentSpace } from '../lock/keys';

const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

async function openSpace(space: number, key: Uint8Array): Promise<() => void> {
  setCurrentSpace(space, key);
  const close = openDebugLog();
  await settle();
  return () => {
    close();
    setCurrentSpace(null);
  };
}

const speed = () => debugLogEntries().filter(([, area]) => area === 'speed').map(([, , what, more]) => `${what} ${more}`);

test('what ran is noted once, each thing with how many, the middle, the least and the most', async () => {
  const close = await openSpace(0, randomBytes(32));
  try {
    await setDebugLog(true);
    for (const ms of [140, 90, 420, 130, 150]) measured('send', 'message', ms);
    measured('file', 'down-small', 612.4);
    assert.deepEqual(speed(), [], 'not before the minute ends');
    speedNotesNow();
    assert.deepEqual(speed(), ['send-message n=5 mid=140 least=90 most=420', 'file-down-small n=1 mid=612 least=612 most=612']);
    // Asked again with nothing new: nothing more is noted.
    speedNotesNow();
    assert.equal(speed().length, 2);
    // What ran after is a new note.
    measured('send', 'message', 100);
    writeDebugLogNow();
    assert.equal(speed()[2], 'send-message n=1 mid=100 least=100 most=100');
    // The log shared says what was measured up to then.
    measured('msg', 'way', 77);
    assert.match(debugLogText('head'), / speed msg-way n=1 mid=77 least=77 most=77$/);
  } finally {
    await setDebugLog(false);
    close();
  }
});

test('nothing is measured while the log is off, and what is not a time is not counted', async () => {
  const close = await openSpace(0, randomBytes(32));
  try {
    measured('send', 'message', 100);
    await setDebugLog(true);
    speedNotesNow();
    assert.deepEqual(speed(), [], 'measured with the log off');
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, -5]) measured('send', 'message', bad);
    measured('Send', 'message', 100);
    measured('send', 'with space', 100);
    speedNotesNow();
    assert.deepEqual(speed(), []);
  } finally {
    await setDebugLog(false);
    close();
  }
});

test('nothing while hidden chats are open, and nothing of one space in the log of another', async () => {
  const key = randomBytes(32);
  let close = await openSpace(0, key);
  try {
    await setDebugLog(true);
    debugLogHidden(true);
    measured('send', 'message', 100);
    const place = notePlace();
    debugLogHidden(false);
    // Begun with hidden chats open, ended after they closed: still theirs.
    measured('file', 'up-small', 200, place);
    speedNotesNow();
    assert.deepEqual(speed(), []);
    // Measured in this space, and another opens before the minute ends.
    measured('send', 'message', 100);
  } finally {
    close();
  }
  const other = randomBytes(32);
  close = await openSpace(1, other);
  try {
    await setDebugLog(true);
    speedNotesNow();
    measured('chat', 'open', 50);
    speedNotesNow();
    assert.deepEqual(speed(), ['chat-open n=1 mid=50 least=50 most=50'], 'only its own');
  } finally {
    await setDebugLog(false);
    close();
  }
  // Back in the first: what it measured before it closed was written as it closed, once.
  close = await openSpace(0, key);
  try {
    assert.deepEqual(speed(), ['send-message n=1 mid=100 least=100 most=100']);
  } finally {
    await setDebugLog(false);
    close();
  }
});

test('what other queues add to is noted without how many, and the connections as a share', async () => {
  const close = await openSpace(0, randomBytes(32));
  try {
    await setDebugLog(true);
    measured('net', 'ask', 61, undefined, false);
    measured('net', 'ask', 65, undefined, false);
    measured('net', 'ask', 300, undefined, false);
    let asked = 0;
    setSpeedExtra(() => (asked++ === 0 ? { kept: 93 } : null));
    speedNotesNow();
    assert.deepEqual(speed(), ['net-ask mid=65 least=61 most=300', 'lines kept=93']);
    measured('net', 'ask', 60, undefined, false);
    speedNotesNow();
    assert.equal(speed().length, 3, 'no line of connections when there is nothing to say');
  } finally {
    setSpeedExtra(null);
    await setDebugLog(false);
    close();
  }
});

test('a step that is timed is counted whether slow or not, by its kind', async () => {
  const close = await openSpace(0, randomBytes(32));
  try {
    await setDebugLog(true);
    slowStep('chat', 'open')({ kind: 'contact' });
    slowStep('send', 'message')({ way: 'relay' });
    speedNotesNow();
    const notes = speed();
    assert.equal(notes.length, 2);
    assert.match(notes[0], /^chat-open-contact n=1 mid=\d+ least=\d+ most=\d+$/);
    assert.match(notes[1], /^send-message n=1 /);
    assert.ok(!debugLogEntries().some(([, , what]) => what.endsWith('-slow')), 'neither was slow');
  } finally {
    await setDebugLog(false);
    close();
  }
});

test('a time is measured from only when it is one, not ahead of the clock, and within a minute', async () => {
  const close = await openSpace(0, randomBytes(32));
  try {
    await setDebugLog(true);
    const now = 1_800_000_000_000;
    measuredSince('msg', 'way', now - 250, now);
    measuredSince('msg', 'way', now + 5000, now); // their clock is ahead
    measuredSince('msg', 'way', now - MEASURED_WITHIN_MS, now); // it waited on the server
    measuredSince('msg', 'way', 0, now); // an Erevos from before says no time
    measuredSince('msg', 'way', null, now);
    measuredSince('msg', 'way', undefined, now);
    speedNotesNow();
    assert.deepEqual(speed(), ['msg-way n=1 mid=250 least=250 most=250']);
  } finally {
    await setDebugLog(false);
    close();
  }
});

test('when ours was written is found for ours only, for its word of having come', async () => {
  const history = await History.open('space', 0, randomBytes(32));
  await history.add({ peer: 'contact:x', text: 'ours', mine: true, at: 1000, tag: 'aaaaaaaaaaaa', mark: WAITING });
  await history.add({ peer: 'contact:x', text: 'theirs', mine: false, at: 2000, tag: 'bbbbbbbbbbbb' });
  assert.equal(history.writtenAt('contact:x', 'aaaaaaaaaaaa'), 1000);
  assert.equal(history.writtenAt('contact:x', 'bbbbbbbbbbbb'), null, 'not theirs');
  assert.equal(history.writtenAt('contact:x', 'cccccccccccc'), null);
  assert.equal(history.writtenAt('contact:y', 'aaaaaaaaaaaa'), null);
});
