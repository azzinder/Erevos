// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How large files may be (#273): 200 MB in a chat or a group, 100 MB from a free place on the
// server (lib/file-most.ts), up to 32 MB taken by themselves; what an Erevos from before, which
// takes 100 MB, is told of a larger one (lib/attachments.ts fileSaid); and a take that was cut, or
// stopped by the server's day, which goes on from where it was, against real relays. Skipped, with
// a note, without the core or the relay.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { connect, createServer, type Server, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

import { blobs, files } from './files-memory';
import { freePort, ready as relayReady, relayNote, startRelay } from './real-relay';
import { AUTO_TAKE, bytesSource, fileSaid, FileTooLargeError, MAX_FILE, offerRef, OLD_MOST, chunkPlan, readFile, readFileSaid, readOffer, room, sendFile, takeFile, type FileOffer } from '../lib/attachments';
import { contactLink, parseContact } from '../lib/contact-code';
import { setCore, type Core } from '../lib/core';
import { randomBytes, toHex, utf8Decode, utf8Encode } from '../lib/crypto';
import { E2E, toBase64Url } from '../lib/e2e';
import { FREE_FILE, fileMostFrom, tooLargeToSend } from '../lib/file-most';
import { filesToTake, takeGroupFile } from '../lib/group-media';
import type { Groups } from '../lib/groups';
import { encodeOne } from '../lib/link-wire';
import { isDayFull, takeOpenPlace } from '../lib/relay';
import { ownToken } from '../lib/relay-signin';
import { PREFIX, type FileRef } from '../lock/attachment-files';
import type { GroupMessage } from '../lock/group-data';
import { newSpaceKey, setCurrentSpace } from '../lock/keys';
import { EMPTY_SPACE, saveSpaceData } from '../lock/space-data';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const coreReady = existsSync(built);
if (coreReady) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
} else {
  console.log('Skipping the messages of the file limits checks: build the core first with node checks/build-core.mjs');
}
relayNote('the file limits checks');

const MB = 1000 * 1000;
const PIECE = 1024 * 1024;

// What says a file of `size`, with ids and a key as random as real ones, so packing gains nothing on them.
function offerOf(size: number, more: Partial<FileOffer> = {}): FileOffer {
  const { chunk, count } = chunkPlan(size);
  return { name: 'film.mkv', mime: 'video/x-matroska', kind: 'file', size, relay: 'wss://relay.example.org', ids: toHex(randomBytes(24 * count)), key: toHex(randomBytes(32)), chunk, ...more };
}

const chunksOf = (ref: Pick<FileRef, 'id'>) => [...blobs.keys()].filter((name) => name.startsWith(`${PREFIX}${ref.id}-`)).length;

test('a file of 200 MB is taken, and not a byte more', async () => {
  assert.equal(MAX_FILE, 200 * MB);
  assert.equal(readOffer(offerOf(200 * MB))?.size, 200 * MB);
  assert.equal(readOffer(offerOf(200 * MB + 1)), null);
  const huge = { size: 200 * MB + 1, read: () => assert.fail('nothing of it is read') };
  await assert.rejects(sendFile({ url: 'ws://127.0.0.1:1' }, huge, { name: 'a.bin', mime: '', kind: 'file' }), (e) => e instanceof FileTooLargeError && /200 MB/.test(e.message));
});

test('up to 100 MB a file is said as before, and a larger one as words, with the file beside them', () => {
  const small = offerOf(OLD_MOST);
  assert.deepEqual(fileSaid(small), { file: small });
  assert.deepEqual(readFileSaid(fileSaid(small)), small);

  const large = offerOf(OLD_MOST + 1);
  const said = JSON.parse(JSON.stringify(fileSaid(large))) as Record<string, unknown>;
  assert.equal(said.file, undefined, 'an Erevos from before finds no file it would drop without a word');
  assert.match(said.text as string, /^A file of .+ Update Erevos/);
  assert.deepEqual(readFileSaid(said), large);

  // What does not hold together is no file: its words show then, as in an Erevos from before.
  const big = said.big as Record<string, unknown>;
  for (const wrong of [null, 'x', {}, { ...big, ids: large.ids }, { ...big, ids: '' }, { ...big, size: 1000 }, { ...big, size: MAX_FILE + 1 }, { ...fileSaid(large), ...small }]) {
    assert.equal(readFileSaid({ big: wrong }), null, JSON.stringify(wrong)?.slice(0, 80));
  }
});

