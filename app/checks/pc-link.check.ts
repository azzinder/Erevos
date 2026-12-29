// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The connection of «On a computer for a while» (lib/pc-link.ts), the phone's side: what it takes
// for a code, what it says of the phone, how messages go in parts, and how it ends when something
// fails: the page or the server silent, the connection cut midway, the same thing done twice.
/// <reference types="node" />
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import type { Connection, DataChannel, Rtc } from '../lib/call';
import { readQuick, type QuickMessage } from '../lib/link-quick';
import type { QuickUnsigned } from '../lib/link-nostr';
import { connectPc, joiner, parsePc, partsOf, type PcDeps, type PcLink, type PcWay } from '../lib/pc-link';
import { pageMissing } from '../lib/pc-page';
import type { CallRelay } from '../lib/relay';

const KEY = 'ab'.repeat(32);
const SECRET = 'cd'.repeat(16);
const LAN = 'a=candidate:1 1 udp 2122260223 192.168.1.20 40000 typ host';
const FAR = 'a=candidate:2 1 udp 1686052607 203.0.113.9 40001 typ srflx';
const SDP = `v=0\r\n${LAN}\r\n${FAR}\r\n`;

type Listener = (event: { data?: unknown }) => void;

function phone({ local = SDP, their = '192.168.1.30', sendFails = false, relayed = false } = {}) {
  const on = new Map<string, Listener[]>();
  const add = (type: string, listener: unknown) => void on.set(type, [...(on.get(type) ?? []), listener as Listener]);
  const fire = (type: string, event: { data?: unknown } = {}) => on.get(type)?.forEach((listener) => listener(event));
  const went: string[] = [];
  const wraps: { to: string; message: QuickUnsigned }[] = [];
  const it = { state: 'new', closed: 0, nostrClosed: 0, remote: '', config: null as unknown, their: null as string | null, take: (_: QuickMessage) => undefined as void };
  const data = { readyState: 'open', send: (v: string) => void went.push(v), close: () => undefined, addEventListener: add } as unknown as DataChannel;
  const connection = {
    iceGatheringState: 'complete',
    get connectionState() {
      return it.state;
    },
    localDescription: { sdp: local },
    createDataChannel: () => data,
    createOffer: async () => ({ type: 'offer', sdp: local }),
    setLocalDescription: async () => undefined,
    setRemoteDescription: async ({ sdp }: { sdp: string }) => void (it.remote = sdp),
    addEventListener: add,
    getStats: async () =>
      new Map<string, unknown>([
        ['p', { id: 'p', type: 'candidate-pair', nominated: true, state: 'succeeded', localCandidateId: 'l', remoteCandidateId: 'r' }],
        ['l', { id: 'l', networkType: 'wifi' }],
        ['r', { id: 'r', address: it.their ?? their, candidateType: relayed ? 'relay' : 'host' }],
      ]),
    close: () => void it.closed++,
  } as unknown as Connection;
  const rtc = { connect: (config: unknown) => ((it.config = config), connection) } as unknown as Rtc;
  const open = async (_: string, take: (message: QuickMessage) => void) => {
    it.take = take;
    return {
      key: 'ef'.repeat(32),
      send: async (to: string, message: QuickUnsigned) => {
        if (sendFails) throw new Error('No Nostr server took it.');
        wraps.push({ to, message });
      },
      close: () => void it.nostrClosed++,
    };
  };
  return { it, rtc, open, fire, went, wraps };
}

const code = { nostr: KEY, secret: SECRET };
const settle = (ms = 10) => new Promise((resolve) => setTimeout(resolve, ms));
const answer = (sdp = SDP): QuickMessage => ({ t: 'pc', s: SECRET, sdp });

// What the connection told, and the messages of the page it handed on.
let told: { stage: string; way: PcWay | null; end: string | null; error: unknown; came: Record<string, unknown>[] };
let link: PcLink | null = null;
function start(_: typeof code, deps: PcDeps): PcLink {
  const mine: typeof told = (told = { stage: 'asking', way: null, end: null, error: null, came: [] });
  link = connectPc(code, deps, {
    finding: () => void (mine.stage = 'finding'),
    on: (way) => void ((mine.stage = 'on'), (mine.way = way)),
    way: (way) => void (mine.way = way),
    came: (message) => void mine.came.push(message),
    down: (why, error) => void ((mine.stage = 'ended'), (mine.end = why), (mine.error = error)),
  });
  return link;
}
const stop = () => link?.close();
const fast = { settle: 1, look: 5 };

