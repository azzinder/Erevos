// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A new release of the web app (pwa/sw.js): the worker gets it ready while the app is open, takes
// it into use when the app opens again in its only window, and a check that was still asking the
// server meanwhile does not undo that, putting back the release whose files were let go of.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';

import { accountPqKey, accountSignPq, newAccount } from '../lib/core';
import { useWasmCore } from './wasm-core';

const WORKER = readFileSync(join(import.meta.dirname, '../../pwa/sw.js'), 'utf8');
const APP = 'https://erevos.example';

const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const KEY = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('base64');
const hash = (text: string) => createHash('sha256').update(text).digest('hex');

/** A release as pwa/build.mjs lists it, and its signature. */
function release(version: number, files: Record<string, string>, app = 'erevos-web') {
  const body = Buffer.from(JSON.stringify({ app, version, files: Object.fromEntries(Object.entries(files).map(([p, text]) => [p, hash(text)])) }));
  return { files, body, signature: sign(null, body, privateKey).toString('base64') };
}

type Release = ReturnType<typeof release>;

const ML_DSA = readFileSync(join(import.meta.dirname, '../../desktop/ml-dsa.js'), 'utf8');

const OLD = release(9, { '/index.html': 'page 9', '/app.js': 'app 9', '/sw.js': 'worker', '/chunk.js': 'chunk 9' });
const NEW = release(10, { '/index.html': 'page 10', '/app.js': 'app 10', '/sw.js': 'worker', '/chunk.js': 'chunk 10' });

/** What a browser keeps for the web app: Cache Storage, and the floor's IndexedDB (null: a worker from before it). */
const disk = () => ({ caches: new Map<string, Map<string, Response>>(), floor: new Map<string, unknown>() as Map<string, unknown> | null });

/** As much of IndexedDB as the worker uses, over `kept`. */
function indexedDBOf(kept: Map<string, unknown>) {
  const later = <T extends object>(request: T, ...events: string[]) => {
    setTimeout(() => events.forEach((event) => (request as Record<string, (() => void) | undefined>)[event]?.()));
    return request;
  };
  const transaction = () => {
    const now = {};
    const store = {
      transaction: now,
      get: (key: string) => later({ result: kept.get(key) }, 'onsuccess'),
      put: (value: unknown, key: string) => (kept.set(key, value), later(now, 'oncomplete'), {}),
    };
    return { objectStore: () => store };
  };
  return { open: () => later({ result: { createObjectStore: () => undefined, close: () => undefined, transaction } }, 'onupgradeneeded', 'onsuccess') };
}

// The worker installed by a browser, its server offering `offered`, which a test may change, or
// make wait (`held`) before it answers for the release.
function browser(first: Release, app = 'erevos-web', spare = '', { caches, floor } = disk(), pq = '') {
  const server = { offered: first, held: null as Promise<void> | null, second: null as Response | null };
  const open = async (name: string) => {
    if (!caches.has(name)) caches.set(name, new Map());
    const store = caches.get(name)!;
    return {
      match: async (key: string) => store.get(key)?.clone(),
      put: async (key: string, response: Response) => void store.set(key, response.clone()),
    };
  };
  const fetch = async (path: string) => {
    if (path === '/release.json' && server.held) await server.held;
    const offered = server.offered;
    if (path === '/release.json') return new Response(offered.body);
    if (path === '/release.sig') return new Response(offered.signature);
    if (path === '/release.pq.sig' && server.second) return server.second.clone();
    return path in offered.files ? new Response(offered.files[path]) : new Response('', { status: 404 });
  };
  const listeners: Record<string, (event: unknown) => void> = {};
  const self = {
    addEventListener: (type: string, listener: (event: unknown) => void) => void (listeners[type] = listener),
    clients: { matchAll: async () => [], claim: async () => undefined },
    skipWaiting: async () => undefined,
    location: { origin: APP },
  };
  const worker = WORKER.replace('__EREVOS_PUBLIC_KEY__', KEY).replace('__EREVOS_SPARE_KEY__', spare || '__EREVOS_SPARE_KEY__').replace('__EREVOS_WEB_APP__', app).replace('__EREVOS_APP_ORIGIN__', '').replace('__EREVOS_CALL_ORIGIN__', '').replace('__EREVOS_PUBLIC_KEY_PQ__', pq).replace("'__EREVOS_ML_DSA__'", () => `(() => { const module = {}; ${ML_DSA}; return module.exports; })()`);
  vm.runInNewContext(worker, { self, caches: { open, keys: async () => [...caches.keys()], delete: async (name: string) => caches.delete(name) }, Response, URL, crypto, TextEncoder, TextDecoder, DOMException, setTimeout, fetch, atob, ...(floor ? { indexedDB: indexedDBOf(floor) } : {}) });
  const fire = async (type: string) => {
    let work: Promise<unknown> = Promise.resolve();
    listeners[type]({ waitUntil: (promise: Promise<unknown>) => (work = promise) });
    await work;
  };
  const ask = (what: string) =>
    new Promise<{ current: { version: number } | null; pending: { version: number } | null; refused: unknown[] }>((resolve) =>
      listeners.message({ data: { erevos: what }, ports: [{ postMessage: resolve }], waitUntil: () => undefined }),
    );
  const got = async (path: string, mode: string) => {
    let answer: Promise<Response> | undefined;
    listeners.fetch({ request: { url: `${APP}${path}`, method: 'GET', mode }, respondWith: (response: Promise<Response> | Response) => (answer = Promise.resolve(response)), waitUntil: () => undefined });
    const response = await answer!;
    return `${response.status} ${await response.text()}`;
  };
  return { server, fire, ask, open: (path: string) => got(path, 'navigate'), load: (path: string) => got(path, 'no-cors') };
}

