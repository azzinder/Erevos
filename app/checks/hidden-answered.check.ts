// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Hidden chats opened for a call answered with no PIN (lib/hidden-answered.ts, #276): a Matrix call
// keeps them open as Erevos's own does, past the time they wait for one, and they close as it ends.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock, test } from 'node:test';

import { ANSWERED_WAIT_MS, watchAnswered } from '../lib/hidden-answered';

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

test('the chat screen counts a Matrix call there, and hears it come and go', () => {
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  assert.ok(chat.includes('const inAnsweredCall = () => !!currentCall() || inMatrixCall();'));
  assert.match(chat, /function onAnsweredChange\([^]*?onCallChange\(listener\);[^]*?onMatrixCallChange\(listener\);/);
  assert.ok(chat.includes('watchAnswered(() => onHidden?.(), { onCallChange: onAnsweredChange, inCall: inAnsweredCall })'));
});
