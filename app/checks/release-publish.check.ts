// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What the release computer checks before it signs a release (deploy/web/publish.sh,
// publish-android.sh, publish-sums.sh, release-check.sh, pwa/apk.mjs), and that a release signed
// with the spare key passes the release tool's own checks (pwa/release.mjs). Everything here is this
// check's own: its keys, its APKs, its repositories in folders. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { createHash, createPrivateKey, createPublicKey, sign, verify, X509Certificate, type KeyObject } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { promisify } from 'node:util';

import { setCore, type Core } from '../lib/core';
import { channelSigningOf } from '../lib/update-signature';

const ROOT = join(import.meta.dirname, '../..');
const { CERTIFICATE, wrongApk } = (await import('../../pwa/apk.mjs')) as {
  CERTIFICATE: string;
  wrongApk: (apk: Buffer, wanted: { package: string; name: string; build: number }, certificate?: string) => string | null;
};
const sha = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex');
const have = (tool: string, arg = '--version') => {
  try {
    execFileSync(tool, [arg], { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
};
const skip = !have('openssl', 'version') || !have('git') || !have('curl') || !have('tar');

// --- An APK of the check's own -------------------------------------------------------------------

const u16 = (n: number) => Buffer.from(Uint16Array.of(n).buffer);
const u32 = (n: number) => Buffer.from(Uint32Array.of(n >>> 0).buffer);
const u64 = (n: number) => Buffer.from(BigUint64Array.of(BigInt(n)).buffer);
const piece = (...parts: Buffer[]) => {
  const all = Buffer.concat(parts);
  return Buffer.concat([u32(all.length), all]);
};

/** Android's binary XML with a manifest element alone. */
function manifest(app: string, name: string, build: number) {
  const strings = ['manifest', 'package', app, 'versionName', name, 'versionCode'];
  const texts = strings.map((s) => Buffer.concat([u16(s.length), Buffer.from(s, 'utf16le'), u16(0)]));
  const offsets = texts.map((_, i) => u32(texts.slice(0, i).reduce((sum, t) => sum + t.length, 0)));
  const start = 28 + 4 * strings.length;
  const body = Buffer.concat(texts);
  const pool = Buffer.concat([u16(1), u16(28), u32(start + body.length), u32(strings.length), u32(0), u32(0), u32(start), u32(0), ...offsets, body]);
  const none = u32(0xffffffff);
  const text = (n: number, value: number) => Buffer.concat([none, u32(n), u32(value), u16(8), Buffer.from([0, 3]), u32(value)]);
  const number = (n: number, value: number) => Buffer.concat([none, u32(n), none, u16(8), Buffer.from([0, 0x10]), u32(value)]);
  const attributes = Buffer.concat([text(1, 2), text(3, 4), number(5, build)]);
  const element = Buffer.concat([u16(0x0102), u16(16), u32(36 + attributes.length), u32(1), none, none, u32(0), u16(20), u16(20), u16(3), u16(0), u16(0), u16(0), attributes]);
  return Buffer.concat([u16(3), u16(8), u32(8 + pool.length + element.length), pool, element]);
}

/** A zip of these files, stored, in its three parts. */
function zip(files: [string, Buffer][]) {
  const entries: Buffer[] = [];
  const directory: Buffer[] = [];
  let at = 0;
  for (const [name, bytes] of files) {
    const same = Buffer.concat([u16(0), u16(0), u16(0), u16(0), u32(0), u32(bytes.length), u32(bytes.length), u16(name.length), u16(0)]);
    const local = Buffer.concat([u32(0x04034b50), u16(20), same, Buffer.from(name), bytes]);
    directory.push(Buffer.concat([u32(0x02014b50), u16(20), u16(20), same, u16(0), u16(0), u16(0), u32(0), u32(at), Buffer.from(name)]));
    entries.push(local);
    at += local.length;
  }
  const list = Buffer.concat(directory);
  const end = (where: number) => Buffer.concat([u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(list.length), u32(where), u16(0)]);
  return { entries: Buffer.concat(entries), list, end };
}

type AndroidKey = { key: KeyObject; certificate: Buffer };

/** The APK signed with v2 and v3, as apksigner does. */
function makeApk({ key, certificate }: AndroidKey, app: string, name: string, build: number, more: [string, Buffer][] = []) {
  const { entries, list, end } = zip([['AndroidManifest.xml', manifest(app, name, build)], ['classes.dex', Buffer.alloc((1 << 20) + 5, 7)], ...more]);
  const chunks: Buffer[] = [];
  for (const part of [entries, list, end(entries.length)]) {
    for (let at = 0; at < part.length; at += 1 << 20) {
      const bytes = part.subarray(at, at + (1 << 20));
      chunks.push(createHash('sha256').update(Buffer.concat([Buffer.from([0xa5]), u32(bytes.length), bytes])).digest());
    }
  }
  const digest = createHash('sha256').update(Buffer.concat([Buffer.from([0x5a]), u32(chunks.length), ...chunks])).digest();
  const spki = createPublicKey(key).export({ format: 'der', type: 'spki' });
  const kind = u32(0x0103);
  const signer = (range: Buffer[]) => {
    const signed = Buffer.concat([piece(piece(kind, piece(digest))), piece(piece(certificate)), ...range, piece()]);
    return piece(piece(piece(signed), ...range, piece(piece(kind, piece(sign('sha256', signed, key)))), piece(spki)));
  };
  const pair = (id: number, value: Buffer) => Buffer.concat([u64(4 + value.length), u32(id), value]);
  const pairs = Buffer.concat([pair(0x7109871a, signer([])), pair(0xf05368c0, signer([u32(28), u32(0x7fffffff)])), pair(0x42726577, Buffer.alloc(9))]);
  const size = u64(pairs.length + 24);
  const block = Buffer.concat([size, pairs, size, Buffer.from('APK Sig Block 42')]);
  return Buffer.concat([entries, block, list, end(entries.length + block.length)]);
}

function androidKey(dir: string, name: string): AndroidKey {
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', join(dir, `${name}.pem`), '-out', join(dir, `${name}.crt`), '-days', '2', '-subj', `/CN=${name}`], { stdio: 'pipe' });
  return { key: createPrivateKey(readFileSync(join(dir, `${name}.pem`))), certificate: new X509Certificate(readFileSync(join(dir, `${name}.crt`))).raw };
}

// --- A release computer, a download repository, the repository built in, a server ------------------

let dir = '';
let own: AndroidKey;
let other: AndroidKey;
let commit = '';
const env = () => ({
  ...process.env,
  PATH: `${join(dir, 'bin')}:${process.env.PATH}`,
  EREVOS_RELEASE_PASSPHRASE: 'only-for-this-check',
  EREVOS_RELEASES_URL: `file://${join(dir, 'downloads')}`,
  EREVOS_SOURCE_URL: `file://${join(dir, 'source')}`,
  EREVOS_APK_CERTIFICATE: sha(own.certificate),
  GITHUB_ACTIONS: '',
});
const exec = promisify(execFile);
const tool = (...args: string[]) => exec('node', [join(dir, 'root/pwa/release.mjs'), ...args], { env: env() });
const script = (name: string, ...args: string[]) => exec('sh', [join(dir, 'root/deploy/web', name), ...args], { env: env() });
const git = (where: string, ...args: string[]) =>
  execFileSync('git', ['-C', where, '-c', 'user.name=check', '-c', 'user.email=check@example.org', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', ...args], { stdio: 'pipe' }).toString().trim();

before(() => {
  if (skip) return;
  dir = mkdtempSync(join(tmpdir(), 'erevos-publish-'));
  for (const folder of ['bin', 'root/pwa', 'root/desktop', 'root/deploy/web', 'source', 'downloads', 'server']) mkdirSync(join(dir, folder), { recursive: true });
  own = androidKey(dir, 'own');
  other = androidKey(dir, 'other');
  for (const file of ['release.mjs', 'apk.mjs']) copyFileSync(join(ROOT, 'pwa', file), join(dir, 'root/pwa', file));
  for (const file of ['publish.sh', 'publish-android.sh', 'publish-sums.sh', 'release-check.sh']) copyFileSync(join(ROOT, 'deploy/web', file), join(dir, 'root/deploy/web', file));
  copyFileSync(join(ROOT, 'desktop/ml-dsa.js'), join(dir, 'root/desktop/ml-dsa.js'));
  // In deploy.sh's place, one that keeps what it is given.
  writeFileSync(join(dir, 'root/deploy/web/deploy.sh'), `#!/bin/sh\nrm -rf '${join(dir, 'deployed')}'\ncp -r "$3" '${join(dir, 'deployed')}'\n`, { mode: 0o755 });
  // In ssh's place, one that runs it here, with this folder's server.
  writeFileSync(join(dir, 'bin/ssh'), `#!/bin/sh\n[ "$1" = -t ] && shift\nshift\ncd '${join(dir, 'server')}' && printf '%s' "$1" | sed -e 's#/var/www/#${join(dir, 'server')}/#g' > cmd && sh cmd\n`, { mode: 0o755 });
  writeFileSync(join(dir, 'bin/sudo'), '#!/bin/sh\nexec "$@"\n', { mode: 0o755 });
  git(join(dir, 'root'), 'init', '-q');
  git(join(dir, 'source'), 'init', '-q');
  git(join(dir, 'source'), 'commit', '-q', '--allow-empty', '-m', 'one');
  commit = git(join(dir, 'source'), 'rev-parse', 'HEAD');
  for (const [key, pub] of [['key', 'release-key.pub'], ['spare', 'release-key-spare.pub'], ['stranger', 'stranger.pub']] as const)
    execFileSync('node', [join(dir, 'root/pwa/release.mjs'), 'keygen', join(dir, key), join(dir, 'root/pwa', pub)], { env: env(), stdio: 'pipe' });
});

after(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

type Release = { version: string; channel: string; files: Record<string, Buffer>; apk?: string; built?: string; build?: number };

/** Puts a release in the download repository and in the one it was built in, tagged there. */
function release({ version, channel, files, apk, built = commit, build = 9 }: Release, only?: 'downloads') {
  const json = { name: version, build, commit: built.slice(0, 7), channel, apk: apk ? { url: `https://example.org/${apk}`, size: 1, sha256: sha(files[apk]) } : null };
  const all: Record<string, Buffer> = {
    ...files,
    SHA256SUMS: Buffer.from(Object.keys(files).sort().map((name) => `${sha(files[name])}  ${name}\n`).join('')),
    'version.json': Buffer.from(JSON.stringify(json)),
  };
  for (const where of only ? [`downloads/v${version}`] : [`downloads/v${version}`, `source/releases/download/v${version}`]) {
    rmSync(join(dir, where), { recursive: true, force: true });
    mkdirSync(join(dir, where), { recursive: true });
    for (const [name, bytes] of Object.entries(all)) writeFileSync(join(dir, where, name), bytes);
  }
  if (!only) git(join(dir, 'source'), 'tag', '-f', `v${version}`, commit);
}

/** A web app as pwa/build.mjs leaves it, as far as the release tool looks. */
function webApp(version: string, built = commit) {
  const web = mkdtempSync(join(dir, 'web-'));
  const keys = ['release-key.pub', 'release-key-spare.pub'].map((name) => `'${readFileSync(join(dir, 'root/pwa', name), 'utf8').trim()}'`);
  const worker = `const KEYS = [${keys.join(', ')}];\n`;
  writeFileSync(join(web, 'sw.js'), worker);
  writeFileSync(join(web, 'release.json'), JSON.stringify({ app: 'erevos-web', version: 1, label: version, created: 'now', commit: built, files: { '/sw.js': sha(worker) } }));
  execFileSync('tar', ['-czf', `${web}.tar.gz`, '-C', web, '.']);
  return { web, packed: readFileSync(`${web}.tar.gz`) };
}

test("the APK check pins the certificate README.md gives", () => {
  const shown = readFileSync(join(ROOT, 'README.md'), 'utf8').match(/^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/m)?.[0];
  assert.equal(shown?.replaceAll(':', '').toLowerCase(), CERTIFICATE);
});

test('an APK passes only whole, with the right key, and as the app, version and build it is said to be', { skip }, () => {
  const apk = makeApk(own, 'app.erevos', '3.0.9', 9);
  const wanted = { package: 'app.erevos', name: '3.0.9', build: 9 };
  const cert = sha(own.certificate);
  assert.equal(wrongApk(apk, wanted, cert), null);
  assert.match(wrongApk(apk, wanted)!, /another certificate/);
  assert.match(wrongApk(makeApk(other, 'app.erevos', '3.0.9', 9), wanted, cert)!, /another certificate/);
  assert.match(wrongApk(apk, { ...wanted, package: 'app.erevos.plus' }, cert)!, /is app\.erevos, not app\.erevos\.plus/);
  assert.match(wrongApk(apk, { ...wanted, build: 10 }, cert)!, /build 9, not/);
  assert.match(wrongApk(apk, { ...wanted, name: '3.0.8' }, cert)!, /not 3\.0\.8/);
  // One byte changed anywhere, the signing block and the zip's end included, and it no longer passes.
  const zeros = apk.indexOf(Buffer.alloc(9), apk.indexOf(Buffer.from('APK Sig Block 42')) - 40);
  for (let at = 0; at < apk.length; at += at > 4000 && at < apk.length - 5000 ? 100_003 : 7) {
    if (at >= zeros - 12 && at < zeros + 9) continue; // Padding of the block, which nothing reads.
    const changed = Buffer.from(apk);
    changed[at] ^= 0x10;
    assert.notEqual(wrongApk(changed, wanted, cert), null, `byte ${at} of ${apk.length}`);
  }
  for (const cut of [apk.subarray(0, -1), Buffer.concat([apk, Buffer.from('x')]), apk.subarray(0, 40), Buffer.alloc(0)]) assert.notEqual(wrongApk(cut, wanted, cert), null);
  // Two manifests, which two readers could take differently.
  assert.match(wrongApk(makeApk(own, 'app.erevos', '3.0.9', 9, [['AndroidManifest.xml', manifest('x', '1', 1)]]), wanted, cert)!, /more than one/);
});

test('publish.sh signs the web app and the APK it looked at itself, and nothing that does not fit', { skip }, async () => {
  const version = '3.0.9';
  const { packed } = webApp(version);
  const apk = makeApk(own, 'app.erevos', version, 9);
  const good: Release = { version, channel: 'erevos', apk: 'erevos-android.apk', files: { 'erevos-web.tar.gz': packed, 'erevos-android.apk': apk } };
  const run = (key = 'key') => script('publish.sh', version, 'me@server', 'app.example.org', join(dir, key));
  const refused = async (why: RegExp) => {
    rmSync(join(dir, 'deployed'), { recursive: true, force: true });
    await assert.rejects(run(), (e: { stderr: string; stdout: string }) => (assert.match(e.stderr, why), assert.doesNotMatch(e.stdout, /Signed/), true));
    assert.equal(existsSync(join(dir, 'deployed')), false);
  };
  release(good);
  const { stdout } = await run();
  assert.match(stdout, /with the same SHA256SUMS and version\.json/);
  assert.match(stdout, /OK: app\.erevos 3\.0\.9, build 9/);
  assert.ok(existsSync(join(dir, 'deployed/android-update-erevos.json')));
  // The spare's file in the first's place: the same command goes all the way, and says so.
  const spare = await run('spare');
  assert.match(spare.stderr, /WARNING: signed with the SPARE release key/);
  await tool('verify', join(dir, 'deployed'), join(dir, 'root/pwa/release-key-spare.pub'));

  // Another APK put in the download repository, with its lists changed to fit.
  const bad = makeApk(other, 'app.erevos', version, 9);
  release({ ...good, files: { ...good.files, 'erevos-android.apk': bad } }, 'downloads');
  await refused(/SHA256SUMS is not the same in/);
  // In both repositories: Android's own key still tells.
  release({ ...good, files: { ...good.files, 'erevos-android.apk': bad } });
  await refused(/another certificate/);
  // An APK of Erevos's own, older, under this release's name.
  release({ ...good, files: { ...good.files, 'erevos-android.apk': makeApk(own, 'app.erevos', '3.0.8', 8) } });
  await refused(/is 3\.0\.8, build 8, not 3\.0\.9, build 9/);
  // A file that is not the one its list names.
  release(good);
  writeFileSync(join(dir, `downloads/v${version}/erevos-android.apk`), bad);
  await refused(/is not the one its SHA256SUMS names/);
  // Built from another commit than the tag's: said by version.json, or by the web app.
  release({ ...good, built: 'f'.repeat(40) });
  await refused(/says it was built from fffffff/);
  release({ ...good, files: { ...good.files, 'erevos-web.tar.gz': webApp(version, 'f'.repeat(40)).packed } });
  await refused(/not from the tag's/);
  // No such version where it was built.
  release(good);
  git(join(dir, 'source'), 'tag', '-d', `v${version}`);
  await refused(/has no v3\.0\.9/);
});

test("publish-android.sh looks at the APK too; Erevos Lite's has only its tag where it was built", { skip }, async () => {
  const run = (version: string) => script('publish-android.sh', version, 'me@server', join(dir, 'key'));
  mkdirSync(join(dir, 'server/erevos-web/current'), { recursive: true });
  const lite = (apk: Buffer): Release => ({ version: '3.2.9', channel: 'lite', apk: 'erevos-lite-android.apk', files: { 'erevos-lite-android.apk': apk } });
  release(lite(makeApk(own, 'app.erevos.lite', '3.2.9', 9)));
  rmSync(join(dir, 'source/releases/download/v3.2.9'), { recursive: true });
  assert.match((await run('3.2.9')).stdout, /OK: app\.erevos\.lite 3\.2\.9, build 9/);
  const served = readFileSync(join(dir, 'server/erevos-web/current/android-update-lite.json'), 'utf8');
  assert.match(served, /channel lite\\nname 3\.2\.9\\nbuild 9/);
  // The app takes what was signed (lib/update-signature.ts), Erevos+'s as its own channel.
  const plus = makeApk(own, 'app.erevos.plus', '3.1.9', 9);
  release({ version: '3.1.9', channel: 'erevos-plus', apk: 'erevos-plus-android.apk', files: { 'erevos-plus-android.apk': plus } });
  await run('3.1.9');
  const pub = readFileSync(join(dir, 'root/pwa/release-key.pub'), 'utf8').trim();
  const spki = (raw: Uint8Array) => createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), raw]), format: 'der', type: 'spki' });
  setCore({ signatureVerify: async (key: Uint8Array, message: Uint8Array, signature: Uint8Array) => Uint8Array.of(verify(null, message, spki(key), signature) ? 1 : 0) } as unknown as Core);
  try {
    const wanted = { version: '3.1.9', build: 9, date: '', apk: { url: '', size: 1, sha256: sha(plus) }, channel: 'plus' as const };
    assert.equal(await channelSigningOf(readFileSync(join(dir, 'server/erevos-web/current/android-update-erevos-plus.json'), 'utf8'), wanted, pub), 'signed');
  } finally {
    setCore(null);
  }
  // A version.json of another release, or of another APK than SHA256SUMS names.
  const said = join(dir, 'downloads/v3.1.9/version.json');
  const text = readFileSync(said, 'utf8');
  writeFileSync(said, text.replace('3.1.9', '3.1.8'));
  await assert.rejects(run('3.1.9'), /says it is 3\.1\.8/);
  writeFileSync(said, text.replace(sha(plus), 'cd'.repeat(32)));
  await assert.rejects(run('3.1.9'), /name different APKs/);
  // Erevos's app as Lite's, or one of another key: nothing new is served.
  for (const [apk, why] of [[makeApk(own, 'app.erevos', '3.2.9', 9), /is app\.erevos, not app\.erevos\.lite/], [makeApk(other, 'app.erevos.lite', '3.2.9', 9), /another certificate/]] as const) {
    release(lite(apk), 'downloads');
    await assert.rejects(run('3.2.9'), why);
    assert.equal(readFileSync(join(dir, 'server/erevos-web/current/android-update-lite.json'), 'utf8'), served);
  }
});

test('publish-sums.sh signs a longer list only: what was signed stays, what was added it hashes itself', { skip }, async () => {
  const version = '3.0.9';
  const current = join(dir, 'server/erevos-web/current');
  mkdirSync(current, { recursive: true });
  const first = { 'erevos-android.apk': Buffer.from('apk'), 'erevos-web.tar.gz': Buffer.from('web') };
  const base: Release = { version, channel: 'erevos', files: first };
  release(base);
  writeFileSync(join(current, 'release.json'), JSON.stringify({ label: version }));
  await tool('sums', current, join(dir, 'key'), version, join(dir, `downloads/v${version}/SHA256SUMS`));
  const run = (key = 'key') => script('publish-sums.sh', version, 'me@server', join(dir, key));
  const dmg = { 'erevos-macos.dmg': Buffer.from('dmg') };

  release({ ...base, files: { ...first, ...dmg } });
  const { stdout } = await run();
  assert.match(stdout, /every file of it is still there, unchanged/);
  assert.match(stdout, /OK: erevos-macos\.dmg, as/);
  assert.doesNotMatch(stdout, /OK: erevos-android\.apk, as/);
  const now = readFileSync(join(current, 'SHA256SUMS'), 'utf8');
  assert.match(now, /erevos-macos\.dmg/);
  // The spare signs it too; a key that is neither does not.
  assert.match((await run('spare')).stderr, /SPARE/);
  await assert.rejects(run('stranger'), /That is not the release key/);

  const keeps = async (why: RegExp) => {
    await assert.rejects(run(), why);
    assert.equal(readFileSync(join(current, 'SHA256SUMS'), 'utf8'), now);
  };
  // A file signed before, changed or gone, in both repositories.
  release({ ...base, files: { ...first, ...dmg, 'erevos-android.apk': Buffer.from('another') } });
  await keeps(/erevos-android\.apk was signed before with another hash/);
  release({ ...base, files: dmg });
  await keeps(/is gone from the list/);
  // One added that is not what the list says.
  const more = { ...first, ...dmg, 'erevos-new.zip': Buffer.from('new') };
  release({ ...base, files: more });
  writeFileSync(join(dir, `downloads/v${version}/erevos-new.zip`), 'not it');
  await keeps(/erevos-new\.zip is not the one its SHA256SUMS names/);
  // A list on the server that no release key signed.
  release({ ...base, files: more });
  writeFileSync(join(current, 'SHA256SUMS'), now.replace('erevos-web', 'erevos-wab'));
  await assert.rejects(run(), /is not one the release key signed/);
  // Another release's web app served: nothing is even read.
  writeFileSync(join(current, 'release.json'), JSON.stringify({ label: '3.0.8' }));
  await assert.rejects(run(), /is 3\.0\.8, not 3\.0\.9/);
});

test('verify takes the release key or its spare, says when it was the spare, and a key given alone counts', { skip }, async () => {
  const pub = (name: string) => join(dir, 'root/pwa', name);
  const { web } = webApp('3.0.9');
  const list = join(dir, 'LIST');
  writeFileSync(list, `${'ab'.repeat(32)}  erevos-android.apk\n`);
  const signWith = (key: string) => tool('sign', web, join(dir, key), '--android', '9', 'ab'.repeat(32), '--sums', list);
  await signWith('key');
  const first = await tool('verify', web);
  assert.equal(first.stderr, '');
  assert.match(first.stdout, /OK: release 1 \(3\.0\.9\)/);
  await assert.rejects(tool('verify', web, pub('release-key-spare.pub')), /NOT SIGNED with the key/);

  await signWith('spare');
  // A channel's statement from before, by the first key, stays good beside it.
  await tool('channel', web, join(dir, 'key'), 'lite', '3.2.9', '10', 'cd'.repeat(32));
  const second = await tool('verify', web);
  assert.match(second.stderr, /WARNING: signed with the SPARE release key/);
  assert.match(second.stdout, /OK: the Android release of lite/);
  assert.match((await tool('verify-sums', list, join(web, 'SHA256SUMS.sig'))).stderr, /SPARE/);
  await assert.rejects(tool('verify', web, pub('release-key.pub')), /NOT SIGNED with the key/);
  await assert.rejects(tool('verify-sums', list, join(web, 'SHA256SUMS.sig'), pub('release-key.pub')), /NOT SIGNED with the key/);
  // On GitHub the warning is on the run's page.
  const watched = await exec('node', [join(dir, 'root/pwa/release.mjs'), 'verify', web], { env: { ...env(), GITHUB_ACTIONS: 'true' } });
  assert.match(watched.stdout, /^::warning::signed with the SPARE/m);

  // One statement, or the release itself, by a key that is neither.
  await tool('channel', web, join(dir, 'stranger'), 'lite', '3.2.9', '10', 'cd'.repeat(32));
  await assert.rejects(tool('verify', web), /android-update-lite\.json is NOT SIGNED with the key .*, nor with the spare/);
  await assert.rejects(signWith('stranger'), /carries another public key/);
});