test('a new release waits for the app to open again, then is used, and the old one is let go of', async () => {
  const b = browser(OLD);
  await b.fire('install');
  await b.fire('activate');
  assert.equal(await b.open('/'), '200 page 9');
  b.server.offered = NEW;
  const ready = await b.ask('check');
  assert.equal(ready.current?.version, 9);
  assert.equal(ready.pending?.version, 10);
  // Still the old one, whole, while the app is open.
  assert.equal(await b.load('/chunk.js'), '200 chunk 9');
  assert.equal(await b.open('/'), '200 page 10');
  assert.equal(await b.load('/chunk.js'), '200 chunk 10');
  const now = await b.ask('status');
  assert.equal(now.current?.version, 10);
  assert.equal(now.pending, null);
});

test('a check still asking the server when the new release is taken into use does not put the old one back', async () => {
  const b = browser(OLD);
  await b.fire('install');
  await b.fire('activate');
  b.server.offered = NEW;
  await b.ask('check');
  // A second check asks the server, which answers only later.
  let answer = () => undefined as void;
  b.server.held = new Promise<void>((resolve) => (answer = resolve));
  const checking = b.ask('check');
  await new Promise((resolve) => setTimeout(resolve, 20));
  // Meanwhile the app opens again in its only window: release 10 is taken into use, 9's files go.
  assert.equal(await b.open('/'), '200 page 10');
  b.server.held = null;
  answer();
  const after = await checking;
  assert.equal(after.current?.version, 10);
  assert.equal(after.pending, null);
  // A part of the app loaded later still comes, from release 10.
  assert.equal(await b.load('/chunk.js'), '200 chunk 10');
  assert.equal(await b.open('/'), '200 page 10');
  assert.deepEqual(after.refused, []);
});

test("each web app takes only its own releases: Erevos+'s never the plain Erevos's, nor the other way", async () => {
  for (const [own, other] of [
    ['erevosplus-web', 'erevos-web'],
    ['erevos-web', 'erevosplus-web'],
  ]) {
    const b = browser(release(9, { '/index.html': 'page 9', '/sw.js': 'worker' }, own), own);
    await b.fire('install');
    await b.fire('activate');
    assert.equal(await b.open('/'), '200 page 9');
    // The server offers the other app's release, newer and signed with the same key.
    b.server.offered = release(10, { '/index.html': 'other 10', '/sw.js': 'worker' }, other);
    const after = await b.ask('check');
    assert.equal(after.current?.version, 9);
    assert.equal(after.pending, null);
    assert.equal(after.refused.length, 1);
    assert.match(JSON.stringify(after.refused), new RegExp(`a release of ${other}, not of this web app`));
    assert.equal(await b.open('/'), '200 page 9');
  }
});

