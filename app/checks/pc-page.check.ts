// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The page of «On a computer for a while» (pwa/pc/): what it takes of the phone's wrap, what it holds
// of the chats and lets go of, against the phone's own side (lib/pc-chats.ts), its words in every
// language, and that a release serves it whole (pwa/build.mjs).
/// <reference types="node" />
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { pathToFileURL } from 'node:url';

import { PHOTO_PART, pcDesk, type PcLine } from '../lib/pc-chats';
import { joiner, partsOf, pcSdp } from '../lib/pc-link';

const PC = path.join(import.meta.dirname, '..', '..', 'pwa', 'pc');
const talk = await import(pathToFileURL(path.join(PC, 'talk.js')).href);
const { LANGUAGES, wordsFor } = await import(pathToFileURL(path.join(PC, 'words.js')).href);
const settle = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms));
const SECRET = 'cd'.repeat(16);

test('the phone’s wrap is taken only for this page, and only in shape', () => {
  const good = { v: 1, t: 'pc', s: SECRET, sdp: 'v=0', to: 'ab'.repeat(32), turn: { urls: ['turn:a.example:3478', 'https://x'], username: 'u', credential: 'c', more: 1 } };
  assert.deepEqual(talk.readWrap(JSON.stringify(good), SECRET), { sdp: 'v=0', to: good.to, turn: { urls: ['turn:a.example:3478'], username: 'u', credential: 'c' } });
  assert.equal(talk.readWrap(JSON.stringify({ ...good, turn: undefined }), SECRET).turn, null);
  for (const bad of [{ ...good, s: '00'.repeat(16) }, { ...good, v: 2 }, { ...good, sdp: 1 }, { ...good, to: 'x' }, { ...good, sdp: 'x'.repeat(20_000) }]) assert.equal(talk.readWrap(JSON.stringify(bad), SECRET), null);
  assert.equal(talk.readWrap('not json', SECRET), null);
});

test('both sides keep the same addresses of a description, and cut a message the same way', () => {
  const kinds = ['192.168.1.2 1 typ host', '10.0.0.2 1 typ host', '172.32.0.1 1 typ host', '203.0.113.9 1 typ srflx raddr 192.168.1.2 rport 5', '198.51.100.7 1 typ relay raddr 203.0.113.9 rport 40001', 'fd00::1 1 typ host', '2001:db8::1 1 typ host', 'abc.local 1 typ host'];
  const sdp = ['v=0', 'c=IN IP4 203.0.113.9', ...kinds.map((k) => `a=candidate:1 1 udp 1 ${k}`)].join('\r\n');
  assert.equal(talk.pcSdp(sdp), pcSdp(sdp));
  assert.doesNotMatch(talk.pcSdp(sdp), /203\.0\.113\.9|2001:db8|172\.32/);
  const text = JSON.stringify({ t: 'x', w: '😀'.repeat(20_000) });
  assert.deepEqual(talk.partsOf(text), partsOf(text));
});

// The page's side and the phone's, joined by a channel that can be cut.
function both() {
  const lines = new Map<string, PcLine[]>([
    ['a', Array.from({ length: 60 }, (_, n) => ({ m: `t${n}`, w: `line ${n}`, at: n + 1 }))],
    ['b', [{ m: 'b1', w: 'other', at: 1 }]],
  ]);
  const it = { cut: false, at: 0, sent: [] as string[], photos: 0, fails: false };
  let toPage: (part: string) => void = () => undefined;
  const channel = (go: () => void) => !it.cut && queueMicrotask(go);
  const desk = pcDesk(
    {
      chats: () => [...lines].map(([key, all]) => ({ key, name: key, group: false, last: '', at: all.length, unread: 0 })),
      lines: (key) => lines.get(key) ?? [],
      send: async (key, text) => {
        if (it.fails) throw new Error('no');
        it.sent.push(text);
        lines.set(key, [...(lines.get(key) ?? []), { m: `m${it.sent.length}`, w: text, at: 1000, me: 1, s: 1 }]);
      },
      read: async () => undefined,
      photo: async () => (it.photos++, { mime: 'image/png', bytes: new Uint8Array(PHOTO_PART * 8) }),
    },
    ['a', 'b'],
    { tell: (message) => partsOf(JSON.stringify(message)).forEach((part) => channel(() => toPage(part))), id: (() => ((n) => () => `id${++n}`)(0))() },
  );
  const toPhone = joiner((message) => desk.came(message));
  const blobs = new Map<string, number>();
  let q = 0;
  const page = talk.makeModel({
    say: (message: object) => (talk.partsOf(JSON.stringify(message)) as string[]).forEach((part) => channel(() => toPhone(part))),
    drawn: () => undefined,
    blob: (data: string) => (blobs.set(`blob${blobs.size}`, data.length), `blob${blobs.size - 1}`),
    drop: (url: string) => void blobs.delete(url),
    id: () => `q${++q}`,
    now: () => it.at,
  });
  toPage = talk.joiner((message: Record<string, unknown>) => page.came(message));
  return { it, lines, desk, page, model: page.model, blobs };
}