test('a file of 200 MB fits in a message to a contact, who gets the file and not the words', { skip: !coreReady }, async () => {
  files.clear();
  const open = async (space: number) => {
    const e2e = await E2E.open('space', space, randomBytes(32));
    return { e2e, from: toHex(randomBytes(24)), key: toBase64Url(e2e.bundle) };
  };
  const alice = await open(0);
  const bob = await open(1);
  const { identity } = await alice.e2e.addContact(parseContact(contactLink({ senderHex: bob.from, relayUrl: 'ws://relay:7879', key: bob.key }))!, alice.from);
  const hello = await bob.e2e.receive(alice.e2e.pending()[0].first);
  assert.ok(hello.kind === 'message');
  await alice.e2e.firstSent(identity);
  // The longest it may be: a long name and address, a reply to a message, the largest file. The
  // first ones each way carry the most besides, keys and what each Erevos can do.
  const offer = offerOf(MAX_FILE, { name: `${'ω'.repeat(115)}.mkv`, relay: `wss://${'r'.repeat(60)}.example.org` });
  for (const [who, to, other] of [[bob, hello.identity, alice], [alice, identity, bob], [bob, hello.identity, alice]] as const) {
    const sealed = await who.e2e.sealFile(to, offer, who.from, { re: 'aabbccddeeff' });
    const got = await other.e2e.receive(sealed.packet);
    assert.ok(got.kind === 'message');
    assert.deepEqual(got.file, offer);
    assert.equal(got.text, '');
  }
});

test('a file of 200 MB a linked device writes to a contact fits in one packet, with its post-quantum key and signature', () => {
  const offer = offerOf(MAX_FILE, { name: `${'x'.repeat(115)}.mkv` });
  // A signature of 3309 bytes and a key statement of 5261 in base64url (#228), one in each of its own fields at most.
  const m = { from: toHex(randomBytes(24)), tag: 'aabbccddeeff', st: Date.now(), ...fileSaid(offer) };
  assert.ok(encodeOne({ k: 'send', c: 'ab'.repeat(32), m }, null, 'k'.repeat(7015)));
});

test('what comes is taken by itself up to 32 MB', () => {
  assert.equal(AUTO_TAKE, 32 * MB);
  const came = (size: number) => ({ at: 1, from: 'x', text: '', tag: 'aabbccddeeff', file: offerRef(offerOf(size)) }) as GroupMessage;
  assert.equal(filesToTake([came(32 * MB)], new Set()).length, 1);
  assert.equal(filesToTake([came(32 * MB + 1)], new Set()).length, 0);
});

test('from a free place on the server a file can be 100 MB, from any other place there 200', async () => {
  const url = 'wss://relay.example.org';
  const token = 'ab'.repeat(32);
  assert.equal(FREE_FILE, 100 * MB);
  // Three of them fit in what a free place moves in a day (crates/erevos-relay/src/open.rs), as they go: each chunk with its seal.
  assert.ok(3 * chunkPlan(FREE_FILE).count * PIECE <= 300 * PIECE);
  // The space cannot be read, or there is no server: the server's own limits hold.
  setCurrentSpace(null);
  assert.equal(await fileMostFrom({ url, token }), MAX_FILE);
  assert.equal(await fileMostFrom(null), MAX_FILE);
  const key = newSpaceKey();
  setCurrentSpace(0, key);
  try {
    await saveSpaceData(0, key, { ...EMPTY_SPACE, url, token, ownToken: { ...ownToken(url, token), open: true } });
    assert.equal(await fileMostFrom({ url, token }), FREE_FILE);
    assert.equal(await fileMostFrom({ url, token: 'cd'.repeat(32) }), MAX_FILE, 'another token, as one an invite gave');
    await saveSpaceData(0, key, { ...EMPTY_SPACE, url, token, ownToken: ownToken(url, token) });
    assert.equal(await fileMostFrom({ url, token }), MAX_FILE);
  } finally {
    setCurrentSpace(null);
  }
  assert.match(tooLargeToSend(FREE_FILE), /free place.*100 MB/);
  assert.match(tooLargeToSend(MAX_FILE), /^Not sent\. Files can be 200 MB/);
});

// A line to a relay that can be cut: what goes through it ends at once, and nothing answers after,
// until it is up again.
async function line(relay: string): Promise<{ url: string; cut: () => void; up: () => void; moved: () => number }> {
  const target = Number(new URL(relay).port);
  const port = await freePort();
  const open = new Set<Socket>();
  let down = false;
  let moved = 0;
  const server: Server = createServer((here) => {
    if (down) return void here.destroy();
    const there = connect(target, '127.0.0.1');
    for (const s of [here, there]) {
      open.add(s);
      s.on('error', () => undefined);
      s.on('close', () => {
        open.delete(s);
        here.destroy();
        there.destroy();
      });
    }
    there.on('data', (d) => (moved += d.length));
    here.pipe(there);
    there.pipe(here);
  });
  await new Promise<void>((done) => server.listen(port, '127.0.0.1', done));
  lines.push(server);
  return {
    url: `ws://127.0.0.1:${port}`,
    cut: () => {
      down = true;
      for (const s of open) s.destroy();
    },
    up: () => void (down = false),
    moved: () => moved,
  };
}
const lines: Server[] = [];

