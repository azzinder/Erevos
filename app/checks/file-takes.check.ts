// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A file goes on being taken once its chat is left (#307, lib/file-takes.ts): how far it is shows as
// the chat opens again, a second tap starts no second take, a server that goes silent or a cut
// leaves what came for the next try, and hidden chats that close stop theirs at once. The takes
// themselves against a real relay; skipped, with a note, without it. And the files of the other
// networks (lib/file-cache.ts): one fetch for each, seen as the chat opens again.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { connect, createServer, type Server, type Socket } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';

import { blobs } from './files-memory';
import { freePort, ready as relayReady, relayNote, startRelay } from './real-relay';
import { bytesSource, offerRef, readFile, room, sendFile, takeFile, TakeStoppedError } from '../lib/attachments';
import { randomBytes } from '../lib/crypto';
import { fileCache } from '../lib/file-cache';
import { groupTake, isTaking, onTakes, startTake, stopTakes, takesNow, takesPlace } from '../lib/file-takes';
import { takeGroupFile } from '../lib/group-media';
import type { Groups } from '../lib/groups';
import { PREFIX, type FileRef } from '../lock/attachment-files';
import { hiddenHolder } from '../lock/sealed-file';

relayNote('the takes that go on once a chat is left');

const SPACE = takesPlace({ holder: 'space', space: 0 });
const HIDDEN = takesPlace({ holder: hiddenHolder(0), space: 0 });
const PIECE = 1024 * 1024;
const tick = () => new Promise((done) => setTimeout(done, 0));

async function until(what: () => boolean, most = 10_000): Promise<void> {
  const end = Date.now() + most;
  while (!what()) {
    assert.ok(Date.now() < end, 'it did not happen in time');
    await new Promise((done) => setTimeout(done, 5));
  }
}

// A take the check ends by hand.
function held() {
  let end!: (taken: { file?: FileRef; state?: string }) => void;
  let say!: (state: string) => void;
  let stop!: AbortSignal;
  let runs = 0;
  const done = new Promise<{ file?: FileRef; state?: string }>((resolve) => (end = resolve));
  return {
    run: (s: (state: string) => void, signal: AbortSignal) => {
      runs++;
      say = s;
      stop = signal;
      return done;
    },
    end: (taken: { file?: FileRef; state?: string }) => end(taken),
    say: (state: string) => say(state),
    stop: () => stop,
    runs: () => runs,
  };
}

beforeEach(() => stopTakes());

test('a take goes on with no chat listening, shows as one opens again, and is started once', async () => {
  const seen: unknown[] = [];
  const take = held();
  const leave = onTakes(SPACE, (...what) => seen.push(what));
  assert.ok(startTake(SPACE, 'anna|t1', take.run));
  await tick();
  take.say('20%');
  take.say('20%');
  leave();
  take.say('40%');
  assert.deepEqual(seen, [['anna|t1', '0%', undefined], ['anna|t1', '20%', undefined]], 'the same percent is told once, and nothing after it was left');

  assert.deepEqual(takesNow(SPACE), { 'anna|t1': '40%' });
  assert.equal(startTake(SPACE, 'anna|t1', take.run), false, 'tapped again while it comes');
  assert.ok(startTake(SPACE, 'anna|t2', held().run), 'another of the same chat goes beside it');
  await tick();
  assert.equal(take.runs(), 1);

  const again: unknown[] = [];
  onTakes(SPACE, (...what) => again.push(what));
  const file = { id: 'f' } as FileRef;
  take.end({ file });
  await tick();
  assert.deepEqual(again, [['anna|t1', null, file]]);
  assert.equal(isTaking(SPACE, 'anna|t1'), false);
  assert.equal(takesNow(SPACE)['anna|t1'], undefined);
});

test('one that did not come while the chat was away says so as it opens, and can be tried again', async () => {
  const take = held();
  startTake(SPACE, 'x', take.run);
  await tick();
  take.end({ state: 'failed' });
  await tick();
  assert.deepEqual(takesNow(SPACE), { x: 'failed' });
  assert.ok(startTake(SPACE, 'x', held().run));
  assert.deepEqual(takesNow(SPACE), { x: '0%' });
  startTake(SPACE, 'y', () => Promise.reject(new Error('unforeseen')));
  await until(() => takesNow(SPACE).y === 'failed');
});

