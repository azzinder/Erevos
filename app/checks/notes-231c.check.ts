// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Notes of Chat with myself (#231, phase C): out to a Joplin export (.jex) or a .zip of Markdown,
// and in from them or one Markdown file (lib/joplin.ts, lib/notes-files.ts): their marks, folders,
// times, reminders, photos and files; notes too long split; and the chat's button for it.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { unzipSync, zipSync } from 'fflate';

import { blobs, files } from './files-memory';
import { randomBytes, utf8Decode, utf8Encode } from '../lib/crypto';
import { bytesSource, readFile } from '../lib/attachments';
import { bringNotesFile } from '../lib/notes-files';
import { fromMarkdown, jexOf, joplinId, LONGEST_READ, markdownZipOf, noteTitle, notesFileKind, readItem, readJex, readMarkdown, readMarkdownZip, readTar, splitWords, toMarkdown, writeTar, type NoteOut } from '../lib/joplin';
import { addNote, addNotes, editNote, loadNotes, MAX_ANCESTRY, MAX_NOTE_TEXT, mergeNotes, newNoteId, stampOf, type NoteCame, type NotesPlace } from '../lock/myself-data';

const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const place = (space = 0): NotesPlace => ({ holder: 'space', space, key: randomBytes(32) });

test("Erevos's marks and Markdown's, both ways", () => {
  assert.equal(toMarkdown('*milk* and _eggs_, ~not~ `x`'), '**milk** and _eggs_, ~~not~~ `x`');
  assert.equal(toMarkdown('# List\n- [ ] *bold* item\n- [x] done'), '# List\n- [ ] **bold** item\n- [x] done');
  assert.equal(toMarkdown('2*3*4 and snake_case'), '2*3*4 and snake_case');
  assert.equal(fromMarkdown('**milk** and *eggs*, __bread__, ~~not~~'), '*milk* and _eggs_, *bread*, ~not~');
  assert.equal(fromMarkdown('* one\n+ two\n#### deep'), '- one\n- two\n### deep');
  assert.equal(fromMarkdown('see [the site](https://example.org) and [a note](:/0123456789abcdef0123456789abcdef)'), 'see the site (https://example.org) and a note');
  // Code keeps its marks.
  assert.equal(fromMarkdown('`**not bold**` **bold**'), '`**not bold**` *bold*');
  // There and back.
  const words = '# Shopping\n- [ ] *milk*\n- [x] _bread_\nplain ~gone~';
  assert.equal(fromMarkdown(toMarkdown(words)), words);
});

test('a tar written is read back, file by file; anything else is refused', () => {
  const tar = writeTar([
    { name: 'a.md', bytes: utf8Encode('one') },
    { name: 'resources/b.png', bytes: new Uint8Array(1000).fill(7) },
  ]);
  assert.equal(tar.length % 512, 0);
  const read = readTar(tar);
  assert.deepEqual(read.map((f) => f.name), ['a.md', 'resources/b.png']);
  assert.equal(utf8Decode(read[0].bytes), 'one');
  assert.equal(read[1].bytes.length, 1000);
  assert.throws(() => readTar(new Uint8Array(1024).fill(1)));
  assert.equal(notesFileKind('x.jex', tar.subarray(0, 512)), 'jex');
  assert.equal(notesFileKind('x.zip', zipSync({ a: new Uint8Array(1) }).subarray(0, 4)), 'zip');
  assert.equal(notesFileKind('n.md', utf8Encode('# hi')), 'md');
  assert.equal(notesFileKind('n.pdf', utf8Encode('%PDF')), null);
});

test("a Joplin item read as Joplin writes it: title, body, properties from the last line up", () => {
  const raw = 'My note\n\nFirst line\n\nsecond: not a property\n\nid: 0123456789abcdef0123456789abcdef\nparent_id: ffffffffffffffffffffffffffffffff\ncreated_time: 2026-01-02T03:04:05.000Z\nis_todo: 0\ntype_: 1';
  const it = readItem(raw)!;
  assert.equal(it.title, 'My note');
  assert.equal(it.body, 'First line\n\nsecond: not a property');
  assert.equal(it.props.get('type_'), '1');
  assert.equal(readItem('just words'), null);
  assert.equal(noteTitle('- [ ] *milk*\nmore'), '*milk*');
  assert.equal(joplinId('x').length, 32);
});

