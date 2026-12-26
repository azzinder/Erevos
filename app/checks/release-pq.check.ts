// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The post-quantum half of a release's signatures (ML-DSA-65): the check without a core
// (desktop/ml-dsa.js) beside the real core's, what the apps, the web app's worker and the portable
// app take once a release key has such a half, and the release tool that makes it.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, generateKeyPairSync, randomBytes, sign, type KeyObject } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { accountPqKey, accountSignPq, newAccount, pqVerify } from '../lib/core';
import { latestTold, NOTICE_SERVER } from '../lib/release-notice';
import { channelSigningOf, channelStatementOf, RELEASE_KEYS, signingOf, statementOf } from '../lib/update-signature';
import { useWasmCore } from './wasm-core';

const ready = useWasmCore() !== null;
const skip = !ready;
if (!ready) console.log('Skipping the post-quantum release checks: build the core first with node checks/build-core.mjs');

const ROOT = join(import.meta.dirname, '../..');
const require = createRequire(import.meta.url);
const mlDsa = require('../../desktop/ml-dsa.js') as {
  verify: (key: Uint8Array, message: Uint8Array, signature: Uint8Array, context?: Uint8Array) => boolean;
  verifyRelease: (key: Uint8Array, data: Uint8Array, signature: Uint8Array) => boolean;
};
const portable = require('../../desktop/portable-update.js') as {
  signedHash: (sums: string, sig: string, version: string, key?: unknown) => { sha256?: string; why?: string };
  RELEASE_KEY_PQ: string;
  SPARE_KEY_PQ: string;
};
const base64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');
const SHA = 'ab'.repeat(32);

/** A release key with both halves, the second an account's of the core, which signs as the release tool does. */
async function releaseKey() {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const account = await newAccount();
  const pqKey = (await accountPqKey(account)).slice(0, 1952);
  return {
    ed25519: publicKey as KeyObject,
    known: { key: base64(publicKey.export({ format: 'der', type: 'spki' }).subarray(-32)), pq: base64(pqKey) },
    pqKey,
    one: (data: Uint8Array) => base64(sign(null, data, privateKey)),
    two: async (data: Uint8Array) => base64(await accountSignPq(account, 'release', data)),
  };
}
type Key = Awaited<ReturnType<typeof releaseKey>>;

const signed = async (statement: string, one: Key, two: Key | null) => {
  const data = Buffer.from(statement);
  return JSON.stringify({ statement, signature: one.one(data), ...(two ? { pq: await two.two(data) } : {}) });
};

test("the check without a core says what the core says, of good signatures and of damaged ones", { skip }, async () => {
  const key = await releaseKey();
  const other = await releaseKey();
  for (const length of [0, 1, 135, 136, 137, 5000]) {
    const data = randomBytes(length);
    const signature = Buffer.from(await key.two(data), 'base64');
    assert.equal(mlDsa.verifyRelease(key.pqKey, data, signature), true, `${length} bytes`);
    assert.equal(mlDsa.verifyRelease(other.pqKey, data, signature), false);
    assert.equal(mlDsa.verifyRelease(key.pqKey, Buffer.concat([data, Buffer.from('x')]), signature), false);
    // The right bytes under another name, or none, are no release's.
    assert.equal(mlDsa.verify(key.pqKey, data, signature), false);
  }
  const data = Buffer.from('a release');
  const signature = Buffer.from(await key.two(data), 'base64');
  // One bit changed, all along it: the challenge, the answer, the hint and the hint's ends.
  for (let at = 0; at < signature.length; at += at < 48 || at > 3240 ? 3 : 97) {
    const changed = Buffer.from(signature);
    changed[at] ^= 1 << (at % 8);
    assert.equal(mlDsa.verifyRelease(key.pqKey, data, changed), false, `byte ${at}`);
    assert.equal(await pqVerify(key.pqKey, 'release', data, changed), false, `byte ${at}, the core`);
  }
  for (const cut of [new Uint8Array(0), signature.subarray(1), Buffer.concat([signature, Buffer.alloc(1)]), Buffer.alloc(3309), Buffer.alloc(3309, 255)]) assert.equal(mlDsa.verifyRelease(key.pqKey, data, cut), false);
  assert.equal(mlDsa.verifyRelease(key.pqKey.subarray(1), data, signature), false);
});