test("hidden chats that close stop theirs and the groups' there, leave nothing in memory, and no other place's stops", async () => {
  const [space, hidden, group] = [held(), held(), held()];
  const seen: string[] = [];
  onTakes(HIDDEN, (id) => seen.push(id));
  startTake(SPACE, 'a', space.run);
  startTake(HIDDEN, 'b', hidden.run);
  startTake(HIDDEN, groupTake('g', 'f'), group.run);
  await tick();
  seen.length = 0;
  stopTakes(HIDDEN);
  assert.ok(hidden.stop().aborted && group.stop().aborted);
  assert.deepEqual(takesNow(HIDDEN), {});
  assert.equal(space.stop().aborted, false);

  // Opened again before the stopped one ended: the next waits for it, so the two never write beside each other.
  const next = held();
  assert.ok(startTake(HIDDEN, 'b', next.run));
  await tick();
  assert.equal(next.runs(), 0);
  hidden.say('90%');
  assert.deepEqual(takesNow(HIDDEN), { b: '0%' });
  hidden.end({ file: { id: 'late' } as FileRef });
  await until(() => next.runs() === 1);
  assert.deepEqual(takesNow(HIDDEN), { b: '0%' }, 'what the stopped one ended with is not told');

  stopTakes();
  assert.ok(space.stop().aborted && next.stop().aborted, 'the space closed');
});

// A line to a relay that can go silent (the connection stays, and nothing comes), and be well again.
async function line(relay: string) {
  const port = await freePort();
  const open = new Set<Socket>();
  let silent = false;
  let asked = 0;
  const server = createServer((here) => {
    const there = connect(Number(new URL(relay).port), '127.0.0.1');
    for (const s of [here, there]) {
      open.add(s);
      s.on('error', () => undefined);
      s.on('close', () => {
        open.delete(s);
        here.destroy();
        there.destroy();
      });
    }
    here.on('data', (d) => {
      asked += d.length;
      there.write(d);
    });
    there.on('data', (d) => void (silent || here.write(d)));
  });
  await new Promise<void>((done) => server.listen(port, '127.0.0.1', done));
  lines.push(server);
  return { url: `ws://127.0.0.1:${port}`, silent: (on: boolean) => void (silent = on), asked: () => asked, open: () => open.size };
}
const lines: Server[] = [];
let relay = '';
before(async () => {
  if (relayReady) relay = await startRelay();
});
after(() => lines.forEach((s) => s.close()));

const five = randomBytes(room(PIECE) * 4 + 777);
const put = async (at: string) => offerRef({ ...(await sendFile({ url: relay }, bytesSource(five), { name: 'big.bin', mime: '', kind: 'file' })).offer, relay: at });
// Compared as one yes or no: told apart byte by byte, a failure here would fill the memory.
const whole = async (ref: FileRef) => Buffer.compare((await readFile(ref)) ?? new Uint8Array(), five) === 0;
const chunksOf = (ref: FileRef) => [...blobs.keys()].filter((name) => name.startsWith(`${PREFIX}${ref.id}-`)).length;
const taking = (url: string, ref: FileRef, stop?: AbortSignal, progress?: (n: number) => void) => takeFile({ url }, ref, progress, undefined, null, false, undefined, true, stop);

test('left while it comes and tapped twice, a file comes whole', { skip: !relayReady }, async () => {
  const way = await line(relay);
  const ref = await put(way.url);
  let runs = 0;
  let came: FileRef | undefined;
  const go = () => startTake(SPACE, 'big', async (say, stop) => {
    runs++;
    came = await taking(way.url, ref, stop, (n) => say(`${n}`));
    return { file: came };
  });
  const leave = onTakes(SPACE, (_id, state) => state === '2' && leave());
  assert.ok(go());
  await until(() => Number(takesNow(SPACE).big) >= 2);
  assert.equal(go(), false);
  await until(() => !isTaking(SPACE, 'big'));
  assert.equal(runs, 1);
  assert.equal(takesNow(SPACE).big, undefined, 'nothing failed');
  assert.ok(came && (await whole(came)));
});

test('stopped while the server is silent, it ends at once, asks for nothing more, and the next goes on from there', { skip: !relayReady }, async () => {
  const way = await line(relay);
  const ref = await put(way.url);
  const stop = new AbortController();
  const since = { at: 0 };
  const cut = taking(way.url, ref, stop.signal, (n) => {
    if (n !== 3) return;
    way.silent(true);
    setTimeout(() => {
      since.at = Date.now();
      stop.abort();
    }, 50);
  });
  await assert.rejects(cut);
  assert.ok(Date.now() - since.at < 1000, 'it does not wait for the server');
  assert.equal(chunksOf(ref), 3, 'what came stays, encrypted');
  const asked = way.asked();
  await new Promise((done) => setTimeout(done, 100));
  assert.ok(way.asked() - asked < 20, 'the goodbye of the connection at most');
  const before = way.asked();
  await assert.rejects(taking(way.url, ref, stop.signal), TakeStoppedError);
  assert.equal(way.asked(), before, 'one stopped before it began opens no connection');

  way.silent(false);
  const said: number[] = [];
  const taken = await taking(way.url, ref, undefined, (n) => void said.push(n));
  assert.deepEqual(said, [4, 5]);
  assert.ok(await whole(taken));
});

