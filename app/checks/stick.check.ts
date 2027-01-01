// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Messages in a file carried by hand (lib/stick.ts, lib/stick-chats.ts, #306), with the real core and
// two phones, one open at a time, with no server between them: what waits is written to a file,
// opened by who it is for alone, and shown once whichever way it comes. What fails is tried too: a
// stick pulled out too soon, a bit gone bad, a save given up, the same file twice, a lost file.
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { bytesSource, keepFile, readFile, type Source } from '../lib/attachments';
import { randomBytes } from '../lib/crypto';
import { toBase64Url, type Link, type Received } from '../lib/e2e';
import { keepReceived } from '../lib/receiver';
import { forgetSpaceChats, spaceChats, type SpaceChats } from '../lib/space-chats';
import { MAX_STICK, readStick, StickError, stickName, stickOf, type Carried } from '../lib/stick';
import { FILE_MOST, FILES_MOST, isEmptyPlan, openStick, planStick, tooManyFiled, writeStick, type StickPlan } from '../lib/stick-chats';
import { sendWaiting, sealKept, waitsBefore, type SendPlace } from '../lib/waiting';
import { PREFIX } from '../lock/attachment-files';
import { newTag, WAITING, type Message } from '../lock/history';
import { setCurrentSpace } from '../lock/keys';
import { saveClip } from '../lock/voice-clips';
import { blobs, files } from './files-memory';
import { useWasmCore } from './wasm-core';

const skip = useWasmCore() === null;
const none = { relay: '', relayKey: '' };

async function joined(pieces: AsyncIterable<Uint8Array>): Promise<Uint8Array> {
  const all: Uint8Array[] = [];
  for await (const piece of pieces) all.push(piece.slice());
  return new Uint8Array(Buffer.concat(all));
}
const why = (kind: StickError['why']) => (error: unknown) => error instanceof StickError && error.why === kind;
const chunksKept = () => [...blobs.keys()].filter((name) => name.startsWith(PREFIX)).length;

// Alice's and Bob's phones, each other's contacts, both having heard the other; `at` opens one.
async function phones({ answered = true } = {}) {
  files.clear();
  blobs.clear();
  const keys = [randomBytes(32), randomBytes(32), randomBytes(32)];
  const open = async (which: 0 | 1 | 2): Promise<SpaceChats> => {
    forgetSpaceChats();
    setCurrentSpace(which, keys[which]);
    return spaceChats();
  };
  const bobBundle = toBase64Url((await open(1)).e2e.bundle);
  const alice = await open(0);
  const { identity: bobId } = await alice.e2e.addContact({ senderHex: '', key: bobBundle }, '', none);
  if (answered) {
    const hi = await alice.e2e.seal(bobId, 'hi', '', { at: none });
    const bob = await open(1);
    await bob.e2e.receive(hi.first!);
    const said = (await bob.e2e.receive(hi.packet)) as Extract<Received, { kind: 'message' }>;
    await bob.e2e.acceptRequest(said.identity);
    const back = await bob.e2e.seal(said.identity, 'hello', '', { at: none });
    const again = await open(0);
    for (const packet of back.first ? [back.first, back.packet] : [back.packet]) await again.e2e.receive(packet);
  }
  const aliceId = (await open(0)).e2e.bundle ? (await open(0)).e2e.identityHex() : '';
  return { open, bobId, aliceId };
}

const wait = (chats: SpaceChats, identity: string, fields: Partial<Message>, at = Date.now() - 60_000) => {
  const tag = newTag();
  return chats.history.add({ peer: `contact:${identity}`, text: '', mine: true, at, tag, mark: WAITING, ...fields }).then(() => tag);
};

async function written(chats: SpaceChats, identity: string): Promise<{ bytes: Uint8Array; plan: StickPlan }> {
  const plan = await planStick(chats, identity);
  let bytes = new Uint8Array(0);
  const where = await writeStick(chats, identity, plan, async (pieces) => {
    bytes = new Uint8Array(await joined(pieces));
    return 'USB';
  });
  assert.equal(where, 'USB');
  return { bytes, plan };
}

const theirs = (chats: SpaceChats, identity: string) => chats.history.messages().filter((m) => m.peer === `contact:${identity}` && !m.mine);