let relay = '';
let folder = '';
before(async () => {
  folder = mkdtempSync(join(tmpdir(), 'erevos-file-limits-'));
  if (relayReady) relay = await startRelay();
});
after(() => {
  for (const s of lines) s.close();
  rmSync(folder, { recursive: true, force: true });
});

const five = randomBytes(room(PIECE) * 4 + 777);
const put = async (url: string, at = url, token?: string) => {
  const { offer } = await sendFile({ url, token }, bytesSource(five), { name: 'big.bin', mime: '', kind: 'file' });
  return offerRef({ ...offer, relay: at });
};

test('a file cut on its way goes on from the piece that was missing', { skip: !relayReady }, async () => {
  const way = await line(relay);
  const ref = await put(relay, way.url);
  await assert.rejects(takeFile({ url: way.url }, ref, (n) => void (n === 3 && way.cut()), undefined, null, false, undefined, true));
  assert.equal(chunksOf(ref), 3, 'what came stays');
  assert.equal(await readFile(ref), null, 'and is no file yet');

  // The server still away: tried again, and nothing of it is lost.
  await assert.rejects(takeFile({ url: way.url }, ref, undefined, undefined, null, false, undefined, true));
  assert.equal(chunksOf(ref), 3);

  way.up();
  const before = way.moved();
  const said: number[] = [];
  const taken = await takeFile({ url: way.url }, ref, (n) => void said.push(n), undefined, null, false, undefined, true);
  assert.deepEqual(said, [4, 5]);
  assert.ok(way.moved() - before < 2.5 * PIECE, 'only the two left were fetched');
  assert.deepEqual(await readFile(taken), five);
  // Taken twice, as after the app ended before it kept that it was: the same file, with nothing fetched.
  const again = await takeFile({ url: way.url }, ref, undefined, undefined, null, false, undefined, true);
  assert.deepEqual(await readFile(again), five);
});

test('a take that nobody goes on with keeps nothing of a file that was cut', { skip: !relayReady }, async () => {
  const way = await line(relay);
  const ref = await put(relay, way.url);
  await assert.rejects(takeFile({ url: way.url }, ref, (n) => void (n === 2 && way.cut())));
  assert.equal(chunksOf(ref), 0);
});

test('a kept piece that was changed, and those after it, are fetched again', { skip: !relayReady }, async () => {
  const way = await line(relay);
  const ref = await put(relay, way.url);
  await assert.rejects(takeFile({ url: way.url }, ref, (n) => void (n === 3 && way.cut()), undefined, null, false, undefined, true));
  const second = `${PREFIX}${ref.id}-1`;
  blobs.set(second, Uint8Array.from(blobs.get(second)!, (b, i) => (i === 100 ? b ^ 1 : b)));
  way.up();
  const taken = await takeFile({ url: way.url }, ref, undefined, undefined, null, false, undefined, true);
  assert.deepEqual(await readFile(taken), five);
});

test('a group file whose message went while it came leaves nothing, and one still there keeps what came', { skip: !relayReady }, async () => {
  for (const there of [true, false]) {
    const way = await line(relay);
    const ref = await put(relay, way.url);
    const groups = { hasFile: () => there } as unknown as Groups;
    await assert.rejects(takeGroupFile(groups, 'g', { url: way.url }, ref, (n) => void (n === 2 && way.cut())));
    assert.equal(chunksOf(ref), there ? 2 : 0);
  }
});

test('a file the day of a free place stopped goes on once the day has room', { skip: !relayReady }, async () => {
  const start = async (mb: string) => {
    const file = join(folder, `${mb}.tokens`);
    writeFileSync(file, '');
    const url = await startRelay(false, '', false, { EREVOS_RELAY_TOKENS: file, EREVOS_RELAY_OPEN: 'on', EREVOS_RELAY_OPEN_FILES_MB: mb });
    return { url, token: (await takeOpenPlace(url)).token };
  };
  const today = await start('3');
  const ref = await put(relay);
  const take = (own: { url: string; token: string }) => takeFile(own, ref, undefined, undefined, null, false, undefined, true);
  await assert.rejects(take(today), isDayFull);
  assert.equal(chunksOf(ref), 3);
  await assert.rejects(take(today), isDayFull, 'tapped again the same day');
  assert.equal(chunksOf(ref), 3);
  // The next day, here another place: the two pieces left fit in it, the whole five would not.
  assert.deepEqual(await readFile(await take(await start('4'))), five);
});

test('what an old Erevos reads of a large file in a group is a text', () => {
  // As lib/groups.ts encodeSaid writes it; the reading of the new one is in group-media.check.ts.
  const said = JSON.parse(utf8Decode(utf8Encode(JSON.stringify({ t: 'text', ...fileSaid(offerOf(150 * MB)) })))) as Record<string, unknown>;
  assert.ok(said.t === 'text' && typeof said.text === 'string' && said.text.length > 0);
});
