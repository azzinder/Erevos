// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The portable Windows app (desktop/main.js PORTABLE): its keystore sealed with a passphrase
// (desktop/vault.js), never with Windows' key of the account, its lock's words in every language
// (desktop/unlock-words.js), and Check for updates naming the zip.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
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
  assert.match(main, /PORTABLE_DATA = WINDOWS \? path\.join\(path\.dirname\(process\.execPath\), 'data'\) : null/);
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
  // PORTABLE.txt beside Erevos.exe keeps it portable where a copy dropped the empty folder data.
  assert.match(main, /isFile\(path\.join\(path\.dirname\(process\.execPath\), 'PORTABLE\.txt'\)\) \|\| isFolder\(PORTABLE_DATA\)/);
  assert.match(setup, /mkdirSync\(PORTABLE_DATA/);
  assert.ok(readFileSync(join(desktop, 'PORTABLE.txt'), 'utf8').includes('data'));
  // Values not sealed by the passphrase are taken in only as the vault is made, never at a later start.
  assert.match(main, /if \(fresh\) await sealAgain\(key\);/);
  assert.equal((main.match(/sealAgain\(/g) ?? []).length, 2);
  // One passphrase at a time.
  assert.match(main, /if \(unlocking\) return new Response\('', \{ status: 409 \}\);/);
  // The smoke check's own key only where no vault is.
  assert.match(main, /PORTABLE && SMOKE && vaultHead\(\) === 'new'/);
  // The lock's page is served only its own files, with its token.
  assert.match(main, /x-erevos-token'\) !== UNLOCK_TOKEN/);
  const files = JSON.parse(readFileSync(join(desktop, 'package.json'), 'utf8')).build.files as string[];
  for (const name of ['vault.js', 'unlock-words.js', 'unlock.html', 'unlock.js', 'unlock.css']) assert.ok(files.includes(name), name);
});

test('Check for updates names the portable zip', () => {
  assert.equal(packageFile('electron', 'windows-portable'), 'erevos-windows-x64-portable.zip');
  assert.equal(packageFile('electron', 'windows'), 'erevos-windows-x64-setup.exe');
});