test('the file: what goes in comes out where it says; cut short, changed, longer or newer, nothing of it does', async () => {
  const packets = [randomBytes(1082), randomBytes(5000)];
  const chunk = randomBytes(64 * 1024);
  const carried: Carried[] = [{ packet: packets[0] }, { str: 'ab'.repeat(8), index: 0, chunk }, { packet: packets[1] }];
  const bytes = await joined(stickOf(carried));
  const index = await readStick(bytesSource(bytes));
  const at = ({ at: from, length }: { at: number; length: number }) => bytes.slice(from, from + length);
  assert.deepEqual(index.packets.map(at), packets);
  assert.deepEqual(at(index.chunks.get('ab'.repeat(8))!.get(0)!), chunk);

  // Pulled out too soon, at every kind of place: within a header, a packet, a chunk, the hash.
  for (const cut of [4, 7, 500, 1090, 1100, 40_000, 66_700, bytes.length - 40, bytes.length - 1]) await assert.rejects(readStick(bytesSource(bytes.slice(0, cut))), why('broken'), `cut at ${cut}`);
  // One bit gone bad, anywhere.
  for (const bad of [3, 5, 20, 1095, 30_000, 67_000, bytes.length - 37, bytes.length - 2]) {
    const changed = bytes.slice();
    changed[bad] ^= 1;
    await assert.rejects(readStick(bytesSource(changed)), why('broken'), `changed at ${bad}`);
  }
  await assert.rejects(readStick(bytesSource(Uint8Array.from([...bytes, 0]))), why('broken'));
  // The stick answers with less than asked, or not at all.
  await assert.rejects(readStick({ size: bytes.length, read: async (from, length) => bytes.slice(from, from + length - 1) }), why('broken'));
  await assert.rejects(readStick({ size: bytes.length, read: async () => Promise.reject(new Error('gone')) }), /gone/);

  const newer = bytes.slice();
  newer[2] = 2;
  await assert.rejects(readStick(bytesSource(newer)), why('newer'));
  for (const other of [new Uint8Array(0), new TextEncoder().encode('EP'), new TextEncoder().encode('a photo, say'), Uint8Array.from([0x45, 0x55, 0])]) await assert.rejects(readStick(bytesSource(other)), why('not'));
  // Nothing in it, the same chunk twice, a size no chunk has, more than a file may be.
  await assert.rejects(joined(stickOf([])).then((empty) => readStick(bytesSource(empty))), why('broken'));
  await assert.rejects(joined(stickOf([{ packet: packets[0] }, carried[1], carried[1]])).then((twice) => readStick(bytesSource(twice))), why('broken'));
  await assert.rejects(joined(stickOf([{ packet: packets[0] }, { str: 'ab'.repeat(8), index: 0, chunk: randomBytes(100) }])).then((odd) => readStick(bytesSource(odd))), why('broken'));
  await assert.rejects(readStick({ size: MAX_STICK + 1, read: async (from, length) => { const out = new Uint8Array(length); out.set(bytes.subarray(from, from + length)); return out; } }), why('broken'));
  // Its name says when, never for whom.
  assert.equal(stickName(new Date(2027, 0, 2, 3, 4)), 'erevos-messages-2027-01-02-0304.erevos-mail');
});

