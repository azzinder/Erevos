// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A VPN from a QR code, and Shadowsocks (#247; lib/proxy-link.ts, app/vpn.tsx,
// crates/erevos-vpn/src/shadow.rs): a socks5://, https:// or ss:// link fills the proxy's fields,
// nothing saved before Test and save; plain HTTP and the old Shadowsocks ciphers are refused; a
// Shadowsocks 2022 server is a way of the Android app's VPN, never of the computer's.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { readProxyLink, ssKeyFine } from '../lib/proxy-link';
import { checkedSpare, checkedVpn, NO_VPN, usable, wireOf } from '../lib/vpn';

import { ROOT } from './words';

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const b64 = (text: string) => Buffer.from(text).toString('base64url');
const key32 = Buffer.alloc(32, 7).toString('base64');
const key16 = Buffer.alloc(16, 7).toString('base64');

test('socks5 and https links fill a proxy; plain http and other things do not', () => {
  assert.deepEqual(readProxyLink('socks5://u:p%40x@1.2.3.4:1080'), { kind: 'socks5', host: '1.2.3.4', port: 1080, user: 'u', pass: 'p@x' });
  assert.deepEqual(readProxyLink('socks5h://Proxy.Example.org:1080/'), { kind: 'socks5', host: 'proxy.example.org', port: 1080, user: '', pass: '' });
  assert.deepEqual(readProxyLink('https://proxy.example.org:443'), { kind: 'https', host: 'proxy.example.org', port: 443, user: '', pass: '' });
  assert.equal(readProxyLink('http://proxy.example.org:8080'), 'plain-http');
  assert.equal(readProxyLink('erevos://add/abc'), 'not-proxy');
  assert.equal(readProxyLink('just text'), 'not-proxy');
  assert.equal(readProxyLink('socks5://host:0'), 'bad-link');
  assert.equal(readProxyLink('socks5://host:70000'), 'bad-link');
  assert.equal(readProxyLink('socks5://ho st:1080'), 'not-proxy');
});

