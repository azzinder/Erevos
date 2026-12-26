// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The VPN of the app (#218, lib/vpn.ts, lib/vpn-conf.ts, lib/vpn-now.ts): a provider's WireGuard
// file read by the same rules as the core reads it (crates/erevos-vpn/src/conf.rs, the same files
// and the same words); a kept setting made whole; what "Never without the VPN" holds; no call and
// no link from phone to phone while it is on; and the places that keep anything from going out
// before the VPN runs, or around it: read in the source, as nothing here can run them.
// That nothing leaves the tunnel when the VPN is down is proved where it runs:
// crates/erevos-vpn/tests/door.rs.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';

import { store } from './secure-memory';
import { directNow, linksNow, setDirect } from '../lib/direct';
import { connectionConfig, relayToAnswer } from '../lib/call';
import { setCore } from '../lib/core';
import { callsAroundVpn, callsNone, callsOff, callsOffHere, callsOffLine, callsOffNote, callsVpnNote, callsVpnShut } from '../lib/modes';
import { setNostr } from '../lib/nostr';
import { setThroughTor, type CallRelay } from '../lib/relay';
import { applyVpn, bytesSaid, callRelayThroughVpn, checkedSpare, checkedVpn, choosePart, hostFine, keepVpn, keptParts, loadVpn, NO_VPN, plainTunnel, seenAddress, setVpn, stunPlace, turnPlace, usable, vpnAgain, vpnChoice, vpnForward, vpnName, vpnPlainSeen, vpnSocks, wireOf, withoutPart, type VpnSetting } from '../lib/vpn';
import { CONF_ERRORS, confName, confServer, isIp, readConf } from '../lib/vpn-conf';
import { lentOnly, onVpnNow, setVpnCalls, setVpnNow, vpnHolds, vpnNow, vpnOn, vpnPlain } from '../lib/vpn-now';

import { ROOT } from './words';

const KEY_A = 'YEocP0e2o5fEtSW1rqfHh4HrHn6lIMVPTmPNj0lVSkE=';
const KEY_B = 'xTIBA5rboUvnH4htodjb6e697QjLERt1NAB4mZqp8Dg=';
// The file of crates/erevos-vpn/src/conf.rs's own checks.
const USUAL = `[Interface]\n# Bouncing = 3\nPrivateKey = ${KEY_A}\nAddress = 10.2.0.2/32, fd00::2/128\nDNS = 10.2.0.1, vpn.example\nMTU = 1380\n\n[Peer]\nPublicKey = ${KEY_B}\nAllowedIPs = 0.0.0.0/0, ::/0\nEndpoint = nl.example.net:51820\nPersistentKeepalive = 30\n`;

const source = (...path: string[]) => readFileSync(join(ROOT, ...path), 'utf8');

afterEach(() => {
  setVpnNow({ state: 'off', never: false });
  setThroughTor('off');
  setDirect(false);
});

