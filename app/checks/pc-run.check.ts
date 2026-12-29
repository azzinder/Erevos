// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// One time of «On a computer for a while» (lib/pc-run.ts): nothing is said of any chat before the
// owner picks, the number where the two met through the server, and every way it ends.
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import type { PcSource } from '../lib/pc-chats';
import type { PcEvents } from '../lib/pc-link';
import { codeUsed, runPc } from '../lib/pc-run';

type Said = Record<string, unknown> & { t: string };
const settle = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms));
let codes = 0;

function phone(waits: Partial<{ idle: number; most: number; look: number }> = {}) {
  const it = { open: true, reads: 0, broken: false, closed: 0, events: null as unknown as PcEvents };
  const said: Said[] = [];
  const showing: (number | null)[] = [];
  const source: PcSource = {
    chats: () => {
      it.reads += 1;
      if (it.broken) throw new Error('unreadable');
      return [{ key: 'contact:anna', name: 'Anna', group: false, last: '', at: 1, unread: 0 }];
    },
    lines: () => [],
    send: async () => undefined,
    read: async () => undefined,
    photo: async () => null,
  };
  const code = { nostr: 'ab'.repeat(32), secret: String(++codes).padStart(32, '0') };
  const run = runPc(code, {
    connect: (_, events) => {
      it.events = events;
      return { send: (message) => void said.push(message as Said), close: (last) => void (it.closed++, last && said.push(last as Said)) };
    },
    source,
    open: () => it.open,
    showing: (ms) => showing.push(ms),
    id: () => 'i1',
    number: () => '47',
    waits: { look: 5, ...waits },
  });
  return { it, run, said, showing, code };
}
const shown = (waits = {}) => {
  const p = phone(waits);
  p.it.events.on('local');
  p.run.show(['contact:anna'], false);
  return p;
};
const last = (p: ReturnType<typeof phone>) => p.said.at(-1);

test('on the same network the owner picks at once, and until then the page hears of no chat', () => {
  const p = phone();
  p.run.show(['contact:anna'], false);
  assert.equal(p.run.now().stage, 'asking');
  p.it.events.finding?.();
  assert.equal(p.run.now().stage, 'finding');
  p.it.events.on('local');
  assert.equal(p.run.now().stage, 'choosing');
  p.it.events.came({ t: 'open', i: 'i1' });
  p.it.events.came({ t: 'send', i: 'i1', q: 'a', text: 'x' });
  p.run.show([], false);
  assert.deepEqual(p.said, [{ t: 'choose' }]);
  assert.equal(p.it.reads, 0);
  assert.deepEqual(p.showing, []);
  p.run.show(['contact:anna'], true);
  assert.equal(p.run.now().stage, 'on');
  assert.deepEqual(p.said[1], { t: 'chats', ro: true, list: [{ i: 'i1', n: 'Anna', l: '', a: 1, u: 0 }] });
  assert.deepEqual(p.showing, [60 * 60_000]);
  p.run.stop();
});

test('through the server the number comes first; the right one goes on, a wrong one ends it', () => {
  let p = phone();
  p.it.events.on('server');
  assert.equal(p.run.now().stage, 'number');
  assert.deepEqual(p.said, [{ t: 'check', n: '47' }]);
  // Not passed by.
  p.run.show(['contact:anna'], false);
  assert.equal(p.run.now().stage, 'number');
  p.run.typed(' 47 ');
  assert.equal(p.run.now().stage, 'choosing');
  p.run.stop();
  p = phone();
  p.it.events.on('server');
  p.run.typed('74');
  assert.equal(p.run.now().end, 'number');
  assert.deepEqual(last(p), { t: 'bye', why: 'number' });
  assert.equal(p.it.closed, 1);
  // No second try.
  p.run.typed('47');
  assert.equal(p.run.now().stage, 'ended');
  assert.equal(p.it.reads, 0);
});

test('met on the same network and then apart, it ends; with the number asked, it may change', () => {
  let p = shown();
  p.it.events.way?.('server');
  assert.equal(p.run.now().end, 'left');
  assert.deepEqual(last(p), { t: 'bye', why: 'left' });
  p = phone();
  p.it.events.on('server');
  p.run.typed('47');
  p.it.events.way?.('local');
  p.it.events.way?.('server');
  assert.equal(p.run.now().stage, 'choosing');
  p.run.stop();
});

