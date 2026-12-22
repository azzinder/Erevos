// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The portable Windows app (desktop/main.js PORTABLE): its keystore sealed with a passphrase
// (desktop/vault.js), never with Windows' key of the account, its lock's words in every language
// (desktop/unlock-words.js), and Check for updates naming the zip.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';
import { test } from 'node:test';

import { LANGS } from '../lib/i18n';
import { packageFile } from '../lib/updates';

type Head = Record<string, unknown>;
type Vault = {
  COST: { N: number; r: number; p: number };
  PASSPHRASE_LEAST: number;
  create: (passphrase: string, cost?: { N: number; r: number; p: number }) => Promise<{ head: Head; key: Buffer }>;
  unlock: (head: Head, passphrase: string) => Promise<Buffer | null>;
  seal: (key: Buffer, name: string, text: string) => string;
  open: (key: Buffer, name: string, value: string) => string;
  readable: (head: unknown) => boolean;
  refusal: (passphrase: string) => string | null;
  pause: (wrong: number) => number;
};
const require = createRequire(import.meta.url);
const vault = require('../../desktop/vault.js') as Vault;
const { WORDS, unlockWords } = require('../../desktop/unlock-words.js') as {
  WORDS: Record<string, Record<string, string>>;
  unlockWords: (locale: string) => Record<string, string>;
};
const desktop = join(import.meta.dirname, '..', '..', 'desktop');
const main = readFileSync(join(desktop, 'main.js'), 'utf8');
// Quick to make, for the checks: the real cost is checked by itself below.
const CHEAP = { N: 2 ** 14, r: 8, p: 1 };

test('a vault opens with its passphrase only, and keeps neither it nor the key', async () => {
  const { head, key } = await vault.create('correct horse battery', CHEAP);
  assert.ok(vault.readable(head));
  const text = JSON.stringify(head);
  assert.doesNotMatch(text, /correct horse/);
  assert.ok(!text.includes(key.toString('base64')));
  assert.ok(!text.includes(key.toString('hex')));
  const again = await vault.unlock(head, 'correct horse battery');
  assert.ok(again && again.equals(key));
  assert.equal(await vault.unlock(head, 'correct horse batterY'), null);
  assert.equal(await vault.unlock(head, ''), null);
  // The same words in another form of their letters (é as e + ´) open it too.
  const { head: accented } = await vault.create('café au lait', CHEAP);
  assert.ok(await vault.unlock(accented, 'café au lait'));
});

test('two vaults of the same passphrase have different salts and keys', async () => {
  const one = await vault.create('the same words', CHEAP);
  const two = await vault.create('the same words', CHEAP);
  assert.notEqual(one.head.salt, two.head.salt);
  assert.ok(!one.key.equals(two.key));
});

test('a sealed value opens only under its key and its own name, and not once changed', async () => {
  const { key } = await vault.create('a passphrase here', CHEAP);
  const { key: other } = await vault.create('a passphrase here', CHEAP);
  const sealed = vault.seal(key, 'secret:erevos-master', 'the value');
  assert.equal(vault.open(key, 'secret:erevos-master', sealed), 'the value');
  assert.notEqual(vault.seal(key, 'secret:erevos-master', 'the value'), sealed, 'a fresh nonce each time');
  assert.throws(() => vault.open(other, 'secret:erevos-master', sealed));
  assert.throws(() => vault.open(key, 'secret:erevos-other', sealed), 'moved to another name');
  const bytes = Buffer.from(sealed, 'base64');
  for (const at of [0, 12, bytes.length - 1]) {
    const changed = Buffer.from(bytes);
    changed[at] ^= 1;
    assert.throws(() => vault.open(key, 'secret:erevos-master', changed.toString('base64')));
  }
  assert.throws(() => vault.open(key, 'secret:erevos-master', 'AAAA'));
});

