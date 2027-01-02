// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Timeline of Chat with myself (lib/timeline.ts, lib/note-title.ts): a year's notes in the order
// they were written, whatever was changed after; its empty months; a folder's; where it opens, also
// when the note it was left at is gone; and a locked note, which says nothing of what it holds.
// Run with: npm run check
/// <reference types="node" />
process.env.TZ = 'Europe/Athens';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { files } from './files-memory';
import { randomBytes } from '../lib/crypto';
import { encodeOne, Parts } from '../lib/link-wire';
import { monthName } from '../lib/month-name';
import { noteTitle } from '../lib/note-title';
import { apartOf, opensAt, rowHeights, rowOfMonth, rowStarts, timelineOf, yearsOf, type TimelineNote } from '../lib/timeline';
import { lockWords } from '../lib/note-pin';
import { addNote, removeNote, editNote, loadNotes, MAX_APART, mergeNotes, newNoteId, setNoteApart, setNotePin, stampOf, TooManyApartError, type Note, type NoteCame, type NotesPlace } from '../lock/myself-data';

const at = (month: number, day: number, h = 12, m = 0, year = 2026) => new Date(year, month - 1, day, h, m).getTime();
const now = at(11, 24);
const note = (id: string, when: number, more: Partial<TimelineNote> = {}): TimelineNote => ({ id, at: when, ...more });
const said = (rows: ReturnType<typeof timelineOf>['rows']) => rows.map((r) => (r.kind === 'note' ? `${r.note.id}${r.day ? '*' : ''}` : r.kind === 'empty' ? `(${r.month + 1}-${r.last + 1})` : `${r.month + 1}:${r.count}`));

test('a year in the order written, its empty months as one line, and none still to come', () => {
  const notes = [note('nov', at(11, 17)), note('feb2', at(2, 3, 9)), note('feb1', at(2, 3, 8)), note('feb3', at(2, 4)), note('may', at(5, 1))];
  const { rows, counts, total } = timelineOf(notes, 2026, null, now);
  assert.deepEqual(said(rows), ['(1-1)', '2:3', 'feb1*', 'feb2', 'feb3*', '(3-4)', '5:1', 'may*', '(6-10)', '11:1', 'nov*']);
  assert.deepEqual(counts, [0, 3, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0]);
  assert.equal(total, 5);
  // A year gone by is whole.
  assert.deepEqual(said(timelineOf([note('a', at(3, 1, 12, 0, 2025))], 2025, null, now).rows), ['(1-2)', '3:1', 'a*', '(4-12)']);
  // A clock that was ahead: its note still shows.
  assert.deepEqual(said(timelineOf([note('ahead', at(12, 30))], 2026, null, now).rows), ['(1-11)', '12:1', 'ahead*']);
});

test('the first and the last moment of a year are in it, by this clock', () => {
  const notes = [note('first', at(1, 1, 0, 0)), note('last', new Date(2026, 11, 31, 23, 59, 59, 999).getTime()), note('next', at(1, 1, 0, 0, 2027))];
  const ids = (year: number) => timelineOf(notes, year, null, at(6, 1, 0, 0, 2027)).rows.flatMap((r) => (r.kind === 'note' ? [r.note.id] : []));
  assert.deepEqual(ids(2026), ['first', 'last']);
  assert.deepEqual(ids(2027), ['next']);
});

test('a folder shows only its own; events are the Agenda’s; nothing at all makes no rows', () => {
  const notes = [note('a', at(1, 5), { folder: 'Medical' }), note('b', at(1, 6)), note('event', at(1, 7), { folder: 'Medical', ev: { b: 0 } })];
  assert.deepEqual(said(timelineOf(notes, 2026, 'Medical', at(1, 20)).rows), ['1:1', 'a*']);
  assert.deepEqual(timelineOf(notes, 2026, 'Gone', now), { rows: [], counts: Array(12).fill(0), total: 0 });
  assert.deepEqual(timelineOf([], 2026, null, now).rows, []);
});

test('the years are those with notes, and this one; an event alone makes none', () => {
  assert.deepEqual(yearsOf([note('a', at(1, 1, 0, 0, 2019)), note('b', at(1, 1, 0, 0, 2023)), note('e', at(1, 1, 0, 0, 2021), { ev: {} })], now), [2019, 2023, 2026]);
  assert.deepEqual(yearsOf([], now), [2026]);
});