test('stopped as the last piece came, it is not told as taken, and the next try has it whole', { skip: !relayReady }, async () => {
  const way = await line(relay);
  const ref = await put(way.url);
  const stop = new AbortController();
  await assert.rejects(taking(way.url, ref, stop.signal, (n) => void (n === 5 && stop.abort())), TakeStoppedError);
  assert.equal(chunksOf(ref), 5);
  const said: number[] = [];
  assert.ok(await whole(await taking(way.url, ref, undefined, (n) => void said.push(n))));
  assert.deepEqual(said, [], 'nothing was fetched again');
});

test("a group's file stopped as its hidden chats close is written nowhere, and what came stays", { skip: !relayReady }, async () => {
  const way = await line(relay);
  const ref = await put(way.url);
  const groups = { hasFile: () => true, setFile: () => assert.fail('its chats are closed') } as unknown as Groups;
  for (const at of [2, 5]) {
    const stop = new AbortController();
    await assert.rejects(takeGroupFile(groups, 'g', { url: way.url }, ref, (n) => void (n === at && stop.abort()), false, stop.signal));
    assert.equal(chunksOf(ref), at);
  }
});

test("a group's file whose hidden chats close once it is whole is not written as taken", { skip: !relayReady }, async () => {
  const way = await line(relay);
  const ref = await put(way.url);
  const groups = { hasFile: () => true, setFile: () => assert.fail('its chats are closed') } as unknown as Groups;
  // Aborted as the take lets go of it, which is after its last look at it.
  const stop = { aborted: false, addEventListener: () => undefined, removeEventListener: () => void (stop.aborted = true) };
  await assert.rejects(takeGroupFile(groups, 'g', { url: way.url }, ref, undefined, false, stop as unknown as AbortSignal), TakeStoppedError);
  assert.equal(chunksOf(ref), 5);
});

test('the screens stop what hidden chats take as they close, and everything as the space closes', () => {
  const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const chat = source('app/chat.tsx');
  assert.match(chat, /return \(\) => \{\n      inChat\.current = false;\n      off\(\);\n      if \(hiddenKey\) stopTakes\(takes\);\n    \};/);
  // Closed while the owner was asked, or the relay was looked up: nothing starts that no one would stop.
  const order = (text: string, ...parts: string[]) => parts.reduce((from, part) => {
    const at = text.indexOf(part, from);
    assert.ok(at >= 0, part);
    return at;
  }, 0);
  order(chat, "act: 'file'", 'if (hiddenKey && !inChat.current) return;', 'startTake(takes, key');
  order(source('components/group-media.tsx'), 'async function take(', 'await groupsAt.relay()', 'if (groupsAt.hidden && !inGroup.current) return;', 'startTake(takes, key');
  const layout = source('app/_layout.tsx');
  const close = layout.slice(layout.indexOf('function closeSpace(): void {'));
  const end = close.slice(0, close.indexOf('\n}'));
  order(end, 'stopTakes();', 'setCurrentSpace(null);');
});

test("another network's file is fetched once however often it is asked for, and not kept once its chats closed", async () => {
  const cache = fileCache(1000);
  let fetches = 0;
  let come!: (bytes: Uint8Array) => void;
  let fail!: (error: Error) => void;
  const fetch = () => {
    fetches++;
    return new Promise<Uint8Array>((resolve, reject) => ([come, fail] = [resolve, reject]));
  };
  const first = cache.get('a', fetch);
  assert.ok(cache.going('a'));
  const second = cache.get('a', fetch);
  come(new Uint8Array(3));
  assert.equal(await first, await second);
  assert.equal(fetches, 1);
  await tick();
  assert.equal(cache.going('a'), false);
  assert.equal(cache.kept('a')?.length, 3);

  // One that did not come is not going any more, and is asked for again.
  const lost = cache.get('b', fetch);
  fail(new Error('cut'));
  await assert.rejects(lost);
  await tick();
  assert.equal(cache.going('b'), false);

  // Closed while it came, and asked for again after: the old one neither stays nor ends the new one.
  const old = cache.get('c', fetch);
  const oldCome = come;
  cache.clear();
  assert.equal(cache.going('c'), false);
  const fresh = cache.get('c', fetch);
  oldCome(new Uint8Array(5));
  assert.equal((await old).length, 5);
  await tick();
  assert.equal(cache.kept('c'), null);
  assert.ok(cache.going('c'));
  come(new Uint8Array(7));
  assert.equal((await fresh).length, 7);
  assert.equal(cache.kept('c')?.length, 7);
});
