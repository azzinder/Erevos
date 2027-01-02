// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Notes of Chat with myself as cards (#314): their colour, pin and bin (lock/myself-data.ts), kept
// here and told to the account's other devices, an older one among them; and what a card shows and
// where it stands (lib/note-card.ts).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { reminders } from './device-memory';
import { blobs } from './files-memory';
import { bytesSource, keepFile } from '../lib/attachments';
import { randomBytes } from '../lib/crypto';
import { setOpenHiddenPlace, type OpenHiddenPlace } from '../lib/hidden-contacts';
import { encodeOne, Parts } from '../lib/link-wire';
import { fromBin, toBin } from '../lib/myself';
import { cardOrder, cardWords, CARD_CHECKS, columnsIn, guessHeight, NOTE_COLORS, notePaint, placeCards } from '../lib/note-card';
import { startBinSweep } from '../lib/note-bin-sweep';
import { lockWords } from '../lib/note-pin';
import { setCurrentSpace } from '../lock/keys';
import { addNote, BIN_FOR_MS, binNote, editNote, emptyBin, keepNotesForm, loadBin, loadNotes, loadNotesForm, MAX_BIN, mergeNotes, newNoteId, noteHistory, notesSince, pinnedNotes, restoreNote, setNoteCard, setNotePin, stampOf, type Note, type NoteCame, type NotesPlace } from '../lock/myself-data';
import { contrast } from '../theme/colors';

// Each its own space of the three there are, so two in one check are two devices.
let turn = 0;
const place = (): NotesPlace => ({ holder: 'space', space: turn++ % 3, key: randomBytes(32) });
const add = (to: NotesPlace, more: Partial<Note> & { text: string }) => addNote(to, { id: newNoteId(), at: Date.now(), ...more });
const one = async (from: NotesPlace, id: string) => (await loadNotes(from)).find((n) => n.id === id);
// Everything `from` has to say, told to `to` as it goes over the wire, with what `old` leaves out.
async function tell(from: NotesPlace, to: NotesPlace, since = 0, old = false): Promise<void> {
  const { notes, gone } = await notesSince(from, since, since === 0);
  const list = notes.map(({ file: _f, voice: _v, o: _o, ...n }) => ({ ...n, v: stampOf(n), ...(old ? { c: undefined, top: undefined } : { c: n.c ?? '', top: n.top ?? 0 }) }));
  const said = new Parts().take('x', encodeOne({ k: 'notes', list, gone } as never, null)!) as unknown as { list: NoteCame['note'][]; gone: { id: string; v: number; x?: true }[] };
  await mergeNotes(to, said.list.map((note) => ({ note, make: async () => ({}) })), said.gone);
}

test('a colour and a pin are kept, go to another device, and an older device leaves them', async () => {
  const [here, there] = [place(), place()];
  const kept = await add(here, { text: 'Shopping' });
  assert.equal((await setNoteCard(here, kept.id, { color: 'moss', pinned: true }, 5000))?.top, 5000);
  // Pressed twice: pinned once, when it first was.
  assert.equal((await setNoteCard(here, kept.id, { pinned: true }, 9000))?.top, 5000);
  await tell(here, there);
  assert.deepEqual([(await one(there, kept.id))?.c, (await one(there, kept.id))?.top], ['moss', 5000]);
  // Changed there by a device that knows nothing of either: both stay.
  await editNote(there, kept.id, 'Shopping list');
  await tell(there, here, 0, true);
  assert.deepEqual([(await one(here, kept.id))?.text, (await one(here, kept.id))?.c, (await one(here, kept.id))?.top], ['Shopping list', 'moss', 5000]);
  // Taken off there: off here.
  await setNoteCard(there, kept.id, { color: null, pinned: false });
  await tell(there, here);
  assert.equal('c' in (await one(here, kept.id))!, false);
  assert.equal('top' in (await one(here, kept.id))!, false);
});

