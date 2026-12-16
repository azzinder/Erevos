// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How smooth a chat's list is on a real phone, in the log for testing (lib/scroll-measure.ts,
// components/message-list.tsx): frames a second, the slowest frame and how many were slow for each
// scroll, how long a chat took to show; numbers only, nothing while the log is off, nothing of a
// list that began while hidden chats were open.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { randomBytes } from '../lib/crypto';
import { debugLogEntries, openDebugLog, setDebugLog } from '../lib/debug-log';
import { listMeasures, scrollMeasure, SCROLL_IDLE_MS, type FrameClock, type ScrollMeasured } from '../lib/scroll-measure';
import { setCurrentSpace } from '../lock/keys';

// A clock whose frames come each `every` ms, some slower, as asked.
function fakeClock() {
  let now = 0;
  let waiting: (() => void) | null = null;
  const clock: FrameClock = {
    now: () => now,
    frame: (run) => {
      waiting = run;
      return 1;
    },
    cancel: () => {
      waiting = null;
    },
  };
  const step = (ms: number) => {
    now += ms;
    const run = waiting;
    waiting = null;
    run?.();
  };
  return { clock, step, at: () => now, waits: () => waiting !== null };
}

test('a scroll: its frames a second, its slowest frame and the slow ones, once it stops; a tap is not one', () => {
  const { clock, step, waits } = fakeClock();
  const told: ScrollMeasured[] = [];
  const m = scrollMeasure((x) => told.push(x), clock);
  m.begin();
  // 1 s at 60 a second, the finger moving, three frames of 100 ms among them.
  for (let i = 0; i < 60; i++) {
    step(i % 20 === 10 ? 100 : 16);
    m.moved();
  }
  assert.equal(told.length, 0);
  for (let i = 0; i < 30 && waits(); i++) step(16);
  assert.equal(waits(), false);
  assert.equal(told.length, 1);
  const [one] = told;
  assert.equal(one.worst, 100);
  assert.equal(one.slow, 3);
  // 57 frames of 16 ms and 3 of 100: 1212 ms, 60 frames in it, about 49 a second.
  assert.equal(one.ms, 1212);
  assert.equal(one.fps, Math.round((60 / 1212) * 1000));
  // A tap: under SCROLL_LEAST_MS, nothing.
  m.begin();
  step(16);
  m.moved();
  for (let i = 0; i < 30 && waits(); i++) step(16);
  assert.equal(told.length, 1);
  // Stopped, as the list goes: nothing told, no frame asked for.
  m.begin();
  for (let i = 0; i < 40; i++) {
    step(16);
    m.moved();
  }
  m.stop();
  assert.equal(waits(), false);
  step(SCROLL_IDLE_MS * 2);
  assert.equal(told.length, 1);
});

test('in the log: off, nothing; on, the opening and each scroll as numbers; begun with hidden chats open, nothing', async () => {
  setCurrentSpace(0, randomBytes(32));
  const close = openDebugLog();
  await new Promise((resolve) => setTimeout(resolve, 30));
  try {
    const { clock, step, waits } = fakeClock();
    const run = (list: ReturnType<typeof listMeasures>) => {
      list.begin(1234);
      for (let i = 0; i < 40; i++) {
        step(16);
        list.moved();
      }
      for (let i = 0; i < 30 && waits(); i++) step(16);
    };
    const before = debugLogEntries().filter((e) => e[1] === 'list').length;
    run(listMeasures(clock));
    assert.equal(debugLogEntries().filter((e) => e[1] === 'list').length, before);
    await setDebugLog(true);
    const list = listMeasures(clock);
    step(420);
    list.shown(1234);
    list.shown(1234);
    run(list);
    const said = debugLogEntries().filter((e) => e[1] === 'list');
    assert.deepEqual(
      said.map((e) => e[2]),
      ['open', 'scroll'],
    );
    assert.equal(said[0][3], 'ms=420 rows=1234');
    assert.match(said[1][3]!, /^fps=\d+ worst=\d+ slow=\d+ ms=\d+ rows=1234$/);
    await setDebugLog(false);
  } finally {
    close();
  }
  const source = readFileSync(new URL('../components/message-list.tsx', import.meta.url), 'utf8');
  assert.match(source, /const \[measures\] = useState\(\(\) => listMeasures\(\)\);/);
  assert.match(source, /onScrollBeginDrag=\{\(\) => \{\n\s+measures\.begin\(count\);/);
  assert.match(source, /const onScroll = \(event: NativeSyntheticEvent<NativeScrollEvent>\) => \{\n\s+measures\.moved\(\);/);
  const measure = readFileSync(new URL('../lib/scroll-measure.ts', import.meta.url), 'utf8');
  // Where it is noted is asked as it begins: a hidden chat's list leaves nothing.
  assert.match(measure, /place = notePlace\(\);\n\s+scrolls\.begin\(\);/);
  assert.match(measure, /noteAt\(place, 'list', 'scroll'/);
});
