// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What the page of «On a computer for a while» is shown and may ask (lib/pc-chats.ts): only the
// chats picked, only for as long as each may show, each thing it asks done once.
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { AskFirst, LINES, MOST_A_MINUTE, MOST_TEXT, PHOTO_PART, pcDesk, type PcLine, type PcSource } from '../lib/pc-chats';

type Told = Record<string, unknown> & { t: string };
const line = (n: number, more: Partial<PcLine> = {}): PcLine => ({ m: `t${n}`, w: `line ${n}`, at: n, ...more });
const settle = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms));

function phone(picked = ['contact:anna', 'group:team'], readOnly = false) {
  const chats = new Map<string, { name: string; unread: number; lines: PcLine[] }>([
    ['contact:anna', { name: 'Anna', unread: 1, lines: Array.from({ length: 100 }, (_, n) => line(n)) }],
    ['group:team', { name: 'Team', unread: 0, lines: [line(500)] }],
    ['contact:other', { name: 'Not picked', unread: 3, lines: [line(900)] }],
  ]);
  const did: string[] = [];
  const it = { at: 0, send: async (_: string) => undefined as void, photo: async (): Promise<{ mime: string; bytes: Uint8Array } | null> => ({ mime: 'image/jpeg', bytes: new Uint8Array(PHOTO_PART) }) };
  const source: PcSource = {
    chats: () => [...chats].map(([key, c]) => ({ key, name: c.name, group: key.startsWith('group:'), last: c.lines.at(-1)?.w ?? '', at: 1, unread: c.unread })),
    lines: (key) => chats.get(key)?.lines ?? [],
    send: async (key, text, answers) => {
      await it.send(text);
      did.push(`send ${key} ${text} ${answers ?? ''}`.trim());
    },
    read: async (key) => {
      did.push(`read ${key}`);
      chats.get(key)!.unread = 0;
    },
    photo: async (key, m) => {
      did.push(`photo ${key} ${m}`);
      return it.photo();
    },
  };
  const told: Told[] = [];
  let ids = 0;
  const desk = pcDesk(source, picked, { tell: (message) => told.push(message as Told), id: () => `id${++ids}`, readOnly, now: () => it.at });
  desk.look();
  const take = () => told.splice(0);
  return { chats, did, desk, take, it };
}

test('the page hears of the picked chats alone, by names made for this time', () => {
  const p = phone();
  const [chats, ...rest] = p.take();
  assert.equal(rest.length, 0);
  assert.deepEqual(chats, {
    t: 'chats',
    ro: false,
    list: [
      { i: 'id1', n: 'Anna', l: 'line 99', a: 1, u: 1 },
      { i: 'id2', n: 'Team', g: 1, l: 'line 500', a: 1, u: 0 },
    ],
  });
  // Asked for by any other name, the answer is the same nothing, whether it is on the phone or not.
  for (const i of ['contact:anna', 'contact:other', 'id3', '', 7, null, undefined, {}]) {
    p.desk.came({ t: 'open', i });
    p.desk.came({ t: 'older', i });
    p.desk.came({ t: 'seen', i });
    assert.deepEqual(p.take(), []);
    p.desk.came({ t: 'send', i, q: `q${String(i)}`, text: 'x' });
    assert.deepEqual(p.take(), [{ t: 'sent', q: `q${String(i)}`, ok: false, why: 'gone' }]);
  }
  assert.deepEqual(p.did, []);
  // Nothing changed: nothing is said.
  p.desk.look();
  assert.deepEqual(p.take(), []);
});