test("an Android release needs both signatures of one key, once that key has two halves", { skip }, async () => {
  const main = await releaseKey();
  const spare = await releaseKey();
  const keys = [main.known, spare.known];
  const release = { version: '3.0.9', build: 17, date: '', apk: { url: 'https://github.com/x', size: 1, sha256: SHA } };
  const own = statementOf(17, SHA);
  assert.equal(await signingOf(await signed(own, main, main), release, keys), 'signed');
  assert.equal(await signingOf(await signed(own, spare, spare), release, keys), 'signed');
  // Ed25519 alone, which a quantum computer could make; or with a half of another key.
  assert.equal(await signingOf(await signed(own, main, null), release, keys), 'refused');
  assert.equal(await signingOf(await signed(own, main, spare), release, keys), 'refused');
  // The second alone is no more enough than the first.
  assert.equal(await signingOf(await signed(own, await releaseKey(), main), release, keys), 'refused');
  for (const pq of ['', 'not base64!', 7, null, base64(randomBytes(3309))]) {
    const damaged = JSON.stringify({ ...(JSON.parse(await signed(own, main, null)) as object), pq });
    assert.equal(await signingOf(damaged, release, keys), 'refused', String(pq).slice(0, 12));
  }
  // An app from before knows the first half alone, and takes what is signed with both.
  assert.equal(await signingOf(await signed(own, main, main), release, main.known.key), 'signed');
  // The channels' statements, the same.
  const channel = channelStatementOf('erevos-plus', '3.1.9', 17, SHA);
  const plus = { ...release, version: '3.1.9', channel: 'plus' as const };
  assert.equal(await channelSigningOf(await signed(channel, main, main), plus, keys), 'signed');
  assert.equal(await channelSigningOf(await signed(channel, main, null), plus, keys), 'refused');
  // The last release from before the key had two: still "not signed yet" for the next one.
  assert.equal(await signingOf(await signed(statementOf(16, SHA), main, null), release, keys), 'not yet');
});

test('a new version is told only with both signatures, and a server without the second tells of none', { skip }, async () => {
  const key = await releaseKey();
  const body = Buffer.from(JSON.stringify({ version: 1, label: '3.0.9', files: {} }));
  const files: Record<string, string | Uint8Array> = {
    'android-update.json': await signed(statementOf(17, SHA), key, key),
    'release.json': body,
    'release.sig': key.one(body),
    'release.pq.sig': await key.two(body),
  };
  const get = async (url: string) => {
    const file = files[url.slice(NOTICE_SERVER.length)];
    return file === undefined ? { status: 404, bytes: new Uint8Array(0) } : { status: 200, bytes: new Uint8Array(Buffer.from(file)) };
  };
  assert.deepEqual(await latestTold(get, key.known), { build: 17, name: '3.0.9' });
  // The app's page in its place, as a server gives for an address it has no file for.
  files['release.pq.sig'] = '<!doctype html>';
  assert.equal(await latestTold(get, key.known), null);
  delete files['release.pq.sig'];
  assert.equal(await latestTold(get, key.known), null);
  // A key with one half does not ask for a second.
  assert.deepEqual(await latestTold(get, key.known.key), { build: 17, name: '3.0.9' });
  await assert.rejects(latestTold(async () => Promise.reject(new Error('silent')), key.known), /silent/);
});

test("the portable app's update needs both signatures too", { skip }, async () => {
  const key = await releaseKey();
  const other = await releaseKey();
  const keys = [key, other].map(({ ed25519, known }) => ({ key: ed25519, pq: known.pq }));
  const sums = `${SHA}  erevos-portable-x64.zip\n`;
  const statement = `erevos release sums v1\nname 3.0.9\nsha256 ${createHash('sha256').update(sums).digest('hex')}\n`;
  assert.deepEqual(portable.signedHash(sums, await signed(statement, key, key), '3.0.9', keys), { sha256: SHA });
  assert.deepEqual(portable.signedHash(sums, await signed(statement, key, null), '3.0.9', keys), { why: 'refused' });
  assert.deepEqual(portable.signedHash(sums, await signed(statement, key, other), '3.0.9', keys), { why: 'refused' });
  assert.deepEqual(portable.signedHash(sums, await signed(statement, key, null), '3.0.9', [key.ed25519]), { sha256: SHA });
});