test('a .jex of notes is read back: folders, times, marks, a reminder to come, a photo; a long note split', () => {
  const later = Date.now() + 86_400_000;
  const photo = new Uint8Array(3000).fill(9);
  const notes: NoteOut[] = [
    { id: '0000000000000001', at: 1000, text: '# Shopping\n- [ ] *milk*\n- [x] bread', folder: 'Home' },
    { id: '0000000000000002', at: 2000, text: 'call *Anna*', due: later },
    { id: '0000000000000003', at: 3000, text: 'the view', file: { name: 'view.jpg', mime: 'image/jpeg', bytes: photo }, folder: 'Trips' },
    { id: '0000000000000004', at: 4000, text: '', file: { name: 'plan.pdf', mime: 'application/pdf', bytes: new Uint8Array([1, 2, 3]) } },
  ];
  const jex = jexOf(notes, 'Chat with myself', 5000);
  const names = readTar(jex).map((f) => f.name);
  assert.ok(names.some((n) => n.startsWith('resources/') && n.endsWith('.jpg')));
  // Joplin's own lines: a note's says it is one, and its notebook.
  const note = readTar(jex).map((f) => readItem(utf8Decode(f.bytes))).find((it) => it?.title === 'Shopping')!;
  assert.equal(note.props.get('type_'), '1');
  assert.equal(note.body, '- [ ] **milk**\n- [x] bread');
  assert.equal(note.props.get('created_time'), new Date(1000).toISOString());
  const back = readJex(jex);
  assert.deepEqual(back.map((n) => [n.at, n.text, n.folder]), [
    [1000, '# Shopping\n- [ ] *milk*\n- [x] bread', 'Home'],
    [2000, 'call *Anna*', 'Chat with myself'],
    [3000, 'the view', 'Trips'],
    [4000, '', 'Chat with myself'],
  ]);
  assert.equal(back[1].due, later);
  // Words and a photo went out as one note and come back as one.
  assert.deepEqual(back[2].file?.bytes, photo);
  assert.equal(back[2].file?.mime, 'image/jpeg');
  assert.equal(back[3].file?.name, 'plan.pdf');
  // A to-do whose time is past, or done, is no reminder.
  assert.equal(readJex(jexOf([{ id: '0000000000000005', at: 1, text: 'old', due: 10 }], 'N'))[0].due, undefined);
  // Too long for one note: split at line ends, nothing cut.
  const long = Array.from({ length: 1500 }, (_, i) => `line ${i} of the long note`).join('\n');
  assert.ok(long.length > MAX_NOTE_TEXT);
  const parts = readJex(jexOf([{ id: '0000000000000006', at: 1, text: long }], 'N'));
  assert.ok(parts.length > 1 && parts.every((p) => p.text.length <= MAX_NOTE_TEXT));
  assert.equal(parts.map((p) => p.text).join('\n').replace(/\n+/g, '\n'), long);
  assert.deepEqual(splitWords('short'), ['short']);
});

test('a .zip of Markdown is read back by folders; one Markdown file with its front matter', () => {
  const notes: NoteOut[] = [
    { id: '0000000000000001', at: 1000, text: 'Ideas\n*big* one', folder: 'Work' },
    { id: '0000000000000002', at: 2000, text: '# Trip\nthe view', file: { name: 'view.png', mime: 'image/png', bytes: new Uint8Array([5, 6]) } },
  ];
  const zip = markdownZipOf(notes, 'Chat with myself');
  const inside = Object.keys(unzipSync(zip)).sort();
  assert.deepEqual(inside, ['Chat with myself/Trip.md', 'Work/Ideas.md', '_resources/view.png']);
  const back = readMarkdownZip(zip);
  assert.deepEqual(back.map((n) => [n.at, n.text, n.folder]), [
    [1000, 'Ideas\n*big* one', 'Work'],
    [2000, '# Trip\nthe view', 'Chat with myself'],
  ]);
  assert.deepEqual(back[1].file?.bytes, new Uint8Array([5, 6]));
  // Obsidian's way: a folder of notes, the vault's name above them all, a picture beside.
  const vault = zipSync({ 'Vault/Daily/2026-01-01.md': utf8Encode('**Done**: walk\n![](pic.jpg)'), 'Vault/Daily/pic.jpg': new Uint8Array([1]), 'Vault/Daily/sub/x.md': utf8Encode('x') });
  const read = readMarkdownZip(vault);
  assert.equal(read.find((n) => n.text.includes('walk'))?.folder, 'Daily');
  assert.equal(read.find((n) => n.text.includes('walk'))?.text, '# 2026-01-01\n*Done*: walk');
  assert.ok(read.some((n) => n.file?.name === 'pic.jpg'));
  const one = readMarkdown('Groceries.md', '---\ntitle: "Shopping"\ncreated: 2026-03-04T05:06:07.000Z\n---\n- [ ] milk\n');
  assert.deepEqual(one.map((n) => [n.at, n.text]), [[Date.parse('2026-03-04T05:06:07.000Z'), '# Shopping\n- [ ] milk']]);
  assert.throws(() => readMarkdownZip(zipSync({ 'a.txt': new Uint8Array(1) })));
});

