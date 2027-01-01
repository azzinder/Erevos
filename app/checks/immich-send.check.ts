// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What the camera took really leaves for the Immich server: the sending itself
// (lib/collection-immich.ts), run against a server on this computer, with an XMLHttpRequest that
// reads a file by its link as React Native's does. Expo 58 put its own fetch in place of React
// Native's, which refuses such a file, and nothing went. And when it fails: a server that says
// nothing, one that cuts the line, the key refused, a file sent twice, the space locked midway.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer, request as ask, type ClientRequest, type IncomingMessage, type ServerResponse } from 'node:http';
import { registerHooks } from 'node:module';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

import { bytesSource } from '../lib/attachments';
import { randomBytes } from '../lib/crypto';
import { addToCollection, immichWaiting, loadCollection, setCollectionImmich, type CollectionPlace } from '../lock/collection-data';
import { setCurrentSpace } from '../lock/keys';
import { blobs, files } from './files-memory';
import { ROOT } from './words';

// The phone's own parts, for lib/collection-immich.ts and what it imports.
const links = new Map<string, Buffer>();
(globalThis as Record<string, unknown>).erevosLinks = links;
const module = (code: string) => `data:text/javascript,${encodeURIComponent(code)}`;
const STAND_INS: [RegExp, string][] = [
  [/^react-native$/, module("export const Platform = { OS: 'android', Version: 36 };")],
  [
    /modules\/erevos-collection$/,
    module(`const links = globalThis.erevosLinks; let n = 0;
      export const collectionNative = {
        openWith: (ref, name) => { const token = String(++n); const uri = 'content://app.collection/' + token; links.set(uri, Buffer.from('the photo ' + name)); return { token, uri }; },
        forget: (token) => void links.delete('content://app.collection/' + token),
      };`),
  ],
  [/modules\/erevos-call$/, module('export const callAudio = { networkMetered: () => globalThis.erevosMetered === true };')],
  [/\/collection-play$/, module('export const sealedRef = (file) => file; export const playVideoLink = async () => undefined;')],
  [/\/collection-tv$/, module('export const logoType = () => null;')],
];
registerHooks({
  resolve(specifier, context, next) {
    const found = STAND_INS.find(([name]) => name.test(specifier));
    return found ? { url: found[1], shortCircuit: true } : next(specifier, context);
  },
});

// React Native's form: what was put in it, in order.
class PhoneForm {
  parts: [string, string | { uri: string; name: string; type: string }][] = [];
  append(name: string, value: string | { uri: string; name: string; type: string }) {
    this.parts.push([name, value]);
  }
}

// React Native's XMLHttpRequest, as far as an upload needs it: a file is read by its link.
let asked: PhoneRequest[] = [];
// The server takes not one byte: nothing moves, and nothing is said.
let deaf = false;
class PhoneRequest {
  upload: { onprogress: (() => void) | null } = { onprogress: null };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  withCredentials = true;
  status = 0;
  responseText = '';
  aborted = false;
  private url = '';
  private headers: Record<string, string> = {};
  private going: ClientRequest | null = null;
  open(_method: string, url: string) {
    this.url = url.replace('https://photos.example.org/', `http://127.0.0.1:${port}/`);
  }
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }
  send(form: PhoneForm) {
    asked.push(this);
    if (deaf) return;
    const pieces: Buffer[] = [];
    for (const [name, value] of form.parts) {
      const file = typeof value === 'string' ? null : value;
      pieces.push(Buffer.from(`--b\r\ncontent-disposition: form-data; name="${name}"${file ? `; filename="${file.name}"\r\ncontent-type: ${file.type}` : ''}\r\n\r\n`));
      pieces.push(file ? links.get(file.uri)! : Buffer.from(value as string), Buffer.from('\r\n'));
    }
    pieces.push(Buffer.from('--b--\r\n'));
    const body = Buffer.concat(pieces);
    const going = ask(this.url, { method: 'POST', agent: false, headers: { ...this.headers, 'content-type': 'multipart/form-data; boundary=b', 'content-length': body.length } }, (answer) => {
      answer.resume().on('end', () => {
        this.status = answer.statusCode ?? 0;
        this.onload?.();
      });
    });
    this.going = going;
    going.on('error', (error) => {
      if (this.aborted) return;
      this.responseText = error.message;
      this.onerror?.();
    });
    going.end(body, () => this.upload.onprogress?.());
  }
  abort() {
    this.aborted = true;
    this.going?.destroy();
    this.onabort?.();
  }
}

