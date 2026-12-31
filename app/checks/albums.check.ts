// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Photos sent together (lib/albums.ts): the grid and its words, what of the mark an offer keeps,
// and what an Erevos from before shows. And what is done to a photo before it goes
// (lib/photo-marks.ts): where a cut, a line and a cover land.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ALBUM_MOST, albumTiles, gatherAlbums, markTogether, type AlbumView } from '../lib/albums';
import { fileSaid, offerRef, readFileSaid, readOffer } from '../lib/attachments';
import { boxOf, changed, coverOfFace, gripAt, LEAST_CUT, linePoint, MOST_POINTS, moveGrip, NO_MARKS, pixelsOf, WHOLE_PHOTO } from '../lib/photo-marks';
import { isFileMeta } from '../lock/attachment-files';

const AL = '0123456789abcdef';
const OFFER = { name: 'photo.jpg', mime: 'image/jpeg', kind: 'photo' as const, size: 300_000, w: 4000, h: 3000, relay: 'wss://relay.example', ids: 'ab'.repeat(24), key: 'cd'.repeat(32), chunk: 1024 * 1024 };

type Row = { key: string; v: AlbumView | null };
const row = (tag: string, more: Partial<AlbumView> = {}): Row => ({ key: tag, v: { tag, writer: 'a', at: 0, words: false, ...more } });
const gather = (rows: Row[]) => gatherAlbums(rows, (r) => (r.v ? { message: r.v.tag, view: r.v } : null));

test('photos of one mark gather at the first, with the words that answer it', () => {
  const { rows, home } = gather([row('x', { words: true }), row('1', { al: AL }), row('2', { al: AL }), row('3', { al: AL }), row('w', { words: true, re: '1', at: 1000 }), row('y', { words: true })]);
  assert.deepEqual(rows.map((r) => r.key), ['x', '1', 'y']);
  assert.deepEqual(rows[1].album, ['1', '2', '3']);
  assert.equal(rows[1].said, 'w');
  assert.equal(home.get('3'), '1');
  assert.equal(home.get('w'), '1');
});

test('a photo alone takes its words, and without them stays as it was', () => {
  const { rows } = gather([row('1', { al: AL }), row('w', { words: true, re: '1' })]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].album, undefined);
  assert.equal(rows[0].said, 'w');
  assert.deepEqual(gather([row('1')]).rows, [row('1')]);
});

test('an answer to a photo is not taken for its words', () => {
  const photo = row('1', { al: AL });
  // Someone else's, a later one, one after another message, and one to another photo.
  assert.equal(gather([photo, row('w', { words: true, re: '1', writer: 'b' })]).rows.length, 2);
  assert.equal(gather([photo, row('w', { words: true, re: '1', at: 11 * 60_000 })]).rows.length, 2);
  assert.equal(gather([photo, row('m', { words: true }), row('w', { words: true, re: '1' })]).rows.length, 3);
  assert.equal(gather([photo, row('w', { words: true, re: '9' })]).rows.length, 2);
  // Only the first words: the next answer is a message.
  assert.equal(gather([photo, row('w', { words: true, re: '1' }), row('v', { words: true, re: '1' })]).rows.length, 2);
});

test('the same mark from another writer makes another grid, and one grid holds the most at most', () => {
  assert.equal(gather([row('1', { al: AL }), row('2', { al: AL, writer: 'b' })]).rows.length, 2);
  const many = Array.from({ length: ALBUM_MOST + 5 }, (_, i) => row(String(i), { al: AL }));
  const { rows } = gather(many);
  assert.equal(rows[0].album?.length, ALBUM_MOST);
  // None is lost.
  assert.equal(rows.reduce((n, r) => n + (r.album?.length ?? 1), 0), many.length);
});

test('nothing given in is changed', () => {
  const rows = [row('1', { al: AL }), row('2', { al: AL })];
  const before = JSON.stringify(rows);
  gather(rows);
  assert.equal(JSON.stringify(rows), before);
});

test('tiles stay in their width and never over one another', () => {
  for (let n = 1; n <= ALBUM_MOST; n++) {
    const { tiles, height } = albumTiles(Array.from({ length: n }, (_, i) => (i % 2 ? { w: 900, h: 1200 } : { w: 1200, h: 900 })), 260);
    assert.equal(tiles.length, n);
    for (const [i, a] of tiles.entries()) {
      assert.ok(a.left >= 0 && a.left + a.width <= 261 && a.top + a.height <= height + 1 && a.width > 0 && a.height > 0, `${n}/${i}`);
      for (const b of tiles.slice(i + 1)) assert.ok(a.left + a.width <= b.left || b.left + b.width <= a.left || a.top + a.height <= b.top || b.top + b.height <= a.top, `${n}/${i}`);
    }
  }
  // A photo whose size is not known.
  assert.equal(albumTiles([{}, {}], 260).tiles.length, 2);
});