test('notes brought in: each in its place by when it was written, folders made, stamped to go to the other devices', async () => {
  files.clear();
  blobs.clear();
  const mine = place();
  await addNote(mine, { id: newNoteId(), at: 5000, text: 'mine' });
  const kept = await addNotes(mine, [
    { id: newNoteId(), at: 1000, text: 'old', folder: 'Work' },
    { id: newNoteId(), at: 9e12, text: 'new' },
  ]);
  assert.equal(kept, 2);
  const all = await loadNotes(mine);
  assert.deepEqual(all.map((n) => n.text), ['old', 'mine', 'new']);
  assert.equal(all[0].folder, 'Work');
  assert.ok(all.every((n) => n.o));
});

test('many changes at once from a device that changed the note last too: theirs taken, ours kept among the versions', async () => {
  files.clear();
  blobs.clear();
  const mine = place(1);
  const kept = await addNote(mine, { id: newNoteId(), at: 1000, text: 'start' });
  await editNote(mine, kept.id, 'mine');
  const many = Array.from({ length: MAX_ANCESTRY }, (_, i) => i.toString(16).padStart(16, '0'));
  const came: NoteCame = { note: { id: kept.id, at: 1000, text: 'theirs', v: Date.now() + 10_000, a: many }, make: async () => ({}) };
  await mergeNotes(mine, [came], []);
  const note = (await loadNotes(mine))[0];
  assert.equal(note.text, 'theirs');
  assert.equal(note.k, undefined);
  assert.ok(stampOf(note) > 0);
});

