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
import { checkedVpn, NO_VPN, usable, wireOf } from '../lib/vpn';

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
