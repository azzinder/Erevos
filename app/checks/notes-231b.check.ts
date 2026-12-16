// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Notes of Chat with myself (#231, phase B): a note locked with a PIN of its own, nothing of its
// words left in the clear, on the account's other devices too; the earlier versions of a note's
// words, on this device; and a note changed on two devices before they heard of each other, its
// changes joined line by line, both versions kept where both changed the same lines.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { blobs, files } from './files-memory';
import { randomBytes, setHardCost } from '../lib/crypto';
import { encodeOne, Parts } from '../lib/link-wire';
import { baseOf, mergeLines } from '../lib/note-merge';
import { checkedNotePin, lockWords, MAX_SEALED, openWords, sealAgain } from '../lib/note-pin';
import { addNote, editNote, FILE, NoteChangedError, loadNotes, MAX_VERSIONS, mergeNotes, newNoteId, noteHistory, notesSince, onNotesWritten, removeNote, setNotePin, stampOf, MAX_NOTE_TEXT, type Note, type NoteCame, type NotesPlace } from '../lock/myself-data';

const place = (): NotesPlace => ({ holder: 'space', space: 0, key: randomBytes(32) });
const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('two changes of the same words joined line by line; both kept where both changed the same lines', () => {
  const base = '- [ ] milk\n- [ ] bread\n- [ ] eggs';
  assert.deepEqual(mergeLines(base, '- [x] milk\n- [ ] bread\n- [ ] eggs', '- [ ] milk\n- [ ] bread\n- [x] eggs'), { text: '- [x] milk\n- [ ] bread\n- [x] eggs', clashed: false });
  assert.deepEqual(mergeLines(base, `- [ ] coffee\n${base}`, `${base}\n- [ ] tea`), { text: `- [ ] coffee\n${base}\n- [ ] tea`, clashed: false });
  assert.deepEqual(mergeLines(base, '- [ ] milk\n- [ ] butter\n- [ ] eggs', '- [ ] milk\n- [ ] jam\n- [ ] eggs'), { text: '- [ ] milk\n- [ ] butter\n- [ ] jam\n- [ ] eggs', clashed: true });
  // The same change on both sides, or on one only.
  assert.deepEqual(mergeLines(base, 'x', 'x'), { text: 'x', clashed: false });
  assert.deepEqual(mergeLines(base, base, 'y'), { text: 'y', clashed: false });
  assert.deepEqual(mergeLines(base, 'y', base), { text: 'y', clashed: false });
  // A line deleted on one side, the next one changed on the other: next to each other, both kept, as diff3 does.
  assert.deepEqual(mergeLines('a\nb\nc', 'a\nc', 'a\nb\nC'), { text: 'a\nc\nb\nC', clashed: true });
  // Apart, both taken.
  assert.deepEqual(mergeLines('a\nb\nc\nd', 'a\nc\nd', 'a\nb\nc\nD'), { text: 'a\nc\nD', clashed: false });
  assert.equal(baseOf('words').length, 16);
  assert.notEqual(baseOf('a'), baseOf('b'));
});

test('a note locked with a PIN: its words sealed, opened only with it, a wrong one counted', async () => {
  setHardCost({ m: 8, t: 1 });
  try {
    const { pin, key } = await lockWords('my secret', '2468');
    assert.ok(!JSON.stringify(pin).includes('my secret'));
    assert.deepEqual(checkedNotePin(pin), pin);
    assert.equal(checkedNotePin({ ...pin, c: 'plain' }), null);
    assert.equal(checkedNotePin({ ...pin, s: 'AAAA' }), null);
    assert.equal(checkedNotePin({ ...pin, m: 10 ** 9 }), null);
    assert.equal((await openWords('2468', pin))?.text, 'my secret');
    assert.equal(await openWords('1357', pin), null);
    const again = sealAgain(pin, key, 'new words');
    assert.equal(again.s, pin.s);
    assert.equal((await openWords('2468', again))?.text, 'new words');
  } finally {
    setHardCost(null);
  }
});

