// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Hidden chats opened for a call answered with no PIN (lib/hidden-answered.ts, #276): the call
// keeps them open past the time they wait for one, and they close as it ends. A Matrix call, whose
// window shows names, is never answered so (#277).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock, test } from 'node:test';

import { ANSWERED_WAIT_MS, watchAnswered } from '../lib/hidden-answered';
import { ringNeedsPin } from '../lib/hidden-ring';

function world() {
  let on = false;
  let closed = 0;
  const listeners = new Set<() => void>();
  const stop = watchAnswered(() => closed++, {
    onCallChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    inCall: () => on,
  });
  return {
    call: (now: boolean) => {
      on = now;
      listeners.forEach((listener) => listener());
    },
    closed: () => closed,
    listening: () => listeners.size,
    stop,
  };
}

test('a call keeps them open past the wait, and they close once, as it ends', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const w = world();
    mock.timers.tick(5_000);
    w.call(true);
    // It rings, then is open: the same call.
    w.call(true);
    mock.timers.tick(ANSWERED_WAIT_MS * 3);
    assert.equal(w.closed(), 0);
    w.call(false);
    w.call(false);
    assert.equal(w.closed(), 1);
  } finally {
    mock.timers.reset();
  }
});

test('a short call closes them as it ends, not at the end of the wait', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const w = world();
    w.call(true);
    mock.timers.tick(3_000);
    w.call(false);
    assert.equal(w.closed(), 1);
    mock.timers.tick(ANSWERED_WAIT_MS);
    assert.equal(w.closed(), 1);
  } finally {
    mock.timers.reset();
  }
});

test('with no call they close once the wait is over; stopped before, never', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const w = world();
    const gone = world();
    gone.stop();
    assert.equal(gone.listening(), 0);
    mock.timers.tick(ANSWERED_WAIT_MS - 1);
    assert.equal(w.closed(), 0);
    mock.timers.tick(1);
    assert.deepEqual([w.closed(), gone.closed()], [1, 0]);
  } finally {
    mock.timers.reset();
  }
});

test('a Matrix ring is answered only with the PIN, the others also without (#277)', () => {
  assert.equal(ringNeedsPin('matrix:!room:example.org'), true);
  for (const where of ['', 'chat:aa', 'xmpp:ann@example.org']) assert.equal(ringNeedsPin(where), false);
  const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  // The ring keeps it, and Answer asks for the PIN before it looks whether the place receives.
  assert.ok(read('lib/background.ts').includes('setHiddenRinging({ space, pocket, at, ...(ringNeedsPin(chat) ? { pin: true as const } : {}) })'));
  const screen = read('components/hidden-ring-screen.tsx');
  assert.ok(screen.includes('needsPin={!!ringing.pin}'));
  const answer = screen.slice(screen.indexOf('  function answer() {'));
  const asks = answer.indexOf('if (onSign || needsPin || closing.current) return askPin();');
  assert.ok(asks > 0 && asks < answer.indexOf('receivingPlaces()'));
  // Hidden chats opened with no PIN say so to their networks, and a call of the space's own never takes their answer.
  assert.ok(read('app/chat.tsx').includes('nameless: callOnly,'));
  assert.match(read('components/call-host.tsx'), /place !== spaceCalls && shown\?\.place !== xmppCalls && shown\?\.place !== matrixVoip;/);
});

test('hidden chats open only for such a call take no group call, which would show the group’s name (#278)', () => {
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  assert.equal(chat.split('answerPlaceGroupCalls(').length, 2);
  assert.match(chat, /placeGroups && !callOnly\s*\? answerPlaceGroupCalls\(/);
});
