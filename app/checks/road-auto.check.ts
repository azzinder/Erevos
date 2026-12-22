// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The DNS road that opens by itself (lib/road-auto.ts, lib/vpn.ts): Erevos's own Soar server,
// ready in the app; open only while neither the server nor Nostr is reached and the person's own
// VPN is not up; closed again by itself; never in a space where Tor is on, nor with "Never without
// the VPN"; said on home for as long as it is open, and turned off from the VPN screen.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import './secure-memory';
import { setCore } from '../lib/core';
import { setThroughTor, torOff as torOffNow } from '../lib/relay';
import { ensureTor, torRunning } from '../lib/tor';
import { BLOCKED_AFTER_MS, OUR_ROAD, ROAD_HELPS_WITHIN_MS, ROAD_REST_MS, ROAD_STEPS_ASIDE_MS, roadStep, type RoadLook } from '../lib/road-auto';
import { nostrOpened, reachAnew, reachNow, serverLooked, type Reach } from '../lib/road-reach';
import { applyVpn, checkedVpn, NO_VPN, roadHeldBy, roadKeyFine, roadOpen, roadWeigh, setRoadAuto, setVpn, zoneFine } from '../lib/vpn';
import { roadAsks, vpnNow } from '../lib/vpn-now';
import { setCurrentSpace } from '../lock/keys';

import { ROOT } from './words';

const source = (...path: string[]) => readFileSync(join(ROOT, ...path), 'utf8');
const T = 1_000_000_000;
const shut: Reach = { serverFailSince: T - BLOCKED_AFTER_MS, serverFails: 4, serverAt: 0, nostrAt: 0, nostrOpen: 0 };
const look = (over: Partial<RoadLook> = {}): RoadLook => ({ allowed: true, vpnUp: false, since: null, reach: shut, restUntil: 0, now: T, ...over });

test('Erevos’s own Soar server is ready in the app, as the server gives it', () => {
  assert.equal(OUR_ROAD.zone, 't.nekten.eu');
  assert.ok(zoneFine(OUR_ROAD.zone));
  assert.ok(roadKeyFine(OUR_ROAD.key));
  assert.equal(Buffer.from(OUR_ROAD.key, 'base64').length, 32);
});

test('it opens only once nothing is reached for two minutes, at two looks or more, and the person’s VPN is not up', () => {
  assert.equal(roadStep(look()), 'start');
  assert.equal(roadStep(look({ reach: { ...shut, serverFailSince: T - BLOCKED_AFTER_MS + 1 } })), 'stay');
  assert.equal(roadStep(look({ reach: { ...shut, serverFails: 1 } })), 'stay');
  assert.equal(roadStep(look({ reach: { ...shut, serverFailSince: null, serverFails: 0, serverAt: T - 1 } })), 'stay');
  // Nostr reached lately, or a connection to it open now: not shut.
  assert.equal(roadStep(look({ reach: { ...shut, nostrAt: T - 1000 } })), 'stay');
  assert.equal(roadStep(look({ reach: { ...shut, nostrOpen: 1 } })), 'stay');
  assert.equal(roadStep(look({ vpnUp: true })), 'stay');
  assert.equal(roadStep(look({ allowed: false })), 'stay');
  assert.equal(roadStep(look({ restUntil: T + 1 })), 'stay');
});

test('open, it closes where it may not be, rests when it does not help, and steps aside now and then when it does', () => {
  const since = T - 1000;
  assert.equal(roadStep(look({ since })), 'stay');
  assert.equal(roadStep(look({ since, allowed: false })), 'close');
  assert.equal(roadStep(look({ since: T - ROAD_HELPS_WITHIN_MS })), 'rest');
  const helped = { ...shut, serverAt: T - 10 };
  assert.equal(roadStep(look({ since: T - ROAD_HELPS_WITHIN_MS, reach: helped })), 'stay');
  assert.equal(roadStep(look({ since: T - ROAD_STEPS_ASIDE_MS, reach: helped })), 'aside');
  assert.equal(roadStep(look({ since: T - ROAD_STEPS_ASIDE_MS, reach: { ...shut, nostrAt: T - 10 } })), 'aside');
  assert.ok(ROAD_REST_MS > ROAD_STEPS_ASIDE_MS);
});