type Got = { url: string; key: string; cookie: string; body: string };
let got: Got[] = [];
let answer: (response: ServerResponse, request: IncomingMessage, n: number) => void = () => undefined;
const server = createServer((request, response) => {
  const pieces: Buffer[] = [];
  request.on('data', (piece: Buffer) => pieces.push(piece));
  request.on('end', () => {
    got.push({ url: request.url ?? '', key: String(request.headers['x-api-key'] ?? ''), cookie: String(request.headers.cookie ?? ''), body: Buffer.concat(pieces).toString() });
    answer(response, request, got.length);
  });
});
let port = 0;
const realRequest = globalThis.XMLHttpRequest;
const realForm = globalThis.FormData;
const realFetch = globalThis.fetch;

let sending: typeof import('../lib/collection-immich');
let uploading: typeof import('../lib/file-upload');

before(async () => {
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  port = (server.address() as AddressInfo).port;
  Object.assign(globalThis, { XMLHttpRequest: PhoneRequest, FormData: PhoneForm });
  // As Expo's (expo/src/winter/fetch/convertFormData.ts): no file by its link.
  globalThis.fetch = (async () => {
    throw new Error('Unsupported FormDataPart implementation');
  }) as typeof fetch;
  sending = await import('../lib/collection-immich');
  uploading = await import('../lib/file-upload');
});
after(() => {
  Object.assign(globalThis, { XMLHttpRequest: realRequest, FormData: realForm, fetch: realFetch });
  sending.stopImmich();
  server.closeAllConnections();
  server.close();
});

const made = (response: ServerResponse, status: number) => void response.writeHead(status, { 'content-type': 'application/json' }).end('{}');

let spaces = 0;
// A space open, with `count` photos in its Collection that wait to go.
async function opened(count: number): Promise<{ place: CollectionPlace; ids: string[] }> {
  sending.stopImmich();
  files.clear();
  blobs.clear();
  got = [];
  asked = [];
  links.clear();
  (globalThis as Record<string, unknown>).erevosMetered = false;
  const key = randomBytes(32);
  // A space of its own each time: how sending went is told by space.
  spaces++;
  setCurrentSpace(spaces, key);
  const place = { holder: 'space', space: spaces, key } as CollectionPlace;
  await setCollectionImmich(place, { url: 'https://photos.example.org/', key: 'the-key', send: true, show: false });
  const ids: string[] = [];
  for (let n = 0; n < count; n++) ids.push((await addToCollection(place, bytesSource(randomBytes(1000)), { name: `P${n}.jpg`, kind: 'photo', mime: 'image/jpeg' }, { now: Date.UTC(2027, 0, 1, 12, n) })).id);
  await immichWaiting(place, ids);
  return { place, ids };
}

const until = async (ok: () => boolean | Promise<boolean>) => {
  for (let n = 0; n < 300; n++) {
    if (await ok()) return;
    await new Promise((next) => setTimeout(next, 10));
  }
  assert.fail('it did not come');
};
const waiting = async (place: CollectionPlace) => (await loadCollection(place)).immich?.waiting ?? [];
const rested = (place: CollectionPlace) => {
  const status = sending.immichStatus(place);
  return !!status && !status.running;
};

test('the photos the camera took go to the server, the oldest first, with the key and no cookie, and leave the list', async () => {
  const { place } = await opened(2);
  answer = (response) => made(response, 201);
  sending.scheduleImmichSend(place, 0);
  await until(async () => rested(place) && (await waiting(place)).length === 0);
  assert.equal(got.length, 2);
  assert.ok(got.every((one) => one.url === '/api/assets' && one.key === 'the-key' && one.cookie === ''));
  assert.ok(asked.every((one) => one.withCredentials === false));
  assert.match(got[0].body, /name="assetData"; filename="P0\.jpg"\r\ncontent-type: image\/jpeg\r\n\r\nthe photo P0\.jpg\r\n/);
  assert.match(got[1].body, /the photo P1\.jpg/);
  assert.deepEqual({ ...sending.immichStatus(place), at: 0 }, { running: false, sent: 2, left: 0, error: '', at: 0 });
  assert.equal(links.size, 0, 'no link to a photo stays');
});