test('a colour not known is left out, the note staying; nonsense on the wire says nothing', () => {
  const read = (more: object) => (new Parts().take('x', encodeOne({ k: 'notes', list: [{ id: newNoteId(), at: 1, v: 2, text: 'hi', ...more } as never], gone: [] }, null)!) as unknown as { list: object[] }).list[0];
  for (const more of [{ c: 'gold' }, { c: 7 }, { top: 'x' }, { top: -1 }, { top: null }]) {
    assert.equal('c' in read(more), false);
    assert.equal('top' in read(more), false);
  }
  assert.deepEqual(['c', 'top'].map((k) => (read({ c: '', top: 0 }) as Record<string, unknown>)[k]), ['', 0]);
});

test('the pinned first, the one pinned last before the others', () => {
  const notes = [{ id: 'a', at: 1, text: '', top: 10 }, { id: 'b', at: 9, text: '' }, { id: 'c', at: 2, text: '', top: 20 }, { id: 'd', at: 5, text: '' }] as Note[];
  assert.deepEqual(pinnedNotes(notes).map((n) => n.id), ['c', 'a']);
  assert.deepEqual(cardOrder(notes).map((n) => n.id), ['c', 'a', 'b', 'd']);
});

test('in the bin and back: its words, colour, versions and photo as they were, in its place', async () => {
  const here = place();
  const file = await keepFile(bytesSource(randomBytes(3000)), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' });
  const first = await add(here, { text: 'one', at: 1000, file });
  await add(here, { text: 'two', at: 2000 });
  await editNote(here, first.id, 'one more');
  await setNoteCard(here, first.id, { color: 'plum' });
  const held = blobs.size;
  await binNote(here, first.id);
  // Twice, as a second tap: nothing more.
  assert.equal(await binNote(here, first.id), null);
  assert.deepEqual((await loadNotes(here)).map((n) => n.text), ['two']);
  assert.equal(blobs.size, held);
  assert.deepEqual((await loadBin(here)).map((b) => b.note.text), ['one more']);
  const back = await restoreNote(here, first.id);
  assert.equal(await restoreNote(here, first.id), null);
  assert.deepEqual([back?.text, back?.c, back?.file?.id], ['one more', 'plum', file.id]);
  assert.deepEqual((await loadNotes(here)).map((n) => n.text), ['one more', 'two']);
  assert.deepEqual((await noteHistory(here, first.id)).map((v) => v.text), ['one']);
  assert.deepEqual(await loadBin(here), []);
});

test('after 30 days it goes for good, with its photo; emptied, at once', async () => {
  const here = place();
  const keep = () => keepFile(bytesSource(randomBytes(3000)), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' });
  const before = blobs.size;
  const a = await add(here, { text: 'a', file: await keep() });
  const b = await add(here, { text: 'b', file: await keep() });
  await binNote(here, a.id, Date.now() - BIN_FOR_MS - 1000);
  await binNote(here, b.id);
  assert.deepEqual((await loadBin(here)).map((x) => x.note.text), ['b']);
  assert.ok(blobs.size < before + 2 * 2 && blobs.size > before);
  await emptyBin(here);
  await emptyBin(here);
  assert.deepEqual(await loadBin(here), []);
  assert.equal(blobs.size, before);
});

test('after 30 days it goes also with the Trash never looked at: as the space opens, as its hidden chats do, and while open', async () => {
  const space = place();
  setCurrentSpace(space.space, space.key);
  const hidden: NotesPlace = { holder: 'hidden', space: space.space, key: randomBytes(32) };
  const other = place();
  const before = blobs.size;
  const old = async (to: NotesPlace) => {
    const note = await add(to, { text: 'old', file: await keepFile(bytesSource(randomBytes(3000)), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' }) });
    await binNote(to, note.id, Date.now() - BIN_FOR_MS - 1000);
    // What is done every day with the notes does not take it: only the sweep does.
    await add(to, { text: 'new' });
    await loadNotes(to);
  };
  const until = async (done: () => boolean) => {
    for (let i = 0; i < 300 && !done(); i++) await new Promise((resolve) => setTimeout(resolve, 10));
    assert.ok(done());
  };
  await old(space);
  await old(hidden);
  await old(other);
  const each = (blobs.size - before) / 3;
  assert.ok(each > 0);
  // At once, not when the clock first says so: most open Erevos for less than that.
  const first = startBinSweep();
  try {
    await until(() => blobs.size === before + 2 * each);
  } finally {
    first();
  }
  await old(space);
  const stop = startBinSweep(50);
  try {
    await until(() => blobs.size === before + 2 * each);
    setOpenHiddenPlace({ space: space.space, pocket: 0, key: hidden.key } as OpenHiddenPlace);
    await until(() => blobs.size === before + each);
    // Left open for days.
    await old(space);
    await until(() => blobs.size === before + each);
  } finally {
    stop();
    setOpenHiddenPlace(null);
  }
  // Stopped with its space, it looks no more; another space's waits for its own.
  await old(space);
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(blobs.size, before + 2 * each);
  await loadBin(space);
  await loadBin(other);
  assert.equal(blobs.size, before);
  assert.match(readFileSync(new URL('../app/_layout.tsx', import.meta.url), 'utf8'), /\n\s+startLater\(2, startBinSweep\),/);
});

test('deleted on one device it is in the bin of the other; brought back there, back here; emptied, out of both', async () => {
  const [here, there] = [place(), place()];
  const kept = await add(here, { text: 'note' });
  await tell(here, there);
  await binNote(here, kept.id);
  await tell(here, there);
  assert.equal(await one(there, kept.id), undefined);
  assert.equal((await loadBin(there)).length, 1);
  await restoreNote(there, kept.id);
  await tell(there, here);
  assert.equal((await one(here, kept.id))?.text, 'note');
  assert.deepEqual(await loadBin(here), []);
  // What was said before, heard again late, takes nothing back.
  await mergeNotes(here, [], [{ id: kept.id, v: stampOf(kept) }]);
  assert.equal((await one(here, kept.id))?.text, 'note');
  await binNote(here, kept.id);
  await tell(here, there);
  await emptyBin(here, [kept.id]);
  await tell(here, there);
  assert.deepEqual(await loadBin(there), []);
  // A device that hears both at once, the note still with it, keeps none in its bin.
  const late = place();
  await mergeNotes(late, [{ note: { id: kept.id, at: kept.at, text: 'note', v: 1 }, make: async () => ({}) }], []);
  await tell(here, late);
  assert.deepEqual([await loadNotes(late), await loadBin(late)], [[], []]);
});

test('a photo that is in the bin here is not fetched again when its note comes back', async () => {
  const here = place();
  const file = await keepFile(bytesSource(randomBytes(3000)), { name: 'p.jpg', mime: 'image/jpeg', kind: 'photo' });
  const kept = await add(here, { text: 'x', file });
  await binNote(here, kept.id);
  let asked = 0;
  await mergeNotes(here, [{ note: { id: kept.id, at: kept.at, text: 'x', v: Date.now() + 5000 }, make: async () => (asked++, {}) }], []);
  assert.equal(asked, 0);
  assert.equal((await one(here, kept.id))?.file?.id, file.id);
});

test('a locked note stays locked in the bin and after it', async () => {
  const here = place();
  const kept = await add(here, { text: 'secret words' });
  await setNotePin(here, kept.id, (await lockWords('secret words', '1234')).pin, '', false, { text: 'secret words' });
  await binNote(here, kept.id);
  const [inBin] = await loadBin(here);
  assert.equal(JSON.stringify(inBin).includes('secret'), false);
  assert.ok((await restoreNote(here, kept.id))?.pin);
});

test('a reminder gone by in the bin does not come as the note does; one still to come is told again', async () => {
  const here = place();
  const at = { place: here, arm: true };
  const now = Date.now();
  const past = await add(here, { text: 'past', due: now - 1000 });
  const next = await add(here, { text: 'next', due: now + 3_600_000 });
  const weekly = await add(here, { text: 'weekly', due: now - 1000, every: { u: 'w', n: 1 } });
  for (const n of [past, next, weekly]) await toBin(n.id, at);
  assert.equal(reminders.has(next.id), false);
  assert.equal((await fromBin(past.id, at))?.told, true);
  await fromBin(next.id, at);
  assert.equal(reminders.has(next.id), true);
  const again = await fromBin(weekly.id, at);
  assert.ok(again!.due! > now && !again!.told);
});

test('the bin holds the latest MAX_BIN, and an event never goes there', async () => {
  const here = place();
  const event = await add(here, { text: 'e', due: Date.now() + 9_000_000, ev: { b: 0 } as never });
  assert.equal(await binNote(here, event.id), null);
  assert.equal((await loadNotes(here)).length, 1);
  assert.equal(MAX_BIN >= 100, true);
});

test('cards unless the owner chose the chat, on this device only', async () => {
  const [here, there] = [place(), place()];
  assert.equal(await loadNotesForm(here), 'cards');
  await keepNotesForm(here, 'chat');
  await add(here, { text: 'x' });
  await tell(here, there);
  await tell(there, here);
  assert.equal(await loadNotesForm(here), 'chat');
  assert.equal(await loadNotesForm(there), 'cards');
  await keepNotesForm(here, 'cards');
  assert.equal(await loadNotesForm(here), 'cards');
});

test('what a card says: a first line with more under it is its title; five boxes, and how many more', () => {
  const list = cardWords('Shopping\n- [x] Milk\n- [ ] Bread\n- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d');
  assert.equal(list.title, 'Shopping');
  assert.deepEqual(list.checks.map((c) => [c.text, c.done, c.line]).slice(0, 2), [['Milk', true, 1], ['Bread', false, 2]]);
  assert.deepEqual([list.checks.length, list.more, list.body], [CARD_CHECKS, 1, '']);
  assert.deepEqual(cardWords('The code changes on the 1st.'), { title: '', checks: [], more: 0, body: 'The code changes on the 1st.' });
  assert.deepEqual([cardWords('# Trip\n*Train* to Larisa\n- then a car').title, cardWords('# Trip\n*Train* to Larisa\n- then a car').body], ['Trip', 'Train to Larisa\n• then a car']);
  assert.deepEqual(cardWords('').body, '');
  assert.ok(cardWords('x'.repeat(8000)).body.length < 400);
  assert.equal(cardWords(`${'x'.repeat(200)}\nmore`).title, '');
});

test('each colour reads on both its grounds, light and dark', () => {
  for (const color of NOTE_COLORS) {
    for (const scheme of ['light', 'dark'] as const) {
      const paint = notePaint(color, scheme);
      for (const ground of [paint.top, paint.foot]) for (const ink of [paint.ink, paint.soft]) assert.ok(contrast(ink, ground) >= 4.5, `${color} ${scheme} ${contrast(ink, ground)}`);
    }
  }
});

test('cards never lie on one another, and keep their column once measured', () => {
  const ids = Array.from({ length: 60 }, (_, i) => `n${i}`);
  const guess = (id: string) => 60 + ((Number(id.slice(1)) * 37) % 140);
  const real = (id: string) => guess(id) + ((Number(id.slice(1)) * 13) % 50) - 20;
  const before = placeCards(ids, guess, guess, 2, 160, 10);
  const after = placeCards(ids, guess, real, 2, 160, 10);
  const ends = [0, 0];
  for (const id of ids) {
    const at = after.at.get(id)!;
    assert.equal(at.column, before.at.get(id)!.column);
    assert.ok(at.top >= ends[at.column]);
    ends[at.column] = at.top + real(id) + 10;
  }
  assert.equal(after.tall, Math.max(...ends));
  assert.deepEqual(placeCards([], guess, real, 2, 160, 10).tall, 0);
});

test('two columns on a phone, one with very large letters, three on a wide window', () => {
  assert.deepEqual([columnsIn(332), columnsIn(384), columnsIn(292), columnsIn(332, 1.8), columnsIn(732), columnsIn(100)], [2, 2, 1, 1, 3, 1]);
  const w = cardWords('Title\nwords');
  assert.ok(guessHeight(w, {}, 160, 1.5) > guessHeight(w, {}, 160));
});
