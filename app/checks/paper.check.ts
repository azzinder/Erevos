// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A message on paper (lib/paper.ts): the same end-to-end encrypted packets in one QR code, read back
// from its picture and opened by the contact's Erevos alone.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { randomBytes } from '../lib/crypto';
import { E2E, SealThroughPhoneError, SealTooLargeError, SMALL_PLAINTEXT, toBase64Url, type Received } from '../lib/e2e';
import { fitsPaper, MAX_PAPER, MAX_PAPER_TEXT, PAPER_FIRST_MOST, packetsOfPaper, paperIsNewer, paperLength, paperOf, SMALL_PACKET_MOST } from '../lib/paper';
import { qrMatrix } from '../lib/qr';
import { decodeQrBytes } from '../lib/qr-decode';
import { newTag } from '../lock/history';
import { useWasmCore } from './wasm-core';

const ready = useWasmCore() !== null;
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// The code as a picture: `cell` pixels a module, four modules of quiet zone, RGBA.
function picture(bytes: Uint8Array, cell = 3) {
  const { size, dark } = qrMatrix(bytes);
  const side = (size + 8) * cell;
  const pixels = new Uint8ClampedArray(side * side * 4).fill(255);
  for (let row = 0; row < size; row++)
    for (let col = 0; col < size; col++) {
      if (!dark[row * size + col]) continue;
      for (let y = 0; y < cell; y++)
        for (let x = 0; x < cell; x++) {
          const at = (((row + 4) * cell + y) * side + (col + 4) * cell + x) * 4;
          pixels[at] = pixels[at + 1] = pixels[at + 2] = 0;
        }
    }
  return { pixels, side, size };
}

test('its packets go in one code and come back as they were; anything else is not one', () => {
  const one = [randomBytes(1082)];
  const two = [randomBytes(1472), randomBytes(1082)];
  for (const packets of [one, two]) {
    const bytes = paperOf(packets);
    assert.ok(bytes.length <= MAX_PAPER);
    assert.deepEqual(packetsOfPaper(bytes), packets);
    // Cut short, with a byte more, or another version: not one.
    assert.equal(packetsOfPaper(bytes.subarray(0, bytes.length - 1)), null);
    assert.equal(packetsOfPaper(Uint8Array.from([...bytes, 0])), null);
    const newer = bytes.slice();
    newer[2] = 2;
    assert.equal(packetsOfPaper(newer), null);
    assert.equal(paperIsNewer(newer), true);
    assert.equal(paperIsNewer(bytes), false);
  }
  assert.throws(() => paperOf([]));
  assert.throws(() => paperOf([randomBytes(10), randomBytes(10), randomBytes(10)]));
  assert.throws(() => paperOf([randomBytes(MAX_PAPER)]));
  assert.equal(packetsOfPaper(new TextEncoder().encode('https://example.org')), null);
  assert.equal(packetsOfPaper(null), null);
  // Words: not empty, and no more than fits a sealed message of the smallest size.
  assert.equal(fitsPaper('  '), false);
  assert.equal(fitsPaper('a'.repeat(MAX_PAPER_TEXT)), true);
  assert.equal(fitsPaper('a'.repeat(MAX_PAPER_TEXT + 1)), false);
  assert.equal(fitsPaper('α'.repeat(MAX_PAPER_TEXT / 2)), true);
  assert.equal(fitsPaper('α'.repeat(MAX_PAPER_TEXT / 2 + 1)), false);
});

