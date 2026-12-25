// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The home relay every space takes by itself (lib/pair.ts, lib/spare.ts), against two real relays
// and the real core: a phone that came with no invite has one, straight, in a few looks; all of it
// through Tor in INVISIBLE, with not one connection of the phone's own; and what may go wrong on the
// way: a home relay that says nothing, one that goes in the middle, two looks at once, a token taken
// out, another space opened meanwhile. Skipped, with a note, when either build is missing.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer, type Server, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, afterEach, before, beforeEach, test } from 'node:test';

import { setCore, type Core } from '../lib/core';
import { couponStep } from '../lib/coupons';
import { randomBytes } from '../lib/crypto';
import { createQueue, forgetRelayKeys, fromHex, newPhoneToken, relayKey, sendMessage, setThroughTor, takeOpenPlace, toHex, type Relay } from '../lib/relay';
import { askSpareAgain, besideDone, forgetSpare, homeRelays, lookAtSpare, setSpareRelays, silentNow, spaceSpare, spareBackup, withBackup, type SpareStore } from '../lib/spare';
import { leaveTor } from '../lib/tor';
import type { Spare } from '../lock/e2e-data';
import { setCurrentSpace } from '../lock/keys';
import { EMPTY_SPACE, loadSpaceData, saveSpaceData, type SpaceData } from '../lock/space-data';
import './files-memory';
import { ready, relayNote, startRelay, stopRelay } from './real-relay';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const binary = new URL('../../target/debug/erevos-relay', import.meta.url).pathname;
const go = ready && existsSync(built);
relayNote('the checks of the home relay taken by itself');
if (ready && !go) console.log('Skipping the checks of the home relay taken by itself: build the core first (node checks/build-core.mjs)');

let core: Core;
let dir = '';
let key = '';
let openKey = '';
let issuers = '';
let own = '';
let home = '';
let homeTokens = '';
const servers: Server[] = [];

// Each connection the phone opens itself, by its address; those of the core's Tor are not among them.
const straight: string[] = [];
const Real = globalThis.WebSocket;
class Counted extends Real {
  constructor(url: string | URL, protocols?: string | string[]) {
    super(url, protocols);
    straight.push(String(url));
  }
}

before(async () => {
  if (!go) return;
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  core = Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core;
  dir = mkdtempSync(join(tmpdir(), 'erevos-home-auto-'));
  key = join(dir, 'coupon.key');
  execFileSync(binary, ['new-coupon-key', key], { stdio: 'ignore' });
  openKey = join(dir, 'coupon-open.key');
  execFileSync(binary, ['new-coupon-key', openKey], { stdio: 'ignore' });
  issuers = join(dir, 'issuers');
  writeFileSync(issuers, `${readFileSync(`${key}.pub`, 'utf8')}open ${readFileSync(`${openKey}.pub`, 'utf8')}`);
  homeTokens = join(dir, 'home.tokens');
  home = await startHome(homeTokens);
  own = await startOwn(home);
  globalThis.WebSocket = Counted as typeof WebSocket;
});

after(() => {
  globalThis.WebSocket = Real;
  for (const server of servers) server.close();
});

beforeEach(() => {
  if (go) setCore(core);
  straight.length = 0;
});

afterEach(() => {
  leaveTor();
  forgetSpare();
  forgetRelayKeys();
});

let count = 0;

// A home relay, which takes the coupons and gives no open places.
async function startHome(tokens: string): Promise<string> {
  writeFileSync(tokens, '');
  return startRelay(true, '', false, { EREVOS_RELAY_TOKENS: tokens, EREVOS_RELAY_COUPON_ISSUERS: issuers, EREVOS_RELAY_LEND: '' });
}

// The space's relay, open to all, which signs them and names `pair`.
async function startOwn(pair: string): Promise<string> {
  const tokens = join(dir, `own-${count++}.tokens`);
  writeFileSync(tokens, '');
  return startRelay(true, '', false, {
    EREVOS_RELAY_TOKENS: tokens,
    EREVOS_RELAY_OPEN: 'on',
    EREVOS_RELAY_OPEN_PER_ADDRESS: '50',
    EREVOS_RELAY_COUPON_KEY: key,
    EREVOS_RELAY_COUPON_OPEN_KEY: openKey,
    EREVOS_RELAY_PAIR: pair,
    EREVOS_RELAY_LEND: '',
  });
}