test('locked, a note keeps no words and no versions; the PIN off, its words are back', async () => {
  files.clear();
  blobs.clear();
  setHardCost({ m: 8, t: 1 });
  try {
    const mine = place();
    const kept = await addNote(mine, { id: newNoteId(), at: 1000, text: 'first' });
    await editNote(mine, kept.id, 'second');
    assert.deepEqual((await noteHistory(mine, kept.id)).map((v) => v.text), ['first']);
    const { pin } = await lockWords('second', '2468');
    // Only from the words locked: changed meanwhile, nothing is.
    await assert.rejects(setNotePin(mine, kept.id, pin, '', false, { text: 'first' }), NoteChangedError);
    const locked = await setNotePin(mine, kept.id, pin, '', false, { text: 'second' });
    assert.equal(locked?.text, '');
    // Locking is not a change of its words.
    assert.equal(locked?.e, (await loadNotes(mine))[0].e);
    assert.deepEqual(await noteHistory(mine, kept.id), []);
    assert.ok(!files.get(FILE)?.includes('first'));
    // Its words cannot be changed as words while locked.
    await assert.rejects(editNote(mine, kept.id, 'other'), NoteChangedError);
    // Taken off only from the lock as it was opened.
    await assert.rejects(setNotePin(mine, kept.id, null, 'second', false, { pin: { ...pin, c: sealAgain(pin, randomBytes(32), 'x').c } }), NoteChangedError);
    const open = await setNotePin(mine, kept.id, null, 'second', false, { pin });
    assert.equal(open?.text, 'second');
    assert.equal(open?.pin, undefined);
    // A note with a photo, a file or a voice message is not locked.
    const voiced = await addNote(mine, { id: newNoteId(), at: 2000, text: '', voice: { id: newNoteId(), ms: 1000 } as never });
    assert.equal(await setNotePin(mine, voiced.id, pin, '', false, { text: '' }), null);
    // The longest note, of letters of three bytes each, locks; a lock too long is refused before anything changes.
    const long = await addNote(mine, { id: newNoteId(), at: 3000, text: '中'.repeat(MAX_NOTE_TEXT) });
    const { pin: big } = await lockWords(long.text, '2468');
    assert.ok((await setNotePin(mine, long.id, big, '', false, { text: long.text }))?.pin);
    const greek = await addNote(mine, { id: newNoteId(), at: 4000, text: 'α'.repeat(MAX_NOTE_TEXT) });
    await assert.rejects(setNotePin(mine, greek.id, { ...big, c: `EVENC1:${'A'.repeat(MAX_SEALED)}` }, '', false, { text: greek.text }));
    assert.equal((await loadNotes(mine)).find((n) => n.id === greek.id)?.text, greek.text);
    assert.ok((await loadNotes(mine)).some((n) => n.id === long.id && n.pin));
  } finally {
    setHardCost(null);
  }
});

test('earlier versions: each change keeps the words before, 20 at most, gone with the note', async () => {
  files.clear();
  blobs.clear();
  const mine = place();
  const kept = await addNote(mine, { id: newNoteId(), at: 1000, text: 'v0' });
  for (let i = 1; i <= MAX_VERSIONS + 3; i++) await editNote(mine, kept.id, `v${i}`);
  const versions = await noteHistory(mine, kept.id);
  assert.equal(versions.length, MAX_VERSIONS);
  assert.equal(versions[versions.length - 1].text, `v${MAX_VERSIONS + 2}`);
  await removeNote(mine, kept.id);
  assert.deepEqual(await noteHistory(mine, kept.id), []);
});