test('a server that cuts the line: the photo stays, the trouble is told, and it goes the next time', async () => {
  const { place, ids } = await opened(1);
  // It took the photo, and the line broke before it said so; then it says it has it already.
  answer = (response, request, n) => (n === 1 ? void request.socket.destroy() : made(response, 200));
  sending.scheduleImmichSend(place, 0);
  await until(() => rested(place));
  assert.deepEqual(await waiting(place), ids);
  assert.ok(sending.immichStatus(place)?.error);
  sending.scheduleImmichSend(place, 0, true);
  await until(async () => (await waiting(place)).length === 0 && rested(place));
  assert.equal(got.length, 2);
  assert.equal(sending.immichStatus(place)?.error, '');
  const id = /name="deviceAssetId"\r\n\r\n(\S+)/;
  assert.equal(id.exec(got[0].body)?.[1], id.exec(got[1].body)?.[1]);
});

test('a key the server refuses: every photo stays, and the trouble is told in words', async () => {
  const { place, ids } = await opened(2);
  answer = (response) => made(response, 401);
  sending.scheduleImmichSend(place, 0);
  await until(() => rested(place));
  assert.deepEqual(await waiting(place), ids);
  assert.equal(got.length, 1);
  assert.match(sending.immichStatus(place)?.error ?? '', /did not take the API key/);
});

test('asked twice at once, each photo goes once', async () => {
  const { place } = await opened(2);
  answer = (response) => void setTimeout(() => made(response, 201), 30);
  sending.scheduleImmichSend(place, 0);
  sending.scheduleImmichSend(place, 0, true);
  await until(() => got.length === 1);
  sending.scheduleImmichSend(place, 0, true);
  await until(async () => rested(place) && (await waiting(place)).length === 0);
  await new Promise((next) => setTimeout(next, 80));
  assert.equal(got.length, 2);
});

test('the space locked while one goes: it is ended at once, and waits for the next opening', async () => {
  const { place, ids } = await opened(1);
  answer = () => undefined;
  sending.scheduleImmichSend(place, 0);
  await until(() => got.length === 1);
  sending.stopImmich();
  assert.equal(asked[0].aborted, true);
  await new Promise((next) => setTimeout(next, 30));
  assert.deepEqual(await waiting(place), ids);
  assert.equal(links.size, 0);
  assert.equal(sending.immichStatus(place)?.error, '', 'the lock is no trouble to tell of');
  answer = (response) => made(response, 201);
  sending.scheduleImmichSend(place, 0);
  await until(async () => (await waiting(place)).length === 0);
});

test('on mobile data they wait, and the Collection is told so', async () => {
  const { place, ids } = await opened(1);
  (globalThis as Record<string, unknown>).erevosMetered = true;
  sending.scheduleImmichSend(place, 0);
  await until(() => rested(place));
  assert.equal(got.length, 0);
  assert.equal(sending.immichStatus(place)?.wifi, true);
  assert.deepEqual(await waiting(place), ids);
});

test('a server that says nothing ends the upload, and one that moves does not', async () => {
  await opened(0);
  const form = () => new FormData();
  answer = () => undefined;
  const silent = uploading.uploadForm('https://photos.example.org/api/assets', {}, form(), 60);
  await assert.rejects(silent.done, /timed out/);
  assert.equal(asked[0].aborted, true);
  // One that takes not even the first byte ends too.
  deaf = true;
  const shut = uploading.uploadForm('https://photos.example.org/api/assets', {}, form(), 60);
  deaf = false;
  const ended = await Promise.race([shut.done.then(() => 'sent', (e: Error) => e.message), new Promise((next) => setTimeout(() => next('still going'), 1000))]);
  assert.match(String(ended), /timed out/);
  asked.splice(1, 1);
  // Something more of it sent each time: it goes on past the same wait.
  answer = (response) => void setTimeout(() => made(response, 201), 200);
  const slow = uploading.uploadForm('https://photos.example.org/api/assets', {}, form(), 100);
  const moving = setInterval(() => asked[1].upload.onprogress?.(), 20);
  assert.equal(await slow.done, 201);
  clearInterval(moving);
  // Ended after it was done: nothing more happens.
  slow.stop();
  assert.equal(asked[1].aborted, false);
  assert.equal(uploading.STALLED_MS, 120_000);
});

test('no form with a file by its link goes through fetch, and the Collection shows what did not go', () => {
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(path);
      else if (/\.tsx?$/.test(entry.name) && /new FormData\(/.test(readFileSync(join(ROOT, path), 'utf8'))) found.push(path);
    }
  };
  for (const dir of ['app', 'components', 'lib', 'lock']) walk(dir);
  assert.deepEqual(found, ['lib/collection-immich.ts']);
  assert.doesNotMatch(readFileSync(join(ROOT, 'lib/collection-immich.ts'), 'utf8'), /\bfetch\(/);
  assert.match(readFileSync(join(ROOT, 'app/collection.tsx'), 'utf8'), /<ImmichLine place=\{place\}/);
});