test("a provider's file reads as the core reads it", () => {
  const read = readConf(USUAL);
  assert.ok(typeof read === 'object');
  assert.deepEqual(read, { host: 'nl.example.net', port: 51820, addresses: ['10.2.0.2/32', 'fd00::2/128'], dns: ['10.2.0.1'], everything: true, allowed: ['0.0.0.0/0', '::/0'], preshared: false });
  const other = readConf(`\u{feff}[interface]\r\nprivatekey=${KEY_A}\r\nADDRESS=10.0.0.2\r\n[PEER]\r\npublickey=${KEY_B}\r\nPresharedKey = ${KEY_A}\r\nallowedips=10.0.0.0/24\r\nendpoint=[2001:db8::1]:443\r\n`);
  assert.ok(typeof other === 'object');
  assert.equal(other.host, '2001:db8::1');
  assert.equal(other.port, 443);
  // Only some networks: said to the person, as the rest goes straight.
  assert.equal(other.everything, false);
  // A PresharedKey is said too: with none, the screen says the tunnel is not post-quantum (#228).
  assert.equal(other.preshared, true);
  const screen = source('app', 'vpn.tsx');
  assert.match(screen, /read\.preshared\s*\?\s*t\('The file gives a PresharedKey/);
  assert.match(screen, /: t\('The tunnel to your provider is not post-quantum/);
});

test('a file that is not one says what is wrong, in the words the core says', () => {
  const without = (line: string) => USUAL.split('\n').filter((l) => !l.startsWith(line)).join('\n');
  const cases: [string, string][] = [
    ['', 'no-interface'],
    ['PrivateKey = x', 'no-interface'],
    [without('PrivateKey'), 'no-private-key'],
    [without('Address'), 'no-address'],
    [without('PublicKey'), 'no-public-key'],
    [without('Endpoint'), 'no-endpoint'],
    [without('AllowedIPs'), 'no-allowed'],
    [USUAL.replace(KEY_A, 'short'), 'bad-private-key'],
    [USUAL.replace(KEY_B, 'AAAA'), 'bad-public-key'],
    [USUAL.replace('10.2.0.2/32', '10.2.0.2/33'), 'bad-address'],
    [USUAL.replace('0.0.0.0/0', 'everything'), 'bad-allowed'],
    [USUAL.replace(':51820', ''), 'bad-endpoint'],
    [USUAL.replace(':51820', ':0'), 'bad-endpoint'],
    [USUAL.replace('1380', '90000'), 'bad-mtu'],
    [USUAL.replace('10.2.0.1,', '10.2.0.999,'), 'bad-dns'],
    [USUAL.replace('= 30', '= soon'), 'bad-keepalive'],
    [`${USUAL}\n[Peer]\nPublicKey = ${KEY_B}\nAllowedIPs = 10.0.0.0/8\nEndpoint = b.example:1\n`, 'many-peers'],
    [USUAL.split('[Peer]')[0], 'no-peer'],
  ];
  for (const [text, word] of cases) assert.equal(readConf(text), word, word);
  // Every word the core can say has its sentence, and the core says no other.
  const core = source('..', 'crates', 'erevos-vpn', 'src', 'conf.rs');
  const said = [...core.matchAll(/=> "([a-z-]+)",/g)].map((m) => m[1]).sort();
  assert.deepEqual(said, Object.keys(CONF_ERRORS).sort());
});

test('a file is named by its own name, or by its server', () => {
  const read = readConf(USUAL);
  assert.ok(typeof read === 'object');
  assert.equal(confName('Mullvad NL 3.conf', read), 'Mullvad NL 3');
  assert.equal(confName('', read), 'nl.example.net');
  assert.equal(confName('<script>.conf', read), 'script');
});

test('addresses and proxy places are told from what is not one', () => {
  for (const ip of ['10.0.0.1', '255.255.255.255', '::1', '2001:db8::1', 'fe80::1']) assert.ok(isIp(ip), ip);
  for (const not of ['', '10.0.0', '256.1.1.1', '1.2.3.4.5', 'example.org', '1.2.3.4/8', ':::']) assert.ok(!isIp(not), not);
  for (const host of ['proxy.example.org', '10.0.0.1', 'localhost', 'a-b.example']) assert.ok(hostFine(host), host);
  for (const not of ['', 'http://proxy', 'a b', '-a.example', 'a..b', 'x'.repeat(254), 'proxy:1080', 'a/b']) assert.ok(!hostFine(not), not);
});

test('a kept setting is made whole, and one that cannot run is off', () => {
  assert.deepEqual(checkedVpn(null), NO_VPN);
  assert.deepEqual(checkedVpn('x'), NO_VPN);
  // On, with nothing to run: off.
  assert.equal(checkedVpn({ on: true, kind: 'wire', conf: 'nonsense' }).on, false);
  assert.equal(checkedVpn({ on: true, kind: 'socks5', host: 'proxy.example.org', port: 0 }).on, false);
  assert.equal(checkedVpn({ on: true, kind: 'socks5', host: 'proxy.example.org', port: 70000 }).on, false);
  const wire = checkedVpn({ on: true, kind: 'wire', conf: USUAL, name: 'x' });
  assert.equal(wire.on, true);
  assert.ok(usable(wire));
  // "Never without the VPN" is on unless it was turned off; home devices go through it unless turned on.
  assert.equal(wire.never, true);
  assert.equal(wire.home, false);
  assert.equal(checkedVpn({ kind: 'wire', conf: USUAL, never: false, home: true }).never, false);
  // An address that is not one is never shown as what a server saw.
  assert.equal(checkedVpn({ kind: 'wire', conf: USUAL, seen: '<b>', own: '1.2.3.4' }).seen, '');
  assert.equal(checkedVpn({ kind: 'wire', conf: USUAL, seen: '<b>', own: '1.2.3.4' }).own, '1.2.3.4');
  const proxy = checkedVpn({ on: true, kind: 'https', host: ' proxy.example.org ', port: 443, user: 'u', pass: 'p' });
  assert.equal(proxy.host, 'proxy.example.org');
  assert.deepEqual(wireOf(proxy), { kind: 'https', host: 'proxy.example.org', port: 443, user: 'u', pass: 'p', never: true, home: false });
  assert.deepEqual(wireOf(wire), { kind: 'wire', conf: USUAL, never: true, home: false });
});

test('"Never without the VPN" holds what is sent while the VPN starts or is down, never once it is up or off', () => {
  let told = 0;
  const off = onVpnNow(() => told++);
  assert.equal(vpnOn(), false);
  assert.equal(vpnHolds(), false);
  setVpnNow({ state: 'starting', never: true });
  assert.ok(vpnOn() && vpnHolds());
  setVpnNow({ state: 'down', never: true });
  assert.ok(vpnOn() && vpnHolds());
  setVpnNow({ state: 'up', never: true });
  assert.ok(vpnOn() && !vpnHolds());
  // Turned off by the person: down, it holds nothing (Erevos goes straight, and says so).
  setVpnNow({ state: 'down', never: false });
  assert.ok(vpnOn() && !vpnHolds());
  assert.equal(vpnNow().state, 'down');
  assert.ok(told >= 4);
  off();
});

test('while the VPN is on a call that cannot go through it is off, and so is a link from phone to phone, whatever its state', () => {
  setNostr(null, false);
  setDirect(true);
  setVpnCalls(false);
  assert.equal(callsOff(), false);
  assert.equal(linksNow(), true);
  for (const state of ['starting', 'up', 'down'] as const) {
    setVpnNow({ state, never: state !== 'down' });
    assert.equal(callsOff(), true, state);
    // Where the build cannot take a call through the VPN (the computer app), Erevos's own are off too.
    assert.equal(callsOffHere(true), true, state);
    assert.equal(directNow(), true, state);
    assert.equal(linksNow(), false, state);
    assert.equal(callsOffLine(), ', with the VPN on');
    assert.match(callsOffNote(), /VPN/);
  }
  // Where it can: a call that goes through the VPN is on, one that does not stays off.
  setVpnCalls(true);
  assert.equal(callsOffHere(true), false);
  assert.equal(callsOffHere(false), true);
  assert.equal(callsOff(), true);
  assert.equal(linksNow(), false);
  // In INVISIBLE no call at all, and the reason said is Tor's, as before.
  setThroughTor('all');
  assert.equal(callsOffHere(true), true);
  assert.equal(callsOffLine(), ', in INVISIBLE');
  setVpnNow({ state: 'off', never: false });
  setThroughTor('off');
  setVpnCalls(false);
  assert.equal(callsOff(), false);
  assert.equal(callsOffHere(true), false);
  // Every call of Erevos's own asks the second, so none is left behind a gate that the VPN opens for no one.
  for (const file of ['lib/calls.ts', 'lib/group-calls.ts', 'lib/xmpp-calls.ts', 'lib/place-receiver.ts', 'lib/hidden-ring-notices.ts', 'app/chat.tsx', 'app/xmpp-chat.tsx', 'components/group-chat.tsx']) {
    const text = source(...file.split('/'));
    assert.ok(text.includes('callsOffHere(true)') && !/callsOff\(\)/.test(text), file);
  }
  // Element Call (Matrix) makes its connections in a window of its own, which the VPN does not
  // carry: while the VPN is on it rings, and is made or answered only once asked, each time (his
  // 12-14, lib/call-around-vpn.ts); in INVISIBLE it never rings. A Matrix chat calls the older way
  // first, which goes through the call server.
  const element = source('lib', 'matrix-calls.ts');
  assert.ok(!element.includes('callsOffHere') && !/callsOff\(\)/.test(element));
  assert.equal((element.match(/if \(callsNone\(\)\) return rangOff\(rung, ring\.until, state\);/g) ?? []).length, 2);
  assert.equal((element.match(/if \(callsNone\(\) \|\| \(callsAroundVpn\(\) && !around\)\) throw new Error\(callsOffNote\(\)\);/g) ?? []).length, 2);
  const chat = source('app', 'matrix-chat.tsx');
  assert.ok(chat.includes('callsOffHere(true)'));
  const gate = chat.indexOf('if (vpnOn()) {\n      if (canMatrixVoip(state, roomId)) return void older();\n      if (callsNone()) return setNote(callsOffNote());\n      if (await askAroundVpn()) newer(true);');
  assert.ok(gate > 0 && gate < chat.indexOf('if (!canMatrixVoip(state, roomId)) return newer();'));
  const host = source('components', 'call-host.tsx');
  assert.equal((host.match(/await askAroundVpn\(true\)/g) ?? []).length, 2);
  assert.ok(!/answerMatrixCall\(matrix(, video)?\)/.test(host), 'every answer says it was asked');
  // It stopped ringing while asked: said (FABLE! ν7).
  assert.match(host, /if \(shownMatrixCall\(\) !== matrix \|\| matrix\.state !== 'incoming'\) \{\n\s+ask\(t\('Matrix'\), t\('The call ended\.'\)/);
});

test('a call around the VPN: asked only while it is on and not INVISIBLE; never in INVISIBLE', () => {
  setNostr(null, false);
  setVpnNow({ state: 'off', never: false });
  assert.equal(callsAroundVpn(), false);
  // Asked only then, each time; the question says the address shows (lib/call-around-vpn.ts).
  const around = source('lib', 'call-around-vpn.ts');
  assert.match(around, /if \(!callsAroundVpn\(\)\) return Promise\.resolve\(true\);/);
  assert.match(around, /will see your real internet address/);
  setVpnNow({ state: 'up', never: false });
  assert.equal(callsAroundVpn(), true);
  assert.equal(callsNone(), false);
  // «Never without the VPN»: nothing goes around it, not even a call asked for (his 12-14).
  setVpnNow({ state: 'up', never: true });
  assert.equal(callsAroundVpn(), false);
  assert.equal(callsNone(), true);
  assert.match(callsOffNote(), /Never without the VPN/);
  setVpnNow({ state: 'up', never: false });
  setThroughTor('all');
  assert.equal(callsAroundVpn(), false);
  assert.equal(callsNone(), true);
  setThroughTor('off');
  setVpnNow({ state: 'off', never: false });
});

test('with the VPN on a call is set up through call servers the VPN lent and nothing else, or not at all', () => {
  const lent: CallRelay = { urls: ['turn:127.0.0.1:40123?transport=tcp'], username: 'u', credential: 'c', vpn: true };
  const plain: CallRelay = { urls: ['turn:turn.example.org:3480', 'turns:turn.example.org:443?transport=tcp'], username: 'u', credential: 'c' };
  const helpers = ['stun:stun.example.org:3478'];
  // Off: as it always was.
  assert.equal(connectionConfig(plain, helpers).iceTransportPolicy, 'all');
  assert.equal(connectionConfig(null).iceTransportPolicy, 'all');
  assert.equal(relayToAnswer('a=candidate:1 1 udp 1 192.168.1.5 5000 typ host', plain), null);
  setVpnNow({ state: 'up', never: true });
  // On: the lent call server alone, whatever else was asked; helpers are not even named.
  assert.deepEqual(connectionConfig(lent, helpers), { iceServers: [{ urls: lent.urls, username: 'u', credential: 'c' }], iceTransportPolicy: 'relay' });
  // A call server as the server gave it, or none: no call, in words a person reads.
  assert.throws(() => connectionConfig(plain, helpers), /VPN/);
  assert.throws(() => connectionConfig(null, helpers), /VPN/);
  assert.throws(() => connectionConfig(null), { message: callsVpnNote() });
  assert.equal(callsVpnShut(plain), true);
  assert.equal(callsVpnShut(null), true);
  assert.equal(callsVpnShut(lent), false);
  // An offer from the same Wi-Fi is answered through the call server all the same: there is no other way.
  assert.equal(relayToAnswer('a=candidate:1 1 udp 1 192.168.1.5 5000 typ host', lent), lent);
  setVpnNow({ state: 'off', never: false });
  assert.equal(callsVpnShut(null), false);
  // Nobody is asked what this phone's address is while the VPN is on.
  assert.match(source('lib', 'call.ts'), /if \(helpers\.length === 0 \|\| vpnOn\(\)\) return resolve\(null\);/);
  // The last gate, in the call's own connection: on the phone only a connection through lent call
  // servers alone is made while the VPN is on; in the browser and the computer app, none.
  const phone = source('lib', 'webrtc.ts');
  assert.match(phone, /const through = config\.iceTransportPolicy === 'relay' && config\.iceServers\.length > 0 && config\.iceServers\.every\(\(server\) => lentOnly\(server\.urls\)\);\n\s*if \(vpnOn\(\) && !\(vpnCallsCan\(\) && through\)\) throw new Error\(t\('Not while the VPN of the app is on\.'\)\)/);
  assert.match(source('lib', 'webrtc.web.ts'), /if \(vpnOn\(\)\) throw new Error\(t\('Not while the VPN of the app is on\.'\)\)/);
  assert.ok(lentOnly(lent.urls));
  for (const not of [[], plain.urls, ['turn:127.0.0.1:40123'], ['turn:127.0.0.1:40123?transport=udp'], ['turns:127.0.0.1:40123?transport=tcp'], ['turn:127.0.0.2:40123?transport=tcp'], [...lent.urls, 'stun:stun.example.org']]) assert.ok(!lentOnly(not), not.join(' '));
  // A call ends when the VPN starts, stops or starts anew: its way is gone.
  for (const file of ['calls.ts', 'group-calls.ts']) assert.match(source('lib', file), /if \(shown && \(callsOffHere\(true\) \|\| shown\.vpn !== vpnRun\(\)\)\) shown\.call\.hangUp\(\);/, file);
  assert.match(source('lib', 'vpn.ts'), /vpnRan\(\);\n\s*wayOutChanged\(\);/);
});

test('a call server is taken through the VPN by its addresses that TCP reaches, TLS first, and UDP is left out', async () => {
  assert.deepEqual(turnPlace('turns:turn.example.org:443?transport=tcp'), { secure: true, host: 'turn.example.org', port: 443, udp: false });
  assert.deepEqual(turnPlace('turns:turn.example.org'), { secure: true, host: 'turn.example.org', port: 5349, udp: false });
  assert.deepEqual(turnPlace('turn:turn.example.org'), { secure: false, host: 'turn.example.org', port: 3478, udp: true });
  assert.deepEqual(turnPlace('TURN:[2001:db8::1]:3480?transport=TCP'), { secure: false, host: '2001:db8::1', port: 3480, udp: false });
  for (const not of ['stun:turn.example.org', 'turn:', 'turn:a b', 'turn:turn.example.org:0', 'turn:turn.example.org:70000', 'turn:turn.example.org?transport=sctp', 'turn:x@y:1']) assert.equal(turnPlace(not), null, not);

  const relay: CallRelay = { urls: ['turn:turn.example.org:3480?transport=udp', 'turn:turn.example.org:3480', 'turn:turn.example.org:3480?transport=tcp', 'turns:turn.example.org:443?transport=tcp'], username: 'u', credential: 'c' };
  // No VPN on: the call server as it is.
  assert.equal(await callRelayThroughVpn(relay), relay);
  assert.equal(await callRelayThroughVpn(null), null);
  // On, in a build that cannot lend a way (this one has no core): none, so no call, never the server as it is.
  setVpnNow({ state: 'up', never: true });
  assert.equal(await callRelayThroughVpn(relay), null);
  assert.equal(await callRelayThroughVpn(null), null);
  await assert.rejects(vpnForward('turn.example.org', 443, true), /no-forward/);
  // With a core that lends: each address TCP reaches becomes a port here, TLS first; the one said for UDP is not asked.
  const asked: string[] = [];
  const fake = { vpnStart: async () => undefined, vpnStop: async () => undefined, vpnStatus: async () => '{"on":true,"up":true}', vpnAgain: async () => undefined, vpnSeen: async () => '', vpnForward: async (ask: string) => (asked.push(ask), JSON.stringify({ port: 40000 + asked.length })) };
  setCore(fake as unknown as Parameters<typeof setCore>[0]);
  try {
    const through = await callRelayThroughVpn(relay);
    assert.deepEqual(through, { urls: ['turn:127.0.0.1:40001?transport=tcp', 'turn:127.0.0.1:40002?transport=tcp', 'turn:127.0.0.1:40003?transport=tcp'], username: 'u', credential: 'c', vpn: true });
    assert.deepEqual(asked.map((ask) => JSON.parse(ask)), [
      { host: 'turn.example.org', port: 443, tls: true },
      { host: 'turn.example.org', port: 3480, tls: false },
      { host: 'turn.example.org', port: 3480, tls: false },
    ]);
    assert.ok(lentOnly(through!.urls));
    // Taken through already: as it is.
    assert.equal(await callRelayThroughVpn(through), through);
    // Only UDP, in so many words: nothing to take through.
    assert.equal(await callRelayThroughVpn({ ...relay, urls: ['turn:turn.example.org:3480?transport=udp'] }), null);
    // A place that is not one is not asked of the core.
    await assert.rejects(vpnForward('a b', 443, true), /bad-host/);
    await assert.rejects(vpnForward('turn.example.org', 0, true), /bad-host/);
  } finally {
    setCore(null);
    setVpnNow({ state: 'off', never: false });
  }
  // Each place that gives a call its call server takes it through the VPN.
  for (const file of ['space-calls.ts', 'space-groups.ts', 'matrix-voip.ts', 'xmpp-calls.ts']) assert.match(source('lib', file), /callRelayThroughVpn\(/, file);
  // The core's side, read: the port asks for no secret and leads to one place; TLS is the core's, checked.
  const forward = source('..', 'crates', 'erevos-vpn', 'src', 'forward.rs');
  assert.match(forward, /let line = core\.dial\(&host, port\)\.await\?;/);
  assert.match(forward, /TlsConnector::from\(config\)\.connect\(name, line\)/);
  assert.match(forward, /roots\.extend\(webpki_roots::TLS_SERVER_ROOTS\.iter\(\)\.cloned\(\)\);/);
  assert.match(source('modules', 'erevos-core', 'android', 'src', 'main', 'java', 'expo', 'modules', 'erevoscore', 'ErevosCoreModule.kt'), /AsyncFunction\("vpnForward"\) Coroutine \{ ask: String -> torIo \{ String\(ErevosCoreNative\.vpnForward\(ask\.toByteArray\(\)\)\) \} \}/);
  assert.match(source('..', 'crates', 'erevos-ffi', 'src', 'android.rs'), /ErevosCoreNative_vpnForward => crate::vpn::forward, ask\);/);
});

test('where a call server answers which address it sees: its plain TCP place, never the one behind TLS', () => {
  assert.deepEqual(stunPlace(['turn:turn.example.org:3480?transport=udp', 'turn:turn.example.org:3480?transport=tcp', 'turns:turn.example.org:443?transport=tcp']), { host: 'turn.example.org', port: 3480 });
  assert.deepEqual(stunPlace(['turn:[2001:db8::1]:3478']), { host: '2001:db8::1', port: 3478 });
  assert.deepEqual(stunPlace(['turn:turn.example.org']), { host: 'turn.example.org', port: 3478 });
  assert.equal(stunPlace(['turns:turn.example.org:443?transport=tcp']), null);
  assert.equal(stunPlace(['turn:turn.example.org:3478?transport=udp', 'stun:x', 'nonsense']), null);
});

test('how much went through reads as a person reads it', () => {
  assert.equal(bytesSaid(0), '0 B');
  assert.equal(bytesSaid(1023), '1023 B');
  assert.equal(bytesSaid(1536), '1.5 KB');
  assert.equal(bytesSaid(20 * 1024), '20 KB');
  assert.equal(bytesSaid(3 * 1024 * 1024 + 300 * 1024), '3.3 MB');
  assert.equal(bytesSaid(5 * 1024 * 1024 * 1024), '5.0 GB');
});

test('nothing reaches a server before the kept VPN runs again', () => {
  // With its screens: before the first space can open.
  const layout = source('app', '_layout.tsx');
  const started = layout.indexOf('await startVpn();');
  assert.ok(started > 0);
  assert.ok(started < layout.indexOf('await loadModules();'));
  // With no screen, as the phone turns on: before it listens.
  assert.match(source('index.js'), /require\('\.\/lib\/vpn'\)\s*\.startVpn\(\)\s*\.then\(\(\) => require\('\.\/lib\/background'\)\.startBootNotices\(\)\)/);
  // Once for each start, whoever asks first.
  assert.match(source('lib', 'vpn.ts'), /return \(started \?\?= \(async \(\) => \{/);
  // Android: from the app's own start until then, everything is sent to a door nobody listens at.
  const kotlin = source('modules', 'erevos-core', 'android', 'src', 'main', 'java', 'expo', 'modules', 'erevoscore', 'ErevosVpn.kt');
  assert.match(kotlin, /127\.0\.0\.1/);
  assert.match(kotlin, /fun install\(/);
  assert.match(source('modules', 'erevos-core', 'android', 'src', 'main', 'java', 'expo', 'modules', 'erevoscore', 'ErevosCorePackage.kt'), /ErevosVpn\.install\(/);
});

test('the desktop app never goes around its proxy, and holds everything back until the page sets it again', () => {
  const main = source('..', 'desktop', 'main.js');
  // The file that says a VPN was on is written before the proxy is set, and read before anything is fetched.
  const request = main.slice(main.indexOf('async function vpnRequest'), main.indexOf('async function vpnStreamRequest'));
  assert.ok(request.indexOf('writeFile(VPN_ARMED()') > 0);
  assert.ok(request.indexOf('writeFile(VPN_ARMED()') < request.indexOf("await vpnApply(`${given.kind}://"));
  const ready = main.indexOf('app.whenReady().then(async () => {');
  assert.ok(main.indexOf('await vpnAtStart();', ready) > ready);
  assert.ok(main.indexOf('await vpnAtStart();', ready) < main.indexOf("protocol.handle('app', answer)", ready));
  assert.match(main, /const VPN_SHUT = 'http:\/\/127\.0\.0\.1:1';/);
  // One proxy for everything, with nothing after it to fall back to; off is the system's own way.
  assert.match(main, /mode: 'fixed_servers', proxyRules: rules/);
  assert.doesNotMatch(main.slice(main.indexOf('async function vpnApply'), main.indexOf('async function vpnAtStart')), /direct:\/\/|,direct/);
  // WireGuard, and a SOCKS5 proxy with a password, are refused rather than half done.
  assert.match(request, /'no-wireguard'/);
  assert.match(request, /'socks5-auth'/);
  // Node fetches no stream itself while the VPN is on (stream.js asks straight).
  assert.match(main, /startsWith\('\/__stream\/'\)\) return vpnIs\(\) \? new Response\('', \{ status: 503 \}\)/);
  assert.match(main, /=== '\/__stream'\) return vpnIs\(\) \? vpnStreamRequest\(request, url\)/);
  // The proxy's password goes to that proxy alone.
  assert.match(main, /authInfo\.host\)\.toLowerCase\(\) !== vpnProxy\.host \|\| authInfo\.port !== vpnProxy\.port\) return;/);
});

test('a server is never asked for an address in a space where Tor is on, nor straight while a VPN runs', async () => {
  // The space's server is to see neither address there: not straight, and not through the VPN either.
  for (const way of ['messages', 'all'] as const) {
    setThroughTor(way);
    await assert.rejects(seenAddress({ host: '192.0.2.1', port: 3480 }, false), /tor-space/);
    await assert.rejects(seenAddress({ host: '192.0.2.1', port: 3480 }, true), /tor-space/);
  }
  setThroughTor('off');
  const lib = source('lib', 'vpn.ts');
  const asked = lib.slice(lib.indexOf('export async function seenAddress'));
  // Both refusals come before anything native is reached.
  assert.ok(asked.indexOf("if (!torOff()) throw new Error('tor-space');") > 0);
  assert.ok(asked.indexOf("if (!through && running.on) throw new Error('vpn-on');") < asked.indexOf('const core = vpnCore();'));
  // The same lock below it, whoever calls.
  assert.match(source('..', 'crates', 'erevos-vpn', 'src', 'lib.rs'), /\(false, Some\(_\)\) => return Err\(io::Error::new\(io::ErrorKind::PermissionDenied, "the VPN is on"\)\),\n\s*\(false, None\) => straight\(host, port\)\.await\?,/);
  // The screen asks nobody there, and says why in place of an address.
  const screen = source('app', 'vpn.tsx');
  assert.ok(screen.includes("if (can !== 'full' || !torOff()) return null;"));
  assert.match(screen, /\{torSpace \? \(\n\s*<Text tone="muted">\{t\('In this space Tor is on, and the server sees neither address: Erevos does not ask it here\.'\)\}<\/Text>/);
});

test('a proxy that fails its test puts back the VPN there was, running if it ran', () => {
  const screen = source('app', 'vpn.tsx');
  const tried = screen.slice(screen.indexOf('async function tryProxy'), screen.indexOf('async function proxyAnswers'));
  assert.equal(tried.match(/await keep\(was\)/g)?.length, 2);
  assert.doesNotMatch(tried, /\.\.\.was, on: false/);
  assert.ok(tried.includes("t('The proxy did not answer, or refused the name and password. Nothing was changed: the VPN you had is on again.')"));
});

test('Tor goes through the VPN, and Never without the VPN holds it back too, said on the switch and in the guide', () => {
  const screen = source('app', 'vpn.tsx');
  assert.ok(!screen.includes('Tor is the exception') && !screen.includes('Tor does not go through the VPN yet'));
  assert.ok(screen.includes("t('Tor goes through the VPN too: in a space where Tor is on, Tor reaches its own network and its bridges through it."));
  for (const lang of ['en', 'el', 'de', 'es', 'fr', 'it', 'pt', 'sh']) {
    const guide = source('guide', `${lang}.ts`);
    const part = guide.slice(guide.indexOf('{#vpn}'), guide.indexOf('{#tor}'));
    const bullets = part.split('\n- ');
    // What Never without the VPN does not hold back is the WireGuard file's own choice alone.
    assert.ok(!bullets[1].includes('[Tor](#tor)') && bullets[1].includes('WireGuard'), lang);
    // Tor's own bullet says it goes through, and that Snowflake does not.
    assert.ok(bullets.some((bullet) => bullet.includes('[Tor](#tor)') && bullet.includes('Snowflake') && bullet.includes('UDP')), lang);
  }
  // Tor starts again each time the VPN turned on, off or anew, and takes the door from Android then.
  const tor = source('lib', 'tor.ts');
  assert.match(tor, /onVpnRan\(\(\) => \{\s*if \(!canTor\(\) \|\| \(wayNow === 'off' && !started\)\) return;\s*started = false;\s*starting = startTor\(bridgesNow\)/);
  const now = source('lib', 'vpn-now.ts');
  assert.match(now, /export function vpnRan\(\): void \{\s*run \+= 1;\s*ran\.forEach\(\(listener\) => listener\(\)\);/);
  const module = source('modules', 'erevos-core', 'android', 'src', 'main', 'java', 'expo', 'modules', 'erevoscore', 'ErevosCoreModule.kt');
  assert.match(module, /val via = ErevosVpn\.via\(\)\s*ErevosTransports\.via\(via\)\s*tor \{\s*ErevosCoreNative\.torStart\([^\n]*, via\.toByteArray\(\)\)/);
  const vpn = source('modules', 'erevos-core', 'android', 'src', 'main', 'java', 'expo', 'modules', 'erevoscore', 'ErevosVpn.kt');
  // Held back: the shut door, never nothing, so Tor does not go around it.
  assert.match(vpn, /fun via\(\): String \{\s*val now = door \?: return ""\s*val token = now\.token \?: return "socks5:\/\/127\.0\.0\.1:\$\{now\.port\}"/);
});

test('what opens its own sockets is given the VPN door, a shut one while the VPN is wanted and not there, and nothing while it is off', async () => {
  // No VPN in this build, and none on: such an engine connects as it always did.
  assert.equal(await vpnSocks('signal'), null);
  const lib = source('lib', 'vpn.ts');
  const asked = lib.slice(lib.indexOf('export async function vpnSocks'), lib.indexOf('/** Try the server again now'));
  // Never answered before the kept VPN has run again.
  assert.ok(asked.indexOf('await startVpn();') > 0 && asked.indexOf('await startVpn();') < asked.indexOf('const core = vpnCore();'));
  // A build whose core has no door for it, with the VPN on: shut, never null.
  assert.match(asked, /if \(!core\.vpnSocks\) return running\.on \|\| \(await held\(\)\) \? doorOf\('socks5', '127\.0\.0\.1', SHUT_PORT, name, '', true\) : null;/);
  // Names go as names.
  assert.match(lib, /kind === 'socks5' \? 'socks5h' : 'https'/);
  // Android hands out the door it holds: the shut one while everything is held back.
  const kotlin = source('modules', 'erevos-core', 'android', 'src', 'main', 'java', 'expo', 'modules', 'erevoscore', 'ErevosVpn.kt');
  assert.match(kotlin, /fun socks\(\): String \{\n\s*val now = door \?: return ""\n\s*return JSONObject\(\)\.put\("port", now\.port\)\.put\("password", now\.token \?: ""\)\.toString\(\)/);
  assert.match(source('modules', 'erevos-core', 'android', 'src', 'main', 'java', 'expo', 'modules', 'erevoscore', 'ErevosCoreModule.kt'), /AsyncFunction\("vpnSocks"\) \{ tor \{ ErevosVpn\.socks\(\) \} \}/);
  // The door itself: SOCKS5 only with the password, and "not allowed" while the VPN is down.
  const door = source('..', 'crates', 'erevos-vpn', 'src', 'door.rs');
  assert.match(door, /if !held\[2\.\.2 \+ ways\]\.contains\(&2\) \{/);
  assert.match(door, /same\(&held\[3 \+ name\.\.3 \+ name \+ word\], pass\.token\.as_bytes\(\)\)/);
  assert.match(door, /Err\(e\) if e\.kind\(\) == DOWN => return socks_say\(&mut stream, 2\)\.await,/);
});

test('a backup proxy is kept beside the WireGuard file, given to the core with it, and never with a proxy as the way', () => {
  assert.equal(checkedSpare(null), null);
  assert.equal(checkedSpare({ kind: 'socks5', host: 'bad host', port: 1080 }), null);
  assert.equal(checkedSpare({ kind: 'socks5', host: 'proxy.example.org', port: 0 }), null);
  assert.deepEqual(checkedSpare({ kind: 'https', host: ' proxy.example.org ', port: 443, user: 'me', pass: 'x', more: 1 }), { kind: 'https', host: 'proxy.example.org', port: 443, user: 'me', pass: 'x' });
  // Anything that is not HTTPS or Shadowsocks is SOCKS5: no other kind reaches the core.
  assert.equal(checkedSpare({ kind: 'wire', host: '10.0.0.1', port: 1080 })?.kind, 'socks5');
  const spare = { kind: 'socks5' as const, host: 'proxy.example.org', port: 1080, user: '', pass: '' };
  assert.deepEqual(wireOf({ ...NO_VPN, kind: 'wire', conf: 'x', spare }).spare, spare);
  assert.equal('spare' in wireOf({ ...NO_VPN, kind: 'wire', conf: 'x' }), false);
  assert.equal('spare' in wireOf({ ...NO_VPN, kind: 'socks5', host: 'a.example', port: 1, spare }), false);
  assert.equal(checkedVpn({ kind: 'wire', spare }).spare?.host, 'proxy.example.org');
  // The core: only beside WireGuard, without a wait for each connection, and the rule holds when both are down.
  const core = source('..', 'crates', 'erevos-vpn', 'src', 'lib.rs');
  assert.match(core, /let spare = if matches!\(way, Running::Wire\(_\)\) \{ settings\.spare \} else \{ None \};/);
  assert.match(core, /Err\(upstream::Fail::Proxy\(_\)\) => \{\n\s*self\.spare_up\.store\(false, Ordering::Relaxed\);\n\s*if self\.never_without \{\n\s*Err\(down\(\)\)/);
  assert.match(core, /if asked\.is_none_or\(\|at\| at\.elapsed\(\) >= ASK_AGAIN\) \{/);
  // The screen says when the spare carries things.
  const screen = source('app', 'vpn.tsx');
  assert.ok(screen.includes("t('WireGuard does not answer: Erevos goes through the backup proxy, and back by itself once WireGuard answers.')"));
  assert.ok(screen.includes("{tab === 'wire' && can === 'full' && file && typeof file === 'object' && setting ? ("));
  for (const lang of ['en', 'el', 'de', 'es', 'fr', 'it', 'pt', 'sh']) {
    const guide = source('guide', `${lang}.ts`);
    const bullets = guide.slice(guide.indexOf('{#vpn}'), guide.indexOf('{#tor}')).split('\n- ');
    assert.ok(bullets[2].includes('SOCKS5') && bullets[2].includes('HTTPS') && bullets[2].includes('WireGuard'), lang);
  }
});

test('when WireGuard answers again after the backup proxy, what was opened through the proxy is opened anew, and the screen names the proxy while it carries', () => {
  const lib = source('lib', 'vpn.ts');
  assert.match(lib, /if \(onSpare && !live\.spare && live\.up\) wayOutChanged\(\);\n\s*onSpare = live\.spare;/);
  // A new start forgets it.
  assert.match(lib, /heard = false;\n\s*onSpare = false;\n\s*try \{/);
  // The line under the switch: the backup proxy first, as the last handshake's time is still known then.
  const screen = source('app', 'vpn.tsx');
  assert.ok(screen.indexOf("state === 'up' && live?.spare") < screen.indexOf("state === 'up' && live?.rtt != null"));
  // A home address the file sends through WireGuard is never asked of the backup proxy, nor reached straight while nothing may go without the VPN.
  assert.match(source('..', 'crates', 'erevos-vpn', 'src', 'lib.rs'), /if literal\(host\)\.is_some_and\(is_home\) \{\n\s*return if self\.never_without \{ Err\(down\(\)\) \} else \{ straight\(host, port\)\.await \};/);
});

test('with no VPN added its switches show off and cannot be changed; «Never without the VPN» is on once one is added (#226)', () => {
  // No VPN: off, whatever the kept setting says (NO_VPN says «never», which read as if nothing could go out).
  assert.equal(usable(NO_VPN), false);
  assert.equal(vpnChoice(usable(NO_VPN), NO_VPN.never), false);
  assert.equal(vpnChoice(false, true), false);
  assert.equal(vpnChoice(false, false), false);
  // A VPN added: «Never without the VPN» is on unless turned off, home devices off unless turned on.
  const added = checkedVpn({ ...NO_VPN, kind: 'wire', conf: USUAL });
  assert.equal(usable(added), true);
  assert.equal(vpnChoice(usable(added), added.never), true);
  assert.equal(vpnChoice(usable(added), added.home), false);
  assert.equal(vpnChoice(true, checkedVpn({ ...added, never: false }).never), false);
  const screen = source('app', 'vpn.tsx');
  // Both switches: the choice only with a VPN, and not to be changed without one, by the screen or by a tap that got through.
  assert.ok(screen.includes('on={vpnChoice(have, setting?.never === true)}'));
  assert.ok(screen.includes('on={vpnChoice(have, setting?.home === true)}'));
  assert.equal(screen.split('disabled={!have || busy}').length - 1, 2);
  assert.match(screen, /async function turnNever\(\) \{\n\s+if \(!setting \|\| busy \|\| !usable\(setting\)\) return;/);
  assert.match(screen, /async function turnHome\(\) \{\n\s+if \(!setting \|\| busy \|\| !usable\(setting\)\) return;/);
  assert.match(screen, /const have = setting !== null && usable\(setting\);/);
  // It says so, and nothing before the setting is read.
  assert.match(screen, /setting === null\n\s+\? ''\n\s+: !have\n\s+\? t\('Turns on by itself once you add a VPN, below: then, when the VPN is down, nothing goes out\. You can turn it off after that\.'\)/);
  assert.ok(screen.includes("t('Yours to choose once you add a VPN, below.')"));
  // Until the setting is read neither switch shows on or off: shown off, «Never without the VPN» jumped to on for whoever has a VPN.
  assert.equal(screen.split('unread={setting === null}').length - 1, 2);
  assert.match(screen, /<View style=\{unread \? \{ opacity: 0 \} : undefined\}>\n\s+<Toggle on=\{on\} \/>\n\s+<\/View>/);
  assert.match(screen, /accessibilityState=\{unread \? \{ disabled: true, busy: true \} : \{ checked: on, disabled: !!disabled \}\}/);
  // A VPN removed leaves the choices as before any was added, so the next one starts with «Never without the VPN» on.
  assert.deepEqual(withoutPart({ ...added, never: false, home: true }, 'wire'), NO_VPN);
  assert.match(screen, /const next = withoutPart\(setting, part\);\n\s+if \(inUse\) await keep\(next\);/);
  assert.equal(NO_VPN.never, true);
  assert.equal(NO_VPN.home, false);
  // The guide says it in every language, in the VPN's own part.
  const said: Record<string, string> = {
    en: '(until you add a VPN it shows off, and cannot be changed)',
    el: '(ώσπου να προσθέσεις VPN φαίνεται κλειστό και δεν αλλάζει)',
    de: '(bis du ein VPN hinzufügst, steht es auf Aus und lässt sich nicht ändern)',
    es: '(hasta que añades una VPN se ve apagado y no se puede cambiar)',
    fr: '(tant qu’aucun VPN n’est ajouté, il s’affiche désactivé et ne peut pas être changé)',
    it: '(finché non aggiungi una VPN appare spento e non si può cambiare)',
    pt: '(até você adicionar uma VPN ele aparece desligado e não pode ser mudado)',
    sh: '(dok ne dodate VPN prikazuje se isključeno i ne može se mijenjati)',
  };
  for (const [lang, words] of Object.entries(said)) {
    const guide = source('guide', `${lang}.ts`);
    assert.ok(guide.slice(guide.indexOf('{#vpn}'), guide.indexOf('{#tor}')).includes(words), lang);
  }
});

test('a tunnel with no post-quantum key connects, and home says so once for its file, with every provider', async () => {
  const other = USUAL.replace(KEY_B, KEY_A);
  const shared = USUAL.replace('[Peer]\n', `[Peer]\nPresharedKey = ${KEY_A}\n`);
  const wire = (conf: string) => ({ ...NO_VPN, on: true, name: 'x', conf });
  const up = { up: true, spare: false, quantum: false };
  assert.equal(confServer(USUAL), KEY_B);
  assert.equal(plainTunnel(wire(USUAL), up), true);
  // Not while it is down, over the backup proxy, with a key agreed, or one in the file; nor for a proxy.
  assert.equal(plainTunnel(wire(USUAL), { ...up, up: false }), false);
  assert.equal(plainTunnel(wire(USUAL), { ...up, spare: true }), false);
  assert.equal(plainTunnel(wire(USUAL), { ...up, quantum: true }), false);
  assert.equal(plainTunnel(wire(shared), up), false);
  assert.equal(plainTunnel({ ...NO_VPN, on: true, kind: 'socks5', host: 'p.example', port: 1080 }, up), false);

  let status: Record<string, unknown> = { on: true, up: true };
  const fake = { vpnStart: async () => undefined, vpnStop: async () => undefined, vpnStatus: async () => JSON.stringify(status), vpnAgain: async () => undefined, vpnSeen: async () => '' };
  setCore(fake as unknown as Parameters<typeof setCore>[0]);
  const looked = () => new Promise((done) => setTimeout(done, 20));
  try {
    await setVpn(wire(USUAL));
    await looked();
    assert.equal(vpnNow().state, 'up', 'it connects all the same');
    assert.equal(vpnPlain(), true);
    await vpnPlainSeen();
    assert.equal(vpnPlain(), false);
    // Started again, as after the app closed: the file was told of.
    await applyVpn(await loadVpn());
    await looked();
    assert.equal(vpnPlain(), false);
    // Another file, even over the same setting: said again. OK twice, or once it is off, does no harm.
    await setVpn({ ...(await loadVpn()), conf: other });
    await looked();
    assert.equal(vpnPlain(), true);
    await Promise.all([vpnPlainSeen(), vpnPlainSeen()]);
    assert.equal((await loadVpn()).plainTold, KEY_A);
    // The provider agreed a key, or the file has one: nothing to say.
    status = { on: true, up: true, quantum: true };
    await setVpn(wire(USUAL));
    await looked();
    assert.equal(vpnPlain(), false);
    status = { on: true, up: true };
    await setVpn(wire(shared));
    await looked();
    assert.equal(vpnPlain(), false);
    // The core does not answer: nothing is claimed. Turned off: it goes, and an OK then keeps nothing on.
    await setVpn(wire(USUAL));
    await looked();
    assert.equal(vpnPlain(), true);
    fake.vpnStatus = async () => { throw new Error('gone'); };
    await applyVpn(wire(USUAL));
    await looked();
    assert.equal(vpnPlain(), false);
    await setVpn({ ...wire(USUAL), on: false });
    await vpnPlainSeen();
    assert.equal((await loadVpn()).on, false);

    // OK once, on a chance failure; then the provider agrees a key, and later the tunnel is without one
    // again, which who holds back packets can bring about: said again, and after a new start too.
    fake.vpnStatus = async () => JSON.stringify(status);
    await setVpn(wire(USUAL));
    await looked();
    await vpnPlainSeen();
    const stale = await loadVpn();
    assert.equal(stale.plainTold, KEY_B);
    status = { on: true, up: true, quantum: true };
    // The keystore does not take it the first time: tried again, and until then nothing is lost.
    const set = store.set.bind(store);
    store.set = () => { throw new Error('keystore'); };
    await applyVpn(await loadVpn());
    await looked();
    store.set = set;
    assert.equal((await loadVpn()).plainTold, KEY_B);
    await applyVpn(await loadVpn());
    await looked();
    assert.equal((await loadVpn()).plainTold, '');
    // The VPN screen keeps its older copy: it does not bring the OK back.
    await keepVpn(stale);
    assert.equal((await loadVpn()).plainTold, '');
    status = { on: true, up: true };
    await applyVpn(await loadVpn());
    await looked();
    assert.equal(vpnPlain(), true);
    // An OK the keystore does not take holds while the app runs.
    store.set = () => { throw new Error('keystore'); };
    await vpnPlainSeen();
    store.set = set;
    vpnAgain();
    await looked();
    assert.equal(vpnPlain(), false);
    assert.equal((await loadVpn()).plainTold, '');
  } finally {
    await applyVpn(NO_VPN);
    setCore(null);
  }
  const banner = source('components', 'vpn-banner.tsx');
  assert.match(banner, /now\.state === 'up' && plain\) return <PlainBanner/);
  assert.match(source('app', 'index.tsx'), /<VpnBanner \/>/);
});

test('a WireGuard file, a proxy and a DNS road stay saved side by side, and one of them runs (#272)', async () => {
  const started: string[] = [];
  let fails = false;
  const fake = {
    vpnStart: async (settings: string) => {
      if (fails) throw new Error('no-peer');
      started.push((JSON.parse(settings) as { kind: string }).kind);
    },
    vpnStop: async () => void started.push('stop'),
    vpnStatus: async () => JSON.stringify({ on: true, up: true }),
    vpnAgain: async () => undefined,
    vpnSeen: async () => '',
  };
  setCore(fake as unknown as Parameters<typeof setCore>[0]);
  const spare = { kind: 'socks5' as const, host: 'spare.example.org', port: 1080, user: '', pass: '' };
  const proxy = { on: true, kind: 'ss' as const, host: 'proxy.example.org', port: 8388, user: '2022-blake3-aes-256-gcm', pass: KEY_A };
  const set = store.set.bind(store);
  try {
    // A proxy kept before #272 says its kind only as the way in use: it is not lost as a file is added.
    store.set('erevos.vpn', JSON.stringify({ ...proxy, name: 'proxy.example.org:8388', conf: '' }));
    const old = await loadVpn();
    assert.equal(old.proxy, 'ss');
    assert.deepEqual(keptParts(old), ['proxy']);
    // As app/vpn.tsx takeConf adds the file.
    await setVpn({ ...old, kind: 'wire', conf: USUAL, name: 'proton', spare, seen: '', seenAt: 0 });
    const both = await loadVpn();
    assert.deepEqual(keptParts(both), ['wire', 'proxy']);
    assert.equal(vpnName(both), 'proton');
    assert.equal(vpnName(both, 'proxy'), 'proxy.example.org:8388');
    // Only what is chosen reaches the core: nothing of the proxy beside the file, nor of the file beside the proxy.
    assert.ok(!JSON.stringify(wireOf(both)).includes('proxy.example.org'));
    const other = choosePart({ ...both, seen: '1.2.3.4', seenAt: 5 }, 'proxy')!;
    assert.deepEqual(wireOf(other), { kind: 'ss', host: 'proxy.example.org', port: 8388, method: '2022-blake3-aes-256-gcm', key: KEY_A, never: true, home: false });
    assert.equal(other.seen, '', 'the address seen through one is not said of the other');
    // Changed, twice and back, and at once from two places: both stay whole.
    await setVpn(other);
    await setVpn(other);
    await setVpn(choosePart(await loadVpn(), 'wire')!);
    assert.deepEqual(started, ['wire', 'ss', 'ss', 'wire']);
    await Promise.all([setVpn(other), setVpn(both)]);
    const after = await loadVpn();
    assert.deepEqual([after.conf, after.name, after.host, after.port, after.user, after.pass, after.proxy, after.spare], [USUAL, 'proton', 'proxy.example.org', 8388, proxy.user, KEY_A, 'ss', spare]);

    // Interrupted: the keystore takes nothing, so what was kept is as it was, and nothing else runs.
    await setVpn(both);
    started.length = 0;
    store.set = () => { throw new Error('keystore'); };
    await assert.rejects(setVpn(other), /keystore/);
    store.set = set;
    assert.equal((await loadVpn()).kind, 'wire');
    assert.deepEqual(started, []);
    // The core does not start it: what was there is put back whole, as the screen does.
    fails = true;
    await assert.rejects(setVpn(other), /no-peer/);
    fails = false;
    await setVpn(both);
    assert.deepEqual(await loadVpn(), both);

    // One that is not in use is deleted: what runs is not started again, and goes on.
    started.length = 0;
    await keepVpn(withoutPart(both, 'proxy'));
    const file = await loadVpn();
    assert.deepEqual(started, []);
    assert.deepEqual([file.on, file.kind, file.conf, file.proxy, file.host, file.pass], [true, 'wire', USUAL, '', '', '']);
    // The one in use is deleted: off, and the other does not take over by itself. Its backup proxy goes with the file.
    const left = withoutPart(both, 'wire');
    assert.deepEqual([left.on, left.kind, left.conf, left.name, left.spare, left.host], [false, 'ss', '', '', null, 'proxy.example.org']);
    assert.deepEqual(withoutPart(left, 'proxy'), NO_VPN);

    // A DNS road beside them, and turned off alone: it is kept.
    const road: VpnSetting = { ...both, kind: 'soar', zone: 't.example.org', key: KEY_B };
    assert.deepEqual(keptParts(road), ['wire', 'proxy', 'road']);
    await setVpn({ ...NO_VPN, kind: 'soar', zone: 't.example.org', key: KEY_B });
    assert.equal((await loadVpn()).zone, 't.example.org');
    // What could not run is not offered.
    assert.equal(choosePart(both, 'road'), null);
    assert.equal(choosePart({ ...both, pass: 'no key' }, 'proxy'), null);
  } finally {
    store.set = set;
    await setVpn(NO_VPN);
    setCore(null);
  }
  assert.equal(store.has('erevos.vpn'), false);
  // The screen: adding one deletes nothing of another, and a late answer is not written over a newer choice.
  const screen = source('app', 'vpn.tsx');
  const part = (from: string, to: string) => screen.slice(screen.indexOf(`async function ${from}`), screen.indexOf(`async function ${to}`));
  assert.doesNotMatch(part('takeConf', 'chooseFile'), /host: ''|pass: ''/);
  assert.doesNotMatch(part('tryProxy', 'keepSpare'), /conf: ''/);
  assert.doesNotMatch(part('tryRoad', 'choose'), /conf: ''|host: ''/);
  assert.match(screen, /if \(latest\.current === of\) await keepQuietly\(/);
  assert.match(part('choose', 'remove'), /await keep\(setting\)\.catch/);
});