test('what waits goes by file, words, a voice message, a photo and a large file, and the file back says it came', { skip }, async () => {
  const { open, bobId, aliceId } = await phones();
  let alice = await open(0);
  const sound = randomBytes(25_000);
  const photo = randomBytes(70_000);
  const big = randomBytes(2_500_000);
  const tags = [
    await wait(alice, bobId, { text: 'first' }, 1000),
    await wait(alice, bobId, { voice: await saveClip(sound, 3000) }, 2000),
    await wait(alice, bobId, { file: await keepFile(bytesSource(photo), { name: 'a.jpg', mime: 'image/jpeg', kind: 'photo', w: 10, h: 10 }) }, 3000),
    await wait(alice, bobId, { file: await keepFile(bytesSource(big), { name: 'big.pdf', mime: 'application/pdf', kind: 'file' }) }, 4000),
    await wait(alice, bobId, { text: 'last' }, 5000),
  ];
  // Sent for later, and to someone else: not in it.
  await wait(alice, bobId, { text: 'tomorrow' }, Date.now() + 86_400_000);
  await wait(alice, 'ee'.repeat(32), { text: 'not theirs' }, 1500);
  const { bytes, plan } = await written(alice, bobId);
  assert.deepEqual([plan.messages.length, plan.later, plan.away], [5, 0, 0]);
  assert.ok(bytes.length <= plan.bytes + 20_000, 'no larger than said');
  // Nothing in plain words, nor who it is for.
  const raw = Buffer.from(bytes);
  for (const word of ['first', 'big.pdf', bobId, aliceId]) assert.equal(raw.includes(word), false);
  assert.equal(raw.includes(Buffer.from(bobId, 'hex')), false);
  // It all still waits here: a lost stick loses nothing.
  assert.deepEqual(alice.history.waiting().filter((m) => m.peer === `contact:${bobId}` && m.at < Date.now()).map((m) => m.tag), tags);

  // Someone else's Erevos opens nothing of it, and keeps nothing.
  const before = chunksKept();
  await open(2);
  assert.deepEqual(await openStick(bytesSource(bytes)), { identity: null, new: 0, had: 0, lost: 0, ours: 0, cut: false, old: false });
  assert.equal(chunksKept(), before);

  const bob = await open(1);
  const opened = await openStick(bytesSource(bytes));
  assert.deepEqual(opened, { identity: aliceId, new: 5, had: 0, lost: 0, ours: 0, cut: false, old: false });
  const came = theirs(bob, aliceId);
  assert.deepEqual(came.map((m) => m.tag), tags, 'in their order, by their tags');
  assert.deepEqual([came[0].text, came[4].text], ['first', 'last']);
  assert.ok(came.every((m) => m.route === 'stick'));
  assert.equal(came[1].voice?.ms, 3000);
  assert.deepEqual(await readFile(came[2].file!), photo);
  assert.deepEqual(await readFile(came[3].file!), big);
  assert.equal(came[3].file!.from, undefined, 'here, not on a server');

  // The same file again: nothing twice, and nothing more kept.
  const kept = chunksKept();
  const again = await openStick(bytesSource(bytes));
  assert.deepEqual([again.new, again.lost, again.cut], [0, 0, false]);
  assert.deepEqual([again.had, again.old], [0, true], 'said to have been opened');
  assert.equal(theirs(bob, aliceId).length, 5);
  assert.equal(chunksKept(), kept);

  // Nothing of Bob's waits, but a file back says what came: Alice's wait no more.
  const back = await written(bob, aliceId);
  assert.deepEqual([back.plan.messages.length, back.plan.got.length], [0, 5]);
  alice = await open(0);
  assert.equal(alice.e2e.filed(bobId), plan.packets);
  const said = await openStick(bytesSource(back.bytes));
  assert.deepEqual([said.identity, said.new, said.ours], [bobId, 0, 5]);
  assert.deepEqual(alice.history.waiting().filter((m) => m.peer === `contact:${bobId}`).map((m) => m.text), ['tomorrow']);
  assert.ok(alice.history.messages().filter((m) => tags.includes(m.tag)).every((m) => m.mark === 1));
  assert.equal(alice.e2e.filed(bobId), 0, 'word came that a file reached them');
});

test('a chat they have not answered yet goes by file too, with what starts it', { skip }, async () => {
  const { open, bobId, aliceId } = await phones({ answered: false });
  const alice = await open(0);
  await wait(alice, bobId, { text: 'hello' }, 1000);
  await wait(alice, bobId, { text: 'are you there' }, 2000);
  const { bytes } = await written(alice, bobId);
  assert.equal((await readStick(bytesSource(bytes))).packets.length, 3, 'its first packet once, not with each');
  const bob = await open(1);
  assert.deepEqual((await openStick(bytesSource(bytes))).new, 2);
  assert.deepEqual(theirs(bob, aliceId).map((m) => m.text), ['hello', 'are you there']);
});

