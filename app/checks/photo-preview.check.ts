// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A photo's small preview (FileMeta.tb, lock/attachment-files.ts): it goes inside the message that
// says where the photo is, the chat shows it blurred until the photo is here, and it is kept only
// until then. What an Erevos from before reads of such a message, what a preview that is not one
// does, and what stays when the photo is taken twice or its taking is cut. With the real Rust
// core for the message itself, skipped with a note when it is not built.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { before, test } from 'node:test';

import { files } from './files-memory';
import { ready as relayReady, startRelay } from './real-relay';
import { bytesSource, keepFile, offerRef, readFile, readOffer, room, sendFile, takeFile, uploadFile, type FileOffer } from '../lib/attachments';
import { setCore, type Core } from '../lib/core';
import { randomBytes } from '../lib/crypto';
import { E2E, toBase64Url, type Received } from '../lib/e2e';
import { isFileMeta, isFileRef, isThumb, MAX_THUMB } from '../lock/attachment-files';
import { History, WAITING } from '../lock/history';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const coreReady = existsSync(built);
if (coreReady) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
}

// A preview as a phone makes one: a JPEG's first bytes, then anything, base64.
const thumb = (bytes = 700) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from(randomBytes(bytes))]).toString('base64');
const TB = thumb();

const OFFER: FileOffer = {
  name: 'photo.jpg',
  mime: 'image/jpeg',
  kind: 'photo',
  size: 300_000,
  w: 4000,
  h: 3000,
  relay: 'wss://relay.example',
  ids: 'ab'.repeat(24),
  key: 'cd'.repeat(32),
  chunk: 1024 * 1024,
};

test('a preview is a small JPEG in base64, and nothing else', () => {
  assert.ok(isThumb(TB));
  assert.ok(TB.length < MAX_THUMB);
  assert.ok(!isThumb(''));
  assert.ok(!isThumb('iVBORw0KGgo='), 'a PNG');
  assert.ok(!isThumb(`${TB}<script>`));
  assert.ok(!isThumb(`data:image/jpeg;base64,${TB}`));
  assert.ok(!isThumb(thumb(1300)), 'too long for the message');
  assert.ok(!isThumb(42));
  assert.ok(!isThumb(null));
});

test('an offer carries the preview of a photo, and of nothing else', () => {
  const came = readOffer(JSON.parse(JSON.stringify({ ...OFFER, tb: TB })));
  assert.equal(came?.tb, TB);
  const ref = offerRef(came!);
  assert.equal(ref.tb, TB, 'kept while the photo is not here');
  assert.ok(isFileRef(ref));
  // Hidden till tapped, to see once, a sticker, a file: none, whatever the message says.
  assert.equal(readOffer({ ...OFFER, hidden: true, tb: TB })?.tb, undefined);
  assert.equal(readOffer({ ...OFFER, hidden: true, once: true, tb: TB })?.tb, undefined);
  assert.equal(readOffer({ ...OFFER, size: 50_000, chunk: 64 * 1024, sticker: true, tb: TB })?.tb, undefined);
  assert.equal(readOffer({ ...OFFER, kind: 'file', mime: 'application/pdf', name: 'a.pdf', tb: TB })?.tb, undefined);
  assert.ok(!isFileMeta({ ...OFFER, hidden: true, tb: TB }));
  assert.ok(!isFileMeta({ ...OFFER, kind: 'file', tb: TB }));
});

test('a preview that is not one is left out, and the photo still comes', () => {
  for (const bad of [thumb(4000), 'iVBORw0KGgo=', '', 7, { a: 1 }, `${TB}\n`, '/9j/!!!!']) {
    const came = readOffer({ ...OFFER, tb: bad });
    assert.ok(came, 'the offer is still read');
    assert.equal(came.tb, undefined);
    assert.deepEqual(came, OFFER);
  }
});