afterEach(stop);

test('only the page’s own code is taken', () => {
  assert.deepEqual(parsePc(` erevos://pc?n=${KEY.toUpperCase()}&s=${SECRET} `), code);
  for (const bad of [`erevos://link?n=${KEY}&s=${SECRET}`, `erevos://pc?n=${KEY}`, `erevos://pc?n=${KEY.slice(1)}&s=${SECRET}`, `erevos://pc?n=${KEY}&s=${SECRET}&x=1`, '']) assert.equal(parsePc(bad), null, bad);
});

test('a description in a wrap is read only in shape, and with the code’s secret', () => {
  const text = JSON.stringify({ v: 1, t: 'pc', s: SECRET, sdp: SDP, to: KEY });
  assert.deepEqual(readQuick(text, SECRET), { t: 'pc', s: SECRET, sdp: SDP, to: KEY });
  assert.equal(readQuick(text, '00'.repeat(16)), null);
  assert.equal(readQuick(JSON.stringify({ v: 1, t: 'pc', s: SECRET, sdp: 'nope' }), SECRET), null);
  assert.equal(readQuick(JSON.stringify({ v: 1, t: 'pc', s: SECRET, sdp: SDP, to: 'nope' }), SECRET), null);
});

test('the phone asks no helper, and says and tries only addresses of the local network', async () => {
  const p = phone();
  const one = start(code, p);
  await settle();
  assert.deepEqual(p.it.config, { iceServers: [], iceTransportPolicy: 'all' });
  const said = p.wraps[0].message as { t: 'pc'; sdp: string; to?: string };
  assert.equal(p.wraps[0].to, KEY);
  assert.match(said.sdp, /192\.168\.1\.20/);
  assert.doesNotMatch(said.sdp, /203\.0\.113\.9/);
  one.send({ t: 'early' });
  p.it.take(answer());
  await settle();
  assert.equal(told.stage, 'finding');
  assert.match(p.it.remote, /192\.168\.1\.20/);
  assert.doesNotMatch(p.it.remote, /203\.0\.113\.9/);
  assert.equal(p.it.nostrClosed, 1);
  // Nothing of the page's is taken before the way is known.
  p.fire('open');
  p.fire('message', { data: '.{"t":"early"}' });
  await settle();
  assert.equal(told.stage, 'on');
  assert.equal(told.way, 'local');
  p.fire('message', { data: '.{"t":"ping"}' });
  assert.deepEqual(told.came, [{ t: 'ping' }]);
  one.send({ t: 'pong' });
  one.close({ t: 'bye', why: 'stopped' });
  one.send({ t: 'late' });
  one.close({ t: 'bye', why: 'again' });
  assert.deepEqual(p.went, ['.{"t":"pong"}', '.{"t":"bye","why":"stopped"}']);
  // The last word has a moment to leave.
  assert.equal(p.it.closed, 0);
  await settle(350);
  assert.equal(p.it.closed, 1);
  p.fire('close');
  assert.equal(told.end, null);
});

test('done twice: a second answer changes nothing', async () => {
  const p = phone();
  start(code, p);
  await settle();
  p.it.take(answer());
  p.it.take(answer(`v=0\r\n${LAN.replace('.20', '.66')}\r\n`));
  await settle();
  assert.doesNotMatch(p.it.remote, /192\.168\.1\.66/);
});

test('a message goes whole, in parts, and one too long or cut midway is let go', () => {
  const text = JSON.stringify({ t: 'x', w: `${'α'.repeat(999)}😀${'β'.repeat(3000)}` });
  for (const size of [1000, 1007, 1008, 1009, 5000]) {
    const parts = partsOf(text, size);
    assert.ok(parts.every((part) => part.length <= size + 1 && !/[\ud800-\udbff]$/.test(part)));
    const got: unknown[] = [];
    const join = joiner((message) => got.push(message));
    parts.forEach(join);
    assert.deepEqual(got, [JSON.parse(text)]);
  }
  const got: unknown[] = [];
  const join = joiner((message) => got.push(message), 50);
  for (const part of [`+${'x'.repeat(40)}`, `+${'x'.repeat(40)}`, '.x', '.{"t":1}', 7, '', '?{"t":2}', '.[1]', '.null', '.{"t":', '+{"t"', '.:3}']) join(part);
  assert.deepEqual(got, [{ t: 1 }, { t: 3 }]);
});

