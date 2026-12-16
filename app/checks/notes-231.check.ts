// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Notes of Chat with myself (#231, phase A): a note's words changed, and said so; on the account's
// other devices too, a device from before leaving it as it was; notes laid out as Markdown writes
// them (boxes ticked with a tap, items, headings), the buttons over the keyboard, and notes found by
// their words, in the chat and from the home screen; and Keep as a note from a share.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { blobs, files } from './files-memory';
import { randomBytes } from '../lib/crypto';
import { encodeOne, Parts } from '../lib/link-wire';
import { checksOf, continueList, findNotes, foundLineOf, hasLayout, noteHas, noteLines, setLineStart, toggleCheck, wrapMarks } from '../lib/note-text';
import { tickBox } from '../lib/myself';
import { addNote, editNote, loadNotes, MAX_NOTE_TEXT, mergeNotes, newNoteId, notesSince, stampOf, type NoteCame, type NotesPlace } from '../lock/myself-data';

const place = (): NotesPlace => ({ holder: 'space', space: 0, key: randomBytes(32) });
const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test("a note's words change, after all else known here, and it says so; a box ticked does not", async () => {
  files.clear();
  blobs.clear();
  const mine = place();
  const kept = await addNote(mine, { id: newNoteId(), at: 1000, text: 'milk' });
  const changed = await editNote(mine, kept.id, 'milk, bread');
  assert.equal(changed?.text, 'milk, bread');
  assert.ok(changed?.e !== undefined);
  assert.ok(stampOf(changed!) > stampOf(kept));
  assert.equal(changed?.o, true);
  // The same words: nothing changes.
  assert.equal((await editNote(mine, kept.id, 'milk, bread'))?.v, changed?.v);
  // A box ticked: the words change, not said to be changed.
  const list = await addNote(mine, { id: newNoteId(), at: 2000, text: '- [ ] eggs' });
  const ticked = await editNote(mine, list.id, '- [x] eggs', false);
  assert.equal(ticked?.e, undefined);
  // Ticked from the words kept, not from an older copy: two boxes ticked quickly both stay ticked.
  const two = await addNote(mine, { id: newNoteId(), at: 3000, text: '- [ ] a\n- [ ] b' });
  await Promise.all([tickBox(two.id, 0, { place: mine, arm: false }), tickBox(two.id, 1, { place: mine, arm: false })]);
  assert.equal((await loadNotes(mine)).find((n) => n.id === two.id)?.text, '- [x] a\n- [x] b');
  assert.equal((await loadNotes(mine)).find((n) => n.id === two.id)?.e, undefined);
  // Too long: cut, as a note written is.
  assert.equal((await editNote(mine, kept.id, 'x'.repeat(MAX_NOTE_TEXT + 5)))?.text.length, MAX_NOTE_TEXT);
  assert.equal(await editNote(mine, newNoteId(), 'gone'), null);
  // It goes to the other devices as a change here.
  const said = await notesSince(mine, stampOf(kept), false);
  assert.ok(said.notes.some((n) => n.id === kept.id));
});

test("a change from another device brings when the words changed; one from before #231 leaves it as kept", async () => {
  const mine = place();
  const kept = await addNote(mine, { id: newNoteId(), at: 1000, text: 'a' });
  await editNote(mine, kept.id, 'b');
  const was = (await loadNotes(mine))[0];
  const from = (text: string, v: number, more = {}): NoteCame => ({ note: { id: kept.id, at: 1000, text, v, ...more }, make: async () => ({}) });
  // From before: the same words, a reminder only; "edited" stays.
  await mergeNotes(mine, [from('b', stampOf(was) + 1, { due: 5 })], []);
  assert.equal((await loadNotes(mine))[0].e, was.e);
  // Changed there, said so.
  await mergeNotes(mine, [from('c', stampOf(was) + 2, { e: 77 })], []);
  assert.equal((await loadNotes(mine))[0].e, 77);
  // On the wire.
  const bytes = encodeOne({ k: 'notes', list: [{ id: kept.id, at: 1, v: 2, text: 'hi', e: 9 } as never], gone: [] }, null)!;
  const read = new Parts().take('x', bytes);
  assert.equal(read?.k === 'notes' ? read.list[0].e : null, 9);
  const old = encodeOne({ k: 'notes', list: [{ id: kept.id, at: 1, v: 2, text: 'hi', e: 'x' } as never], gone: [] }, null)!;
  const readOld = new Parts().take('y', old);
  assert.equal(readOld?.k === 'notes' ? 'e' in readOld.list[0] : null, false);
});

test('a note laid out: headings, boxes, items and words; one with none shows as a message', () => {
  assert.equal(hasLayout('just words\nand more'), false);
  assert.equal(hasLayout('2*3 = 6'), false);
  const text = '# Shopping\nfor the weekend\n- [ ] milk\n- [x] bread\n* eggs\n• cheese\n## Later';
  assert.equal(hasLayout(text), true);
  assert.deepEqual(noteLines(text), [
    { kind: 'heading', level: 1, text: 'Shopping' },
    { kind: 'words', text: 'for the weekend' },
    { kind: 'check', done: false, text: 'milk', line: 2 },
    { kind: 'check', done: true, text: 'bread', line: 3 },
    { kind: 'item', text: 'eggs' },
    { kind: 'item', text: 'cheese' },
    { kind: 'heading', level: 2, text: 'Later' },
  ]);
  assert.deepEqual(checksOf(text), { done: 1, all: 2 });
  // A tap ticks the box on its line, and again takes it off; a line with none stays.
  assert.equal(toggleCheck(text, 2).split('\n')[2], '- [x] milk');
  assert.equal(toggleCheck(text, 3).split('\n')[3], '- [ ] bread');
  assert.equal(toggleCheck(text, 0), text);
  assert.equal(toggleCheck(text, 99), text);
  // A hashtag is not a heading.
  assert.equal(hasLayout('#work tomorrow'), false);
});