test('ss:// links of the 2022 ciphers fill a Shadowsocks server, in each way they are written', () => {
  assert.deepEqual(readProxyLink(`ss://${b64(`2022-blake3-aes-256-gcm:${key32}`)}@[2001:db8::1]:8388#Erevos`), { kind: 'ss', method: '2022-blake3-aes-256-gcm', password: key32, host: '2001:db8::1', port: 8388 });
  assert.deepEqual(readProxyLink(`ss://2022-blake3-aes-128-gcm:${encodeURIComponent(key16)}@host.eu:443/#x`), { kind: 'ss', method: '2022-blake3-aes-128-gcm', password: key16, host: 'host.eu', port: 443 });
  assert.deepEqual(readProxyLink(`ss://${b64(`2022-blake3-chacha20-poly1305:${key32}@h.eu:1`)}`), { kind: 'ss', method: '2022-blake3-chacha20-poly1305', password: key32, host: 'h.eu', port: 1 });
  // The old ciphers, a key of the wrong length, and plugins are refused.
  assert.equal(readProxyLink(`ss://${b64('aes-256-gcm:pw')}@h:1`), 'ss-method');
  assert.equal(readProxyLink(`ss://${b64(`2022-blake3-aes-128-gcm:${key32}`)}@h:1`), 'bad-link');
  assert.equal(readProxyLink(`ss://${b64(`2022-blake3-aes-256-gcm:${key32}`)}@h:1?plugin=obfs`), 'bad-link');
  assert.ok(ssKeyFine('2022-blake3-aes-256-gcm', key32));
  assert.ok(!ssKeyFine('2022-blake3-aes-256-gcm', key16));
  assert.ok(!ssKeyFine('aes-256-gcm', key32));
  // Without the «=» at the end, or URL-safe: taken, as the core takes it (shadow.rs key_of).
  assert.ok(ssKeyFine('2022-blake3-aes-256-gcm', key32.replace(/=+$/, '')));
  assert.ok(ssKeyFine('2022-blake3-aes-128-gcm', Buffer.alloc(16, 0xfb).toString('base64url')));
  assert.match(read('../crates/erevos-vpn/src/shadow.rs'), /let plain: String = text\.trim\(\)\.trim_end_matches\('='\)/);
  assert.match(read('app/vpn.tsx'), /if \(word === 'bad-key'\) return t\(/);
});

test('the link of an Erevos server, with its key and the user’s, fills the fields (#268)', () => {
  // As erevos-proxy-user writes it: ss://method:server%3Auser@host:8388#Erevos%20name.
  const m = '2022-blake3-aes-256-gcm';
  const user32 = Buffer.alloc(32, 0xfb).toString('base64');
  const both = `${key32}:${user32}`;
  const want = { kind: 'ss', method: m, password: both, host: 'erevos.example.org', port: 8388 };
  assert.deepEqual(readProxyLink(`ss://${m}:${encodeURIComponent(both)}@erevos.example.org:8388#Erevos%20main`), want);
  assert.deepEqual(readProxyLink(`ss://${b64(`${m}:${both}`)}@erevos.example.org:8388#x`), want);
  // Scanned twice, it is read the same.
  assert.deepEqual(readProxyLink(`ss://${m}:${encodeURIComponent(both)}@erevos.example.org:8388`), want);
  // One of the two missing, cut or of another length: refused, not half taken.
  for (const bad of [`${key32}:`, `:${user32}`, `${key32}::${user32}`, `${key32}:${user32.slice(0, 20)}`, `${key32}:${key16}`]) {
    assert.equal(readProxyLink(`ss://${m}:${encodeURIComponent(bad)}@h.eu:8388`), 'bad-link', bad);
    assert.ok(!ssKeyFine(m, bad), bad);
  }
  // ChaCha20 has no users (SIP023), and what the setting would cut is not taken.
  assert.ok(!ssKeyFine('2022-blake3-chacha20-poly1305', both));
  assert.ok(!ssKeyFine(m, Array(6).fill(key32).join(':')));
  // Kept whole, on, and given whole to the core, which takes it by the same rule.
  const kept = checkedVpn({ ...NO_VPN, on: true, kind: 'ss', host: want.host, port: want.port, user: m, pass: both });
  assert.ok(kept.on && usable(kept));
  assert.equal((wireOf(kept) as { key?: string }).key, both);
  assert.match(read('../crates/erevos-ffi/src/lib.rs'), /erevos_vpn::shadow::keys_of\(method, word\(of, "key"\)\)/);
});

test('what a scan answers shows under the button that scanned, whatever it is (#268)', () => {
  const screen = read('app/vpn.tsx');
  const scan = screen.slice(screen.indexOf('async function scan()'), screen.indexOf('const portNumber'));
  const said = scan.match(/setNote\(.+\);/g) ?? [];
  assert.equal(said.length, 5);
  // The first only clears what was there.
  assert.equal(said[0], "setNote('');");
  for (const one of said.slice(1)) assert.match(one, /, 'scan'\);$/);
  assert.match(scan, /takeConf\(text, '', 'scan'\)/);
  const under = /onPress=\{\(\) => void scan\(\)\} \/>\s*<\/Row>\s*\{told\.text && told\.by === 'scan' \?/g;
  assert.equal(screen.match(under)?.length, screen.match(/onPress=\{\(\) => void scan\(\)\}/g)?.length);
});

test('a Shadowsocks setting is kept, checked and given to the core as such', () => {
  const ss = checkedVpn({ ...NO_VPN, on: true, kind: 'ss', host: 'erevos.example.org', port: 8388, user: '2022-blake3-aes-256-gcm', pass: key32 });
  assert.equal(ss.kind, 'ss');
  assert.ok(ss.on && usable(ss));
  assert.deepEqual(wireOf(ss), { kind: 'ss', host: 'erevos.example.org', port: 8388, method: '2022-blake3-aes-256-gcm', key: key32, never: true, home: false });
  // A key that does not fit the cipher cannot run, so it is kept off.
  assert.equal(checkedVpn({ ...ss, pass: key16 }).on, false);
  const ffi = read('../crates/erevos-ffi/src/lib.rs');
  assert.match(ffi, /"socks5" \| "https" \| "ss" => erevos_vpn::Way::Proxy\(proxy\(&settings\)\?\),/);
  // The computer has none: its door stays shut for one.
  assert.match(read('lib/vpn.ts'), /if \(running\.kind === 'wire' \|\| running\.kind === 'ss'\) return doorOf\('socks5', '127\.0\.0\.1', SHUT_PORT, '', '', true\);/);
  assert.match(read('../desktop/main.js'), /if \(given\?\.kind !== 'socks5' && given\?\.kind !== 'https'\) return new Response\('no-wireguard'/);
});

test('the screen fills the fields from the code and saves nothing before Test and save', () => {
  const screen = read('app/vpn.tsx');
  assert.match(screen, /const got = readProxyLink\(text\);/);
  assert.match(screen, /if \(got\.kind === 'ss' && can !== 'full'\) \{/);
  assert.match(screen, /\{can === 'full' \? <Chip label="Shadowsocks"/);
  const scan = screen.slice(screen.indexOf('async function scan()'), screen.indexOf('const portNumber'));
  assert.doesNotMatch(scan, /keep\(|setVpn\(|applyVpn\(/);
});

test('the proxy of an Erevos server is taken as the backup of WireGuard, from its code (#270)', () => {
  const m = '2022-blake3-aes-256-gcm';
  const both = `${key32}:${Buffer.alloc(32, 0xfb).toString('base64')}`;
  const link = readProxyLink(`ss://${m}:${encodeURIComponent(both)}@erevos.example.org:8388#Erevos`);
  assert.ok(typeof link === 'object' && link.kind === 'ss');
  const typed = { kind: 'ss', host: link.host, port: link.port, user: link.method, pass: link.password };
  const spare = checkedSpare(typed);
  assert.deepEqual(spare, typed);
  // Saved twice, or read back from the keystore, it is the same.
  assert.deepEqual(checkedSpare(JSON.parse(JSON.stringify(spare))), spare);
  // The core is given the method and the key by their names (crates/erevos-ffi vpn::proxy), beside the file alone.
  const wire = wireOf({ ...NO_VPN, kind: 'wire', conf: 'x', spare });
  assert.deepEqual(wire.spare, { kind: 'ss', host: 'erevos.example.org', port: 8388, method: m, key: both });
  assert.match(read('../crates/erevos-ffi/src/lib.rs'), /Some\(spare\) if spare\.is_object\(\) => Some\(proxy\(spare\)\?\),/);
  // A key or cipher the core refuses is no backup, and never SOCKS5 with the key as its password: WireGuard starts without it.
  for (const bad of [{ pass: key16 }, { pass: `${key32}:` }, { pass: '' }, { user: 'aes-256-gcm' }, { user: '' }]) assert.equal(checkedSpare({ ...typed, ...bad }), null, JSON.stringify(bad));
  const kept = checkedVpn({ ...NO_VPN, kind: 'wire', spare: { ...typed, pass: 'cut' } });
  assert.equal(kept.spare, null);
  assert.equal('spare' in wireOf(kept), false);
});

test('the backup proxy has a scan of its own, which keeps nothing and says what it read under its button (#270)', () => {
  const screen = read('app/vpn.tsx');
  const scan = screen.slice(screen.indexOf('async function scanSpare()'), screen.indexOf('/** The spare proxy kept beside the file'));
  assert.doesNotMatch(scan, /keep\(|keepSpare\(|setVpn\(|takeConf\(|setTab\(/);
  const said = scan.match(/setNote\(.+\);/g) ?? [];
  assert.equal(said[0], "setNote('');");
  assert.equal(said.length, 5);
  for (const one of said.slice(1)) assert.match(one, /, 'spare'\);$/);
  assert.match(screen, /onPress=\{\(\) => void scanSpare\(\)\} \/>\s*<\/Row>\s*\{told\.text && told\.by === 'spare' \?/);
  // What cannot be kept cannot be saved.
  assert.match(screen, /disabled=\{busy \|\| !spareTyped\}\s*onPress=\{\(\) => void keepSpare\(spareTyped\)\}/);
});

test('Shadowsocks 2022 in the core: a fresh salt and session key each time, the answer tied to it', () => {
  const shadow = read('../crates/erevos-vpn/src/shadow.rs');
  assert.match(shadow, /blake3::Hasher::new_derive_key\("shadowsocks 2022 session subkey"\)/);
  assert.match(shadow, /if head\[0\] != 1 \|\| now\(\)\.abs_diff\(at\) > SKEW \|\| head\[9\.\.9 \+ salt\.len\(\)\] != salt\[\.\.\] \{/);
  assert.match(shadow, /let padding: usize = rng\.random_range\(1\.\.=900\);/);
  assert.match(read('../crates/erevos-vpn/Cargo.toml'), /blake3 = \{ version = "1", default-features = false, features = \["pure"\] \}/);
});

test('the guide says it in every language', () => {
  const said: [string, string][] = [
    ['en', 'can also be a **Shadowsocks** 2022 server'],
    ['el', 'μπορεί να είναι και server **Shadowsocks** 2022'],
    ['de', 'auch ein **Shadowsocks**-2022-Server sein'],
    ['es', 'también puede ser un servidor **Shadowsocks** 2022'],
    ['fr', 'aussi être un serveur **Shadowsocks** 2022'],
    ['it', 'anche un server **Shadowsocks** 2022'],
    ['pt', 'também pode ser um servidor **Shadowsocks** 2022'],
    ['sh', 'može biti i **Shadowsocks** 2022 server'],
  ];
  for (const [lang, words] of said) assert.ok(read(`guide/${lang}.ts`).includes(words), lang);
});
