// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How the Collection's cards look in the list (lib/card-face.ts, lib/card-faces.ts): a kind and a
// colour kept in the card's own file, which an older Erevos opens without them and a damaged or later
// one never stops from opening; white or dark ink that reads on every colour and every issuer's; no
// more of a number than its end, none of an identity card's barcode; the faces read one at a time,
// past a file that is damaged, missing or silent, and nothing kept once the space locks meanwhile.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { CARD_PAINT, cardFace, cardIcon, cardShades, colorOf, engraving, inkOn, kindOf, numberEnd, passFace, plainFace } from '../lib/card-face';
import { dropFaces, faceOf, readFaces } from '../lib/card-faces';
import { CARD_COLORS, CARD_KINDS, CARD_MIME, cardBytes, readCard, type Card } from '../lib/collection-card';
import { keepCard, keepCardChange } from '../lib/collection-cards';
import { randomBytes, utf8Decode, utf8Encode } from '../lib/crypto';
import type { Pass } from '../lib/pkpass';
import { addToCollection, loadCollection, setCollectionOption, type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { bytesSource } from '../lib/attachments';
import { setCurrentSpace } from '../lock/keys';
import { contrast } from '../theme/colors';
import { blobs, files } from './files-memory';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const place = (): CollectionPlace => {
  files.clear();
  blobs.clear();
  setCurrentSpace(null);
  dropFaces();
  return { holder: 'space', space: 0, key: randomBytes(32) };
};
const photo = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const card = (more: Partial<Card> = {}): Card => ({ name: 'Σούπερ μάρκετ', number: '5201234567894', format: 'ean13', note: '', front: null, back: null, ...more });
const pass = (more: Partial<Pass> = {}): Pass => ({
  style: 'boardingPass', transit: '', typeId: 't', serial: 's', organization: 'Air', description: 'Flight', logoText: '',
  colors: { background: '#1E3A7B', foreground: '#FFFFFF', label: null },
  header: [], primary: [{ key: 'a', label: 'From', value: 'ATH' }, { key: 'b', label: 'To', value: 'SKG' }], secondary: [{ key: 'c', label: 'Seat', value: '42' }], auxiliary: [], back: [],
  barcode: { format: 'qr', message: 'x', encoding: 'latin1', alt: '' }, relevant: 5, expires: null, voided: false, pictures: {}, update: null, ...more,
});
// Lets the faces being read come in.
const until = async (ok: () => boolean) => {
  for (let i = 0; i < 400 && !ok(); i++) await new Promise((r) => setTimeout(r, 5));
  assert.ok(ok());
};

test('a card keeps its kind and its colour, and is the same card to an Erevos that does not know them', () => {
  for (const kind of CARD_KINDS) for (const color of CARD_COLORS) assert.deepEqual(readCard(cardBytes(card({ kind, color }))), card({ kind, color }));
  const json = JSON.parse(utf8Decode(cardBytes(card({ kind: 'id', color: 'wine' }))));
  assert.equal(json.v, 1);
  // Made before them: none is made up in the file.
  assert.deepEqual(readCard(cardBytes(card())), card());
  assert.ok(!('kind' in JSON.parse(utf8Decode(cardBytes(card())))));
});

test('a kind or colour that is damaged, or of a later Erevos, is left out and the card opens', () => {
  const json = JSON.parse(utf8Decode(cardBytes(card({ kind: 'ticket', color: 'pink' }))));
  for (const bad of ['gold', 7, null, {}, ['wine'], '__proto__', 'constructor']) assert.deepEqual(readCard(utf8Encode(JSON.stringify({ ...json, kind: bad, color: bad }))), card());
});

test('a card from before kinds: photos and no barcode an identity card, else a membership card; its colour the same each time', () => {
  assert.equal(kindOf(card()), 'member');
  assert.equal(kindOf(card({ number: '', format: null, front: photo })), 'id');
  assert.equal(kindOf(card({ number: '12', format: null })), 'member');
  assert.equal(colorOf(card(), 'member'), colorOf(card({ number: '1' }), 'member'));
  assert.equal(colorOf(card({ color: 'cream' }), 'id'), 'cream');
  assert.ok(CARD_COLORS.includes(colorOf(card({ name: '' }), 'member')));
});

test('the ink reads on every colour at 4.5:1 or more, from the top of the card to its bottom', () => {
  for (const { ground, ink } of Object.values(CARD_PAINT)) for (const shade of cardShades(ground)) assert.ok(contrast(shade, ink) >= 4.5, `${ground} ${shade} ${contrast(shade, ink)}`);
});

test('an issuer whose own ink does not read gets black or white', () => {
  assert.equal(inkOn('#1E3A7B', '#FFFFFF'), '#FFFFFF');
  assert.equal(inkOn('#1E3A7B', '#203C7D'), '#FFFFFF');
  assert.equal(inkOn('#FFFFFF', '#FFFF00'), '#000000');
  assert.equal(inkOn('#FFDD00', null), '#000000');
});

test('the list shows only the end of a number, never more than half of it, and nothing of a link', () => {
  assert.equal(numberEnd('2 990000 174826', 'member'), '4826');
  assert.equal(numberEnd('ΑΚ 123512', 'id'), '512');
  assert.equal(numberEnd('1234', 'id'), '34');
  assert.equal(numberEnd('7', 'id'), '');
  assert.equal(numberEnd('Row-12-4471', 'ticket'), '');
  assert.equal(numberEnd('https://example.org/t/secret', 'member'), '');
  assert.equal(numberEnd('a'.repeat(900), 'member'), '');
});

test('an identity card’s face holds neither its barcode nor its number', () => {
  const face = cardFace(card({ kind: 'id' }));
  assert.equal(face.barcode, null);
  assert.equal(face.scans, false);
  assert.ok(!JSON.stringify(face).includes('5201234567894'));
  assert.equal(cardFace(card()).barcode?.message, '5201234567894');
});

test('the lines engraved come from the name alone', () => {
  assert.equal(engraving('a'), engraving('a'));
  assert.notEqual(engraving('a'), engraving('b'));
  assert.doesNotMatch(engraving(''), /NaN/);
  assert.match(read('components/card-look.tsx'), /engraving\(name\)/);
});

test('an icon from the name, accents ignored, else the kind’s', () => {
  assert.equal(cardIcon('member', 'Δημοτική Βιβλιοθήκη'), 'book');
  assert.equal(cardIcon('member', 'ΦΑΡΜΑΚΕΊΟ'), 'health');
  assert.equal(cardIcon('id', 'Δίπλωμα οδήγησης'), 'car');
  assert.equal(cardIcon('id', 'Ταυτότητα'), 'id');
  assert.equal(cardIcon('ticket', 'Βιβλιοθήκη'), 'ticket');
  assert.equal(cardIcon('member', ''), 'bag');
});

test('a pass: a boarding pass a ticket from and to, a store’s card a membership card', () => {
  const face = passFace(pass());
  assert.deepEqual([face.kind, face.name, face.when, face.end, face.lines], ['ticket', 'ATH – SKG', 5, '', [{ label: 'Seat', value: '42' }]]);
  assert.equal(passFace(pass({ style: 'storeCard', logoText: 'Shop' })).kind, 'member');
  assert.equal(passFace(pass({ colors: { background: null, foreground: null, label: null }, barcode: null })).scans, false);
});

test('a card changed keeps its new colour in the place of the old one, in the same folder', async () => {
  const p = place();
  const old = await keepCard(p, card({ color: 'wine', kind: 'member' }));
  const made = await keepCardChange(p, old, card({ color: 'green', kind: 'ticket' }));
  const items = (await loadCollection(p)).items;
  assert.deepEqual(items.map((i) => i.id), [made.id]);
  // The catalogue, which an older Erevos reads and rewrites, says nothing of it.
  assert.ok(!('color' in items[0]) && !('kind' in items[0]));
  readFaces(items, () => undefined);
  await until(() => faceOf(items[0]) !== null);
  assert.equal(faceOf(items[0])?.ground, CARD_PAINT.green.ground);
});

test('one damaged, missing or too large does not stop the other faces, and none is read twice', async () => {
  const p = place();
  const add = (name: string, bytes: Uint8Array) => addToCollection(p, bytesSource(bytes), { name, mime: CARD_MIME, kind: 'file' });
  const bad = await add('bad.erevoscard', utf8Encode('{"erevos":"card"'));
  const gone = await keepCard(p, card({ name: 'gone' }));
  const good = await keepCard(p, card({ name: 'good' }));
  const huge: CollectionItem = { ...good, id: 'huge', file: { ...good.file, id: 'f'.repeat(32), size: 1e9 } };
  let opened = 0;
  const { openItem, itemThere } = await import('../lock/collection-data');
  const open: typeof openItem = (item) => (opened++, openItem(item));
  const there: typeof itemThere = (item) => (item.id === gone.id ? Promise.resolve(false) : itemThere(item));
  readFaces([bad, gone, huge, good], () => undefined, open, there);
  await until(() => faceOf(good) !== null);
  assert.deepEqual([faceOf(bad), faceOf(gone), faceOf(huge)], [null, null, null]);
  assert.equal(opened, 2);
  // Back on the device: read the next time the list is; the others are not read again.
  readFaces([bad, gone, good], () => undefined, open, itemThere);
  await until(() => faceOf(gone) !== null);
  assert.equal(opened, 3);
});

test('the space locks while a face is read, or the file never answers: nothing is kept, nothing waits', async () => {
  const p = place();
  const item = await keepCard(p, card());
  let answer: (bytes: Uint8Array) => void = () => undefined;
  let told = 0;
  readFaces([item], () => told++, () => new Promise<Uint8Array>((done) => (answer = done)), async () => true);
  await new Promise((r) => setTimeout(r, 10));
  dropFaces();
  answer(cardBytes(card()));
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(faceOf(item), null);
  assert.equal(told, 0);
  // Opened again, it is read anew.
  readFaces([item], () => told++);
  await until(() => faceOf(item) !== null);
  // A face read already goes too, and not only the one being read.
  dropFaces();
  assert.equal(faceOf(item), null);
  assert.equal(told, 1);
});

test('a file not read shows by its name, without its ending', () => {
  assert.equal(plainFace('Γυμναστήριο.erevoscard', false).name, 'Γυμναστήριο');
  assert.equal(plainFace('x.pkpasses', true).kind, 'ticket');
});

test('the stack unless the owner turns the large cards on, kept with the Collection', async () => {
  const p = place();
  assert.notEqual((await loadCollection(p)).cardsLarge, true);
  await setCollectionOption(p, 'cardsLarge', true);
  await setCollectionOption(p, 'cardsLarge', true);
  assert.equal((await loadCollection(p)).cardsLarge, true);
  await setCollectionOption(p, 'cardsLarge', false);
  assert.notEqual((await loadCollection(p)).cardsLarge, true);
});

test('the screens: an identity card hides until tapped, a card made a favourite stays the one open, Save runs once', () => {
  const opened = read('components/collection-card.tsx');
  assert.match(opened, /const hides = id && !bare;/);
  assert.match(opened, /const code = hides \? null : barcode;/);
  assert.match(opened, /useState\(!hidden\)/);
  assert.match(read('components/collection-viewer.tsx'), /held \? items\.find\(\(i\) => i\.id === held\)/);
  assert.match(read('components/card-maker.tsx'), /savingNow\.current\) return;/);
  // A window of its own has no backdrop behind it: its ground is the look's own, never the see-through one.
  for (const path of ['collection-viewer', 'card-maker', 'collection-playlist', 'collection-now-playing', 'collection-pass']) assert.doesNotMatch(read(`components/${path}.tsx`), /colors\.ground\b/, path);
  assert.match(read('components/card-list.tsx'), /onCollectionMemoryDropped\(dropFaces\)/);
});