test('vault.json that asks too much, or too little, is not opened', async () => {
  const good = { v: 1, kdf: 'scrypt', N: 2 ** 17, r: 8, p: 1, salt: Buffer.alloc(16, 1).toString('base64'), check: 'x' };
  assert.ok(vault.readable(good));
  assert.ok(vault.readable({ ...good, N: 2 ** 20, r: 8 }), '1 GB is the most');
  for (const bad of [
    null,
    'text',
    { ...good, v: 2 },
    { ...good, kdf: 'pbkdf2' },
    { ...good, N: 2 ** 21 },
    { ...good, N: 2 ** 10 },
    { ...good, N: 3 * 2 ** 15 },
    { ...good, r: 64 },
    // 2 GB of memory: N and r each in bounds, but together too much.
    { ...good, N: 2 ** 20, r: 16 },
    { ...good, p: 0 },
    { ...good, salt: Buffer.alloc(8).toString('base64') },
    { ...good, check: 1 },
  ]) {
    assert.equal(vault.readable(bad), false, JSON.stringify(bad));
  }
  await assert.rejects(vault.unlock({ ...good, N: 2 ** 22 }, 'x'));
});

test('the real cost is scrypt N 2^17, r 8, p 1, and short passphrases are refused', () => {
  assert.deepEqual(vault.COST, { N: 2 ** 17, r: 8, p: 1 });
  assert.equal(vault.PASSPHRASE_LEAST, 8);
  assert.equal(vault.refusal('1234567'), 'short');
  assert.equal(vault.refusal('12345678'), null);
  assert.equal(vault.refusal('αβγδεζηθ'), null);
  assert.equal(vault.refusal('x'.repeat(1025)), 'long');
});

test('wrong passphrases wait longer after the third, a minute at most', () => {
  assert.deepEqual([0, 1, 2].map(vault.pause), [0, 0, 0]);
  assert.equal(vault.pause(3), 1000);
  assert.equal(vault.pause(4), 2000);
  assert.equal(vault.pause(40), 60_000);
});

test("the lock speaks each of the app's languages, every word in each", () => {
  const keys = Object.keys(WORDS.en).sort();
  for (const lang of LANGS) {
    assert.ok(WORDS[lang], `no words in ${lang}`);
    assert.deepEqual(Object.keys(WORDS[lang]).sort(), keys, lang);
    for (const key of keys) {
      assert.ok(WORDS[lang][key].trim(), `${lang} ${key}`);
      for (const name of WORDS.en[key].match(/\{\w+\}/g) ?? []) assert.ok(WORDS[lang][key].includes(name), `${lang} ${key} ${name}`);
    }
  }
  assert.equal(unlockWords('el-GR').lang, 'el');
  assert.equal(unlockWords('hr').lang, 'sh');
  assert.equal(unlockWords('pt-BR').lang, 'pt');
  assert.equal(unlockWords('ja').lang, 'en');
  assert.equal(unlockWords('').lang, 'en');
});