test('by file and by the server too, whichever first, it shows once', { skip }, async () => {
  const { open, bobId, aliceId } = await phones();
  const alice = await open(0);
  const tag = await wait(alice, bobId, { text: 'once' }, 1000);
  const message = () => alice.history.waiting().find((m) => m.tag === tag)!;
  const offer = async () => assert.fail('no file');
  const one = await written(alice, bobId);
  const server = await sealKept(alice.e2e, { here: none, senderHex: '' }, bobId, message(), offer);
  const two = await written(alice, bobId);
  const bob = await open(1);
  assert.equal((await openStick(bytesSource(one.bytes))).new, 1);
  const receipts: Record<string, string[]> = {};
  await keepReceived(bob, await bob.e2e.receive(server.packets[0]), receipts);
  assert.equal(theirs(bob, aliceId).length, 1);
  assert.deepEqual(receipts[`contact:${aliceId}`], [tag], 'the server\'s copy is still said to have come');
  const second = await openStick(bytesSource(two.bytes));
  assert.deepEqual([second.new, second.had], [0, 1]);
  assert.equal(theirs(bob, aliceId).length, 1);
});

test('a save given up or that failed changes nothing: all still waits, and goes another way', { skip }, async () => {
  const { open, bobId } = await phones();
  const alice = await open(0);
  const tag = await wait(alice, bobId, { text: 'still here' }, 1000);
  const plan = await planStick(alice, bobId);
  // The owner goes back before a place is picked: nothing is even sealed.
  assert.equal(await writeStick(alice, bobId, plan, async () => null), null);
  assert.equal(alice.e2e.filed(bobId), 0);
  // The stick is pulled out as it is written.
  await assert.rejects(
    writeStick(alice, bobId, plan, async (pieces) => {
      for await (const _piece of pieces) throw new Error('No room left.');
      return 'USB';
    }),
    /No room left/,
  );
  assert.deepEqual(alice.history.waiting().map((m) => m.tag), [tag]);
  // While it is written it does not go another way; after, it may.
  const nowhere: SendPlace = { sends: null, own: null, senderHex: '', here: none, ownKey: '', relayUp: false };
  await sendWaiting(alice, nowhere);
  const { bytes } = await written(alice, bobId);
  const bob = await open(1);
  assert.equal((await openStick(bytesSource(bytes))).new, 1);
  assert.equal(bob.history.messages().filter((m) => m.text === 'still here').length, 1);
});

test('a photo no longer on this phone stays out, and one deleted as it is written ends the file', { skip }, async () => {
  const { open, bobId } = await phones();
  const alice = await open(0);
  const gone = await keepFile(bytesSource(randomBytes(1000)), { name: 'g.jpg', mime: 'image/jpeg', kind: 'photo' });
  await wait(alice, bobId, { file: gone }, 1000);
  await wait(alice, bobId, { text: 'after it' }, 2000);
  const whole = await planStick(alice, bobId);
  for (const name of [...blobs.keys()]) if (name.includes(gone.id)) blobs.delete(name);
  const plan = await planStick(alice, bobId);
  assert.deepEqual([plan.messages.map((m) => m.text), plan.away], [['after it'], 1]);
  await assert.rejects(writeStick(alice, bobId, whole, async (pieces) => String((await joined(pieces)).length)), /no longer|Nothing was written/);
  assert.equal(alice.history.waiting().length, 2);
});

test('the stick pulled out as it is opened: what came stays, the photo is not half kept, and the file opens again', { skip }, async () => {
  const { open, bobId, aliceId } = await phones();
  const alice = await open(0);
  await wait(alice, bobId, { text: 'one' }, 1000);
  await wait(alice, bobId, { file: await keepFile(bytesSource(randomBytes(2_500_000)), { name: 'v.pdf', mime: 'application/pdf', kind: 'file' }) }, 2000);
  await wait(alice, bobId, { text: 'three' }, 3000);
  const { bytes } = await written(alice, bobId);
  const index = await readStick(bytesSource(bytes));
  const bob = await open(1);
  const before = chunksKept();
  // Gone once its second chunk is asked for, after the whole was read and found well.
  const second = [...index.chunks.values()][0].get(1)!.at;
  let gone = false;
  const pulled: Source = {
    size: bytes.length,
    read: async (at, length) => {
      if (at === second) gone = true;
      if (gone) throw new Error('gone');
      return bytes.slice(at, at + length);
    },
  };
  const opened = await openStick(pulled);
  assert.deepEqual([opened.new, opened.lost, opened.cut], [1, 1, true]);
  assert.deepEqual(theirs(bob, aliceId).map((m) => m.text), ['one']);
  assert.equal(chunksKept(), before, 'no half file stays');
  // Put back in: what had not been opened opens now.
  const rest = await openStick(bytesSource(bytes));
  assert.equal(rest.new, 1);
  assert.deepEqual(theirs(bob, aliceId).map((m) => m.text), ['one', 'three']);
  // The file whose message was opened comes by another file, or the server: it waits at Alice's still.
  const later = await open(0);
  const next = await written(later, bobId);
  const bobAgain = await open(1);
  assert.equal((await openStick(bytesSource(next.bytes))).new, 1);
  assert.equal(theirs(bobAgain, aliceId).filter((m) => m.file).length, 1);
});