test('the buttons over the keyboard: a line made a box, an item or a heading, and back; bold and italic around the words', () => {
  assert.deepEqual(setLineStart('milk', 2, 'check'), { text: '- [ ] milk', at: 8 });
  assert.deepEqual(setLineStart('- [ ] milk', 8, 'check'), { text: 'milk', at: 2 });
  assert.deepEqual(setLineStart('- [ ] milk', 8, 'heading'), { text: '# milk', at: 4 });
  assert.deepEqual(setLineStart('a\nb', 2, 'item'), { text: 'a\n- b', at: 4 });
  assert.deepEqual(setLineStart('\nb', 0, 'item'), { text: '- \nb', at: 2 });
  assert.deepEqual(wrapMarks('say hi now', 4, 6, '*'), { text: 'say *hi* now', start: 5, end: 7 });
  assert.deepEqual(wrapMarks('ab', 1, 1, '_'), { text: 'a__b', start: 2, end: 2 });
  // Enter after a box starts the next one, empty; after an empty one, the list ends.
  assert.equal(continueList('- [x] milk', '- [x] milk\n'), '- [x] milk\n- [ ] ');
  assert.equal(continueList('- eggs', '- eggs\n'), '- eggs\n- ');
  assert.equal(continueList('- eggs\n- ', '- eggs\n- \n'), '- eggs\n');
  assert.equal(continueList('words', 'words\n'), null);
  assert.equal(continueList('- a', '- ab'), null);
  // Enter at the end of a box with more after it: the next box comes there, the cursor before or just after the key.
  assert.equal(continueList('- [ ] a\n- [ ] b', '- [ ] a\n\n- [ ] b'), '- [ ] a\n- [ ] \n- [ ] b');
  assert.equal(continueList('- [ ] a\n- [ ] b', '- [ ] a\n\n- [ ] b', 7), '- [ ] a\n- [ ] \n- [ ] b');
  assert.equal(continueList('- [ ] a\n- [ ] b', '- [ ] a\n\n- [ ] b', 8), '- [ ] a\n- [ ] \n- [ ] b');
  // On an empty line under a list, Enter is a new line only.
  assert.equal(continueList('- a\n\nb', '- a\n\n\nb', 5), null);
  // A ticked box made a box again goes back to words, as one not ticked does.
  assert.deepEqual(setLineStart('- [x] milk', 8, 'check'), { text: 'milk', at: 2 });
});

test('notes found by their words, case and Greek accents ignored, the latest first, with the line they are in', () => {
  const notes = [
    { id: 'a', at: 1, text: 'Γάλα\n- [ ] ψωμί' },
    { id: 'b', at: 3, text: 'nothing here', file: { name: 'Ψωμί-συνταγή.pdf' } },
    { id: 'c', at: 2, text: 'ΨΩΜΙ για αύριο', folder: 'Σπίτι' },
  ];
  assert.deepEqual(findNotes(notes, 'ψωμι'), [
    { id: 'b', at: 3, line: 'Ψωμί-συνταγή.pdf' },
    { id: 'c', at: 2, line: 'ΨΩΜΙ για αύριο', folder: 'Σπίτι' },
    { id: 'a', at: 1, line: 'ψωμί' },
  ]);
  assert.deepEqual(findNotes(notes, 'ψ'), []);
  assert.equal(findNotes(notes, 'ψωμι', 1).length, 1);
  assert.equal(noteHas(notes[0], 'ΓΑΛΑ'), true);
  assert.equal(noteHas(notes[0], ''), true);
  assert.equal(noteHas(notes[0], 'tea'), false);
  assert.equal(foundLineOf('# Title'), 'Title');
});

test('the chat, the home screen and Send to: Edit, List, the search, found notes, Keep as a note', () => {
  const chat = src('components/myself-chat.tsx');
  assert.match(chat, /title: note\.d \? t\('Words with the drawing'\) : t\('Edit'\), onPress: \(\) => setEditing\(\{ id: note\.id, text: note\.text, bare: Boolean\(note\.file \|\| note\.voice \|\| note\.d\) \}\)/);
  assert.match(chat, /key: 'list', title: t\('List'\)/);
  assert.match(chat, /<NoteText text=\{note\.text\} ink=\{ink\} onToggle=/);
  assert.match(chat, /await tickBox\(note\.id, line, where\.current\)/);
  assert.match(chat, /listRef\.current\?\.toKey\(networkKey\(show\)\)/);
  assert.match(chat, /t\('Search notes'\)/);
  const home = src('app/index.tsx');
  assert.match(home, /findNotes\(notes \?\? \[\], query, 20\)/);
  assert.match(home, /router\.push\(`\/myself\?show=\$\{hit\.id\}`\)/);
  assert.match(src('app/myself.tsx'), /\/\^\[0-9a-f\]\{16\}\$\/\.test\(params\.show\)/);
  const share = src('app/share.tsx');
  assert.match(share, /t\('Keep as a note'\)/);
  assert.match(share, /await writeNote\(\{ text: text\.slice\(0, MAX_NOTE_TEXT\), \.\.\.\(kept \? \{ file: kept \} : \{\}\) \}, remindAt\)/);
  assert.match(share, /if \(kept\) await deleteChunks\(kept\.id, kept\.count\)/);
  assert.match(home, /hits\.length > 0 \|\| noteHits\.length > 0 \|\| \(findFilter/);
});
