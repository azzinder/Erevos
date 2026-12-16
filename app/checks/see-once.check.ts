// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A photo to see once (lib/see-once.ts): what it says of itself, how it is read, and how each phone
// lets go of it, theirs once seen and ours once it reached them.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { offerRef, readOffer, type FileOffer } from '../lib/attachments';
import { randomBytes } from '../lib/crypto';
import { canForward } from '../lib/forward';
import { chatMedia } from '../lib/chat-media';
import { isFileMeta, PREFIX, type FileRef } from '../lock/attachment-files';
import { hearOnceFile, isHearOnce, onceLine } from '../lib/see-once';
import { History } from '../lock/history';
import { blobs } from './files-memory';

const OFFER: FileOffer = { name: 'photo.jpg', mime: 'image/jpeg', kind: 'photo', size: 3000, w: 4, h: 3, hidden: true, once: true, relay: 'ws://127.0.0.1:7879', ids: 'ab'.repeat(24), key: 'cd'.repeat(32), chunk: 64 * 1024 };

test('a photo to see once is a hidden photo that says so, and nothing else is', () => {
  assert.deepEqual(readOffer(JSON.parse(JSON.stringify(OFFER))), OFFER);
  // Not hidden, not a photo, or a sticker: the mark is left out, never trusted alone.
  const { hidden: _h, ...bare } = OFFER;
  assert.equal(readOffer(bare)?.once, undefined);
  assert.equal(readOffer({ ...OFFER, once: 'yes' })?.once, undefined);
  assert.equal(readOffer({ ...OFFER, kind: 'file' })?.once, undefined);
  assert.equal(isFileMeta({ name: 'a.jpg', mime: 'image/jpeg', kind: 'photo', size: 1, once: true }), false);
  assert.equal(isFileMeta({ name: 'a.jpg', mime: 'image/jpeg', kind: 'photo', size: 1, hidden: true, once: true }), true);
  assert.equal(offerRef(OFFER).once, true);
});

const photo = (): FileRef => ({ name: 'p.jpg', mime: 'image/jpeg', kind: 'photo', size: 5, hidden: true, once: true, id: toHex16(), key: 'cd'.repeat(32), chunk: 64 * 1024, count: 1 });
const toHex16 = () => Array.from(randomBytes(16), (b) => b.toString(16).padStart(2, '0')).join('');

test('theirs goes from this phone once seen, and the message says it was', async () => {
  const history = await History.open('space', 0, randomBytes(32));
  const file = photo();
  blobs.set(`${PREFIX}${file.id}-0`, Uint8Array.of(1));
  await history.add({ peer: 'contact:x', text: '', mine: false, at: 1, tag: 'aaaaaaaaaaaa', file });
  const [came] = history.messages();
  assert.equal(canForward(came), false, 'not forwarded');
  assert.deepEqual(chatMedia([came]), [], 'not among the chat’s photos');
  assert.equal(await history.seeOnce('contact:x', 'aaaaaaaaaaaa', 50), true);
  const [seen] = history.messages();
  assert.equal(seen.file, undefined);
  assert.equal(seen.seenOnce, 50);
  assert.ok(!blobs.has(`${PREFIX}${file.id}-0`), 'its chunks are deleted');
  assert.equal(await history.seeOnce('contact:x', 'bbbbbbbbbbbb', 50), false);
});

test('ours goes from this phone once it reached them, not before', async () => {
  const key = randomBytes(32);
  const history = await History.open('space', 0, key);
  const file = photo();
  blobs.set(`${PREFIX}${file.id}-0`, Uint8Array.of(1));
  await history.add({ peer: 'contact:x', text: '', mine: true, at: 1, tag: 'cccccccccccc', file });
  await history.mark('contact:x', true, 0, 10, ['cccccccccccc']);
  assert.ok(history.messages()[0].file, 'still here while only sent');
  await history.mark('contact:x', true, 1, 20, ['cccccccccccc']);
  const [went] = (await History.open('space', 0, key)).messages();
  assert.equal(went.file, undefined);
  assert.equal(went.seenOnce, 20);
  assert.ok(!blobs.has(`${PREFIX}${file.id}-0`));
  // A plain hidden photo of ours stays.
  const plain = { ...photo(), once: undefined };
  delete plain.once;
  await history.add({ peer: 'contact:x', text: '', mine: true, at: 2, tag: 'dddddddddddd', file: plain });
  await history.mark('contact:x', true, 2, 30, ['dddddddddddd']);
  assert.deepEqual(history.messages().find((m) => m.tag === 'dddddddddddd')?.file, plain);
});

test('ours whose mark came before it was kept leaves no chunks behind', async () => {
  const key = randomBytes(32);
  const history = await History.open('space', 0, key);
  const file = photo();
  blobs.set(`${PREFIX}${file.id}-0`, Uint8Array.of(1));
  // Their phone said it arrived before this phone kept the message (lib/e2e.ts markEarly).
  await history.mark('contact:x', true, 1, Date.now(), ['eeeeeeeeeeee']);
  await history.add({ peer: 'contact:x', text: '', mine: true, at: 1, tag: 'eeeeeeeeeeee', file });
  const [went] = (await History.open('space', 0, key)).messages();
  assert.equal(went.file, undefined);
  assert.ok(went.seenOnce);
  assert.ok(!blobs.has(`${PREFIX}${file.id}-0`), 'its chunks are deleted');
});