test('changed on two devices: the two changes joined, a change made here that goes back; or theirs taken', async () => {
  files.clear();
  blobs.clear();
  const mine = place();
  let written = 0;
  const stop = onNotesWritten((p) => p === mine && written++);
  try {
    const base = '- [ ] milk\n- [ ] bread';
    const kept = await addNote(mine, { id: newNoteId(), at: 1000, text: base });
    const from = (text: string, v: number, more = {}): NoteCame => ({ note: { id: kept.id, at: 1000, text, v, ...more }, make: async () => ({}) });
    // Here: milk ticked. There, from the same words: tea added.
    await editNote(mine, kept.id, '- [x] milk\n- [ ] bread', false);
    written = 0;
    const theirs = '- [ ] milk\n- [ ] bread\n- [ ] tea';
    const v = Date.now() + 1000;
    await mergeNotes(mine, [from(theirs, v, { a: [baseOf(base)] })], []);
    const joined = (await loadNotes(mine))[0];
    assert.equal(joined.text, '- [x] milk\n- [ ] bread\n- [ ] tea');
    assert.ok(stampOf(joined) > v);
    assert.equal(joined.o, true);
    assert.ok(joined.a?.includes(baseOf(theirs)));
    assert.equal(joined.k, undefined);
    assert.equal(written, 1);
    // It goes back to them, with the words they had as its base: there it is taken as is.
    const said = await notesSince(mine, v, false);
    assert.ok(said.notes[0].a?.includes(baseOf(theirs)));
    // Not changed here since what they changed: theirs taken, and ours kept as a version.
    await mergeNotes(mine, [from('plain', stampOf(joined) + 10, { a: [baseOf(joined.text)] })], []);
    const taken = (await loadNotes(mine))[0];
    assert.equal(taken.text, 'plain');
    assert.equal(taken.o, undefined);
    assert.ok((await noteHistory(mine, kept.id)).some((version) => version.text === joined.text));
    // Both changed the same line: both versions kept, and it says so.
    await editNote(mine, kept.id, 'plain, here');
    await mergeNotes(mine, [from('plain, there', Date.now() + 5000, { a: [baseOf('plain')] })], []);
    const both = (await loadNotes(mine))[0];
    assert.equal(both.text, 'plain, here\nplain, there');
    assert.equal(both.k, true);
    // Changed again, it no longer says so.
    assert.equal((await editNote(mine, kept.id, 'one'))?.k, undefined);
    // From a device before #231, which never changes words: its reminder taken, the words changed here stay.
    await editNote(mine, kept.id, 'mine');
    await mergeNotes(mine, [from('one', Date.now() + 9000, { due: 77 })], []);
    assert.equal((await loadNotes(mine))[0].text, 'mine');
    assert.equal((await loadNotes(mine))[0].due, 77);
    // Words neither knows: both kept.
    await mergeNotes(mine, [from('elsewhere', Date.now() + 12000)], []);
    assert.equal((await loadNotes(mine))[0].text, 'mine\nelsewhere');
  } finally {
    stop();
  }
});

test('a locked note on the other devices: locked there too; a device from before #231 leaves it locked', async () => {
  files.clear();
  blobs.clear();
  setHardCost({ m: 8, t: 1 });
  try {
    const mine = place();
    const kept = await addNote(mine, { id: newNoteId(), at: 1000, text: 'words' });
    await editNote(mine, kept.id, 'words 2');
    const { pin } = await lockWords('there', '2468');
    const from = (text: string, v: number, more = {}): NoteCame => ({ note: { id: kept.id, at: 1000, text, v, ...more }, make: async () => ({}) });
    await mergeNotes(mine, [from('', Date.now() + 1000, { pin })], []);
    const locked = (await loadNotes(mine))[0];
    assert.deepEqual(locked.pin, pin);
    assert.equal(locked.text, '');
    assert.deepEqual(await noteHistory(mine, kept.id), []);
    // A device from before says empty words and no PIN, its reminder changed: still locked.
    await mergeNotes(mine, [from('', Date.now() + 2000, { due: 5 })], []);
    assert.deepEqual((await loadNotes(mine))[0].pin, pin);
    // On the wire: the lock goes with empty words only, and the base with it.
    const bytes = encodeOne({ k: 'notes', list: [{ id: kept.id, at: 1, v: 2, text: '', pin, a: [baseOf('x')], u: pin.s } as never, { id: newNoteId(), at: 1, v: 2, text: 'clear', pin } as never], gone: [] }, null)!;
    const read = new Parts().take('x', bytes);
    const list = read?.k === 'notes' ? read.list : [];
    assert.deepEqual(list[0].pin, pin);
    // Locked, no fingerprints of words go; what lock was taken off does.
    assert.equal(list[0].a, undefined);
    assert.equal(list[0].u, pin.s);
    assert.equal(list[1].pin, undefined);
  } finally {
    setHardCost(null);
  }
});