test('stopped before the introduction opened, nothing is sent', async () => {
  const p = phone();
  start(code, p);
  stop();
  await settle();
  assert.equal(p.wraps.length, 0);
  assert.equal(p.it.nostrClosed, 1);
  assert.equal(p.it.closed, 1);
});

test('a page that never answers, one not found and one gone silent each end it', async () => {
  const waits = { ...fast, answer: 30, find: 30, silent: 30 };
  let p = phone();
  start(code, { ...p, waits });
  await settle(60);
  assert.equal(told.end, 'answer');
  p = phone();
  start(code, { ...p, waits });
  await settle();
  p.it.take(answer());
  await settle(60);
  assert.equal(told.end, 'find');
  p = phone();
  start(code, { ...p, waits });
  await settle();
  p.it.take(answer());
  p.fire('open');
  await settle(60);
  assert.equal(told.end, 'cut');
  assert.equal(p.it.closed, 1);
});

test('a page that keeps talking is not taken for a silent one', async () => {
  const p = phone();
  start(code, { ...p, waits: { ...fast, silent: 80 } });
  await settle();
  p.it.take(answer());
  p.fire('open');
  for (let n = 0; n < 6; n++) {
    await settle(25);
    p.fire('message', { data: '.{"t":"ping"}' });
  }
  assert.equal(told.stage, 'on');
  await settle(120);
  assert.equal(told.end, 'cut');
});

test('a way that turns out to go to the internet is closed, as is one that fails', async () => {
  let p = phone({ their: '203.0.113.9' });
  start(code, p);
  await settle();
  p.it.take(answer());
  p.fire('open');
  await settle();
  assert.equal(told.end, 'far');
  p = phone({ sendFails: true });
  start(code, p);
  await settle();
  assert.equal(told.end, 'failed');
  assert.match(String(told.error), /No Nostr server took it/);
  p = phone({ local: `v=0\r\n${FAR}\r\n` });
  start(code, p);
  await settle();
  assert.equal(told.end, 'find');
  assert.equal(p.wraps.length, 0);
});

test('with the app’s VPN on nothing is sent, and it says why', async () => {
  const p = phone();
  start(code, { ...p, rtc: { connect: () => { throw new Error('Not while the VPN of the app is on.'); } } as unknown as Rtc });
  await settle();
  assert.equal(told.end, 'failed');
  assert.match(String(told.error), /VPN/);
  assert.equal(p.wraps.length, 0);
});

const TURN: CallRelay = { urls: ['turn:calls.example:3478'], username: '1798400000:x', credential: 'secret' };
const RELAYED = 'a=candidate:3 1 udp 41885439 198.51.100.7 50000 typ relay raddr 203.0.113.9 rport 40001';
const BOTH = `v=0\r\nc=IN IP4 203.0.113.9\r\n${LAN}\r\n${FAR}\r\n${RELAYED}\r\n`;
const server = async () => ({ page: TURN, phone: TURN });

test('with a call server the page gets it in the wrap, and neither side’s internet address is said', async () => {
  const p = phone({ local: BOTH });
  start(code, { ...p, server });
  await settle();
  assert.deepEqual(p.it.config, { iceServers: [TURN], iceTransportPolicy: 'all' });
  const said = p.wraps[0].message as { sdp: string; turn?: unknown };
  assert.deepEqual(said.turn, TURN);
  assert.match(said.sdp, /192\.168\.1\.20/);
  assert.match(said.sdp, /198\.51\.100\.7/);
  assert.doesNotMatch(said.sdp, /203\.0\.113\.9/);
  // Of theirs, only an address at the same call server is tried, not one at any other.
  p.it.take(answer(`${BOTH}${RELAYED.replace('198.51.100.7', '198.51.100.8')}\r\n`));
  await settle();
  assert.match(p.it.remote, /198\.51\.100\.7/);
  assert.doesNotMatch(p.it.remote, /203\.0\.113\.9|198\.51\.100\.8/);
});

