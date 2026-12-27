// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The connection trial with a browser on a computer (lib/pc-trial.ts), the phone's side: what it
// takes for a code, what it says of the phone, and how it ends when something fails.
/// <reference types="node" />
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import type { Connection, DataChannel, Rtc } from '../lib/call';
import { readQuick, type QuickMessage } from '../lib/link-quick';
import type { QuickUnsigned } from '../lib/link-nostr';
import { parsePc, pcTrial, startPcTrial, stopPcTrial } from '../lib/pc-trial';

const KEY = 'ab'.repeat(32);
const SECRET = 'cd'.repeat(16);
const LAN = 'a=candidate:1 1 udp 2122260223 192.168.1.20 40000 typ host';
const FAR = 'a=candidate:2 1 udp 1686052607 203.0.113.9 40001 typ srflx';
const SDP = `v=0\r\n${LAN}\r\n${FAR}\r\n`;

type Listener = (event: { data?: unknown }) => void;

function phone({ local = SDP, their = '192.168.1.30', sendFails = false } = {}) {
  const on = new Map<string, Listener[]>();
  const add = (type: string, listener: unknown) => void on.set(type, [...(on.get(type) ?? []), listener as Listener]);
  const fire = (type: string, event: { data?: unknown } = {}) => on.get(type)?.forEach((listener) => listener(event));
  const went: string[] = [];
  const wraps: { to: string; message: QuickUnsigned }[] = [];
  const it = { state: 'new', closed: 0, nostrClosed: 0, remote: '', config: null as unknown, take: (_: QuickMessage) => undefined as void };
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
        ['r', { id: 'r', address: their }],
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

afterEach(() => stopPcTrial());

test('only the trial page’s own code is taken', () => {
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

test('the phone asks no helper, says and tries only addresses of the local network, and sends each number back', async () => {
  const p = phone();
  startPcTrial(code, p);
  await settle();
  assert.deepEqual(p.it.config, { iceServers: [], iceTransportPolicy: 'all' });
  const said = p.wraps[0].message as { t: 'pc'; sdp: string; to?: string };
  assert.equal(p.wraps[0].to, KEY);
  assert.match(said.sdp, /192\.168\.1\.20/);
  assert.doesNotMatch(said.sdp, /203\.0\.113\.9/);
  p.it.take(answer());
  await settle();
  assert.match(p.it.remote, /192\.168\.1\.20/);
  assert.doesNotMatch(p.it.remote, /203\.0\.113\.9/);
  assert.equal(p.it.nostrClosed, 1);
  p.fire('open');
  await settle();
  assert.equal(pcTrial()?.stage, 'on');
  assert.equal(pcTrial()?.net, 'wifi');
  p.fire('message', { data: '1' });
  p.fire('message', { data: 'x'.repeat(65) });
  p.fire('message', { data: new Uint8Array(3) });
  assert.deepEqual(p.went, ['1']);
  assert.equal(pcTrial()?.count, 1);
  stopPcTrial();
  assert.equal(pcTrial()?.end, 'stopped');
  assert.deepEqual(p.went, ['1', 'bye']);
  assert.equal(p.it.closed, 1);
});

test('done twice: a second answer changes nothing, and a second scan ends the first trial', async () => {
  const [first, second] = [phone(), phone()];
  startPcTrial(code, first);
  await settle();
  first.it.take(answer());
  first.it.take(answer(`v=0\r\n${LAN.replace('.20', '.66')}\r\n`));
  await settle();
  assert.doesNotMatch(first.it.remote, /192\.168\.1\.66/);
  startPcTrial(code, second);
  assert.equal(first.it.closed, 1);
  await settle();
  first.fire('close');
  assert.equal(pcTrial()?.stage, 'asking');
});

test('stopped before the introduction opened, nothing is sent', async () => {
  const p = phone();
  startPcTrial(code, p);
  stopPcTrial();
  await settle();
  assert.equal(p.wraps.length, 0);
  assert.equal(p.it.nostrClosed, 1);
  assert.equal(p.it.closed, 1);
});

test('a page that never answers, one not found, one gone silent and the longest time each end it', async () => {
  const waits = { answer: 30, find: 30, silent: 30, most: 5000 };
  let p = phone();
  startPcTrial(code, { ...p, waits });
  await settle(60);
  assert.equal(pcTrial()?.end, 'answer');
  p = phone();
  startPcTrial(code, { ...p, waits });
  await settle();
  p.it.take(answer());
  await settle(60);
  assert.equal(pcTrial()?.end, 'find');
  p = phone();
  startPcTrial(code, { ...p, waits });
  await settle();
  p.it.take(answer());
  p.fire('open');
  await settle(60);
  assert.equal(pcTrial()?.end, 'cut');
  p = phone();
  startPcTrial(code, { ...p, waits: { most: 20 } });
  await settle(50);
  assert.equal(pcTrial()?.end, 'time');
  assert.equal(p.it.closed, 1);
});

test('a way that turns out to go to the internet is closed, as is one that fails', async () => {
  let p = phone({ their: '203.0.113.9' });
  startPcTrial(code, p);
  await settle();
  p.it.take(answer());
  p.fire('open');
  await settle();
  assert.equal(pcTrial()?.end, 'far');
  p = phone({ sendFails: true });
  startPcTrial(code, p);
  await settle();
  assert.equal(pcTrial()?.end, 'failed');
  assert.match(String(pcTrial()?.error), /No Nostr server took it/);
  p = phone({ local: `v=0\r\n${FAR}\r\n` });
  startPcTrial(code, p);
  await settle();
  assert.equal(pcTrial()?.end, 'find');
  assert.equal(p.wraps.length, 0);
});

test('with the app’s VPN on nothing is sent, and it says why', async () => {
  const p = phone();
  startPcTrial(code, { ...p, rtc: { connect: () => { throw new Error('Not while the VPN of the app is on.'); } } as unknown as Rtc });
  await settle();
  assert.equal(pcTrial()?.end, 'failed');
  assert.match(String(pcTrial()?.error), /VPN/);
  assert.equal(p.wraps.length, 0);
});
