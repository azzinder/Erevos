// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What of the history did not come to a linked device (lib/history-gaps.ts, lock/spans.ts), alone:
// a pack gone or damaged, in the middle or at the end, one never said, the same one twice, kept over
// a restart, and here once it is brought again. Through a real relay: checks/devices.check.ts.
// Run with: npm run check
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { packSaid, packTaken } from '../lib/history-gaps';
import { encodeEnvelope, isPack, Parts, writePack, type Envelope } from '../lib/link-wire';
import { utf8Encode } from '../lib/crypto';
import type { Came } from '../lock/devices-data';
import { MAX_SPANS, readSpan, readSpans, withoutSpan, withSpan, type Span } from '../lock/spans';

const NEW: Came = { n: 0, last: false };
const WHOLE: Span = [0, 1000];
const said = (came: Came, ids: string, span: Span, last = false, whole = WHOLE): Came => ({ ...packSaid(came, { offer: { ids }, span, whole }), last });
// As the space's file gives it back after a restart.
const again = (came: Came): Came => JSON.parse(JSON.stringify(came)) as Came;

test('times: put together, taken away, and kept few', () => {
  assert.deepEqual(withSpan([[1, 3], [10, 12]], [4, 9]), [[1, 12]]);
  assert.deepEqual(withSpan([[10, 12]], [1, 3]), [[1, 3], [10, 12]]);
  assert.deepEqual(withSpan([[1, 20]], [5, 6]), [[1, 20]]);
  assert.deepEqual(withoutSpan([[1, 10]], [4, 6]), [[1, 3], [7, 10]]);
  assert.deepEqual(withoutSpan([[1, 10], [20, 30]], [0, 25]), [[26, 30]]);
  assert.deepEqual(withoutSpan([[1, 10]], [11, 12]), [[1, 10]]);
  let many: Span[] = [];
  for (let i = 0; i < 100; i++) many = withSpan(many, [i * 10, i * 10 + (i === 50 ? 8 : 1)]);
  assert.equal(many.length, MAX_SPANS);
  // Past the most kept, more is said missing, never less.
  for (let i = 0; i < 100; i++) assert.ok(many.some(([from, to]) => from <= i * 10 && to >= i * 10 + 1), String(i));
  for (const bad of [null, 'x', [1], [2, 1], [-1, 3], [1.5, 2], [1, Infinity], [1, 2, 3]]) assert.equal(readSpan(bad), null);
  assert.deepEqual(readSpans([[5, 6], 'x', [1, 2], [2, 5]]), [[1, 6]]);
});

test('a pack gone from the middle or the end is missing, and here once brought again', () => {
  for (const gone of [0, 1, 2]) {
    let came = NEW;
    const packs: [string, Span][] = [['a', [0, 299]], ['b', [300, 599]], ['c', [600, 1000]]];
    for (const [ids, span] of packs) came = again(said(came, ids, span, ids === 'c'));
    for (const [i, [ids]] of packs.entries()) came = again(packTaken(came, ids, i !== gone));
    assert.deepEqual(came.lost, [packs[gone][1]]);
    assert.equal(came.spans, undefined);
    // Brought again: the count anew, what is missing kept until a pack that covers it is taken.
    came = { ...NEW, lost: came.lost };
    came = said(came, 'd', [0, 1500], true, [0, 1500]);
    assert.deepEqual(came.lost, [packs[gone][1]]);
    came = packTaken(came, 'd', true);
    assert.equal(came.lost, undefined);
  }
});

test('a pack never said leaves its times missing, and the same one twice changes nothing', () => {
  let came = said(NEW, 'a', [0, 299]);
  came = said(came, 'c', [600, 1000], true);
  assert.deepEqual(came.lost, [[300, 599]]);
  assert.deepEqual(said(came, 'c', [600, 1000], true), came);
  for (const ids of ['a', 'c', 'c']) came = packTaken(came, ids, true);
  assert.deepEqual(came.lost, [[300, 599]]);
  // The first never said.
  assert.deepEqual(said(NEW, 'b', [300, 1000], true).lost, [[0, 299]]);
  // Begun anew, for less, before all of the last time was said: the rest did not come.
  came = said(said(NEW, 'a', [0, 299]), 'x', [800, 1200], true, [800, 1200]);
  assert.deepEqual(came.lost, [[300, 1000]]);
  assert.deepEqual(packTaken(came, 'x', true).lost, [[300, 799]]);
});

test('from a phone before this: a pack that is not whole says that some is missing, all is right else', () => {
  const old = packSaid(NEW, { offer: { ids: 'a' } });
  assert.deepEqual(old, NEW);
  assert.equal(packTaken(old, 'a', true).lost, undefined);
  assert.deepEqual(packTaken(old, 'a', false).lost, [[0, Number.MAX_SAFE_INTEGER]]);
});

test('a pack says the times it covers, only as they can be, and one that does not read is known from an empty one', () => {
  const offer = { ids: 'ab'.repeat(24), key: 'ab'.repeat(32), size: 5, relay: 'wss://relay.example.org', chunk: 64 * 1024, name: 'history.json', mime: 'application/json', kind: 'file' };
  const read = (more: object) => {
    const [bytes] = encodeEnvelope({ k: 'history', offer, last: true, ...more } as unknown as Envelope, null);
    const said = new Parts().take('p', bytes) as Extract<Envelope, { k: 'history' }> | null;
    assert.equal(said?.k, 'history');
    return [said.span, said.whole];
  };
  assert.deepEqual(read({}), [undefined, undefined]);
  assert.deepEqual(read({ span: [5, 9], whole: [0, 9] }), [[5, 9], [0, 9]]);
  for (const wrong of [{ span: [5, 9] }, { span: [5, 10], whole: [0, 9] }, { span: [9, 5], whole: [0, 9] }]) assert.deepEqual(read(wrong), [undefined, undefined]);
  assert.equal(isPack(writePack([])), true);
  for (const bad of ['', '{', '[]', '{"v":2,"m":[]}', '{"v":1}']) assert.equal(isPack(utf8Encode(bad)), false);
});