test('the page shows what the phone has, line by line, as it changes', async () => {
  const p = both();
  p.page.came({ t: 'check', n: '47' });
  assert.deepEqual([p.model.stage, p.model.number], ['number', '47']);
  p.page.came({ t: 'choose' });
  assert.deepEqual([p.model.stage, p.model.number], ['choose', '']);
  p.desk.look();
  await settle();
  assert.equal(p.model.stage, 'on');
  p.page.open('id1');
  await settle();
  assert.equal(p.model.lines.length, 40);
  p.page.older();
  await settle();
  const same = () => assert.deepEqual(p.model.lines, p.lines.get('a'));
  same();
  const all = p.lines.get('a')!;
  for (const next of [all.filter((_, n) => n % 3), [...all, { m: 'new', w: 'new', at: 99 }], all.map((l, n) => (n === 30 ? { ...l, w: 'edited' } : l)), [{ m: 'early', w: 'early', at: 0 }, ...all], []]) {
    p.lines.set('a', next);
    p.desk.look();
    await settle();
    same();
  }
});

test('sent once, whatever is cut: the page asks again, the phone sends no second time', async () => {
  const p = both();
  p.desk.look();
  await settle();
  p.page.open('id1');
  await settle();
  // Lost on the way there.
  p.it.cut = true;
  assert.equal(p.page.send(' hello ', undefined), true);
  await settle();
  assert.deepEqual(p.it.sent, []);
  p.it.cut = false;
  p.page.again();
  await settle();
  assert.deepEqual(p.it.sent, [], 'not before its time');
  p.it.at = talk.AGAIN_MS;
  p.page.again();
  // Its answer lost on the way back.
  await Promise.resolve();
  p.it.cut = true;
  await settle();
  assert.deepEqual(p.it.sent, ['hello']);
  assert.equal(p.model.going.length, 1);
  p.it.cut = false;
  p.it.at *= 2;
  p.page.again();
  await settle();
  assert.deepEqual(p.it.sent, ['hello']);
  assert.equal(p.model.going.length, 0);
  // One refused says so, with its words.
  p.it.fails = true;
  p.page.send('second');
  await settle();
  assert.deepEqual(p.model.refused, { i: 'id1', text: 'second', why: 'failed' });
  assert.equal(p.page.send('   '), false);
});

test('a photo comes whole, also after a part was lost, and leaves with its line', async () => {
  const p = both();
  p.lines.set('a', [{ m: 'p', w: '', at: 1, x: 'photo' }]);
  p.desk.look();
  await settle();
  p.page.open('id1');
  await settle();
  p.it.cut = true;
  p.page.photo('p');
  p.page.photo('p');
  await settle();
  assert.equal(p.blobs.size, 0);
  p.it.cut = false;
  p.it.at = talk.AGAIN_MS;
  p.page.again();
  await settle(30);
  assert.deepEqual([...p.blobs.values()], [Math.ceil((PHOTO_PART * 8) / 3) * 4]);
  assert.equal(p.it.photos, 1);
  p.lines.set('a', []);
  p.desk.look();
  await settle();
  assert.equal(p.blobs.size, 0);
});

test('a chat that no longer shows takes its lines and photos with it, and closed nothing stays', async () => {
  const p = both();
  p.lines.set('a', [{ m: 'p', w: 'words', at: 1, x: 'photo' }]);
  p.desk.look();
  await settle();
  p.page.open('id1');
  await settle();
  p.page.photo('p');
  await settle(30);
  assert.equal(p.blobs.size, 1);
  p.lines.delete('a');
  p.desk.look();
  await settle();
  assert.deepEqual([p.model.open, p.model.lines, p.model.photos.size, p.blobs.size, p.model.chats.length], [null, [], 0, 0, 1]);
  p.page.open('id2');
  await settle();
  p.page.send('x');
  p.page.clear();
  assert.doesNotMatch(JSON.stringify({ ...p.model, photos: [...p.model.photos] }), /other|"x"|id2/);
});

test('what is not in shape changes nothing', () => {
  const p = both();
  for (const bad of [{ t: 'chats' }, { t: 'chats', list: 'x' }, { t: 'lines', i: null, lines: [] }, { t: 'put', i: 'x', lines: [{}] }, { t: 'gone', i: 'x' }, { t: 'sent', q: 'x', ok: true }, { t: 'photo', m: 'x' }, { t: 'more' }]) p.page.came(bad);
  assert.deepEqual([p.model.stage, p.model.chats, p.model.lines], ['wait', [], []]);
});