test("the apps know the post-quantum halves the repository has: of both keys, or of neither", () => {
  const read = (name: string) => (existsSync(join(ROOT, 'pwa', name)) ? readFileSync(join(ROOT, 'pwa', name), 'utf8').trim() : '');
  const halves = [read('release-key-pq.pub'), read('release-key-spare-pq.pub')];
  assert.deepEqual(RELEASE_KEYS.map(({ pq }) => pq), halves);
  assert.deepEqual([portable.RELEASE_KEY_PQ, portable.SPARE_KEY_PQ], halves);
  assert.equal(halves[0] === '', halves[1] === '');
  for (const half of halves) assert.ok(half === '' || Buffer.from(half, 'base64').length === 1952);
  assert.ok(halves[0] === '' || halves[0] !== halves[1]);
  assert.match(readFileSync(join(ROOT, 'desktop/package.json'), 'utf8'), /"ml-dsa\.js"/);
});

// --- The release tool, in a folder of its own ------------------------------------------------------

const hasMlDsa = (() => {
  try {
    generateKeyPairSync('ml-dsa-65' as 'ed25519');
    return true;
  } catch {
    return false;
  }
})();

function releaseComputer() {
  const dir = mkdtempSync(join(tmpdir(), 'erevos-pq-'));
  for (const folder of ['pwa', 'desktop']) mkdirSync(join(dir, folder));
  copyFileSync(join(ROOT, 'pwa/release.mjs'), join(dir, 'pwa/release.mjs'));
  copyFileSync(join(ROOT, 'desktop/ml-dsa.js'), join(dir, 'desktop/ml-dsa.js'));
  const env = { ...process.env, EREVOS_RELEASE_PASSPHRASE: 'only-for-this-check', GITHUB_ACTIONS: '' };
  const run = (...args: string[]) => execFileSync(process.execPath, [join(dir, 'pwa/release.mjs'), ...args], { env, stdio: 'pipe' }).toString();
  const refused = (why: RegExp, ...args: string[]) => assert.throws(() => run(...args), (e: { stderr: Buffer }) => (assert.match(e.stderr.toString(), why), true));
  run('keygen', join(dir, 'main'));
  run('keygen', join(dir, 'spare'), join(dir, 'pwa/release-key-spare.pub'));
  const pub = (name: string) => readFileSync(join(dir, 'pwa', name), 'utf8').trim();
  return { dir, run, refused, pub, done: () => rmSync(dir, { recursive: true, force: true }) };
}

test('a Node with no ML-DSA makes no post-quantum key, says why, and leaves nothing half made', { skip: hasMlDsa }, () => {
  const { dir, refused, done } = releaseComputer();
  try {
    refused(/has no ML-DSA.*use Node 24\.8 or later/, 'keygen-pq', join(dir, 'main'));
    assert.equal(existsSync(join(dir, 'main.pq')), false);
    assert.equal(existsSync(join(dir, 'pwa/release-key-pq.pub')), false);
  } finally {
    done();
  }
});