// A server that takes connections and never says a word.
async function silent(): Promise<string> {
  const sockets = new Set<Socket>();
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on('error', () => undefined);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const close = server.close.bind(server);
  server.close = ((done?: () => void) => {
    sockets.forEach((socket) => socket.destroy());
    return close(done);
  }) as typeof server.close;
  servers.push(server);
  return `ws://127.0.0.1:${(server.address() as { port: number }).port}`;
}

// A space of a phone that came with no invite: a free place on `url`, and nothing else.
async function newSpace(url = own, patch: Partial<SpaceData> = {}): Promise<SpareStore & { now: () => SpaceData }> {
  const { token } = await takeOpenPlace(url);
  let data: SpaceData = { ...EMPTY_SPACE, url, token, ...patch };
  return { of: {}, space: true, load: async () => data, update: async (change) => void (data = { ...data, ...change }), now: () => data };
}

const said: (Spare | null)[] = [];
const e2e = { setSpare: (spare: Spare | null) => void said.push(spare) };
const got: string[] = [];
const take = async (bytes: Uint8Array) => void got.push(new TextDecoder().decode(bytes));

// One look, and what goes on beside it; then how long the look itself took.
async function look(store: SpareStore, down = false): Promise<number> {
  const from = Date.now();
  await lookAtSpare(e2e, take, () => false, store, down);
  const took = Date.now() - from;
  await besideDone(store);
  return took;
}

const lines = (file: string) => readFileSync(file, 'utf8').split('\n').filter((line) => line.trim());

test('a phone that came with no invite has a home relay by itself, straight, and takes what comes there', { skip: !go }, async () => {
  const store = await newSpace();
  const before = lines(homeTokens).length;
  await look(store);
  const { spare } = store.now();
  assert.equal(spare.url, home);
  assert.equal(spare.auto, true);
  assert.equal(spare.tor, undefined);
  assert.ok(spare.token && spare.coupon && spare.queue);
  assert.equal(spare.pending, undefined);
  assert.equal(lines(homeTokens).length, before + 1);
  // The next look says it to contacts, and sends go through it.
  await look(store);
  assert.equal(said.at(-1)?.sender, spare.queue.senderHex);
  assert.ok(said.at(-1)?.relayKey);
  assert.equal(spareBackup(store)?.url, home);
  // While the space's own relay answers it is not asked again at once; once it does not, it is.
  got.length = 0;
  await sendMessage({ url: home, token: spare.token }, fromHex(spare.queue.senderHex), new TextEncoder().encode('while yours was down'));
  await look(store);
  await look(store);
  assert.deepEqual(got, []);
  askSpareAgain(store);
  await look(store, true);
  await look(store, true);
  assert.deepEqual(got, ['while yours was down']);
});

test('looks at once, and a start again, take one place there, not two', { skip: !go }, async () => {
  const store = await newSpace();
  const before = lines(homeTokens).length;
  await Promise.all([look(store), look(store), look(store)]);
  const first = store.now().spare;
  // Erevos starts again: nothing is kept in memory.
  forgetSpare();
  const again: SpareStore = { ...store, of: {} };
  await look(again);
  await look(again);
  assert.deepEqual(store.now().spare, first);
  assert.equal(lines(homeTokens).length, before + 1);
});