test('the lines of the open chat: the last ones, older when asked, then only what changed', () => {
  const p = phone();
  p.take();
  p.desk.came({ t: 'open', i: 'id1' });
  let [lines] = p.take() as (Told & { lines: PcLine[]; more: boolean })[];
  assert.equal(lines.t, 'lines');
  assert.equal(lines.lines.length, LINES);
  assert.equal(lines.lines.at(-1)?.w, 'line 99');
  assert.equal(lines.more, true);
  p.desk.came({ t: 'older', i: 'id2' });
  assert.deepEqual(p.take(), []);
  for (let n = 0; n < 5; n++) p.desk.came({ t: 'older', i: 'id1' });
  lines = p.take().at(-1) as typeof lines;
  assert.equal(lines.lines.length, 100);
  assert.equal(lines.more, false);
  const anna = p.chats.get('contact:anna')!;
  // One came, one changed, one went.
  anna.lines = [...anna.lines.filter((l) => l.m !== 't50').map((l) => (l.m === 't60' ? { ...l, w: 'edited' } : l)), line(100)];
  p.desk.look();
  const [chats, gone, put, ...rest] = p.take();
  assert.equal(chats.t, 'chats');
  assert.deepEqual(gone, { t: 'gone', i: 'id1', m: ['t50'] });
  assert.deepEqual(put, { t: 'put', i: 'id1', lines: [line(60, { w: 'edited' }), line(100)] });
  assert.equal(rest.length, 0);
  // One that came late takes its place among the others: whole again.
  anna.lines = [anna.lines[0], line(1000), ...anna.lines.slice(1)].sort((a, b) => a.at - b.at).reverse();
  p.desk.look();
  assert.equal(p.take().at(-1)?.t, 'lines');
});

test('a chat that may not show any more leaves at once, open or not, and nothing more is taken for it', async () => {
  const p = phone();
  p.desk.came({ t: 'open', i: 'id1' });
  p.take();
  // Its photo is being read as it goes.
  p.chats.get('contact:anna')!.lines.push(line(200, { x: 'photo' }));
  let give: (v: { mime: string; bytes: Uint8Array }) => void = () => undefined;
  p.it.photo = () => new Promise((resolve) => (give = resolve));
  p.desk.came({ t: 'photo', i: 'id1', m: 't200', k: 0 });
  p.chats.delete('contact:anna');
  give({ mime: 'image/jpeg', bytes: new Uint8Array(9) });
  await settle();
  assert.deepEqual(p.take(), [{ t: 'photo', i: 'id1', m: 't200', k: 0, n: 0 }]);
  p.desk.look();
  assert.deepEqual(p.take(), [{ t: 'chats', ro: false, list: [{ i: 'id2', n: 'Team', g: 1, l: 'line 500', a: 1, u: 0 }] }]);
  p.did.length = 0;
  p.desk.came({ t: 'send', i: 'id1', q: 'a', text: 'x' });
  p.desk.came({ t: 'open', i: 'id1' });
  p.desk.came({ t: 'photo', i: 'id1', m: 't200', k: 0 });
  await settle();
  assert.deepEqual(p.take(), [{ t: 'sent', q: 'a', ok: false, why: 'gone' }, { t: 'photo', i: 'id1', m: 't200', k: 0, n: 0 }]);
  assert.deepEqual(p.did, []);
});

test('asked twice, a message goes once, and is answered each time', async () => {
  const p = phone();
  p.take();
  let go: () => void = () => undefined;
  p.it.send = () => new Promise((resolve) => (go = resolve));
  const ask = () => p.desk.came({ t: 'send', i: 'id1', q: 'a', text: ' hello ', re: 't5' });
  ask();
  ask();
  assert.deepEqual(p.take(), []);
  go();
  await settle();
  assert.deepEqual(p.take(), [{ t: 'sent', q: 'a', ok: true }]);
  ask();
  assert.deepEqual(p.take(), [{ t: 'sent', q: 'a', ok: true }]);
  assert.deepEqual(p.did, ['send contact:anna hello t5']);
  assert.equal(p.desk.sum().sent, 1);
});

