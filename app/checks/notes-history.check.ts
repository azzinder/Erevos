// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The earlier versions of a note (#231) go with it to the account's other devices, encrypted with
// the rest of what goes between them: the latest MAX_VERSIONS_SAID, never of a locked note; a device
// takes them among its own, each words once, and a device from before takes none and keeps its own.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { blobs, files } from './files-memory';
import { randomBytes } from '../lib/crypto';
import { baseOf } from '../lib/note-merge';
import { encodeOne, Parts } from '../lib/link-wire';
import { addNote, editNote, loadNotes, MAX_VERSIONS, MAX_VERSIONS_SAID, mergeNotes, newNoteId, noteHistory, notesSince, stampOf, type NotesPlace } from '../lock/myself-data';

const place = (): NotesPlace => ({ holder: 'space', space: 0, key: randomBytes(32) });

test('a note goes with its latest earlier versions, and the other device keeps them among its own', async () => {
  files.clear();
  blobs.clear();
  const phone = place();
  const note = await addNote(phone, { id: newNoteId(), at: 1000, text: 'one' });
  for (const text of ['two', 'three', 'four', 'five', 'six', 'seven']) await editNote(phone, note.id, text);
  const said = await notesSince(phone, 0, true);
  const versions = said.versions?.[note.id] ?? [];
  assert.equal(versions.length, MAX_VERSIONS_SAID);
  assert.deepEqual(versions.map((v) => v.text), ['two', 'three', 'four', 'five', 'six']);
  // Over the link, as a device takes it.
  const bytes = encodeOne({ k: 'notes', list: [{ id: note.id, at: 1000, v: stampOf(said.notes[0]), text: 'seven', h: versions }], gone: [] }, null)!;
  const read = new Parts().take('x', bytes);
  const came = read?.k === 'notes' ? read.list[0] : null;
  assert.deepEqual(came?.h, versions.map((v) => ({ at: v.at, text: v.text })));
  // The computer had the note, with a version of its own.
  const computer = place();
  await addNote(computer, { id: note.id, at: 1000, text: 'mine' });
  await editNote(computer, note.id, 'six');
  await mergeNotes(computer, [{ note: { id: note.id, at: 1000, text: 'seven', v: stampOf(said.notes[0]) + 10_000_000, a: [baseOf('six')] }, make: async () => ({}), versions: came!.h }], []);
  assert.equal((await loadNotes(computer))[0].text, 'seven');
  const there = (await noteHistory(computer, note.id)).map((v) => v.text);
  // Its own kept, each words once, by when; not its words now.
  assert.ok(there.includes('mine'));
  for (const text of ['two', 'three', 'four', 'five', 'six']) assert.equal(there.filter((x) => x === text).length, 1, text);
  assert.ok(!there.includes('seven'));
  assert.ok(there.length <= MAX_VERSIONS);
  // Said again with nothing new: nothing changes.
  const before = JSON.stringify(await noteHistory(computer, note.id));
  await mergeNotes(computer, [{ note: { id: note.id, at: 1000, text: 'seven', v: 1 }, make: async () => ({}), versions: came!.h }], []);
  assert.equal(JSON.stringify(await noteHistory(computer, note.id)), before);
});

test('versions said of a note the device already has as it is (every note told once) are taken too', async () => {
  files.clear();
  const phone = place();
  const note = await addNote(phone, { id: newNoteId(), at: 1000, text: 'a' });
  await editNote(phone, note.id, 'b');
  const said = await notesSince(phone, 0, true);
  const computer = place();
  // Same note, same stamp: nothing of it changes, its versions still come.
  await mergeNotes(computer, [{ note: { ...said.notes[0], v: stampOf(said.notes[0]) }, make: async () => ({}) }], []);
  assert.deepEqual(await noteHistory(computer, note.id), []);
  await mergeNotes(computer, [{ note: { ...said.notes[0], v: stampOf(said.notes[0]) }, make: async () => ({}), versions: said.versions?.[note.id] }], []);
  assert.deepEqual((await noteHistory(computer, note.id)).map((v) => v.text), ['a']);
});

test('none of a locked note, either way; a device from before says none; the chat says what goes where', () => {
  const pinned = { id: '0123456789abcdef', at: 1, v: 2, text: '', pin: { s: 'a'.repeat(22), c: 'b'.repeat(40) }, h: [{ at: 1, text: 'secret' }] };
  const bytes = encodeOne({ k: 'notes', list: [pinned as never], gone: [] }, null)!;
  const read = new Parts().take('x', bytes);
  const list = read?.k === 'notes' ? read.list : [];
  assert.ok(list.every((n) => n.h === undefined));
  const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  assert.match(src('lock/myself-data.ts'), /const list = note\.pin \? undefined : data\.history\?\.\[note\.id\];/);
  assert.match(src('lock/myself-data.ts'), /if \(!here \|\| here\.pin \|\| !versions\) continue;/);
  assert.match(src('lib/devices.ts'), /\.\.\.\(!note\.pin && versions\?\.length \? \{ h: versions\.map/);
  assert.match(src('components/myself-chat.tsx'), /t\('Kept for 30 days, 20 at most for each note\. The latest 5 go with the note to your other devices, encrypted; a device with an older Erevos keeps only its own\.'\)/);
});