// A voice message to hear once: a sound file that says so, and nothing else is.
const SOUND: FileOffer = { name: 'voice.ogg', mime: 'audio/ogg', kind: 'file', size: 3000, once: true, relay: 'ws://127.0.0.1:7879', ids: 'ab'.repeat(24), key: 'cd'.repeat(32), chunk: 64 * 1024 };

test('a voice message to hear once is a sound file that says so, and nothing else is', () => {
  assert.deepEqual(readOffer(JSON.parse(JSON.stringify(SOUND))), SOUND);
  assert.equal(isHearOnce(offerRef(SOUND)), true);
  // A file that is not a sound, or a sound file of chats shared, is never one.
  assert.equal(readOffer({ ...SOUND, mime: 'application/pdf', name: 'a.pdf' })?.once, undefined);
  assert.equal(isFileMeta({ name: 'a.pdf', mime: 'application/pdf', kind: 'file', size: 1, once: true }), false);
  assert.equal(isFileMeta({ name: 'voice.ogg', mime: 'audio/ogg', kind: 'file', size: 1, once: true }), true);
  assert.equal(isHearOnce({ kind: 'photo', mime: 'image/jpeg', once: true }), false);
  assert.equal(isHearOnce({ kind: 'file', mime: 'audio/ogg' }), false);
  // Named and typed by how the sound starts.
  assert.deepEqual(hearOnceFile('ogg'), { name: 'voice.ogg', mime: 'audio/ogg' });
  assert.deepEqual(hearOnceFile('mp4'), { name: 'voice.m4a', mime: 'audio/mp4' });
  assert.deepEqual(hearOnceFile('webm'), { name: 'voice.webm', mime: 'audio/webm' });
  assert.deepEqual(hearOnceFile(''), { name: 'voice.ogg', mime: 'audio/ogg' });
  // Not forwarded, and not among the chat's media.
  assert.equal(canForward({ file: offerRef(SOUND), text: '' } as never), false);
});

const sound = (): FileRef => ({ name: 'voice.ogg', mime: 'audio/ogg', kind: 'file', size: 5, once: true, id: toHex16(), key: 'cd'.repeat(32), chunk: 64 * 1024, count: 1 });

test('theirs to hear once goes from this phone once heard, and says it was a voice message', async () => {
  const key = randomBytes(32);
  const history = await History.open('space', 0, key);
  const file = sound();
  blobs.set(`${PREFIX}${file.id}-0`, Uint8Array.of(1));
  await history.add({ peer: 'contact:x', text: '', mine: false, at: 1, tag: 'ffffffffffff', file });
  assert.deepEqual(chatMedia(history.messages()), [], 'not among the chat’s voice messages or files');
  assert.equal(await history.seeOnce('contact:x', 'ffffffffffff', 70), true);
  const [heard] = (await History.open('space', 0, key)).messages();
  assert.equal(heard.file, undefined);
  assert.equal(heard.seenOnce, 70);
  assert.equal(heard.onceVoice, true, 'kept as heard, not seen');
  assert.ok(!blobs.has(`${PREFIX}${file.id}-0`), 'its chunks are deleted');
});

test('ours to hear once goes from this phone once it reached them', async () => {
  const key = randomBytes(32);
  const history = await History.open('space', 0, key);
  const file = sound();
  blobs.set(`${PREFIX}${file.id}-0`, Uint8Array.of(1));
  await history.add({ peer: 'contact:x', text: '', mine: true, at: 1, tag: '123456789abc', file });
  await history.mark('contact:x', true, 1, 20, ['123456789abc']);
  const [went] = (await History.open('space', 0, key)).messages();
  assert.equal(went.file, undefined);
  assert.equal(went.onceVoice, true);
  assert.ok(!blobs.has(`${PREFIX}${file.id}-0`));
  // A photo to see once says nothing of a voice.
  const photoFile = photo();
  await history.add({ peer: 'contact:x', text: '', mine: true, at: 2, tag: 'abcdef012345', file: photoFile });
  await history.mark('contact:x', true, 1, 30, ['abcdef012345']);
  assert.equal(history.messages().find((m) => m.tag === 'abcdef012345')?.onceVoice, undefined);
});

test('what shows of a voice message to hear once', () => {
  assert.equal(onceLine(true, false, true), 'Voice message to hear once');
  assert.equal(onceLine(false, false, true), 'Voice message to hear once · tap to hear it');
  assert.equal(onceLine(false, true, true), 'Voice message heard once');
  assert.equal(onceLine(false, true), 'Photo seen once');
});

test('in a group, one to hear once says no length, is never written out in words, and one not played stays', () => {
  const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  assert.match(read('components/group-media.tsx'), /once \? undefined : recorded\.ms\)/);
  assert.match(read('components/group-messages.tsx'), /m\.ms !== undefined && !m\.file\.from && !m\.file\.once && canWriteOut\(\)/);
  // The phone that cannot play it does not count it heard.
  for (const path of ['lib/audio.ts', 'lib/audio.web.ts']) assert.match(read(path), /\.error\) stop\(true\)/);
  assert.match(read('app/chat.tsx'), /if \(failed\) setNote\(t\('This phone could not play it\. It is still to hear once\.'\)\);\n\s*else seenOnce\(message\);/);
});