test('the chat: Joplin and Markdown in and out, out only from the space, quick ticks of a locked note sealed in turn', () => {
  const chat = src('components/myself-chat.tsx');
  assert.match(chat, /<IconButton label=\{t\('Joplin and Markdown'\)\}/);
  assert.match(chat, /await bringNotesFile\(picked\.name, picked\.source, where\.current, \{/);
  assert.match(chat, /\(where\.current\?\.place\.holder \?\? 'space'\) === 'space' \? \(/);
  assert.match(chat, /sealing\.current = sealing\.current\.then\(/);
  const files = src('lib/notes-files.ts');
  assert.match(files, /if \(note\.pin \|\| note\.voice\) \{/);
});

// A JPEG put together by hand, as checks/attachments.check.ts does: an EXIF saying where it was taken, then the picture.
function jpeg(): Uint8Array {
  const seg = (marker: number, body: number[]) => [0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 0xff, ...body];
  const text = (t: string) => [...t].map((c) => c.charCodeAt(0));
  const tiff = [0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0, 0x12, 0x01, 3, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0];
  const exif = seg(0xe1, [...text('Exif\0\0'), ...tiff, ...text('GPS 37.97N 23.72E')]);
  const picture = [...seg(0xdb, [0, ...Array(64).fill(1)]), ...seg(0xc0, [8, 0, 30, 0, 40, 1, 1, 0x11, 0]), ...seg(0xc4, [0, ...Array(16).fill(0)]), ...seg(0xda, [1, 1, 0, 0, 63, 0]), 0x12, 0x34, 0xff, 0xd9];
  return Uint8Array.from([0xff, 0xd8, ...exif, ...picture]);
}

test('a file made to hurt: an odd link, very long lines, a zip that opens to more than it says; photos brought in cleaned', async () => {
  // A link whose address cannot be read: the rest still comes in.
  const odd = readMarkdownZip(zipSync({ 'a.md': utf8Encode('[p](100%.png) words'), 'b.md': utf8Encode('more') }));
  assert.deepEqual(odd.map((n) => n.text).sort(), ['# a\np words', '# b\nmore']);
  // Lines read in a time of their length: long ones keep their marks as written.
  let started = Date.now();
  const long = fromMarkdown('**a '.repeat(100_000));
  assert.equal(long, '**a '.repeat(100_000));
  assert.ok(Date.now() - started < 1500, `${Date.now() - started} ms`);
  started = Date.now();
  readMarkdown('x.md', '[a'.repeat(100_000), undefined, () => undefined);
  assert.ok(Date.now() - started < 1500, `${Date.now() - started} ms`);
  // A zip whose files say they open to more than can be: refused, nothing opened.
  const big = zipSync({ 'a.md': new Uint8Array(1000) });
  const view = new DataView(big.buffer, big.byteOffset);
  const dir = view.getUint32(big.length - 22 + 16, true);
  view.setUint32(dir + 24, 150_000_000, true);
  assert.throws(() => readMarkdownZip(big), /Too large/);
  // Photos come in as every photo does: what the JPEG said of where it was taken is gone; a HEIC as a file.
  files.clear();
  blobs.clear();
  const mine = place(3);
  const zip = zipSync({ 'Trip/day.md': utf8Encode('the sea\n![](sea.jpg)\n![](odd.heic)'), 'Trip/sea.jpg': jpeg(), 'Trip/odd.heic': new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]) });
  const came = await bringNotesFile('trip.zip', bytesSource(zip), { place: mine, arm: false });
  assert.deepEqual(came, { kept: 2, left: 0, full: 0 });
  const notes = await loadNotes(mine);
  const photo = notes.find((n) => n.file?.kind === 'photo')!;
  assert.equal(photo.text, '# day\nthe sea');
  const bytes = await readFile(photo.file!);
  assert.ok(bytes && !String.fromCharCode(...bytes).includes('GPS'));
  assert.deepEqual([photo.file!.w, photo.file!.h], [40, 30]);
  assert.equal(notes.find((n) => n.file?.name === 'odd.heic')?.file?.kind, 'file');
});

test('read in a time of its length: some MB of lines just under the limit, each way of opening a mark or a link; a stored file listed many times counts each time', () => {
  for (const unit of ['![', '[a', '**a ', '~~a ', '__a ', '*a ', '[a](b']) {
    const line = unit.repeat(Math.floor((LONGEST_READ - 10) / unit.length));
    const text = Array.from({ length: Math.ceil(3_000_000 / line.length) }, () => line).join('\n');
    const started = Date.now();
    fromMarkdown(text);
    readMarkdown('x.md', text, undefined, () => undefined);
    assert.ok(Date.now() - started < 3000, `${unit}: ${Date.now() - started} ms`);
  }
  // One file stored as it is (2 MB), its central directory listing it 120 times, each saying it opens to 10 bytes.
  const zip = zipSync({ 'a.md': new Uint8Array(2_000_000).fill(97) }, { level: 0 });
  const view = new DataView(zip.buffer, zip.byteOffset);
  const end = zip.length - 22;
  const dir = view.getUint32(end + 16, true);
  const entry = zip.slice(dir, end);
  const many: Uint8Array[] = [zip.subarray(0, dir)];
  for (let i = 0; i < 120; i++) {
    const one = entry.slice();
    const at = new DataView(one.buffer);
    at.setUint32(24, 10, true);
    one.set(utf8Encode(String(i % 10)), 46);
    one.set(utf8Encode(String(Math.floor(i / 10) % 10)), 47);
    many.push(one);
  }
  const tail = zip.slice(end);
  const tv = new DataView(tail.buffer);
  tv.setUint16(8, 120, true);
  tv.setUint16(10, 120, true);
  tv.setUint32(12, entry.length * 120, true);
  many.push(tail);
  const bomb = new Uint8Array(many.reduce((n, p) => n + p.length, 0));
  let to = 0;
  for (const part of many) {
    bomb.set(part, to);
    to += part.length;
  }
  assert.throws(() => readMarkdownZip(bomb), /Too large/);
});