test('a home relay that says nothing holds up no look, and is not asked again at each', { skip: !go }, async () => {
  const mute = await silent();
  const store = await newSpace(await startOwn(mute));
  // Taken from the pair first, then the ask that is never answered.
  const looks: number[] = [];
  for (let i = 0; i < 5; i++) {
    const from = Date.now();
    await lookAtSpare(e2e, take, () => false, store);
    looks.push(Date.now() - from);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.ok(Math.max(...looks) < 1000, `looks took ${looks.join(', ')} ms`);
  assert.equal(store.now().spare.url, mute);
  assert.ok(straight.filter((url) => url.startsWith(mute)).length <= 1, 'one ask under way, not one for each look');
  assert.equal(said.at(-1), null);
  assert.equal(spareBackup(store), undefined);
});

test('a space whose own relay went away keeps the coupon it signed, and takes its place with it', { skip: !go }, async () => {
  const mine = await startOwn(home);
  const store = await newSpace(mine);
  // Cut short after its relay signed: the coupon is kept, not taken yet.
  const primary: Relay = { url: mine, token: store.now().token };
  const bare = { url: home, token: '', queue: null, auto: true };
  const signed = await couponStep(bare, primary, Date.now(), Math.random, false, false);
  assert.ok(signed.next?.pending);
  await store.update({ spare: signed.next! });
  await stopRelay(mine);
  await look(store, true);
  // The pair could not be asked, and nothing was lost: the place it has a coupon for is taken.
  assert.equal(store.now().spare.token, signed.next!.pending!.token);
  assert.ok(store.now().spare.queue);
});

test('a home relay down as it is taken is tried again, and taken once it is back', { skip: !go }, async () => {
  const tokens = join(dir, 'gone.tokens');
  const gone = await startHome(tokens);
  const store = await newSpace(await startOwn(gone));
  await stopRelay(gone);
  await look(store);
  assert.equal(store.now().spare.url, gone);
  assert.equal(store.now().spare.token, '');
  assert.equal(silentNow(gone), true);
  // The relay names another one now: the space follows it.
  await store.update({ url: own, token: (await takeOpenPlace(own)).token });
  askSpareAgain(store);
  await look(store);
  assert.equal(store.now().spare.url, home);
  assert.ok(store.now().spare.queue);
});

test('a token the home relay takes no more is taken anew, and the queue stays', { skip: !go }, async () => {
  const store = await newSpace(await startOwn(home));
  await look(store);
  const first = store.now().spare;
  // Its key is known, so the channel says that the token is refused.
  await relayKey({ url: home, token: first.token });
  const kept = readFileSync(homeTokens, 'utf8');
  writeFileSync(homeTokens, '');
  try {
    forgetSpare(store);
    askSpareAgain(store);
    await look(store);
    assert.equal(store.now().spare.token, '');
    assert.deepEqual(store.now().spare.queue, first.queue);
  } finally {
    writeFileSync(homeTokens, kept);
  }
});

test('set to go only through Tor, or turned off, while it is being taken straight: what was taken is let go of', { skip: !go }, async () => {
  for (const change of [
    (store: SpareStore) => setSpareRelays([{ url: home, token: '', tor: true }], store),
    (store: SpareStore) => store.update({ homeOff: true }),
  ]) {
    const store = await newSpace();
    const { update } = store;
    let changed = false;
    // As its owner saves the screen right after the coupon was signed and kept.
    store.update = async (patch) => {
      await update(patch);
      if (changed || !patch.spare?.pending) return;
      changed = true;
      await change(store);
    };
    await look(store);
    assert.ok(changed);
    await look(store);
    const { spare } = store.now();
    assert.equal(spare.token, '');
    assert.equal(spare.queue, null);
    assert.equal(spare.pending, undefined);
    assert.equal(spareBackup(store), undefined);
  }
});

// The core's Tor, going on to the real relays over connections of its own.
function withTor(seen: string[]): Core {
  const lines_ = new Map<number, WebSocket>();
  let next = 1;
  const open = (url: string, token: string, channel: boolean) =>
    new Promise<Uint8Array>((resolve, reject) => {
      seen.push(url);
      const hex = toHex(new TextEncoder().encode(token));
      const socket = new Real(url, channel ? ['erevos-channel'] : token ? ['erevos', `erevos-token.${hex}`] : []);
      socket.binaryType = 'arraybuffer';
      socket.onerror = () => reject(new Error('cannot reach it'));
      socket.onopen = () => {
        const id = next++;
        lines_.set(id, socket);
        resolve(Uint8Array.of(0, 0, 0, 0, 0, 0, 0, id));
      };
    });
  const call = (id: Uint8Array, bytes: Uint8Array) =>
    new Promise<Uint8Array>((resolve, reject) => {
      const socket = lines_.get(id[7])!;
      socket.onmessage = (event) => resolve(new Uint8Array(event.data as ArrayBuffer));
      socket.onclose = () => reject(new Error('the relay closed the connection'));
      socket.send(bytes);
    });
  const close = (id: Uint8Array) => lines_.get(id[7])?.close();
  return {
    ...core,
    // Without channels, whose subprotocols are the core's own: every ask is a plain one here.
    relayChannelKeys: undefined,
    torStart: async () => undefined,
    torStop: async () => undefined,
    torStatus: async () => JSON.stringify({ text: 'ready', ready: true }),
    torOpen: (url: string, token: string) => open(url, token, false),
    torOpenOn: (url: string, token: string) => open(url, token, false),
    torCall: call,
    torClose: async (id: Uint8Array) => {
      close(id);
      return new Uint8Array(0);
    },
    torRequest: async (url: string, token: string, bytes: Uint8Array) => {
      const id = await open(url, token, false);
      try {
        return await call(id, bytes);
      } finally {
        close(id);
      }
    },
  } as unknown as Core;
}

test('in INVISIBLE every step goes through Tor, none straight, and each some time after the one before', { skip: !go }, async (t) => {
  const store = await newSpace(own, { tor: 'all' });
  const tor: string[] = [];
  setCore(withTor(tor));
  setThroughTor('all');
  straight.length = 0;
  await look(store);
  assert.deepEqual(straight, []);
  // The pair asked of its own relay, and its issuers of the home relay, though they were said straight in SPEED before.
  assert.ok(tor.some((url) => url.startsWith(own)) && tor.some((url) => url.startsWith(home)));
  assert.equal(store.now().spare.url, home);
  assert.equal(store.now().spare.tor, undefined, 'as the space goes, not of its own');
  assert.equal(store.now().spare.token, '');
  // The relay signs minutes later, and the coupon is taken later still.
  const now = Date.now();
  t.mock.timers.enable({ apis: ['Date'], now: now + 16 * 60_000 });
  await look(store);
  assert.ok(store.now().spare.pending);
  t.mock.timers.setTime(now + 80 * 60_000);
  await look(store);
  assert.ok(store.now().spare.token && store.now().spare.queue);
  assert.equal(spareBackup(store)?.tor, true);
  assert.deepEqual(straight, []);
});

test('chosen after, INVISIBLE takes the home relay it has through Tor from then on, and SPEED straight again', { skip: !go }, async () => {
  const store = await newSpace();
  await look(store);
  const had = store.now().spare;
  assert.equal(spareBackup(store)?.tor, undefined);
  const sends = withBackup({ url: own }, spareBackup(store));
  const tor: string[] = [];
  setCore(withTor(tor));
  setThroughTor('all');
  await store.update({ tor: 'all', direct: false });
  straight.length = 0;
  // What the looks kept from before goes through Tor at once.
  await createQueue(sends.backup!);
  assert.deepEqual(straight, []);
  askSpareAgain(store);
  await look(store);
  assert.deepEqual(straight, []);
  assert.deepEqual(store.now().spare, had, 'the same place and queue');
  const through = withBackup(sends, spareBackup(store));
  assert.equal(through.backup?.tor, true);
  // The space closed, and Tor was left: what it had under way still never goes straight.
  setThroughTor('off');
  await createQueue(through.backup!);
  assert.deepEqual(straight, []);
  await store.update({ tor: 'off', direct: true });
  askSpareAgain(store);
  await look(store);
  assert.equal(withBackup(through, spareBackup(store)).backup?.tor, undefined);
  assert.ok(straight.length > 0);
});

test('INVISIBLE with no Tor in the build takes none, and asks nobody', { skip: !go }, async () => {
  const store = await newSpace(own, { tor: 'all' });
  setThroughTor('all');
  straight.length = 0;
  await look(store);
  assert.equal(store.now().spare.url, '');
  assert.deepEqual(straight, []);
});

test('the space closed as its home relay is taken in INVISIBLE: its own relay is not asked straight', { skip: !go }, async () => {
  const store = await newSpace(own, { tor: 'all' });
  setCore(withTor([]));
  // Tor was left, as it is when the space closes.
  setThroughTor('off');
  straight.length = 0;
  await look(store);
  assert.deepEqual(straight, []);
  assert.equal(store.now().spare.url, '');
});

test('turned off, the one taken goes and none is taken again; one of the owner’s own stays', { skip: !go }, async () => {
  const store = await newSpace();
  await look(store);
  await store.update({ homeOff: true });
  await look(store);
  assert.equal(store.now().spare.url, '');
  assert.equal(said.at(-1), null);
  assert.equal(spareBackup(store), undefined);
  askSpareAgain(store);
  await look(store);
  assert.equal(store.now().spare.url, '');
  const typed = { url: await startRelay(true), token: '', queue: null };
  await store.update({ homeOff: false, spare: typed });
  askSpareAgain(store);
  await look(store);
  assert.equal(store.now().spare.url, typed.url);
  assert.ok(store.now().spare.queue);
});

test('saved on its screen as it was, it stays the one taken, with its place; set to go only through Tor, it starts anew there', { skip: !go }, async () => {
  const store = await newSpace();
  await look(store);
  const had = store.now().spare;
  await setSpareRelays([{ url: home, token: '' }], store);
  assert.deepEqual(store.now().spare, had);
  await setSpareRelays([{ url: home, token: '', tor: true }], store);
  // Nothing of what both relays saw it take straight: not the token, the coupon or the queue.
  assert.deepEqual(store.now().spare, { url: home, token: '', queue: null, tor: true, auto: true });
  // Once it has a place through Tor, saved as it is or straight again it keeps that.
  const anew = { ...had, token: newPhoneToken(), queue: { recipientHex: 'aa'.repeat(16), senderHex: 'bb'.repeat(16) } };
  await store.update({ spare: { ...anew, tor: true } });
  await setSpareRelays([{ url: home, token: '', tor: true }], store);
  assert.deepEqual(store.now().spare, { ...anew, tor: true });
  await setSpareRelays([{ url: home, token: '', tor: false }], store);
  assert.deepEqual(store.now().spare, anew);
  // A token typed: the owner's own from then on.
  await setSpareRelays([{ url: home, token: 'typed' }], store);
  assert.equal(homeRelays(store.now().spare)[0].auto, undefined);
  assert.equal(store.now().spare.coupon, undefined);
});

test('another space opened as this one’s home relay is taken: each keeps its own', { skip: !go }, async () => {
  const keys = [randomBytes(32), randomBytes(32)];
  for (const [space, sealed] of keys.entries()) await saveSpaceData(space, sealed, { ...EMPTY_SPACE, url: own, token: (await takeOpenPlace(own)).token });
  setCurrentSpace(0, keys[0]);
  const first = spaceSpare();
  await lookAtSpare(e2e, take, () => false, first);
  setCurrentSpace(1, keys[1]);
  await besideDone(first);
  assert.ok((await loadSpaceData(0, keys[0])).spare.token);
  assert.equal((await loadSpaceData(1, keys[1])).spare.url, '');
  const second = spaceSpare();
  await lookAtSpare(e2e, take, () => false, second);
  await besideDone(second);
  const [one, two] = [(await loadSpaceData(0, keys[0])).spare, (await loadSpaceData(1, keys[1])).spare];
  assert.ok(one.token && two.token && one.token !== two.token);
  assert.notEqual(one.queue?.recipientHex, two.queue?.recipientHex);
});

test('a space from before takes one with nothing done; off since then stays off, and Tor turned on then stays', async () => {
  const sealed = randomBytes(32);
  const from = async (data: Record<string, unknown>) => {
    await saveSpaceData(2, sealed, { ...EMPTY_SPACE, ...data } as SpaceData);
    return loadSpaceData(2, sealed);
  };
  const { homeOff: _off, homeTor: _tor, ...before } = EMPTY_SPACE;
  // As 3.0.1 kept it, never touched or turned off: the two were kept the same.
  const plain = await from({ ...before, homeOff: undefined, homeTor: undefined, pairHome: false });
  assert.equal(plain.homeOff, false);
  assert.equal(plain.homeTor, false);
  const chosen = await from({ ...before, homeOff: undefined, homeTor: undefined, pairHome: true });
  assert.equal(chosen.homeOff, false);
  assert.equal(chosen.homeTor, true);
  assert.equal((await from({ ...chosen })).homeTor, true);
  // Turned off, or Tor off again, from now on: kept through a restart.
  assert.equal((await from({ ...chosen, homeOff: true })).homeOff, true);
  assert.equal((await from({ ...chosen, homeTor: false })).homeTor, false);
  assert.equal(newPhoneToken().length, 64);
});