test('what does not go says why: read only, asks first, too many, too long, failed', async () => {
  const p = phone(undefined, true);
  p.take();
  let q = 0;
  const why = async (text: unknown = 'x') => {
    p.desk.came({ t: 'send', i: 'id1', q: `q${++q}`, text });
    await settle(1);
    return p.take().find((m) => m.t === 'sent' && m.q === `q${q}`)?.why ?? 'went';
  };
  assert.equal(await why(), 'ro');
  p.desk.readOnly(false);
  assert.equal(await why('  '), 'failed');
  assert.equal(await why('x'.repeat(MOST_TEXT + 1)), 'failed');
  p.it.send = async () => { throw new AskFirst(); };
  assert.equal(await why(), 'ask');
  p.it.send = async () => { throw new Error('no'); };
  assert.equal(await why(), 'failed');
  p.it.send = async () => undefined;
  for (let n = 2; n < MOST_A_MINUTE; n++) assert.equal(await why(), 'went');
  assert.equal(await why(), 'slow');
  p.it.at = 60_001;
  assert.equal(await why(), 'went');
  // Back to read only, at once.
  p.desk.readOnly(true);
  assert.equal(await why(), 'ro');
  assert.equal(p.desk.sum().sent, MOST_A_MINUTE - 1);
});

test('a chat is marked read only once it is the open one, and has something unread', () => {
  const p = phone();
  p.desk.came({ t: 'seen', i: 'id1' });
  assert.deepEqual(p.did, []);
  p.desk.came({ t: 'open', i: 'id1' });
  p.desk.came({ t: 'seen', i: 'id1' });
  p.desk.came({ t: 'seen', i: 'id1' });
  assert.deepEqual(p.did, ['read contact:anna']);
});

test('a photo goes in parts, read once; only a photo’s own line of the open chat is one', async () => {
  const p = phone();
  p.chats.get('contact:anna')!.lines.push(line(200, { x: 'photo' }), line(201, { x: 'once' }));
  const ask = async (m: unknown, k: unknown, i = 'id1') => {
    p.take();
    p.desk.came({ t: 'photo', i, m, k });
    await settle(1);
    return p.take()[0] as (Told & { n: number; d: string }) | undefined;
  };
  assert.equal((await ask('t200', 0))?.n, 0);
  p.desk.came({ t: 'open', i: 'id1' });
  for (const m of ['t201', 't1', 't999']) assert.equal((await ask(m, 0))?.n, 0, m);
  assert.deepEqual(p.did, []);
  const [a, b] = [await ask('t200', 0), await ask('t200', 1)];
  assert.equal(a?.n, 2);
  assert.equal(Buffer.from(a!.d + b!.d, 'base64').length, PHOTO_PART);
  assert.deepEqual(p.did, ['photo contact:anna t200']);
  assert.equal((await ask('t200', 2))?.n, 0);
  for (const k of [-1, 1.5, '0', undefined]) assert.equal(await ask('t200', k), undefined);
  // One the page would not show, one empty and one that cannot be read.
  p.chats.get('contact:anna')!.lines.push(line(202, { x: 'photo' }));
  for (const photo of [async () => ({ mime: 'image/svg+xml', bytes: new Uint8Array(9) }), async () => ({ mime: 'image/png', bytes: new Uint8Array() }), async () => null, async () => { throw new Error('no'); }]) {
    p.it.photo = photo;
    assert.equal((await ask('t202', 0))?.n, 0);
  }
});

test('closed, nothing more is told or taken, not even what was under way', async () => {
  const p = phone();
  p.take();
  let go: () => void = () => undefined;
  p.it.send = () => new Promise((resolve) => (go = resolve));
  p.desk.came({ t: 'send', i: 'id1', q: 'a', text: 'x' });
  p.desk.close();
  go();
  await settle();
  p.desk.came({ t: 'open', i: 'id1' });
  p.desk.came({ t: 'send', i: 'id1', q: 'b', text: 'y' });
  p.desk.look();
  p.desk.readOnly(true);
  await settle();
  assert.deepEqual(p.take(), []);
  assert.equal(p.did.length, 1);
});