test('the mark goes with a plain photo and with nothing else', () => {
  const came = readFileSaid(JSON.parse(JSON.stringify(fileSaid({ ...OFFER, al: AL }))));
  assert.equal(came?.al, AL);
  assert.equal(offerRef({ ...OFFER, al: AL }).al, AL);
  for (const bad of ['', 'zz', AL.toUpperCase(), AL + '0', 5, null, {}]) assert.equal(readOffer({ ...OFFER, al: bad })?.al, undefined, String(bad));
  // A wrong mark takes nothing else away.
  assert.equal(readOffer({ ...OFFER, al: 'zz' })?.name, 'photo.jpg');
  for (const other of [{ hidden: true }, { hidden: true, once: true }, { kind: 'file', mime: 'application/pdf', name: 'a.pdf' }]) {
    assert.equal(readOffer({ ...OFFER, ...other, al: AL })?.al, undefined);
    assert.ok(!isFileMeta({ ...OFFER, ...other, al: AL }));
  }
});

test('photos shared at once get one mark, and files none', () => {
  const list = [{ p: true }, { p: false }, { p: true }] as { p: boolean; al?: string }[];
  const marked = markTogether(list, (one) => one.p);
  assert.match(marked[0].al ?? '', /^[0-9a-f]{16}$/);
  assert.equal(marked[2].al, marked[0].al);
  assert.equal(marked[1].al, undefined);
  assert.equal(markTogether([{ p: true } as { p: boolean; al?: string }, { p: false }], (one) => one.p)[0].al, undefined);
});

test('a cut stays inside the photo, whatever the finger does', () => {
  let cut = WHOLE_PHOTO;
  for (const [grip, dx, dy] of [['tl', 0.3, 0.2], ['br', -5, -5], ['move', 3, -3], ['tr', 9, -9], ['bl', -9, 9], ['tl', NaN, 0.1]] as const) {
    cut = moveGrip(cut, grip, dx, dy);
    assert.ok(cut.x >= 0 && cut.y >= 0 && cut.x + cut.w <= 1.000001 && cut.y + cut.h <= 1.000001 && cut.w >= LEAST_CUT - 1e-9 && cut.h >= LEAST_CUT - 1e-9, `${grip} ${JSON.stringify(cut)}`);
  }
  assert.equal(gripAt({ x: 0.2, y: 0.2, w: 0.5, h: 0.5 }, 0.21, 0.19, { x: 0.05, y: 0.05 }), 'tl');
  assert.equal(gripAt({ x: 0.2, y: 0.2, w: 0.5, h: 0.5 }, 0.4, 0.4, { x: 0.05, y: 0.05 }), 'move');
  assert.equal(gripAt({ x: 0.2, y: 0.2, w: 0.5, h: 0.5 }, 0.9, 0.9, { x: 0.05, y: 0.05 }), null);
});

test('a cover reaches the pixels at its edge, and never short of them', () => {
  const box = boxOf(0.101, 0.101, 0.199, 0.199, 0.02);
  const p = pixelsOf(box, 1000, 1000);
  assert.ok(p.x <= box.x * 1000 && p.y <= box.y * 1000 && p.x + p.w >= (box.x + box.w) * 1000 && p.y + p.h >= (box.y + box.h) * 1000);
  const edge = pixelsOf(boxOf(0.95, 0.95, 2, 2, 0.02), 333, 777);
  assert.ok(edge.x + edge.w <= 333 && edge.y + edge.h <= 777);
  // A face at the very edge: its cover stays inside, and over the eyes.
  const face = coverOfFace({ x: 5, y: 5, eyes: 60 }, 1000, 800);
  assert.ok(face.x >= 0 && face.y >= 0 && face.x * 1000 <= 5 && (face.x + face.w) * 1000 >= 5);
});

test('a line stops growing at the most points, and a photo untouched is said so', () => {
  let line = { ink: '#fff', width: 0.01, points: [] as number[] };
  line = linePoint(line, 0.5, 0.5);
  assert.equal(linePoint(line, 0.5001, 0.5), line);
  assert.equal(linePoint(line, 0.9, 0.9, MOST_POINTS), line);
  assert.equal(changed(NO_MARKS), false);
  assert.equal(changed({ ...NO_MARKS, covers: [WHOLE_PHOTO] }), true);
});
