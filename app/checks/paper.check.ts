// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A message on paper (lib/paper.ts): the same end-to-end encrypted packets in one QR code, read back
// from its picture and opened by the contact's Erevos alone.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { randomBytes } from '../lib/crypto';
import { E2E, toBase64Url, type Received } from '../lib/e2e';
import { fitsPaper, MAX_PAPER, MAX_PAPER_TEXT, packetsOfPaper, paperIsNewer, paperOf } from '../lib/paper';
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

  // Once they answered, it is one packet, and a smaller code.
  await bob.acceptRequest(message.identity);
  const answer = await bob.seal(message.identity, 'ok', '');
  for (const packet of answer.first ? [answer.first, answer.packet] : [answer.packet]) await alice.receive(packet);
  const next = await alice.seal(bobId, 'second', '', { tag: newTag() });
  assert.equal(next.first, null);
  const small = paperOf([next.packet]);
  assert.ok(qrMatrix(small).size < size);
});

test('from a contact\'s chat, never hidden chats\'; read under Contacts, opened as what comes nearby is', () => {
  const chat = read('app/chat.tsx');
  assert.match(chat, /if \(selectedIdentity && !hiddenKey\) tiles\.push\(\{ key: 'paper'/);
  assert.match(read('app/contacts.tsx'), /\{hidden \? null : <MenuRow title=\{t\('Read a paper message'\)\}/);
  const receiver = read('lib/receiver.ts');
  assert.match(receiver, /export function openPaper\(packets: Uint8Array\[\]\)[\s\S]{0,300}opened\.push\(await openHere\(null, packet\)\)/);
  assert.match(receiver, /export async function sealPaper[\s\S]{0,700}e2e\.copiesAfter\(sealed\.copies/);
  // Kept as sent, never as waiting: the server does not carry it too.
  assert.match(read('app/paper.tsx'), /mine: true, at: Date\.now\(\), tag, mark: 0/);
});