test('written to a contact, read from the code\'s picture, it opens in their Erevos only, as a message of the chat', { skip: !ready }, async () => {
  const alice = await E2E.open('space', 0, randomBytes(32));
  const bob = await E2E.open('space', 1, randomBytes(32));
  const eve = await E2E.open('space', 2, randomBytes(32));
  const { identity: bobId } = await alice.addContact({ senderHex: '', key: toBase64Url(bob.bundle) }, '');
  const at = { relay: 'wss://erevos.example.org:443/a-long-path', relayKey: toBase64Url(randomBytes(32)) };
  // The longest words, in Greek, with where this phone's queue is: still the smallest size.
  const words = 'Γεια'.repeat(MAX_PAPER_TEXT / 8);
  assert.ok(fitsPaper(words));
  const tag = newTag();
  const sealed = await alice.seal(bobId, words, '00'.repeat(16), { at, tag });
  assert.ok(sealed.first, 'they have not answered yet: the chat\'s first packet goes too');
  assert.ok(sealed.packet.length <= 1100, `a message of the smallest size, not ${sealed.packet.length}`);
  const bytes = paperOf([sealed.first!, sealed.packet]);
  // The largest code still holds it, and its picture reads back to the same bytes.
  const { pixels, side, size } = picture(bytes);
  assert.ok(size <= 177);
  const back = packetsOfPaper(decodeQrBytes(pixels, side, side));
  assert.ok(back);
  // Someone else's Erevos opens nothing of it.
  const strange = await eve.receive(back[0]).catch(() => null);
  assert.ok(!strange || strange.kind !== 'message');
  const opened: Received[] = [];
  for (const packet of back) opened.push(await bob.receive(packet));
  const message = opened.findLast((r) => r.kind === 'message');
  assert.ok(message?.kind === 'message');
  assert.equal(message.text, words);
  assert.equal(message.tag, tag);

  // Counted as the message carries it, the longest of anything fits: line breaks, quotes and
  // control letters take more there than in UTF-8, and still one code holds it, first packet and all.
  assert.equal(paperLength('a\nb"c'), 7);
  assert.equal(paperLength('\u0001'), 6);
  for (const worst of [`a${'\n'.repeat(MAX_PAPER_TEXT / 2 - 1)}a`, '\u0001'.repeat(MAX_PAPER_TEXT / 6), '"'.repeat(MAX_PAPER_TEXT / 2)]) {
    assert.ok(fitsPaper(worst));
    assert.ok(!fitsPaper(`${worst}\u0001`));
    const carol = await E2E.open('space', 3, randomBytes(32));
    const { identity: carolId } = await alice.addContact({ senderHex: '', key: toBase64Url(carol.bundle) }, '');
    const sealedWorst = await alice.seal(carolId, worst, '00'.repeat(16), { at, tag: newTag() });
    assert.ok(sealedWorst.first);
    assert.ok(paperOf([sealedWorst.first!, sealedWorst.packet]).length <= MAX_PAPER);
  }

  // Once they answered, it is one packet, and a smaller code.
  await bob.acceptRequest(message.identity);
  const answer = await bob.seal(message.identity, 'ok', '');
  for (const packet of answer.first ? [answer.first, answer.packet] : [answer.packet]) await alice.receive(packet);
  const next = await alice.seal(bobId, 'second', '', { tag: newTag() });
  assert.equal(next.first, null);
  const small = paperOf([next.packet]);
  assert.ok(qrMatrix(small).size < size);
});

test('with all a message of the chat carries (a spare server and two more, a timer, a long address), what fits goes in one code, and a byte more is refused before it is sealed', { skip: !ready }, async () => {
  const alice = await E2E.open('space', 0, randomBytes(32));
  const bob = await E2E.open('space', 1, randomBytes(32));
  const { identity: bobId } = await alice.addContact({ senderHex: '', key: toBase64Url(bob.bundle) }, '');
  const hex = () => Buffer.from(randomBytes(24)).toString('hex');
  const key = () => toBase64Url(randomBytes(32));
  alice.setSpare({ sender: hex(), relay: 'wss://spare.erevos.lphl.nekten.eu', relayKey: key(), more: [{ sender: hex(), relay: 'wss://second.example.org', relayKey: key() }, { sender: hex(), relay: 'wss://third.example.net', relayKey: key() }] });
  await alice.setTimer(bobId, 3600);
  const at = { relay: `wss://${'a'.repeat(60)}.example.org:443/${'p'.repeat(60)}`, relayKey: key() };
  const from = hex();
  const state = () => JSON.stringify((alice as unknown as { data: unknown }).data);
  // The longest words: refused, with how much would fit.
  const before = state();
  let room = -1;
  try {
    await alice.seal(bobId, 'a'.repeat(MAX_PAPER_TEXT), from, { at, tag: newTag(), small: true });
  } catch (error) {
    assert.ok(error instanceof SealTooLargeError);
    room = error.room;
  }
  assert.ok(room > 0 && room < MAX_PAPER_TEXT, `room ${room}`);
  // Nothing of the chat moved.
  assert.equal(state(), before);
  // One byte more than the room: refused, and still nothing moved.
  await assert.rejects(alice.seal(bobId, 'a'.repeat(room + 1), from, { at, tag: newTag(), small: true }), SealTooLargeError);
  assert.equal(state(), before);
  // Exactly the room: sealed, in the smallest size but one, in one code with the first packet, and it opens.
  const words = 'a'.repeat(room);
  const sealed = await alice.seal(bobId, words, from, { at, tag: newTag(), small: true });
  assert.ok(sealed.first);
  assert.ok(sealed.packet.length < SMALL_PLAINTEXT + 100 && sealed.packet.length <= SMALL_PACKET_MOST, `packet ${sealed.packet.length}`);
  assert.ok(sealed.first!.length <= PAPER_FIRST_MOST);
  const code = paperOf([sealed.first!, sealed.packet]);
  assert.ok(code.length <= MAX_PAPER);
  const opened: Received[] = [];
  for (const packet of packetsOfPaper(code)!) opened.push(await bob.receive(packet));
  const message = opened.findLast((r) => r.kind === 'message');
  assert.ok(message?.kind === 'message' && message.text === words);
});