test('with nothing done there it closes, however often the page says it is alive; and at the longest time whatever is done', async () => {
  let p = shown({ idle: 60 });
  for (let n = 0; n < 4; n++) {
    await settle(20);
    p.it.events.came({ t: 'act' });
  }
  assert.equal(p.run.now().stage, 'on');
  for (let n = 0; n < 5 && p.run.now().stage === 'on'; n++) {
    await settle(20);
    p.it.events.came({ t: 'ping' });
    p.it.events.came({ t: 'seen', i: 'i1' });
  }
  assert.equal(p.run.now().end, 'idle');
  p = shown({ idle: 50, most: 90 });
  for (let n = 0; n < 12 && p.run.now().stage === 'on'; n++) {
    await settle(10);
    p.it.events.came({ t: 'act' });
  }
  assert.equal(p.run.now().end, 'time');
  assert.deepEqual(p.showing, [90, null]);
  // Forgotten on the phone before anything was picked, too.
  p = phone({ idle: 20 });
  p.it.events.on('server');
  await settle(40);
  assert.equal(p.run.now().end, 'idle');
});

test('as its space closes nothing more is read or said, at the next look or the next word', async () => {
  let p = shown();
  p.it.open = false;
  const reads = p.it.reads;
  await settle(20);
  assert.equal(p.run.now().end, 'space');
  assert.equal(p.it.reads, reads);
  assert.deepEqual(last(p), { t: 'bye', why: 'stopped' });
  p = shown({ look: 10_000 });
  p.it.open = false;
  p.said.length = 0;
  p.it.events.came({ t: 'send', i: 'i1', q: 'a', text: 'x' });
  assert.deepEqual(p.said, [{ t: 'bye', why: 'stopped' }]);
  // Between the number and the picking.
  p = phone();
  p.it.events.on('server');
  p.it.open = false;
  p.run.typed('47');
  assert.equal(p.run.now().end, 'space');
});

test('stopped on the phone, on the page, or cut: once, and nothing after', async () => {
  for (const [by, end] of [
    [(p: ReturnType<typeof phone>) => p.run.stop(), 'stopped'],
    [(p: ReturnType<typeof phone>) => p.it.events.came({ t: 'stop' }), 'page'],
    [(p: ReturnType<typeof phone>) => p.it.events.down('cut', null), 'cut'],
  ] as const) {
    const p = shown();
    let changes = 0;
    p.run.onChange(() => void changes++);
    by(p);
    const said = p.said.length;
    p.run.stop();
    p.it.events.came({ t: 'open', i: 'i1' });
    p.it.events.came({ t: 'ping' });
    p.it.events.way?.('server');
    p.it.events.on('local');
    p.run.readOnly(true);
    p.run.show(['contact:anna'], false);
    await settle(20);
    assert.equal(p.run.now().end, end);
    assert.equal(p.said.length, said);
    assert.equal(p.it.closed, 1);
    assert.equal(changes, 1);
    assert.deepEqual(p.showing.at(-1), null);
    assert.deepEqual(p.run.now().opened, ['Anna']);
  }
});

test('chats that cannot be read for a moment do not end it, and show again after', async () => {
  const p = shown();
  p.it.broken = true;
  await settle(20);
  p.it.events.came({ t: 'open', i: 'i1' });
  assert.equal(p.run.now().stage, 'on');
  p.it.broken = false;
  p.said.length = 0;
  p.it.events.came({ t: 'open', i: 'i1' });
  assert.equal(last(p)?.t, 'lines');
  p.run.stop();
});

test('a code is for one time', () => {
  const p = phone();
  assert.equal(codeUsed(p.code), true);
  assert.equal(codeUsed({ ...p.code, secret: 'ff'.repeat(16) }), false);
  p.run.stop();
});

test('the computer cannot tell the space closing from a close on the phone', () => {
  const [closed, stopped] = [shown(), shown()];
  closed.run.stop('space');
  stopped.run.stop();
  assert.deepEqual(closed.said, stopped.said);
  assert.equal(closed.run.now().end, 'space');
});

test('the app ends it itself as a space closes, before the space stops running', () => {
  const layout = readFileSync(path.join(import.meta.dirname, '..', 'app', '_layout.tsx'), 'utf8');
  const close = layout.slice(layout.search(/(?:const|function) closeSpace\b/));
  const at = close.indexOf('forgetPc()');
  assert.ok(at > 0 && at < close.indexOf('stopSpaceRunning()'));
  assert.match(layout, /keepSpaceRunning\([\s\S]{0,1500}?\(\) => forgetPc\(\)/);
});
