// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Cards the owner makes in the Collection (lib/collection-card.ts, lib/collection-cards.ts): a
// store's loyalty card from the barcode in a photo or a number typed, an identity card from photos
// of its front and back. One file each, read back as it was written, each size held small; the
// number checked against its barcode's kind (an EAN's check digit), the kind guessed for a number
// typed; shown under Cards with the passes, the favourites first, then the most opened here; a
// changed card in the place of the one it was, a favourite as it was.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bytesSource } from '../lib/attachments';
import {
  CARD_MIME,
  cardBarcode,
  cardBytes,
  CardError,
  cardFileName,
  cardNumberFits,
  guessFormat,
  isCardFile,
  MOST_CARD,
  MOST_CARD_PHOTO,
  numberFor,
  readCard,
  type Card,
} from '../lib/collection-card';
import { keepCard, keepCardChange } from '../lib/collection-cards';
import { barcodePicture, keepPassUpdate } from '../lib/collection-pass';
import { cardOrder, fileLook, tabOf } from '../lib/collection-view';
import { randomBytes, utf8Encode } from '../lib/crypto';
import { PASS_MIME } from '../lib/pkpass';
import { addToCollection, carryMarks, deleteItems, loadCollection, noteUse, openItem, setStar, type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { setCurrentSpace } from '../lock/keys';
import { blobs, files } from './files-memory';

const t = (name: string, fn: () => Promise<void>) =>
  test(name, async () => {
    files.clear();
    blobs.clear();
    setCurrentSpace(null);
    await fn();
  });

const place = (): CollectionPlace => ({ holder: 'space', space: 0, key: randomBytes(32) });
// The start of a JPEG and of a PNG: enough for a card, which only keeps them.
const jpeg = (n = 64) => Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, ...randomBytes(n)]);
const png = () => Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...randomBytes(32)]);
const card = (more: Partial<Card> = {}): Card => ({ name: 'Σούπερ Μάρκετ', number: '5201234567894', format: 'ean13', note: '', front: null, back: null, ...more });
const item = (id: string, name: string, mime: string, added: number): CollectionItem => ({
  id,
  file: { name, mime, kind: 'file', size: 10, id: id.padEnd(32, '0'), key: '', chunk: 1, count: 1 },
  folder: '',
  added,
  at: added,
});

test('a card goes into its file and comes back as it was: its name, number, kind, note and both sides', () => {
  const front = jpeg();
  const back = png();
  const made = card({ note: 'Πόντοι κάθε Τρίτη', front, back });
  const read = readCard(cardBytes(made));
  assert.deepEqual(read, made);
  // A number only, an identity card with photos only.
  assert.deepEqual(readCard(cardBytes(card({ format: null, number: 'AB 123456' }))).format, null);
  const id = readCard(cardBytes(card({ name: 'Ταυτότητα', number: '', format: 'ean13', front, back })));
  assert.deepEqual([id.number, id.format, id.front, id.back], ['', null, front, back]);
});

test('a card that holds nothing, a number its barcode cannot carry, or a photo of no kind, is not kept', () => {
  assert.throws(() => cardBytes(card({ number: '', front: null, back: null })), CardError);
  assert.throws(() => cardBytes(card({ number: '5201234567890' })), CardError);
  assert.throws(() => cardBytes(card({ front: Uint8Array.from([1, 2, 3]) })), CardError);
  assert.throws(() => cardBytes(card({ front: Uint8Array.from([0xff, 0xd8, 0xff, ...new Uint8Array(MOST_CARD_PHOTO)]) })), CardError);
});