test('an offer with no preview, as an Erevos from before sends it, reads as it did', () => {
  assert.deepEqual(readOffer(JSON.parse(JSON.stringify(OFFER))), OFFER);
  assert.equal(offerRef(OFFER).tb, undefined);
});

test('a photo kept to send keeps its preview; one hidden, to see once, or a file never has one', async () => {
  files.clear();
  const bytes = randomBytes(1000);
  const photo = await keepFile(bytesSource(bytes), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo', w: 40, h: 30, tb: TB });
  assert.equal(photo.tb, TB);
  assert.ok(isFileRef(photo));
  assert.equal((await keepFile(bytesSource(bytes), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo', hidden: true, tb: TB })).tb, undefined);
  assert.equal((await keepFile(bytesSource(bytes), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo', hidden: true, once: true, tb: TB })).tb, undefined);
  assert.equal((await keepFile(bytesSource(bytes), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo', sticker: true, tb: TB })).tb, undefined);
  assert.equal((await keepFile(bytesSource(bytes), { name: 'a.pdf', mime: 'application/pdf', kind: 'file', tb: TB })).tb, undefined);
  assert.equal((await keepFile(bytesSource(bytes), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo', tb: thumb(4000) })).tb, undefined, 'one too long is not kept');
});

test('the history keeps a preview only while it has a use', async () => {
  files.clear();
  const history = await History.open('space', 0, randomBytes(32));
  const ours = { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' as const, size: 5, id: 'ab'.repeat(16), key: 'cd'.repeat(32), chunk: 64 * 1024, count: 1, tb: TB };
  // Ours, waiting to go: its preview goes with it later, so it stays.
  await history.add({ peer: 'contact:x', text: '', mine: true, at: 1, tag: 'aaaaaaaaaaaa', mark: WAITING, file: ours });
  assert.equal(history.messages()[0].file?.tb, TB);
  // It went: only the photo is kept.
  assert.equal(await history.sent('contact:x', 'aaaaaaaaaaaa', 0), true);
  assert.equal(history.messages()[0].file?.tb, undefined);
  assert.equal(history.messages()[0].file?.id, ours.id);
  // Ours that went at once never keeps one.
  await history.add({ peer: 'contact:x', text: '', mine: true, at: 2, tag: 'bbbbbbbbbbbb', file: { ...ours, id: 'ac'.repeat(16) } });
  assert.equal(history.messages().find((m) => m.tag === 'bbbbbbbbbbbb')?.file?.tb, undefined);
  // Theirs, still on the server: the preview is what the chat shows.
  const theirs = offerRef({ ...OFFER, tb: TB });
  await history.add({ peer: 'contact:x', text: '', mine: false, at: 3, tag: 'cccccccccccc', file: theirs });
  assert.equal(history.messages().find((m) => m.tag === 'cccccccccccc')?.file?.tb, TB);
  // Marked read while it still waits to be taken: the preview stays.
  await history.mark('contact:x', false, 2, 4);
  assert.equal(history.messages().find((m) => m.tag === 'cccccccccccc')?.file?.tb, TB);
  // Taken: the photo is here, the preview goes. Set twice, as a take that ran twice would: the same.
  const { from: _from, ...here } = theirs;
  for (let i = 0; i < 2; i++) {
    assert.equal(await history.setFile('contact:x', 'cccccccccccc', here), true);
    const kept = history.messages().find((m) => m.tag === 'cccccccccccc')?.file;
    assert.equal(kept?.tb, undefined);
    assert.equal(kept?.from, undefined);
    assert.equal(kept?.id, theirs.id);
  }
});

let relay = '';
before(async () => {
  if (relayReady) relay = await startRelay();
});

test('a photo comes with its preview, and is here without it once taken, also when taken twice', { skip: !relayReady }, async () => {
  files.clear();
  const data = randomBytes(room(64 * 1024) + 100);
  const { ref, offer } = await sendFile({ url: relay }, bytesSource(data), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo', w: 40, h: 30, tb: TB });
  assert.equal(ref.tb, TB);
  assert.equal(offer.tb, TB, 'it goes in the offer');
  const waiting = offerRef(readOffer(JSON.parse(JSON.stringify(offer)))!);
  assert.equal(waiting.tb, TB);
  // The other phone: its own files, so nothing of the photo is there before it is taken.
  files.clear();
  const taken = await takeFile({ url: relay }, waiting);
  assert.equal(taken.tb, undefined);
  assert.equal(taken.from, undefined);
  assert.deepEqual(await readFile(taken), data);
  // Taken again, as two looks at once would: what is here is used, and it is still whole.
  const again = await takeFile({ url: relay }, waiting);
  assert.equal(again.tb, undefined);
  assert.deepEqual(await readFile(again), data);
});

test('a take that is cut, or finds the server silent, leaves the preview to show', { skip: !relayReady }, async () => {
  files.clear();
  const data = randomBytes(1000);
  const kept = await keepFile(bytesSource(data), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo', tb: TB });
  const offer = await uploadFile({ url: relay }, kept);
  assert.equal(offer.tb, TB);
  const waiting = offerRef(readOffer(JSON.parse(JSON.stringify(offer)))!);
  files.clear();
  // A server that does not answer: nothing listens there.
  await assert.rejects(takeFile({ url: 'ws://127.0.0.1:9' }, waiting));
  assert.equal(waiting.tb, TB, 'the message still has its preview');
  assert.ok(waiting.from, 'and still says where the photo is');
  // Tried again where the server is: it comes.
  const taken = await takeFile({ url: relay }, waiting);
  assert.equal(taken.tb, undefined);
  assert.deepEqual(await readFile(taken), data);
});

const message = (r: Received) => {
  assert.equal(r.kind, 'message');
  return r as Extract<Received, { kind: 'message' }>;
};

test('the preview travels inside the encrypted message, in the third size for a photo of a few chunks', { skip: !coreReady }, async () => {
  files.clear();
  const alice = await E2E.open('space', 0, randomBytes(32));
  const bob = await E2E.open('space', 1, randomBytes(32));
  const from = 'ef'.repeat(24);
  const { identity } = await alice.addContact({ senderHex: 'ab'.repeat(24), key: toBase64Url(bob.bundle) }, from);
  await bob.receive(alice.pending()[0].first);
  await alice.firstSent(identity);
  // The longest preview, on a photo of four chunks: the message is in the third size (4096), as a
  // text of a few lines is, where without a preview it was in the second.
  const longest = thumb(1196);
  assert.ok(isThumb(longest) && longest.length === MAX_THUMB);
  const photo: FileOffer = { ...OFFER, size: 4 * room(1024 * 1024), ids: 'ab'.repeat(24 * 4), tb: longest };
  const sealed = await alice.sealFile(identity, photo, from);
  assert.ok(sealed.packet.length > 4096 && sealed.packet.length <= 4096 + 64, `${sealed.packet.length} bytes`);
  const came = message(await bob.receive(sealed.packet));
  assert.equal(came.file?.tb, longest);
  assert.equal(came.file?.ids, photo.ids);
  const { tb: _tb, ...bare } = photo;
  const without = await alice.sealFile(identity, bare, from);
  assert.ok(without.packet.length <= 1024 + 64, `${without.packet.length} bytes without`);
  assert.equal(message(await bob.receive(without.packet)).file?.tb, undefined);
  // The largest photo taken by itself, 32 chunks: the largest size, and it still opens.
  const large = await alice.sealFile(identity, { ...OFFER, size: 32 * room(1024 * 1024), ids: 'ab'.repeat(24 * 32), tb: longest }, from);
  assert.ok(large.packet.length <= 16384 + 64, `${large.packet.length} bytes`);
  assert.equal(message(await bob.receive(large.packet)).file?.tb, longest);
});