test('it opens at the note it was left at; that one deleted meanwhile, as if it was not left', () => {
  const many = Array.from({ length: 30 }, (_, n) => note(`n${n}`, at(3, n + 1)));
  const { rows } = timelineOf([...many, note('nov', at(11, 1))], 2026, null, now);
  const left = opensAt(rows, true, 'n20');
  assert.ok(left > 0 && rows.slice(left, left + 6).some((r) => r.key === 'n20'));
  assert.equal(rows[opensAt(rows, true, 'deleted')].key, 'month|10');
  assert.equal(opensAt(rows, false, 'deleted'), 0);
  assert.equal(opensAt([], true), 0);
  assert.equal(opensAt(rows, true, 'n0') >= 0, true);
});

test('a month is gone to at its own row, an empty one at the line it is in, one to come nowhere', () => {
  const { rows } = timelineOf([note('feb', at(2, 1)), note('may', at(5, 1))], 2026, null, now);
  assert.equal(rows[rowOfMonth(rows, 1)].key, 'month|1');
  assert.equal(rows[rowOfMonth(rows, 3)].key, 'empty|2');
  assert.equal(rowOfMonth(rows, 11), -1);
  const starts = rowStarts(rows, rowHeights(1));
  assert.equal(starts.length, rows.length + 1);
  assert.ok(starts.every((s, i) => i === 0 || s > starts[i - 1]));
  // Larger letters have higher rows.
  assert.ok(rowHeights(2).note > rowHeights(1).note);
});

test('5000 notes of one year are put in order at once', () => {
  const notes = Array.from({ length: 5000 }, (_, n) => note(`n${n}`, at(1, 1) + ((n * 7919) % 5000) * 3_600_000));
  const began = performance.now();
  const { total, rows } = timelineOf(notes, 2026, null, now);
  assert.ok(performance.now() - began < 500);
  assert.equal(total, 5000);
  const times = rows.flatMap((r) => (r.kind === 'note' ? [r.note.at] : []));
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
});

test('a note is called by its first words, without their marks; a locked one never by them', () => {
  assert.equal(noteTitle({ text: '\n\n# Doctor\nmore' }), 'Doctor');
  assert.equal(noteTitle({ text: '- [x] Milk' }), 'Milk');
  assert.equal(noteTitle({ text: 'secret', pin: {} }), 'Locked note');
  assert.equal(noteTitle({ text: '', file: { name: 'IMG_1.jpg', kind: 'photo' } }), 'Photo');
  assert.equal(noteTitle({ text: '', file: { name: 'bill.pdf', kind: 'file' } }), 'bill.pdf');
  assert.equal(noteTitle({ text: ' \n ' }), 'No title');
});

test('a month on its own has its own name, not the one it has after a day', () => {
  assert.equal(monthName(0, 'long', 'el'), 'Ιανουάριος');
  assert.equal(monthName(4, 'long', 'el'), 'Μάιος');
  assert.equal(monthName(0, 'long', 'pt'), 'Janeiro');
  assert.equal(monthName(11, 'long', 'de'), 'Dezember');
  assert.equal(monthName(0, 'narrow', 'el'), 'Ι');
});

// Up to three notes set apart at the top of each year.

const add = (to: NotesPlace, more: { text: string }) => addNote(to, { id: newNoteId(), at: Date.now(), ...more });
const place = (): NotesPlace => ({ holder: 'space', space: 0, key: randomBytes(32) });
const came = (one: Note, more: { hl?: boolean; text?: string; v?: number } = {}): NoteCame => {
  const { file: _f, voice: _v, o: _o, hl: _h, ...rest } = one;
  return { note: { ...rest, v: Math.max(Date.now(), stampOf(one)) + 1000, ...more } } as NoteCame;
};
const merge = (to: NotesPlace, list: NoteCame[]) => mergeNotes(to, list, []);
const one = async (from: NotesPlace, id: string) => (await loadNotes(from)).find((n) => n.id === id)!;

test('a year takes three, and no fourth: nothing is kept of it, and one taken off makes room', async () => {
  files.clear();
  const here = place();
  const ids: string[] = [];
  for (const text of ['a', 'b', 'c', 'd']) ids.push((await add(here, { text })).id);
  for (const id of ids.slice(0, MAX_APART)) assert.equal((await setNoteApart(here, id, true))?.hl, true);
  await assert.rejects(setNoteApart(here, ids[3], true), TooManyApartError);
  assert.equal((await one(here, ids[3])).hl, undefined);
  // Said twice, it is one; the fourth goes in once there is room, or one of them is deleted.
  await setNoteApart(here, ids[0], true);
  await setNoteApart(here, ids[0], false);
  assert.equal('hl' in (await one(here, ids[0])), false);
  await setNoteApart(here, ids[3], true);
  await removeNote(here, ids[3]);
  await setNoteApart(here, ids[0], true);
  assert.equal((await loadNotes(here)).filter((n) => n.hl).length, 3);
  assert.equal(await setNoteApart(here, newNoteId(), true), null);
});