test('a file that is not a card, a damaged one, a newer one or too large a one is refused', () => {
  const good = JSON.parse(new TextDecoder().decode(cardBytes(card({ front: jpeg() })))) as Record<string, unknown>;
  const bytes = (v: unknown) => utf8Encode(JSON.stringify(v));
  assert.throws(() => readCard(utf8Encode('not json')), CardError);
  assert.throws(() => readCard(bytes({ ...good, erevos: 'pass' })), CardError);
  assert.throws(() => readCard(bytes({ ...good, v: 2 })), /newer Erevos/);
  assert.throws(() => readCard(bytes({ ...good, format: 'nope' })), CardError);
  assert.throws(() => readCard(bytes({ ...good, number: 7 })), CardError);
  assert.throws(() => readCard(bytes({ ...good, front: 'not base64 at all!' })), CardError);
  assert.throws(() => readCard(bytes({ ...good, front: Buffer.from('GIF89a').toString('base64') })), CardError);
  assert.throws(() => readCard(new Uint8Array(MOST_CARD + 1)), CardError);
  // What it says besides is not heeded; a name of many lines is one.
  assert.equal(readCard(bytes({ ...good, name: 'Σούπερ\nΜάρκετ', extra: 1 })).name, 'Σούπερ Μάρκετ');
});

test('a number fits its kind of barcode: an EAN or a UPC with its check digit right, or without it, digits only where the kind takes digits only', () => {
  for (const [format, number, fits] of [
    ['ean13', '5201234567894', true],
    ['ean13', '520123456789', true],
    ['ean13', '5201234567890', false],
    ['ean13', '52012345678', false],
    ['ean8', '96385074', true],
    ['ean8', '96385070', false],
    ['upca', '036000291452', true],
    ['upca', '036000291453', false],
    ['upce', '01234565', true],
    ['upce', '01234567', false],
    ['upce', '91234565', false],
    ['itf', '12345678901231', true],
    ['itf', '123', false],
    ['codabar', 'A40156B', true],
    ['codabar', 'A40X56B', false],
    ['code128', 'LOYALTY-0012345', true],
    ['code128', 'Πόντοι', false],
    ['code39', 'AB12345', true],
    ['qr', 'Πόντοι 12', true],
    ['datamatrix', 'Κάρτα 4012', true],
  ] as const)
    assert.equal(cardNumberFits(format, number), fits, `${format} ${number}`);
  // A card prints spaces and dashes among the digits: they are not part of the number.
  assert.equal(numberFor('ean13', ' 5 201234-567894 '), '5201234567894');
  assert.equal(numberFor('code128', ' AB 12 '), 'AB 12');
});

test('the kind of a number typed is guessed as stores print theirs: an EAN or a UPC when its check digit is right, else Code 128, else QR', () => {
  assert.equal(guessFormat('5201234567894'), 'ean13');
  assert.equal(guessFormat('5 201234 567894'), 'ean13');
  assert.equal(guessFormat('96385074'), 'ean8');
  assert.equal(guessFormat('036000291452'), 'upca');
  assert.equal(guessFormat('5201234567890'), 'code128');
  assert.equal(guessFormat('LIB-00412'), 'code128');
  assert.equal(guessFormat('Κάρτα 12'), 'qr');
});

test('a card shows its barcode with its number under it; none when it has none; a QR code is drawn here everywhere', async () => {
  assert.deepEqual(cardBarcode(card()), { format: 'ean13', message: '5201234567894', encoding: 'latin1', alt: '5201234567894' });
  assert.equal(cardBarcode(card({ format: null })), null);
  assert.equal(cardBarcode(card({ number: '5201234567890' })), null);
  assert.equal(cardBarcode(card({ format: 'qr', number: 'Κάρτα 12' }))?.encoding, 'utf8');
  const qr = await barcodePicture(cardBarcode(card({ format: 'qr', number: 'Κάρτα 12' }))!, 300);
  assert.ok(qr && qr.width === qr.height);
  // Under Node, as on a computer or in a browser, no other kind is drawn: the screen shows the number.
  assert.equal(await barcodePicture(cardBarcode(card())!, 300), null);
});

test('a card is a file of its own kind, named for its name, and shows under Cards with the passes', () => {
  assert.equal(cardFileName(' Σούπερ / Μάρκετ '), 'Σούπερ Μάρκετ.erevoscard');
  assert.equal(cardFileName('  '), 'Card.erevoscard');
  assert.ok(isCardFile('x.erevoscard', 'application/octet-stream') && isCardFile('x', CARD_MIME) && !isCardFile('x.json', 'application/json'));
  const own = item('c1', 'Σούπερ Μάρκετ.erevoscard', CARD_MIME, 1);
  const pass = item('p1', 'Flight.pkpass', PASS_MIME, 2);
  const notes = item('n1', 'notes.json', 'application/json', 3);
  assert.deepEqual([own, pass, notes].map(fileLook), ['card', 'pass', 'text']);
  assert.deepEqual([own, pass, notes].map(tabOf), ['cards', 'cards', 'files']);
});