test('the portable app is portable only with its data folder, and never asks Windows for its key', () => {
  // Windows: beside Erevos.exe; Linux: beside the AppImage, the same folder (one stick for both).
  assert.match(main, /PORTABLE_HOME = WINDOWS \? path\.dirname\(process\.execPath\) : !MAC && process\.env\.APPIMAGE \? path\.dirname\(process\.env\.APPIMAGE\) : null/);
  assert.match(main, /PORTABLE_DATA = PORTABLE_HOME \? path\.join\(PORTABLE_HOME, 'data'\) : null/);
  // Its folders are set before the app is ready, Chromium's own included.
  const setup = main.slice(main.indexOf('if (PORTABLE) {'), main.indexOf('} else {', main.indexOf('if (PORTABLE) {')));
  for (const name of ['appData', 'userData', 'sessionData', 'temp', 'crashDumps']) assert.match(setup, new RegExp(`setPath\\('${name}'`));
  assert.match(setup, /setAppLogsPath/);
  assert.ok(main.indexOf('if (PORTABLE) {') < main.indexOf('app.whenReady()'));
  // The keystore's store is decided before safeStorage is asked anything.
  const store = main.slice(main.indexOf('function secretStore()'), main.indexOf('function secret('));
  assert.ok(store.indexOf('if (PORTABLE)') < store.indexOf('safeStorage'));
  // No window of the app before the passphrase: showWindow and the start both go to the lock.
  assert.match(main, /if \(PORTABLE && !vaultKey\) return showUnlock\(\);/);
  assert.match(main, /if \(PORTABLE && !vaultKey\) \{\s*showUnlock\(\);\s*return;/);
  // PORTABLE.txt keeps it portable where a copy dropped the empty folder data; on Linux it alone does.
  assert.match(main, /isFile\(path\.join\(PORTABLE_HOME, 'PORTABLE\.txt'\)\) \|\| \(WINDOWS && isFolder\(PORTABLE_DATA\)\)/);
  assert.match(setup, /mkdirSync\(PORTABLE_DATA/);
  assert.ok(readFileSync(join(desktop, 'PORTABLE.txt'), 'utf8').includes('data'));
  // Values not sealed by the passphrase are taken in only as the vault is made, never at a later start.
  assert.match(main, /if \(fresh\) await sealAgain\(key\);/);
  // (and by the smoke check, on the folder it made itself.)
  assert.equal((main.match(/sealAgain\(/g) ?? []).length, 3);
  // One passphrase at a time.
  assert.match(main, /if \(unlocking\) return new Response\('', \{ status: 409 \}\);/);
  // The smoke check's own key only where no vault is.
  assert.match(main, /if \(PORTABLE && SMOKE\) \{[^]*?if \(vaultHead\(\) === 'new'\) \{\s*\/\/[^\n]*\n\s*vaultKey = crypto\.randomBytes\(32\);/);
  // The lock's page is served only its own files, with its token.
  assert.match(main, /x-erevos-token'\) !== UNLOCK_TOKEN/);
  const files = JSON.parse(readFileSync(join(desktop, 'package.json'), 'utf8')).build.files as string[];
  for (const name of ['vault.js', 'unlock-words.js', 'unlock.html', 'unlock.js', 'unlock.css', 'unzip.js', 'portable-update.js']) assert.ok(files.includes(name), name);
});

test('Check for updates names the portable zip', () => {
  assert.equal(packageFile('electron', 'portable'), 'erevos-portable-x64.zip');
  assert.equal(packageFile('electron', 'windows'), 'erevos-windows-x64-setup.exe');
});

// «Update the stick» (desktop/portable-update.js, desktop/unzip.js) and the version guard.
type Signed = { sha256?: string; why?: string };
type State = { step: string; received: number; total: number; error: string };
type Update = {
  state: State;
  start: (version: string) => Promise<{ started?: boolean; why?: string }>;
  apply: (pid: number) => { script?: string; start?: string; env?: Record<string, string> };
  clean: () => void;
  leftBehind: () => boolean;
};
const stick = require('../../desktop/portable-update.js') as {
  PortableUpdate: new (options: Record<string, unknown>) => Update;
  signedHash: (sums: string, sig: string, version: string, key?: unknown) => Signed;
  cmdScript: (pid: number) => string;
  plainForCmd: (home: string) => boolean;
  FILE: string;
};
const { unzip, placeOf } = require('../../desktop/unzip.js') as {
  unzip: (file: string, folder: string, onEntry?: (done: number, all: number) => void) => Promise<void>;
  placeOf: (folder: string, name: string) => string | null;
};

// main.js's compareVersions as it is there (main.js needs Electron to load).
const compareVersions = (() => {
  const from = main.indexOf('const VERSION_FORM');
  const to = main.indexOf('/** The version that last opened the data folder');
  return new Function(`${main.slice(from, to)}; return compareVersions;`)() as (a: string, b: string) => number;
})();

type Entry = { name: string; data?: string | Buffer; exec?: boolean; deflate?: boolean };
/** A small zip, as zip(1) makes them: stored or deflated, folders, a Unix file's mode. */
function zipOf(entries: Entry[]): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let at = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name);
    const folder = entry.name.endsWith('/');
    const data = Buffer.from(entry.data ?? '');
    const packed = entry.deflate ? deflateRawSync(data) : data;
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(entry.deflate ? 8 : 0, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(0x031e, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(entry.deflate ? 8 : 0, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE((((folder ? 0o40755 : entry.exec ? 0o100755 : 0o100644) << 16) | (folder ? 0x10 : 0)) >>> 0, 38);
    central.writeUInt32LE(at, 42);
    locals.push(local, name, packed);
    centrals.push(central, name);
    at += 30 + name.length + packed.length;
  }
  const dir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...locals, dir, end]);
}

const scratch = () => mkdtempSync(join(tmpdir(), 'erevos-stick-'));
const sha = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');
const keys = generateKeyPairSync('ed25519');
/** SHA256SUMS.sig as the release computer writes it (pwa/release.mjs), with the checks' own key. */
const signSums = (sums: string, version: string, key = keys.privateKey) => {
  const statement = `erevos release sums v1\nname ${version}\nsha256 ${sha(sums)}\n`;
  return JSON.stringify({ statement, signature: sign(null, Buffer.from(statement), key).toString('base64') });
};

test('a version comes after its own release candidates, and the data folder knows the newest', () => {
  assert.ok(compareVersions('3.0.0', '3.0.0-rc.13') > 0);
  assert.ok(compareVersions('3.0.0-rc.13', '3.0.0-rc.9') > 0);
  assert.ok(compareVersions('3.0.0-rc.1', '3.0.0-beta.2') > 0);
  assert.ok(compareVersions('3.0.0-beta.1', '3.0.0-alpha.9') > 0);
  assert.ok(compareVersions('3.0.1-alpha.1', '3.0.0') > 0);
  assert.ok(compareVersions('3.1.0-rc.1', '3.0.9') > 0);
  assert.equal(compareVersions('3.0.0-rc.12', '3.0.0-rc.12'), 0);
  assert.equal(compareVersions('nonsense', '3.0.0'), 0);
  // An older Erevos opens nothing of a folder a newer one wrote: the lock says so, the smoke check fails.
  assert.match(main, /function newerData\(\)/);
  assert.match(main, /newer \? 'newer'/);
  assert.ok((main.match(/noteVersion\(\)/g) ?? []).length >= 3);
});

test('the stick takes only the list the release key signed for that very version', () => {
  const zipHash = 'a'.repeat(64);
  const sums = `${'b'.repeat(64)}  erevos-x.apk\n${zipHash}  ${stick.FILE}\n`;
  const sig = signSums(sums, '3.0.0-rc.14');
  assert.deepEqual(stick.signedHash(sums, sig, '3.0.0-rc.14', keys.publicKey), { sha256: zipHash });
  // One of several keys is enough, as with the spare key; signed by none of them, refused.
  const stranger = generateKeyPairSync('ed25519').publicKey;
  assert.deepEqual(stick.signedHash(sums, sig, '3.0.0-rc.14', [stranger, keys.publicKey]), { sha256: zipHash });
  assert.deepEqual(stick.signedHash(sums, sig, '3.0.0-rc.14', [stranger]), { why: 'refused' });
  assert.deepEqual(stick.signedHash(sums, sig, '3.0.0-rc.14'), { why: 'refused' });
  // Signed for another version: not this one's yet.
  assert.deepEqual(stick.signedHash(sums, sig, '3.0.0-rc.15', keys.publicKey), { why: 'not yet' });
  // A list changed after it was signed, or signed by another key.
  assert.deepEqual(stick.signedHash(sums.replace('a', 'c'), sig, '3.0.0-rc.14', keys.publicKey), { why: 'refused' });
  assert.deepEqual(stick.signedHash(sums, signSums(sums, '3.0.0-rc.14', generateKeyPairSync('ed25519').privateKey), '3.0.0-rc.14', keys.publicKey), { why: 'refused' });
  // And by default, the real release key, which never signed this.
  assert.deepEqual(stick.signedHash(sums, sig, '3.0.0-rc.14'), { why: 'refused' });
  assert.deepEqual(stick.signedHash('x', 'not json', '3.0.0-rc.14', keys.publicKey), { why: 'not yet' });
  const without = `${'b'.repeat(64)}  erevos-x.apk\n`;
  assert.deepEqual(stick.signedHash(without, signSums(without, '3.0.0-rc.14'), '3.0.0-rc.14', keys.publicKey), { why: 'none' });
});

test('the stick unpacks only plain files under its folder, each as the zip says', async () => {
  const home = scratch();
  try {
    const big = 'Erevos '.repeat(50_000);
    const file = join(home, 'a.zip');
    writeFileSync(
      file,
      zipOf([
        { name: 'Erevos/' },
        { name: 'Erevos/Erevos.AppImage', data: '#!/bin/sh\n', exec: true },
        { name: 'Erevos/resources/app.asar', data: big, deflate: true },
        { name: 'Erevos/empty.txt' },
      ]),
    );
    let last = [0, 0];
    await unzip(file, join(home, 'out'), (done, all) => (last = [done, all]));
    assert.equal(readFileSync(join(home, 'out/Erevos/resources/app.asar'), 'utf8'), big);
    assert.equal(statSync(join(home, 'out/Erevos/Erevos.AppImage')).mode & 0o111, 0o111);
    assert.equal(statSync(join(home, 'out/Erevos/empty.txt')).size, 0);
    assert.deepEqual(last, [big.length + 10, big.length + 10]);
    // A byte changed in a file: its CRC-32 is not the zip's.
    const bad = zipOf([{ name: 'Erevos/x.txt', data: 'hello world' }]);
    bad[30 + 'Erevos/x.txt'.length] ^= 1;
    writeFileSync(file, bad);
    await assert.rejects(unzip(file, join(home, 'out')));
    // A name out of its folder.
    writeFileSync(file, zipOf([{ name: '../escape.txt', data: 'x' }]));
    await assert.rejects(unzip(file, join(home, 'out')), /not a plain path/);
    assert.equal(existsSync(join(home, 'escape.txt')), false);
    for (const name of ['/etc/x', 'C:/x', 'a\\b', 'a/../../b', './a', '']) assert.equal(placeOf(join(home, 'out'), name), null, name);
    assert.equal(placeOf(join(home, 'out'), 'Erevos/data.txt'), join(home, 'out', 'Erevos', 'data.txt'));
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

/** A release on a fake web: SHA256SUMS, its signature, and the zip on «GitHub». */
function fakeRelease(version: string, zip: Buffer, { signedZip = zip } = {}) {
  const sums = `${sha(signedZip)}  ${stick.FILE}\n`;
  const asked: string[] = [];
  const fetch = async (url: string) => {
    asked.push(url);
    if (url.endsWith('/SHA256SUMS')) return new Response(sums);
    if (url.endsWith('/SHA256SUMS.sig')) return new Response(signSums(sums, version));
    if (url.endsWith(`/v${version}/${stick.FILE}`)) return new Response(new Uint8Array(zip), { headers: { 'content-length': String(zip.length) } });
    return new Response('', { status: 404 });
  };
  return { fetch, asked };
}

const NEW_STICK = zipOf([
  { name: 'Erevos/' },
  { name: 'Erevos/Erevos.exe', data: 'new exe' },
  { name: 'Erevos/Erevos.AppImage', data: 'new appimage', exec: true },
  { name: 'Erevos/PORTABLE.txt', data: 'data' },
  { name: 'Erevos/resources/app.asar', data: 'new app', deflate: true },
]);

const oldStick = () => {
  const home = scratch();
  for (const [name, text] of [
    ['Erevos.exe', 'old exe'],
    ['Erevos.AppImage', 'old appimage'],
    ['PORTABLE.txt', 'data'],
    ['resources/app.asar', 'old app'],
    ['old-only.dll', 'not in the new one'],
    ['data/secrets.json', 'kept'],
  ]) {
    mkdirSync(join(home, name, '..'), { recursive: true });
    writeFileSync(join(home, name), text);
  }
  return home;
};

const settled = async (update: Update) => {
  for (let i = 0; i < 200 && !['ready', 'failed'].includes(update.state.step); i++) await new Promise((done) => setTimeout(done, 10));
  return update.state;
};

test('«Update the stick» puts the signed new version in place of the old, its data untouched (Linux)', async () => {
  const home = oldStick();
  try {
    const { fetch, asked } = fakeRelease('3.0.0-rc.14', NEW_STICK);
    const make = (current: string) => new stick.PortableUpdate({ home, current, compare: compareVersions, fetch, windows: false, key: keys.publicKey });
    // Never the same version, nor an older one: nothing is asked of the web.
    assert.deepEqual(await make('3.0.0-rc.14').start('3.0.0-rc.14'), { why: 'not newer' });
    assert.deepEqual(await make('3.0.0').start('3.0.0-rc.14'), { why: 'not newer' });
    assert.equal(asked.length, 0);
    const update = make('3.0.0-rc.13');
    assert.deepEqual(await update.start('3.0.0-rc.14'), { started: true });
    assert.equal((await settled(update)).step, 'ready');
    const how = update.apply(1234);
    assert.equal(how.start, join(home, 'Erevos.AppImage'));
    assert.equal(readFileSync(join(home, 'Erevos.AppImage'), 'utf8'), 'new appimage');
    assert.equal(statSync(join(home, 'Erevos.AppImage')).mode & 0o111, 0o111);
    assert.equal(readFileSync(join(home, 'resources/app.asar'), 'utf8'), 'new app');
    assert.equal(readFileSync(join(home, 'data/secrets.json'), 'utf8'), 'kept');
    // What else is in the folder stays (it may be the person's); nothing of the update is left.
    assert.equal(readFileSync(join(home, 'old-only.dll'), 'utf8'), 'not in the new one');
    for (const name of ['update-new', 'update-old', 'update-new.zip', 'update-new.zip.part']) assert.equal(existsSync(join(home, name)), false, name);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('«Update the stick» takes no zip but the signed one, and no zip without both apps', async () => {
  const home = oldStick();
  try {
    const other = zipOf([{ name: 'Erevos/Erevos.exe', data: 'not signed' }]);
    const make = (fetch: unknown) => new stick.PortableUpdate({ home, current: '3.0.0-rc.13', compare: compareVersions, fetch, windows: false, key: keys.publicKey });
    let update = make(fakeRelease('3.0.0-rc.14', other, { signedZip: NEW_STICK }).fetch);
    await update.start('3.0.0-rc.14');
    assert.equal((await settled(update)).step, 'failed');
    assert.match(update.state.error, /not the one the release key signed/);
    update = make(fakeRelease('3.0.0-rc.14', other).fetch);
    await update.start('3.0.0-rc.14');
    assert.equal((await settled(update)).step, 'failed');
    assert.match(update.state.error, /no Erevos.AppImage/);
    // Nothing changed, nothing left.
    assert.equal(readFileSync(join(home, 'Erevos.exe'), 'utf8'), 'old exe');
    for (const name of ['update-new', 'update-new.zip', 'update-new.zip.part']) assert.equal(existsSync(join(home, name)), false, name);
    // A release not yet signed: nothing downloaded.
    const { fetch, asked } = fakeRelease('3.0.0-rc.15', NEW_STICK);
    assert.deepEqual(await make(fetch).start('3.0.0-rc.16'), { why: 'not yet' });
    assert.ok(!asked.some((url) => url.endsWith('.zip')));
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('on Windows the stick changes by a script once Erevos quits, every old file back if one fails', async () => {
  const home = oldStick();
  try {
    const update = new stick.PortableUpdate({ home, current: '3.0.0-rc.13', compare: compareVersions, fetch: fakeRelease('3.0.0-rc.14', NEW_STICK).fetch, windows: true, key: keys.publicKey });
    await update.start('3.0.0-rc.14');
    assert.equal((await settled(update)).step, 'ready');
    const how = update.apply(4321);
    assert.equal(how.script, join(home, 'data', 'temp', 'erevos-update.cmd'));
    // Nothing moves before Erevos has quit.
    assert.equal(readFileSync(join(home, 'Erevos.exe'), 'utf8'), 'old exe');
    const script = readFileSync(how.script!, 'utf8');
    assert.ok(script.includes('\r\n'));
    assert.match(script, /PID eq 4321/);
    assert.match(script, /if \/i "%N%"=="data" exit \/b/);
    assert.match(script, /:undo/);
    assert.match(script, /start "" "%ROOT%\\Erevos\.exe"/);
    // Not HOME: Erevos starts from this script, with its surroundings.
    assert.doesNotMatch(script, /set "HOME=/);
    // The folder reaches cmd.exe in the environment, never in the script's text (read in the old
    // code page, it would spoil C:\Users\Νίκος): the script is all ASCII.
    assert.deepEqual(how.env, { EREVOS_STICK: home });
    assert.ok(!script.includes(home));
    assert.match(script, /set "ROOT=%EREVOS_STICK%"/);
    assert.ok(/^[\x00-\x7f]*$/.test(script));
    // A PID taken again by another program does not keep it waiting for ever.
    assert.match(script, /if %WAITED% geq 120 goto gone/);
    // Erevos opens again whatever happens: with no new Erevos.exe nothing moves, and with none in place the old ones go back.
    assert.match(script, /if not exist "%NEW%\\Erevos\.exe" goto start/);
    assert.match(script, /if not exist "%ROOT%\\Erevos\.exe" set FAIL=1/);
    assert.equal(stick.cmdScript(4321), script);
    // Windows could not put it in place: at the next start the leftovers go, and Erevos says so.
    mkdirSync(join(home, 'update-new', 'Erevos'), { recursive: true });
    writeFileSync(join(home, 'update-new', 'Erevos', 'Erevos.exe'), 'new exe');
    mkdirSync(join(home, 'update-old'), { recursive: true });
    assert.equal(update.leftBehind(), true);
    assert.equal(update.state.error, 'left');
    for (const name of ['update-new', 'update-old']) assert.equal(existsSync(join(home, name)), false, name);
    assert.equal(update.leftBehind(), false);
    // An old file the script did not put back is put back, not deleted: it may be its only copy.
    rmSync(join(home, 'Erevos.exe'));
    mkdirSync(join(home, 'update-old'), { recursive: true });
    writeFileSync(join(home, 'update-old', 'Erevos.exe'), 'old exe');
    assert.equal(update.leftBehind(), true);
    assert.equal(readFileSync(join(home, 'Erevos.exe'), 'utf8'), 'old exe');
    assert.equal(existsSync(join(home, 'update-old')), false);
    // The script is started by its bare name from its own folder: cmd /c would cut D:\a (1)\… at its space.
    assert.match(main, /spawn\('cmd\.exe', \['\/d', '\/c', path\.basename\(how\.script\)\], \{ cwd: path\.dirname\(how\.script\)/);
    assert.equal(readFileSync(join(home, 'data/secrets.json'), 'utf8'), 'kept');
    assert.match(main, /tellLeftBehind\(\);\n\}/);
    assert.match(main, /env: \{ \.\.\.process\.env, \.\.\.how\.env \}/);
    // A folder cmd.exe would read otherwise is refused before anything is downloaded.
    for (const bad of ['E:\\100% Erevos', 'E:\\a&b', 'E:\\a^b', 'E:\\a!b']) assert.equal(stick.plainForCmd(bad), false, bad);
    assert.equal(stick.plainForCmd('E:\\Erevos (stick)'), true);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('the portable app on Linux starts itself again with the fonts\' and certificates\' places in data, not the AppImage', () => {
  const block = main.slice(main.indexOf('if (process.env.EREVOS_PORTABLE_ENV !== PORTABLE_DATA)'), main.indexOf('Object.assign(process.env, env);'));
  assert.match(block, /spawnSync\(process\.execPath, process\.argv\.slice\(1\)/);
  // The AppImage's runtime would run again, need FUSE 2 where --appimage-extract-and-run was used, or unpack on the stick.
  assert.doesNotMatch(block, /APPIMAGE/);
  assert.match(block, /EREVOS_PORTABLE_ENV: PORTABLE_DATA/);
  assert.match(block, /process\.exit\(again\.status \?\? 1\)/);
  for (const name of ['XDG_CACHE_HOME', 'XDG_DATA_HOME', 'MESA_SHADER_CACHE_DIR']) assert.match(main, new RegExp(`${name}: path\\.join\\(PORTABLE_DATA`));
  // Before Erevos asks to be the one running: else the second start would find the first holding it.
  assert.ok(main.indexOf('spawnSync(process.execPath') < main.indexOf('requestSingleInstanceLock()'));
});