test('a message that disappears lasts as it was sealed, though only a file said it came', { skip }, async () => {
  const { open, bobId } = await phones();
  let alice = await open(0);
  await alice.e2e.setTimer(bobId, 3600);
  const tag = await wait(alice, bobId, { text: 'for an hour' }, 1000);
  const { bytes } = await written(alice, bobId);
  const bob = await open(1);
  await openStick(bytesSource(bytes));
  const back = await written(bob, bob.e2e.contacts()[0].identity);
  alice = await open(0);
  await openStick(bytesSource(back.bytes));
  const kept = alice.history.messages().find((m) => m.tag === tag)!;
  assert.deepEqual([kept.mark, kept.lasts], [1, 3600]);
});

test('files that never get there stop before their phone could follow no more', { skip }, async () => {
  const { open, bobId } = await phones();
  const alice = await open(0);
  for (let i = 0; i < FILE_MOST + 5; i++) await wait(alice, bobId, { text: `n${i}` }, 1000 + i);
  const first = await planStick(alice, bobId);
  assert.ok(first.packets <= FILE_MOST);
  assert.equal(first.messages.length + first.later, FILE_MOST + 5);
  assert.equal(first.messages[0].text, 'n0', 'the oldest first');
  await alice.e2e.addFiled(bobId, FILES_MOST - 10);
  const few = await planStick(alice, bobId);
  assert.ok(few.packets <= 10 && few.messages.length > 0);
  await alice.e2e.addFiled(bobId, 10);
  const none = await planStick(alice, bobId);
  assert.ok(tooManyFiled(none) && isEmptyPlan(none));
  // Kept over a restart.
  assert.equal((await open(0)).e2e.filed(bobId), FILES_MOST);
});

test('a chat that appears offline says what came only with what is written to them, and says it again after', { skip }, async () => {
  const { open, bobId, aliceId } = await phones();
  const alice = await open(0);
  await wait(alice, bobId, { text: 'seen?' }, 1000);
  const { bytes } = await written(alice, bobId);
  const bob = await open(1);
  await openStick(bytesSource(bytes));
  assert.equal((await planStick(bob, aliceId)).got.length, 1);
  await bob.e2e.setHidden(aliceId, true);
  const plan = await planStick(bob, aliceId);
  assert.ok(plan.got.length === 0 && isEmptyPlan(plan), 'nothing to write: a file of its own would say he was here');
  // Held until he writes: the file says it, and as it may be lost, so does what goes next.
  const held = bob.e2e.heldGot(aliceId);
  const tag = held[0] ?? newTag();
  await bob.e2e.hold(aliceId, 'got', [tag]);
  await bob.e2e.hold(aliceId, 'read', ['ab'.repeat(8)]);
  await wait(bob, aliceId, { text: 'yes' }, 2000);
  await written(bob, aliceId);
  assert.ok(bob.e2e.heldGot(aliceId).includes(tag));
  assert.deepEqual(bob.e2e.heldRead(aliceId), ['ab'.repeat(8)]);
});