test('the release tool makes the second half, signs with both, and refuses a release with one', { skip: skip || !hasMlDsa }, async () => {
  const { dir, run, refused, pub, done } = releaseComputer();
  const web = join(dir, 'web');
  try {
    refused(/is not there/, 'keygen-pq', join(dir, 'nobody'));
    run('keygen-pq', join(dir, 'main'));
    refused(/already there/, 'keygen-pq', join(dir, 'main'));
    assert.match(readFileSync(join(dir, 'main.pq'), 'utf8'), /BEGIN ENCRYPTED PRIVATE KEY/);
    // Stopped between the two halves: the public one is made again, the same.
    const first = pub('release-key-pq.pub');
    rmSync(join(dir, 'pwa/release-key-pq.pub'));
    run('keygen-pq', join(dir, 'main'));
    assert.equal(pub('release-key-pq.pub'), first);
    // The way around it: a spare with no second half.
    refused(/Only one of the release key and its spare/, 'channel', dir, join(dir, 'main'), 'lite', '3.2.9', '17', SHA);
    run('keygen-pq', join(dir, 'spare'), join(dir, 'pwa/release-key-spare-pq.pub'));

    const keys = [
      { key: pub('release-key.pub'), pq: pub('release-key-pq.pub') },
      { key: pub('release-key-spare.pub'), pq: pub('release-key-spare-pq.pub') },
    ];
    const worker = `const KEY = '${keys[0].key}';\nconst SPARE = '${keys[1].key}';\nconst KEY_PQ = '${keys[0].pq}';\nconst SPARE_PQ = '${keys[1].pq}';\n`;
    mkdirSync(join(web, 'element-call'), { recursive: true });
    writeFileSync(join(web, 'sw.js'), worker);
    writeFileSync(join(web, 'release.json'), JSON.stringify({ app: 'erevos-web', version: 1, label: '3.0.9', files: { '/sw.js': createHash('sha256').update(worker).digest('hex') } }));
    const sums = join(dir, 'SUMS');
    writeFileSync(sums, `${SHA}  erevos-portable-x64.zip\n`);
    for (const [name, at] of [['main', 0], ['spare', 1]] as const) {
      run('sign', web, join(dir, name), '--android', '17', SHA, '--sums', sums);
      assert.match(run('verify', web), /OK: release 1/);
      assert.match(run('verify-sums', sums, join(web, 'SHA256SUMS.sig')), /OK: SHA256SUMS of 3\.0\.9/);
      // What it signed, the apps take, with the core and without.
      const release = { version: '3.0.9', build: 17, date: '', apk: { url: 'https://github.com/x', size: 1, sha256: SHA } };
      assert.equal(await signingOf(readFileSync(join(web, 'android-update.json'), 'utf8'), release, keys), 'signed');
      const second = readFileSync(join(web, 'release.pq.sig'), 'utf8');
      assert.equal(mlDsa.verifyRelease(Buffer.from(keys[at].pq, 'base64'), readFileSync(join(web, 'release.json')), Buffer.from(second, 'base64')), true);
      assert.equal(readFileSync(join(web, 'element-call/release.pq.sig'), 'utf8'), second);
    }
    // The second signature gone, or another release's: not signed.
    const good = readFileSync(join(web, 'release.pq.sig'));
    rmSync(join(web, 'release.pq.sig'));
    refused(/NOT SIGNED/, 'verify', web);
    writeFileSync(join(web, 'release.pq.sig'), good);
    const update = JSON.parse(readFileSync(join(web, 'android-update.json'), 'utf8')) as Record<string, string>;
    writeFileSync(join(web, 'android-update.json'), JSON.stringify({ ...update, pq: undefined }));
    refused(/android-update\.json is NOT SIGNED/, 'verify', web);
    writeFileSync(join(web, 'android-update.json'), JSON.stringify(update));
    // The channels beside it: the statement of a release from before the second half stays good with
    // the first signature alone, as the server has it; from that release on, both or nothing.
    const channels = [['lite', '3.2.1', true], ['lite-beta', '3.2.0-beta.2', true], ['plus', '7.3.1', true], ['erevos-plus', '3.1.1', true], ['lite', '3.2.2', false], ['lite', '3.2.10', false], ['erevos-plus', '3.1.2-rc.1', false], ['erevos-plus', '4.1.0', false]] as const;
    for (const [channel, name, before] of channels) {
      const kept = join(web, `android-update-${channel}.json`);
      run('channel', web, join(dir, 'main'), channel, name, '16', SHA);
      const both = JSON.parse(readFileSync(kept, 'utf8')) as Record<string, string>;
      assert.doesNotMatch(run('verify', web), /first signature alone/, name);
      writeFileSync(kept, JSON.stringify({ ...both, pq: undefined }));
      if (before) assert.match(run('verify', web), new RegExp(`Android release of ${channel}, name ${name}, .*first signature alone`));
      else refused(/android-update-.*\.json is NOT SIGNED/, 'verify', web);
      // A second signature that is there must be right, however old the release; and the first always.
      writeFileSync(kept, JSON.stringify({ ...both, pq: update.pq }));
      refused(/android-update-.*\.json is NOT SIGNED/, 'verify', web);
      writeFileSync(kept, JSON.stringify({ statement: both.statement, signature: update.signature }));
      refused(/android-update-.*\.json is NOT SIGNED/, 'verify', web);
      rmSync(kept);
    }
    // The private half lost, or another key's in its place: nothing is signed with one alone.
    copyFileSync(join(dir, 'main.pq'), join(dir, 'kept'));
    copyFileSync(join(dir, 'spare.pq'), join(dir, 'main.pq'));
    refused(/is not the post-quantum half the apps know/, 'channel', dir, join(dir, 'main'), 'lite', '3.2.9', '17', SHA);
    rmSync(join(dir, 'main.pq'));
    refused(/is not there: the apps want both signatures/, 'channel', dir, join(dir, 'main'), 'lite', '3.2.9', '17', SHA);
    assert.equal(existsSync(join(dir, 'android-update-lite.json')), false);
    copyFileSync(join(dir, 'kept'), join(dir, 'main.pq'));
    run('channel', dir, join(dir, 'main'), 'lite', '3.2.9', '17', SHA);
  } finally {
    done();
  }
});
