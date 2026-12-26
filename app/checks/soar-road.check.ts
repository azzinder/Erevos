// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The DNS road (lib/vpn.ts kind "soar", transports/inproc/soar.go): a Soar server's zone and key
// kept and checked as soar.go checks them; the road started inside the app and taken by the VPN
// as its proxy, so nothing goes around it; and, where Go is here, soar.go's own tests, which carry
// a connection through a Soar server on this machine and refuse the door without its secret.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import './secure-memory';
import { setCore } from '../lib/core';
import { networkChanged } from '../lib/network-change';
import { applyVpn, checkedVpn, NO_VPN, roadKeyFine, usable, vpnAgain, wireOf, zoneFine } from '../lib/vpn';
import { setVpnNow } from '../lib/vpn-now';

import { ROOT } from './words';

const source = (...path: string[]) => readFileSync(join(ROOT, ...path), 'utf8');
// A key as soar-server pubkey prints it (base64 of 32 bytes), and the same in hex.
const KEY = 'O2onvM62pC1io6jQKm8Nc2UyFXcd4kOmOsBIoYtZ2ik=';
const KEY_HEX = Buffer.from(KEY, 'base64').toString('hex');

test('a zone and a key are taken as soar.go takes them', () => {
  for (const zone of ['t.example.org', 'T.Example.Org.', 'a.b.c.example.net', 'x1.e-x.org']) assert.ok(zoneFine(zone), zone);
  for (const zone of ['', 'example', 't..example.org', '-t.example.org', 't.exa mple.org', 't_x.example.org', `${'a'.repeat(64)}.org`]) assert.ok(!zoneFine(zone), zone);
  for (const key of [KEY, KEY.replace(/=$/, ''), KEY_HEX, ` ${KEY}\n`, KEY.replace(/\+/g, '-').replace(/\//g, '_')]) assert.ok(roadKeyFine(key), key);
  for (const key of ['', KEY.slice(0, 40), `${KEY_HEX}00`, KEY.replace(/k=$/, 'l='), 'not a key at all, not at all, not at all!!']) assert.ok(!roadKeyFine(key), key);
});

test('a kept road is made whole, sent with its zone and key alone, and off when it cannot run', () => {
  const kept = checkedVpn({ on: true, kind: 'soar', zone: 'T.Example.org.', key: KEY, host: 'x', port: 5, never: true });
  assert.equal(kept.kind, 'soar');
  assert.equal(kept.zone, 't.example.org');
  assert.ok(kept.on && usable(kept));
  assert.deepEqual(wireOf(kept), { kind: 'soar', zone: 't.example.org', key: KEY, never: true, home: false });
  assert.equal(checkedVpn({ on: true, kind: 'soar', zone: 'example', key: KEY }).on, false);
  assert.equal(checkedVpn({ on: true, kind: 'soar', zone: 't.example.org', key: 'abc' }).on, false);
  // Older settings, kept before the road, read as before.
  assert.equal(checkedVpn({ ...NO_VPN, zone: undefined, key: undefined }).zone, '');
  assert.equal(checkedVpn({ on: true, kind: 'socks5', host: 'proxy.example.org', port: 1080 }).kind, 'socks5');
});

test('the road starts inside the app and the VPN takes it as its proxy: nothing goes around it', () => {
  const vpn = source('modules/erevos-core/android/src/main/java/expo/modules/erevoscore/ErevosVpn.kt');
  assert.match(vpn, /val sent = try \{\s*throughRoad\(context, settings\)/);
  assert.match(vpn, /ErevosCoreNative\.vpnStart\(sent\.toByteArray\(\)\)/);
  assert.match(vpn, /\.put\("kind", "socks5"\)\s*\.put\("host", "127\.0\.0\.1"\)/);
  assert.match(vpn, /\.put\("never", asked\.optBoolean\("never", true\)\)/);
  // Any other kind stops a road left from before; stopping the VPN stops it too.
  assert.match(vpn, /if \(asked\.optString\("kind"\) != "soar"\) \{\s*ErevosTransports\.roadStop\(\)/);
  assert.match(vpn, /fun stop\(context: Context, forget: Boolean\) \{\s*runCatching \{ ErevosCoreNative\.vpnStop\(\) \}\s*runCatching \{ ErevosTransports\.roadStop\(\) \}/);
  const module = source('modules/erevos-core/android/src/main/java/expo/modules/erevoscore/ErevosCoreModule.kt');
  const jni = source('../transports/inproc/jni_android.go');
  for (const name of ['soarStart', 'soarStop']) {
    assert.match(module, new RegExp(`@JvmStatic private external fun ${name}\\(`), name);
    assert.match(jni, new RegExp(`//export Java_expo_modules_erevoscore_ErevosTransports_${name}\\n`), name);
  }
  const soar = source('../transports/inproc/soar.go');
  // No answer at all when the road is down, so the VPN counts its proxy as down and goes nowhere else.
  assert.match(soar, /if err != nil \{\n(\t\t\/\/[^\n]*\n)+\t\treturn\n\t\}/);
  assert.match(soar, /subtle\.ConstantTimeCompare\(pass, \[\]byte\(secret\)\)/);
  assert.match(soar, /net\.Listen\("tcp", "127\.0\.0\.1:0"\)/);
  assert.match(soar, /Discovery: soar\.Discovery\{Enabled: true\}/);
  assert.match(source('../transports/go.mod'), /github\.com\/getlantern\/soar v0\.2\.6/);
  // Kept as it is when asked again with the same name servers; a link-local name server is left out.
  assert.match(vpn, /if \(sent == roadStarted && now != null && now !== shut\) return/);
  assert.match(vpn, /filter \{ !it\.isLinkLocalAddress \}/);
  // The screen tries it on the space's own server, never on a call server straight before.
  const screen = source('app/vpn.tsx');
  assert.match(screen, /if \(next && can === 'full' && setting\.kind !== 'soar'\)/);
  assert.match(screen, /kind: 'soar', zone: name, key: roadKey\.trim\(\)/);
  // Never the server of a space that goes through Tor, outside Tor: not through the road either.
  const tried = screen.slice(screen.indexOf('async function tryRoad'), screen.indexOf('async function remove'));
  assert.match(tried, /const data = torOff\(\) \? await loadCurrentSpaceData\(\)\.catch\(\(\) => null\) : null;/);
  assert.equal(tried.match(/fetch\(/g)?.length, 1);
});

test('the road starts once as it is turned on, again on a new network, up or not, and with Connect again', async () => {
  const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
  const started: string[] = [];
  let up = false;
  const fake = {
    vpnStart: async (settings: string) => void started.push(settings),
    vpnStop: async () => undefined,
    vpnStatus: async () => JSON.stringify({ on: true, up }),
    vpnAgain: async () => assert.fail('the core is not asked again for a road'),
    vpnSeen: async () => '',
  };
  setCore(fake as unknown as Parameters<typeof setCore>[0]);
  const road = checkedVpn({ on: true, kind: 'soar', zone: 't.example.org', key: KEY, never: true });
  try {
    await applyVpn(road);
    // The word it says itself as it starts is heard a moment after: it starts nothing again.
    await wait(1400);
    assert.equal(started.length, 1);
    assert.deepEqual(JSON.parse(started[0]!), { kind: 'soar', zone: 't.example.org', key: KEY, never: true, home: false });
    // A new network: again, also while up (the core keeps a road whose name servers are the same).
    up = true;
    await wait(2100);
    networkChanged();
    await wait(1400);
    assert.equal(started.length, 2);
    // Its own word in the same burst as the phone's does not hide the phone's.
    networkChanged();
    networkChanged(true);
    await wait(1400);
    assert.equal(started.length, 3);
    // Connect again.
    vpnAgain();
    await wait(50);
    assert.equal(started.length, 4);
    await wait(1400);
    assert.equal(started.length, 4);
  } finally {
    await applyVpn(NO_VPN).catch(() => undefined);
    setCore(null);
    setVpnNow({ state: 'off', never: false });
  }
});

test("soar.go's own tests, where Go is here", (t) => {
  const go = spawnSync('go', ['version'], { encoding: 'utf8' });
  if (go.status !== 0) {
    t.skip('no Go here');
    return;
  }
  const run = spawnSync('go', ['test', '-count=1', '-run', 'Soar', './inproc/'], { cwd: join(ROOT, '..', 'transports'), encoding: 'utf8', timeout: 300_000 });
  if (run.status !== 0 && /go: downloading|dial tcp|proxy\.golang\.org/.test(run.stderr) && !/--- FAIL/.test(run.stdout)) {
    t.skip('Go could not fetch what transports/go.mod names here');
    return;
  }
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
});