test('a chat started again, whose first packet says more, is refused before it is sealed, as one that cannot go on paper until they answer', { skip: !ready }, async () => {
  const alice = await E2E.open('space', 0, randomBytes(32));
  const bob = await E2E.open('space', 1, randomBytes(32));
  const { identity: bobId } = await alice.addContact({ senderHex: '', key: toBase64Url(bob.bundle) }, '');
  const hello = await alice.seal(bobId, 'hello', '');
  const opened: Received[] = [];
  for (const packet of [hello.first!, hello.packet]) opened.push(await bob.receive(packet));
  const came = opened.findLast((r) => r.kind === 'message');
  assert.ok(came?.kind === 'message');
  await bob.acceptRequest(came.identity);
  const answer = await bob.seal(came.identity, 'ok', '');
  for (const packet of answer.first ? [answer.first, answer.packet] : [answer.packet]) await alice.receive(packet);
  // Alice gives her keys, then removes Bob and adds him again: the chat's new first packet says more.
  await alice.seal(bobId, '', '', { keys: true });
  await alice.keysGiven(bobId);
  await alice.deleteContact(bobId);
  const { identity: again } = await alice.addContact({ senderHex: '', key: toBase64Url(bob.bundle) }, '');
  const state = () => JSON.stringify((alice as unknown as { data: unknown }).data);
  const before = state();
  let refused: unknown = null;
  try {
    await alice.seal(again, 'hello again', '', { tag: newTag(), small: true, firstMost: PAPER_FIRST_MOST });
  } catch (error) {
    refused = error;
  }
  assert.ok(refused instanceof SealTooLargeError && refused.first);
  assert.equal(state(), before);
  // Without the limit it would have been sealed with a first packet too large for one code.
  const sealed = await alice.seal(again, 'hello again', '', { tag: newTag() });
  assert.ok(sealed.first && sealed.first.length > PAPER_FIRST_MOST);
  assert.throws(() => paperOf([sealed.first!, sealed.packet]));
});

test('on a linked device, whose words go sealed for the phone, it is refused before anything moves', { skip: !ready }, async () => {
  const alice = await E2E.open('space', 0, randomBytes(32));
  const bob = await E2E.open('space', 1, randomBytes(32));
  const { identity: bobId } = await alice.addContact({ senderHex: '', key: toBase64Url(bob.bundle) }, '');
  // As a linked device: what it writes goes through the phone (Link.through), wrapped for it.
  alice.useLink({ through: true } as unknown as Parameters<E2E['useLink']>[0]);
  assert.equal(alice.throughPhone(), true);
  const state = () => JSON.stringify((alice as unknown as { data: unknown }).data);
  const before = state();
  await assert.rejects(alice.seal(bobId, 'hello', '', { tag: newTag(), small: true, firstMost: PAPER_FIRST_MOST }), SealThroughPhoneError);
  assert.equal(state(), before);
  alice.useLink(null);
  assert.equal(alice.throughPhone(), false);
});

test('from a contact\'s chat, never hidden chats\'; read under Contacts, opened as what comes nearby is', () => {
  const chat = read('app/chat.tsx');
  assert.match(read('app/contacts.tsx'), /\{hidden \? null : <MenuRow title=\{t\('Read a paper message'\)\}/);
  const receiver = read('lib/receiver.ts');
  assert.match(receiver, /export function openPaper\(packets: Uint8Array\[\]\)[\s\S]{0,300}opened\.push\(await openHere\(null, packet\)\)/);
  // Measured before it is sealed, and the code made before the copies for your own devices go.
  assert.match(receiver, /export async function sealPaper[^\n]*\n(\s*\/\/[^\n]*\n)?\s*if \(!fitsPaper\(text\)\) throw new Error\('too long'\);/);
  // The screen says how much fits here, and counts to that.
  const screen = read('app/paper.tsx');
  // Not from a linked device: no tile, the screen says so, and a refusal says so too.
  assert.match(chat, /selectedIdentity && !hiddenKey && !e2e\?\.throughPhone\(\)\) tiles\.push\(\{ key: 'paper'/);
  assert.match(screen, /chats\?\.e2e\.throughPhone\(\) \?/);
  assert.match(screen, /if \(error instanceof SealThroughPhoneError\) \{/);
  assert.match(screen, /if \(error instanceof SealTooLargeError\) \{[\s\S]*?setMost\(Math\.min\(most, error\.room\)\);/);
  assert.match(screen, /hint=\{`\$\{used\} \/ \$\{most\}`\}/);
  assert.match(receiver, /small: true, firstMost: PAPER_FIRST_MOST \}\);/);
  assert.match(screen, /if \(error\.first\) \{/);
  assert.match(screen, /if \(error\.room <= 0\) \{/);
  assert.match(receiver, /const code = paperOf\([^\n]*\n(\s*\/\/[^\n]*\n)?\s*await e2e\.copiesAfter\(sealed\.copies/);
  assert.match(receiver, /const sealed = await e2e\.seal[^\n]*\n\s*\/\/[^\n]*\n\s*const code = paperOf/);
  // Kept as sent, never as waiting: the server does not carry it too.
  assert.match(read('app/paper.tsx'), /mine: true, at: Date\.now\(\), tag, mark: 0/);
});