test('the chat: Lock with a PIN, Open, Take the PIN off, Earlier versions, Two versions kept', () => {
  const chat = src('components/myself-chat.tsx');
  assert.match(chat, /if \(!note\.pin && note\.text && !note\.file && !note\.voice\) actions\.push\(\{ title: t\('Lock with a PIN'\)/);
  assert.match(chat, /title: t\('Take the PIN off'\), onPress: \(\) => setAsking\(\{ note, off: true \}\)/);
  assert.match(chat, /title: t\('Earlier versions'\)/);
  assert.match(chat, /note\.k \? t\('Two versions kept'\)/);
  assert.match(chat, /sealAgain\(opened\.pin, opened\.key, text\), '', true, \{ pin: opened\.pin \}/);
  // Erevos leaving the screen closes a locked note's words being changed too, and nothing is said changed that was not.
  assert.match(chat, /setEditing\(\(was\) => \(was\?\.sealed \? null : was\)\)/);
  assert.match(chat, /if \(!opened \|\| opened\.id !== edit\.id\) throw new NoteChangedError\(\)/);
  assert.match(src('components/chat-row.tsx'), /note\.pin \? `🔒 \$\{t\('Locked note'\)\}`/);
});

// Two devices of the account, each its own place, told of each other's changes as lib/devices.ts does.
const device = (space: number): NotesPlace => ({ holder: 'space', space, key: randomBytes(32) });
async function tell(from: NotesPlace, to: NotesPlace): Promise<void> {
  const { notes, gone } = await notesSince(from, 0, false);
  await mergeNotes(to, notes.map(({ o: _o, file: _f, voice: _v, ...note }: Note): NoteCame => ({ note: { ...note, v: stampOf(note) }, make: async () => ({}) })), gone);
}

test('one device changing a note again and again: the other takes each change as it is, nothing joined', async () => {
  files.clear();
  blobs.clear();
  const a = device(1);
  const b = device(2);
  const kept = await addNote(a, { id: newNoteId(), at: 1000, text: '- [ ] milk\nline one' });
  await tell(a, b);
  await editNote(a, kept.id, '- [x] milk\nline one', false);
  await tell(a, b);
  await editNote(a, kept.id, '- [ ] milk\nline one', false);
  await tell(a, b);
  await editNote(a, kept.id, '- [ ] milk\nline one v2');
  await tell(a, b);
  await editNote(a, kept.id, '- [ ] milk\nline one v3');
  // Two changes while the other heard nothing.
  await editNote(a, kept.id, '- [ ] milk\nline one v4');
  await tell(a, b);
  await tell(b, a);
  for (const place of [a, b]) {
    const note = (await loadNotes(place))[0];
    assert.equal(note.text, '- [ ] milk\nline one v4');
    assert.equal(note.k, undefined);
  }
  // Then both change it before hearing: joined on each, the same words.
  await editNote(a, kept.id, 'top\n- [ ] milk\nline one v4');
  await editNote(b, kept.id, '- [ ] milk\nline one v4\nbottom');
  await tell(a, b);
  await tell(b, a);
  await tell(a, b);
  const [onA, onB] = [(await loadNotes(a))[0], (await loadNotes(b))[0]];
  assert.equal(onA.text, 'top\n- [ ] milk\nline one v4\nbottom');
  assert.equal(onB.text, onA.text);
});

test('a lock goes only by a change that knew of it: a later change made without knowing leaves it locked, here and there', async () => {
  files.clear();
  blobs.clear();
  setHardCost({ m: 8, t: 1 });
  try {
    const a = device(1);
    const b = device(2);
    const kept = await addNote(a, { id: newNoteId(), at: 1000, text: '- [ ] secret' });
    await tell(a, b);
    // Locked on A; on B, not told yet, a box ticked later.
    const { pin } = await lockWords('- [ ] secret, changed', '2468');
    await setNotePin(a, kept.id, pin, '', false, { text: '- [ ] secret' });
    await new Promise((done) => setTimeout(done, 5));
    await editNote(b, kept.id, '- [x] secret', false);
    await tell(b, a);
    await tell(a, b);
    for (const place of [a, b]) {
      const note = (await loadNotes(place))[0];
      assert.deepEqual(note.pin, pin);
      assert.equal(note.text, '');
      assert.deepEqual(await noteHistory(place, kept.id), []);
    }
    // Taken off on B, knowing it: off on A too.
    await setNotePin(b, kept.id, null, '- [ ] secret, changed', false, { pin });
    await tell(b, a);
    assert.equal((await loadNotes(a))[0].text, '- [ ] secret, changed');
    assert.equal((await loadNotes(a))[0].pin, undefined);
  } finally {
    setHardCost(null);
  }
});