test('what is counted: an answer of any kind reaches the server, an open Nostr connection reaches Nostr until it ends', () => {
  reachAnew();
  serverLooked(false, 10);
  serverLooked(false, 20);
  assert.deepEqual([reachNow().serverFailSince, reachNow().serverFails], [10, 2]);
  serverLooked(true, 30);
  assert.deepEqual([reachNow().serverFailSince, reachNow().serverFails, reachNow().serverAt], [null, 0, 30]);
  const ended = nostrOpened(40);
  assert.equal(reachNow().nostrOpen, 1);
  ended();
  ended();
  assert.equal(reachNow().nostrOpen, 0);
  assert.equal(reachNow().nostrAt, 40);
  const receiver = source('lib', 'receiver.ts');
  assert.match(receiver, /nearby\.setOnline\(!failed, place\.own\.url\);[\s\S]{0,300}serverLooked\(!\(failed instanceof RelayUnreachableError\)\);/);
  const net = source('lib', 'nostr-dm-net.ts');
  assert.match(net, /socket\.onopen = \(\) => \{\s*clearTimeout\(timer\);\s*if \(!ended\) closed = nostrOpened\(\);/);
  assert.match(net, /ended = error;\s*closed\?\.\(\);/);
});

test('it runs Erevos’s road by itself, closes for a space with Tor and for the person’s own VPN, never with Never without the VPN, nor switched off', async () => {
  const started: string[] = [];
  let stopped = 0;
  const fake = {
    vpnStart: async (settings: string) => void started.push(settings),
    vpnStop: async () => void (stopped += 1),
    vpnStatus: async () => JSON.stringify({ on: true, up: false }),
    vpnAgain: async () => undefined,
    vpnSeen: async () => '',
  };
  setCore(fake as unknown as Parameters<typeof setCore>[0]);
  const shutNow = () => {
    reachAnew();
    const now = Date.now();
    serverLooked(false, now - BLOCKED_AFTER_MS - 1000);
    serverLooked(false, now - 1000);
  };
  try {
    setCurrentSpace(0, new Uint8Array(32));
    setThroughTor('off');
    assert.equal(roadHeldBy(), null);
    shutNow();
    // Never answered: nothing opens, and the person is asked; reached again, the question goes.
    await roadWeigh();
    assert.equal(roadOpen(), false);
    assert.equal(started.length, 0);
    assert.equal(roadAsks(), true);
    reachAnew();
    await roadWeigh();
    assert.equal(roadAsks(), false);
    // Asked again, and answered yes: kept, the question goes, and the road opens.
    shutNow();
    await roadWeigh();
    assert.equal(roadAsks(), true);
    await setRoadAuto(true);
    assert.equal(roadAsks(), false);
    await roadWeigh();
    assert.ok(roadOpen());
    assert.deepEqual(JSON.parse(started.at(-1)!), { kind: 'soar', zone: OUR_ROAD.zone, key: OUR_ROAD.key, never: false, home: false });
    assert.equal(vpnNow().road, true);
    // A space with Tor: closed at once, and not opened again there.
    setThroughTor('messages');
    await new Promise((done) => setTimeout(done, 20));
    assert.equal(roadOpen(), false);
    assert.equal(!!vpnNow().road, false);
    assert.equal(roadHeldBy(), 'tor');
    shutNow();
    const before = started.length;
    await roadWeigh();
    assert.equal(started.length, before);
    setThroughTor('off');
    // Open again; then the person turns on a VPN of their own, with Never without the VPN: closed, and kept closed.
    shutNow();
    await roadWeigh();
    assert.ok(roadOpen());
    await setVpn(checkedVpn({ on: true, kind: 'socks5', host: 'proxy.example.org', port: 1080, never: true }));
    assert.equal(roadOpen(), false);
    assert.equal(JSON.parse(started.at(-1)!).kind, 'socks5');
    assert.equal(roadHeldBy(), 'never');
    shutNow();
    const kept = started.length;
    await roadWeigh();
    assert.equal(started.length, kept);
    // No VPN, switched off: nothing opens; switched on again, it does.
    await setVpn(NO_VPN);
    await setRoadAuto(false);
    assert.equal(roadHeldBy(), 'switch');
    shutNow();
    await roadWeigh();
    assert.equal(roadOpen(), false);
    await setRoadAuto(true);
    await roadWeigh();
    assert.ok(roadOpen());
    // Switched off while open: closed at once, and what the person set (nothing) runs again.
    const stops = stopped;
    await setRoadAuto(false);
    assert.equal(roadOpen(), false);
    assert.ok(stopped > stops);
    await setRoadAuto(true);
  } finally {
    await applyVpn(NO_VPN).catch(() => undefined);
    setThroughTor('off');
    setCurrentSpace(null);
    reachAnew();
    setCore(null);
  }
});

test('failures through Tor never open it once the space closes, nor do those of another way; the person’s own VPN is given its time', async () => {
  const started: string[] = [];
  const fake = {
    vpnStart: async (settings: string) => void started.push(settings),
    vpnStop: async () => undefined,
    vpnStatus: async () => JSON.stringify({ on: true, up: false }),
    vpnAgain: async () => undefined,
    vpnSeen: async () => '',
  };
  setCore(fake as unknown as Parameters<typeof setCore>[0]);
  const fail = () => {
    const now = Date.now();
    serverLooked(false, now - BLOCKED_AFTER_MS - 1000);
    serverLooked(false, now - 1000);
  };
  try {
    // A space with Tor whose server is not reached: held by Tor while open.
    setCurrentSpace(0, new Uint8Array(32));
    setThroughTor('all');
    fail();
    await roadWeigh();
    assert.equal(roadOpen(), false);
    assert.equal(roadHeldBy(), 'tor');
    // It closes, as on a lock: its Tor way reads off then, and what failed counts no more.
    setThroughTor('off');
    setCurrentSpace(null);
    assert.equal(roadHeldBy(), 'closed');
    assert.equal(reachNow().serverFails, 0);
    fail();
    await roadWeigh();
    assert.equal(roadOpen(), false);
    assert.equal(started.length, 0);
    // A space opens with Tor off: only its own failures count.
    setCurrentSpace(1, new Uint8Array(32));
    assert.equal(reachNow().serverFails, 0);
    await roadWeigh();
    assert.equal(roadOpen(), false);
    // Failures, then the person turns on a VPN of their own: counted anew, and it is given its time while starting.
    fail();
    await setVpn(checkedVpn({ on: true, kind: 'socks5', host: 'proxy.example.org', port: 1080, never: false }));
    assert.equal(reachNow().serverFails, 0);
    assert.equal(vpnNow().state, 'starting');
    fail();
    await roadWeigh();
    assert.equal(roadOpen(), false);
    assert.equal(JSON.parse(started.at(-1)!).kind, 'socks5');
  } finally {
    await applyVpn(NO_VPN).catch(() => undefined);
    setThroughTor('off');
    setCurrentSpace(null);
    reachAnew();
    setCore(null);
  }
});

test('said on home while open, and switched on the VPN screen; ready there to type over', () => {
  const banner = source('components', 'vpn-banner.tsx');
  assert.match(banner, /if \(now\.road\) return <RoadBanner up=\{now\.state === 'up'\} \/>;/);
  assert.match(banner, /<Button title=\{t\('Try the usual way'\)\}/);
  // Asked on home before it ever opens by itself: either answer is kept.
  assert.match(banner, /if \(asks\) return <RoadAsk \/>;/);
  assert.match(banner, /setRoadAuto\(true\)\.then\(\(\) => roadWeigh\(\)\)/);
  assert.match(banner, /setRoadAuto\(false\)/);
  const screen = source('app', 'vpn.tsx');
  assert.match(screen, /title=\{t\('DNS road when nothing gets out'\)\}/);
  assert.match(screen, /await setRoadAuto\(next\)/);
  assert.match(screen, /useState<string>\(OUR_ROAD\.zone\)/);
  assert.match(screen, /useState<string>\(OUR_ROAD\.key\)/);
  const vpn = source('lib', 'vpn.ts');
  // The person's own VPN is what runs again, and what they set closes the road.
  assert.match(vpn, /if \(!byRoad\) \{\s*chosen = setting\.on \? setting : NO_VPN;\s*road = null;[\s\S]{0,120}reachAnew\(\);\s*\}/);
  assert.match(vpn, /await applyVpn\(chosen, true\)/);
  assert.match(vpn, /if \(!spaceOpenNow\(\)\) return 'closed';[\s\S]{0,260}if \(!torOff\(\)\) return 'tor';[\s\S]{0,160}if \(torRunning\(\)\) return 'tor-runs';\s*if \(chosen\.on && chosen\.never\) return 'never';/);
  assert.match(vpn, /roadWatch\(\);\s*if \(kept\.on\)/);
});

test('Tor for a chat or an account, in a space whose own way is off, holds it too, and closes it as Tor starts', async () => {
  const started: string[] = [];
  let torStarts = 0;
  // What happened, in order: Tor must start only once the road's door is closed.
  const order: string[] = [];
  const fake = {
    vpnStart: async (settings: string) => void started.push(settings),
    vpnStop: async () => {
      await new Promise((done) => setTimeout(done, 30));
      order.push('road closed');
    },
    vpnStatus: async () => JSON.stringify({ on: true, up: false }),
    vpnAgain: async () => undefined,
    vpnSeen: async () => '',
    torStart: async () => {
      torStarts += 1;
      order.push('tor started');
      await new Promise((done) => setTimeout(done, 50));
    },
    torStop: async () => undefined,
    torStatus: async () => JSON.stringify({ ready: true }),
    torRequest: async () => undefined,
    torOpen: async () => undefined,
    torCall: async () => undefined,
    torClose: async () => undefined,
  };
  setCore(fake as unknown as Parameters<typeof setCore>[0]);
  const fail = () => {
    const now = Date.now();
    serverLooked(false, now - BLOCKED_AFTER_MS - 1000);
    serverLooked(false, now - 1000);
  };
  try {
    setCurrentSpace(0, new Uint8Array(32));
    setThroughTor('off');
    assert.equal(torRunning(), false);
    fail();
    await roadWeigh();
    assert.ok(roadOpen());
    // A chat that goes only through Tor starts it (lib/relay.ts setTorStarter): the road closes at once.
    await ensureTor();
    assert.equal(torStarts, 1);
    assert.ok(torRunning());
    assert.equal(roadOpen(), false);
    assert.deepEqual(order, ['road closed', 'tor started']);
    // And, Tor running, it does not open again, the space's own way still off.
    assert.ok(torOffNow());
    // Said on the VPN screen as nothing of this space's: it may be another space's, or hidden chats'.
    assert.equal(roadHeldBy(), 'tor-runs');
    fail();
    const before = started.length;
    await roadWeigh();
    assert.equal(roadOpen(), false);
    assert.equal(started.length, before);
  } finally {
    await applyVpn(NO_VPN).catch(() => undefined);
    setCurrentSpace(null);
    reachAnew();
    setCore(null);
  }
});

test('Tor running for something else is not said on the VPN screen as this space’s', () => {
  const screen = source('app', 'vpn.tsx');
  assert.match(screen, /roadHeld === 'tor'\s*\? t\('Not in this space: Tor is on here, and the road would go outside it\.'\)/);
  assert.equal(screen.includes("'tor-runs'"), false);
});