test('Cards shows the favourites first, the latest made one first, then the most opened here, then the newest', () => {
  const [a, b, c, d, e] = ['a', 'b', 'c', 'd', 'e'].map((id, i) => item(id, `${id}.erevoscard`, CARD_MIME, i + 1));
  const order = cardOrder([a, b, c, d, e], {
    stars: ['d', 'b'],
    uses: [
      { id: 'a', n: 3, at: 10 },
      { id: 'c', n: 5, at: 5 },
      { id: 'e', n: 3, at: 20 },
    ],
  });
  assert.deepEqual(order.map((i) => i.id), ['d', 'b', 'c', 'e', 'a']);
  assert.deepEqual(cardOrder([a, b, c], {}).map((i) => i.id), ['c', 'b', 'a']);
});

t('a favourite and how often a card was opened are kept with the Collection, follow a changed card, and go with a card deleted', async () => {
  const p = place();
  const supermarket = await keepCard(p, card({ front: jpeg() }), { thumb: jpeg(8) });
  const library = await keepCard(p, card({ name: 'Βιβλιοθήκη', number: 'LIB-00412', format: 'code128' }));
  assert.ok(supermarket.thumb && !library.thumb);
  assert.equal(readCard((await openItem(supermarket))!).name, 'Σούπερ Μάρκετ');
  await setStar(p, library.id, true);
  await setStar(p, supermarket.id, true);
  await noteUse(p, library.id, 100);
  await noteUse(p, library.id, 200);
  let c = await loadCollection(p);
  assert.deepEqual(c.stars, [supermarket.id, library.id]);
  assert.deepEqual(c.uses, [{ id: library.id, n: 2, at: 200 }]);
  await setStar(p, supermarket.id, false);
  // One that is not there is not made a favourite, nor counted.
  await setStar(p, 'x'.repeat(32), true);
  await noteUse(p, 'x'.repeat(32));
  c = await loadCollection(p);
  assert.deepEqual(c.stars, [library.id]);
  assert.equal(c.uses?.length, 1);

  // Changed, it takes the old one's place, named for its new name, a favourite and used as it was.
  const changed = await keepCardChange(p, library, card({ name: 'Δημοτική Βιβλιοθήκη', number: 'LIB-00413', format: 'code128' }));
  c = await loadCollection(p);
  assert.deepEqual(c.items.map((i) => i.id).sort(), [supermarket.id, changed.id].sort());
  assert.equal(changed.file.name, 'Δημοτική Βιβλιοθήκη.erevoscard');
  assert.equal(c.items.find((i) => i.id === changed.id)?.file.name, 'Δημοτική Βιβλιοθήκη.erevoscard');
  assert.deepEqual(c.stars, [changed.id]);
  assert.deepEqual(c.uses, [{ id: changed.id, n: 2, at: 200 }]);
  assert.equal(readCard((await openItem(changed))!).number, 'LIB-00413');

  // Deleted, it is no favourite any more, nor counted.
  await deleteItems(p, [changed.id]);
  c = await loadCollection(p);
  assert.equal(c.stars, undefined);
  assert.equal(c.uses, undefined);
});

t('a pass updated in its place stays a favourite', async () => {
  const p = place();
  const pass = await addToCollection(p, bytesSource(utf8Encode('pass')), { name: 'Flight.pkpass', mime: PASS_MIME, kind: 'file' });
  await setStar(p, pass.id, true);
  const made = await keepPassUpdate(p, pass, utf8Encode('newer'));
  assert.deepEqual((await loadCollection(p)).stars, [made.id]);
  // Nothing to carry: nothing changes.
  await carryMarks(p, 'y'.repeat(32), made.id);
  assert.deepEqual((await loadCollection(p)).stars, [made.id]);
});