test('a release signed with the spare key is taken where the worker knows the spare, and refused where it does not', async () => {
  const other = generateKeyPairSync('ed25519');
  const spare = other.publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('base64');
  const body = Buffer.from(JSON.stringify({ app: 'erevos-web', version: 10, files: Object.fromEntries(Object.entries(NEW.files).map(([p, text]) => [p, hash(text)])) }));
  const bySpare: Release = { files: NEW.files, body, signature: sign(null, body, other.privateKey).toString('base64') };
  const knows = browser(OLD, 'erevos-web', spare);
  await knows.fire('install');
  await knows.fire('activate');
  knows.server.offered = bySpare;
  assert.equal((await knows.ask('check')).pending?.version, 10);
  // The release key's own still count there.
  const both = browser(OLD, 'erevos-web', spare);
  await both.fire('install');
  await both.fire('activate');
  both.server.offered = NEW;
  assert.equal((await both.ask('check')).pending?.version, 10);
  const without = browser(OLD);
  await without.fire('install');
  await without.fire('activate');
  without.server.offered = bySpare;
  const refused = await without.ask('check');
  assert.equal(refused.pending, null);
  assert.equal(refused.current?.version, 9);
});

test('an older release is refused even once the browser emptied the cache, from the first day of a worker that keeps the floor', async () => {
  // The worker from before the floor took release 10, and kept no floor.
  const kept = disk();
  const before = browser(NEW, 'erevos-web', '', { ...kept, floor: null });
  await before.fire('install');
  await before.fire('activate');
  assert.equal(await before.open('/'), '200 page 10');
  assert.equal(kept.floor?.size, 0);
  // The new worker of the same release: nothing left for it to name, the floor kept all the same.
  const after = browser(NEW, 'erevos-web', '', kept);
  await after.fire('install');
  await after.fire('activate');
  assert.equal(kept.floor?.get('version'), 10);
  // The browser empties its cache, and the server offers release 9, signed with the key.
  kept.caches.clear();
  const emptied = browser(OLD, 'erevos-web', '', kept);
  assert.match(await emptied.open('/'), /^503 Erevos is not installed yet\. The server offered release 9, older than 10/);
  assert.equal((await emptied.ask('status')).current, null);
  // The right one is back: Erevos opens at once, with no wait for the next time it would ask.
  emptied.server.offered = NEW;
  assert.equal(await emptied.open('/'), '200 page 10');
});

test('with its cache emptied, Erevos opens the first time, not the second; with no server it says why', async () => {
  const kept = disk();
  const b = browser(NEW, 'erevos-web', '', kept);
  await b.fire('install');
  await b.fire('activate');
  kept.caches.clear();
  const again = browser(NEW, 'erevos-web', '', kept);
  assert.equal(await again.open('/'), '200 page 10');
  kept.caches.clear();
  const alone = browser(NEW, 'erevos-web', '', kept);
  alone.server.held = Promise.reject(new Error('no network'));
  assert.equal(await alone.open('/'), '503 Erevos is not installed yet. Could not reach the server: no network');
});

const core = useWasmCore();

test('once the key has a post-quantum half, a release without it is refused, and a server that does not answer is asked again', { skip: !core }, async () => {
  const account = await newAccount();
  const second = async (offered: Release) => new Response(Buffer.from(await accountSignPq(account, 'release', offered.body)).toString('base64'));
  const pq = Buffer.from((await accountPqKey(account)).slice(0, 1952)).toString('base64');
  const kept = disk();
  // Installed by a worker from before, which knows one half; then the one that knows both.
  const before = browser(OLD, 'erevos-web', '', kept);
  await before.fire('install');
  await before.fire('activate');
  const b = browser(OLD, 'erevos-web', '', kept, pq);
  b.server.offered = NEW;
  // The server silent about the second signature: nothing taken, nothing refused for good.
  b.server.second = new Response('', { status: 503 });
  let now = await b.ask('check');
  assert.equal(now.pending, null);
  assert.deepEqual(now.refused, []);
  // None there, the app's page in its place, or another release's: refused, and the old one stays.
  for (const wrong of [null, new Response('<!doctype html>'), await second(OLD)]) {
    b.server.second = wrong;
    now = await b.ask('check');
    assert.equal(now.pending, null);
    assert.match(JSON.stringify(now.refused), /without the post-quantum signature/);
  }
  assert.equal(await b.open('/'), '200 page 9');
  b.server.second = await second(NEW);
  assert.equal((await b.ask('check')).pending?.version, 10);
  assert.equal(await b.open('/'), '200 page 10');
});