test('a photo changed in a file made whole again: its chunk is opened with the key before any is kept', { skip }, async () => {
  const { open, bobId, aliceId } = await phones();
  const alice = await open(0);
  await wait(alice, bobId, { file: await keepFile(bytesSource(randomBytes(70_000)), { name: 'a.jpg', mime: 'image/jpeg', kind: 'photo' }) }, 1000);
  const { bytes } = await written(alice, bobId);
  const index = await readStick(bytesSource(bytes));
  const at = ({ at: from, length }: { at: number; length: number }) => bytes.slice(from, from + length);
  const again: Carried[] = index.packets.map((place) => ({ packet: at(place) }));
  for (const [str, places] of index.chunks) {
    for (const [n, place] of places) {
      const chunk = at(place);
      chunk[100] ^= 1;
      again.push({ str, index: n, chunk });
    }
  }
  const bob = await open(1);
  const set = blobs.set.bind(blobs);
  const put: string[] = [];
  blobs.set = (name, value) => (put.push(name), set(name, value));
  try {
    const opened = await openStick(bytesSource(await joined(stickOf(again))));
    assert.deepEqual([opened.new, opened.lost, opened.cut], [0, 1, false]);
  } finally {
    blobs.set = set;
  }
  assert.deepEqual(put.filter((name) => name.startsWith(PREFIX)), [], 'not even for a moment');
  assert.equal(theirs(bob, aliceId).length, 0);
});

test('while a file is written its messages go no other way, and a linked device writes none', { skip }, async () => {
  const { open, bobId } = await phones();
  const alice = await open(0);
  await wait(alice, bobId, { text: 'one way' }, 1000);
  const waits = () => waitsBefore(alice.history, `contact:${bobId}`);
  const plan = await planStick(alice, bobId);
  assert.equal(waits(), true);
  await writeStick(alice, bobId, plan, async (pieces) => {
    for await (const _piece of pieces) assert.equal(waits(), false);
    return 'USB';
  });
  assert.equal(waits(), true, 'and after it they may');
  await assert.rejects(writeStick(alice, bobId, plan, async () => Promise.reject(new Error('full'))), /full/);
  assert.equal(waits(), true);
  alice.e2e.useLink({ through: true, changed: () => undefined } as unknown as Link);
  await assert.rejects(writeStick(alice, bobId, plan, async () => assert.fail('nothing to save')), /On a linked device/);
});

test('who came by a named link gets a file from that link\'s identity, and theirs back opens here', { skip }, async () => {
  const { open, aliceId } = await phones();
  const alice = await open(0);
  const queue = { r: '11'.repeat(24), s: '22'.repeat(24), u: 'wss://relay.example' };
  const link = await alice.e2e.addNamedLink('Advert', queue);
  const key = toBase64Url(alice.e2e.namedLinks(queue.u)[0].bundle);
  const carol = await open(2);
  const { identity } = await carol.e2e.addContact({ senderHex: queue.s, key }, '', none);
  const carolId = carol.e2e.identityHex();
  await wait(carol, identity, { text: 'about the advert' }, 1000);
  const first = await written(carol, identity);
  const again = await open(0);
  assert.deepEqual((await openStick(bytesSource(first.bytes))).new, 1);
  assert.equal(again.e2e.contacts().find((c) => c.identity === carolId)?.link, 'Advert');
  await again.e2e.acceptRequest(carolId);
  await wait(again, carolId, { text: 'still for sale' }, 2000);
  const back = await written(again, carolId);
  const carolAgain = await open(2);
  const opened = await openStick(bytesSource(back.bytes));
  assert.deepEqual([opened.identity, opened.new, opened.ours], [link, 1, 1]);
  assert.deepEqual(theirs(carolAgain, link).map((m) => m.text), ['still for sale']);
  assert.equal(JSON.stringify(carolAgain.e2e.record(link)).includes(aliceId), false, 'not who else she is');
});

test('from a contact\'s chat, never hidden chats\' nor a linked device; opened under Contacts; saved where the owner picks each time', () => {
  const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  assert.match(read('app/chat.tsx'), /if \(selectedIdentity && !hiddenKey && !e2e\?\.throughPhone\(\)\) tiles\.push\(\{ key: 'stick'/);
  assert.match(read('app/contacts.tsx'), /\{hidden \? null : <MenuRow title=\{t\('Open messages from a file'\)\}/);
  // On the phone: another folder than photos are saved in, which stays as it was; given pieces only once it is picked.
  const save = read('lib/save-file.ts');
  assert.match(save, /export function savePieces\([^]*?return save\(\s*name,\s*true,[^]*?for await \(const piece of pieces\)[^]*?false,\s*\);/);
  assert.match(save, /if \(keep\) await secureSet\(FOLDER, folder\);/);
});