test('its words are all there in every language of the app, and say every end the phone may name', () => {
  const shape = (v: unknown): unknown => (typeof v === 'string' ? (v ? 'text' : '') : Array.isArray(v) ? v.map(shape) : Object.fromEntries(Object.entries(v as object).sort().map(([k, one]) => [k, shape(one)])));
  assert.deepEqual(Object.keys(LANGUAGES).sort(), ['de', 'el', 'en', 'es', 'fr', 'it', 'pt', 'sh']);
  for (const [lang, words] of Object.entries(LANGUAGES)) assert.deepEqual(shape(words), shape(LANGUAGES.en), lang);
  const page = readFileSync(path.join(PC, 'pc.js'), 'utf8');
  for (const [, key] of page.matchAll(/\bwords\.(?!js\b)([a-zA-Z]+)/g)) assert.ok(key in LANGUAGES.en, key);
  for (const key of Object.keys(LANGUAGES.en)) assert.match(page, new RegExp(`\\bwords\\.${key}\\b`), key);
  for (const why of ['phone', 'idle', 'time', 'number', 'left', 'far']) assert.ok(LANGUAGES.en.ends[why], why);
  for (const why of ['gone', 'ro', 'ask', 'slow', 'failed']) assert.ok(LANGUAGES.en.refused[why], why);
  assert.equal(wordsFor(['xx', 'el-GR', 'en']).lang, 'el');
  assert.equal(wordsFor(['sr-Latn-RS']).words, LANGUAGES.sh);
  assert.equal(wordsFor(['constructor']).lang, 'en');
  assert.equal(wordsFor([]).lang, 'en');
});

test('the page keeps nothing in the browser and shows no words as HTML', () => {
  const page = readFileSync(path.join(PC, 'pc.js'), 'utf8') + readFileSync(path.join(PC, 'talk.js'), 'utf8');
  assert.doesNotMatch(page, /localStorage|sessionStorage|indexedDB|document\.cookie|caches\.|serviceWorker|insertAdjacentHTML|outerHTML|\bfetch\(/);
  // The code's drawing alone, of this page's own making.
  assert.deepEqual(page.match(/.*innerHTML.*/g)?.map((line) => line.trim()), ['code.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });']);
});

const dir = mkdtempSync(path.join(tmpdir(), 'erevos-pc-'));
after(() => rmSync(dir, { recursive: true, force: true }));

test('a release serves it whole, each file named with its hash and listed', () => {
  const [from, out] = [path.join(dir, 'from'), path.join(dir, 'out')];
  mkdirSync(path.join(from, 'core'), { recursive: true });
  writeFileSync(path.join(from, 'index.html'), '<!doctype html><html><head><meta charset="utf-8" /></head><body><script src="/x.js" defer></script></body></html>');
  writeFileSync(path.join(from, 'x.js'), '');
  writeFileSync(path.join(from, 'core', 'erevos_ffi.js'), 'core');
  writeFileSync(path.join(from, 'core', 'erevos_ffi_bg.wasm'), 'wasm');
  const build = (to: string) => execFileSync(process.execPath, [path.join(PC, '..', 'build.mjs'), from, to, '--no-element-call', '--edition', 'erevos'], { stdio: 'pipe' });
  build(out);
  const files = JSON.parse(readFileSync(path.join(out, 'release.json'), 'utf8')).files as Record<string, string>;
  const read = (name: string) => readFileSync(path.join(out, name), 'utf8');
  const named = [...read('/pc/index.html').matchAll(/"(\/pc\/[\w.]+)\?([0-9a-f]{16})"/g), ...read('/pc/pc.js').matchAll(/'(\/(?:pc|core)\/[\w.]+)\?([0-9a-f]{16})'/g)];
  assert.deepEqual(named.map(([, name]) => name).sort(), ['/core/erevos_ffi.js', '/core/erevos_ffi_bg.wasm', '/pc/pc.css', '/pc/pc.js', '/pc/qr.js', '/pc/talk.js', '/pc/words.js']);
  for (const [, name, hash] of named) {
    assert.ok(files[name], name);
    assert.equal(createHash('sha256').update(readFileSync(path.join(out, name))).digest('hex').slice(0, 16), hash, name);
  }
  assert.match(read('/pc/index.html'), /Content-Security-Policy" content="default-src 'self'/);
  assert.match(read('/pc/qr.js'), /MIT/);
  // Its address is asked for anew each time.
  assert.match(readFileSync(path.join(PC, '..', '..', 'deploy', 'web', 'install.sh'), 'utf8'), /@fresh path .*\/pc \/pc\/ \/pc\/index\.html/);
  // A web build with a folder of that name would lose it, or the page: it stops there.
  cpSync(PC, path.join(from, 'pc'), { recursive: true });
  assert.throws(() => build(path.join(dir, 'again')));
  assert.equal(existsSync(path.join(dir, 'again', 'release.json')), false);
});