test('two tapped at once do not pass three', async () => {
  const here = place();
  const ids: string[] = [];
  for (let i = 0; i < 5; i++) ids.push((await add(here, { text: `n${i}` })).id);
  const done = await Promise.allSettled(ids.map((id) => setNoteApart(here, id, true)));
  assert.deepEqual(done.map((d) => d.status), ['fulfilled', 'fulfilled', 'fulfilled', 'rejected', 'rejected']);
});

test('it stays when the words change, or the note is locked; a locked one says only that', async () => {
  const here = place();
  const { id } = await add(here, { text: 'secret' });
  await setNoteApart(here, id, true);
  await editNote(here, id, 'secret too');
  assert.equal((await one(here, id)).hl, true);
  const { pin } = await lockWords('secret too', '123456');
  await setNotePin(here, id, pin, '', false, { text: 'secret too' });
  const locked = await one(here, id);
  assert.equal(locked.hl, true);
  assert.equal(noteTitle(locked), 'Locked note');
});

test('another device sets it apart or takes it off; one from before says nothing, and leaves it', async () => {
  const here = place();
  const { id } = await add(here, { text: 'x' });
  await merge(here, [came(await one(here, id), { hl: true })]);
  assert.equal((await one(here, id)).hl, true);
  await merge(here, [came(await one(here, id), { text: 'x, from an older Erevos' })]);
  assert.equal((await one(here, id)).text, 'x, from an older Erevos');
  assert.equal((await one(here, id)).hl, true);
  // Said earlier than what is kept: left.
  await merge(here, [came(await one(here, id), { hl: false, v: 5 })]);
  assert.equal((await one(here, id)).hl, true);
  await merge(here, [came(await one(here, id), { hl: false })]);
  assert.equal('hl' in (await one(here, id)), false);
});

test('two devices that each set some apart lose none of them, and a further one waits for room', async () => {
  const here = place();
  const ids: string[] = [];
  for (let i = 0; i < 5; i++) ids.push((await add(here, { text: `n${i}` })).id);
  for (const id of ids.slice(0, 2)) await setNoteApart(here, id, true);
  await merge(here, await Promise.all(ids.slice(2, 4).map(async (id) => came(await one(here, id), { hl: true }))));
  const all = await loadNotes(here);
  assert.deepEqual(apartOf(all, new Date().getFullYear(), null).map((n) => n.id), ids.slice(0, 4));
  await assert.rejects(setNoteApart(here, ids[4], true), TooManyApartError);
});

test('on the wire it is said both ways; anything else than yes or no is not said', () => {
  const read = (hl: unknown) => {
    const said = new Parts().take('x', encodeOne({ k: 'notes', list: [{ id: newNoteId(), at: 1, v: 2, text: 'hi', hl } as never], gone: [] }, null)!);
    return said?.k === 'notes' ? said.list[0] : null;
  };
  assert.equal(read(true)?.hl, true);
  assert.equal(read(false)?.hl, false);
  for (const bad of [undefined, 1, 'yes', null]) {
    assert.equal(read(bad)?.text, 'hi');
    assert.equal('hl' in read(bad)!, false);
  }
});

test('the top of a year: its own only, of the folder shown, in the order written, never an event', () => {
  const notes = [
    note('dec', new Date(2026, 11, 31, 23, 59, 59, 999).getTime(), { hl: true, folder: 'Medical' }),
    note('jan', at(1, 1, 0, 0), { hl: true }),
    note('next', at(1, 1, 0, 0, 2027), { hl: true }),
    note('plain', at(5, 1)),
    note('event', at(5, 2), { hl: true, ev: {} }),
  ];
  assert.deepEqual(apartOf(notes, 2026, null).map((n) => n.id), ['jan', 'dec']);
  assert.deepEqual(apartOf(notes, 2026, 'Medical').map((n) => n.id), ['dec']);
  assert.deepEqual(apartOf(notes, 2027, null).map((n) => n.id), ['next']);
  assert.deepEqual(apartOf(notes, 2025, null), []);
  // They stay in their month too.
  assert.equal(timelineOf(notes, 2026, null, at(12, 31)).total, 3);
});