test('it says which way it goes, and when that changes', async () => {
  const p = phone({ local: BOTH, their: '198.51.100.7' });
  start(code, { ...p, server, waits: fast });
  await settle();
  p.it.take(answer(BOTH));
  p.fire('open');
  await settle();
  assert.equal(told.stage, 'on');
  assert.equal(told.way, 'server');
  p.it.their = '192.168.1.30';
  await settle(30);
  assert.equal(told.way, 'local');
  p.it.their = '203.0.113.9';
  await settle(30);
  assert.equal(told.end, 'far');
});

test('under a VPN of the whole phone, with no address on the Wi-Fi, the call server alone is enough', async () => {
  const p = phone({ local: `v=0\r\n${FAR}\r\n${RELAYED}\r\n`, relayed: true });
  start(code, { ...p, server, waits: fast });
  await settle();
  assert.equal(p.wraps.length, 1);
  p.it.take(answer(BOTH));
  p.fire('open');
  await settle();
  assert.equal(told.way, 'server');
});

test('a server that is silent, fails, has none or gives no address leaves the Wi-Fi alone', async () => {
  const ways: (() => Promise<{ page: CallRelay; phone: CallRelay } | null>)[] = [() => new Promise(() => undefined), () => Promise.reject(new Error('no')), async () => null];
  for (const none of ways) {
    const p = phone({ local: BOTH });
    start(code, { ...p, server: none, waits: { server: 20 } });
    await settle(50);
    assert.deepEqual(p.it.config, { iceServers: [], iceTransportPolicy: 'all' });
    assert.equal('turn' in p.wraps[0].message, false);
    stop();
  }
  const p = phone();
  start(code, { ...p, server });
  await settle();
  assert.equal('turn' in p.wraps[0].message, false);
});

test('through the app’s VPN the page is told the server’s own address, not the port lent to this phone', async () => {
  const p = phone({ local: BOTH });
  const lent: CallRelay = { ...TURN, urls: ['turn:127.0.0.1:41000?transport=tcp'], vpn: true };
  start(code, { ...p, server: async () => ({ page: TURN, phone: lent }) });
  await settle();
  assert.deepEqual((p.it.config as { iceServers: { urls: string[] }[] }).iceServers[0].urls, lent.urls);
  assert.deepEqual((p.wraps[0].message as { turn?: unknown }).turn, TURN);
});

test('stopped while the server is asked, no connection is made', async () => {
  const p = phone({ local: BOTH });
  start(code, { ...p, server: () => new Promise((resolve) => setTimeout(() => resolve({ page: TURN, phone: TURN }), 20)) });
  await settle();
  stop();
  await settle(40);
  assert.equal(p.it.config, null);
  assert.equal(p.wraps.length, 0);
});

test('a call server in a wrap is taken only in shape', () => {
  const read = (turn: unknown) => (readQuick(JSON.stringify({ v: 1, t: 'pc', s: SECRET, sdp: SDP, turn }), SECRET) as { turn?: unknown }).turn;
  assert.deepEqual(read({ ...TURN, more: 1 }), TURN);
  assert.deepEqual(read({ ...TURN, urls: ['https://x', 7, 'turns:calls.example:443'] }), { ...TURN, urls: ['turns:calls.example:443'] });
  for (const bad of [null, 'x', [], {}, { ...TURN, urls: [] }, { ...TURN, urls: 'turn:x' }, { ...TURN, username: 1 }, { urls: TURN.urls }]) assert.equal(read(bad), undefined);
});

test('the phone says the page is not there only where its server has none', async () => {
  const says = (status: number, type = 'text/javascript') => (async () => new Response(null, { status, headers: { 'content-type': type } })) as typeof fetch;
  assert.equal(await pageMissing(says(404)), true);
  assert.equal(await pageMissing(says(200)), false);
  // A server with an older web app gives the app's page for any address it does not know.
  assert.equal(await pageMissing(says(200, 'text/html; charset=utf-8')), true);
  let asked = '';
  await pageMissing((async (url: string) => ((asked = url), new Response(null))) as unknown as typeof fetch);
  assert.match(asked, /\/pc\/pc\.js$/);
  assert.equal(await pageMissing(says(502)), false);
  assert.equal(await pageMissing((async () => { throw new Error('offline'); }) as typeof fetch), false);
  assert.equal(await pageMissing((() => new Promise(() => undefined)) as unknown as typeof fetch, 10), false);
});
