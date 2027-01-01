// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Agenda (lib/agenda.ts, lib/note-event.ts): what its list and week show of the notes with a
// time, across a change of the clocks too; an event dragged to another time or day, a repeating one
// by a later time of it, and put back; and a device from before the Agenda changing an event
// without losing what makes it one.
// Run with: npm run check
/// <reference types="node" />
process.env.TZ = 'Europe/Athens';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import './device-memory';
import { files } from './files-memory';
import { agendaList, agendaOf, columnOf, dayOf, draggedTo, inDay, monthDays, monthOf, movedNote, weekOf, wholeDays, type AgendaNote } from '../lib/agenda';
import { randomBytes } from '../lib/crypto';
import { checkedEvent, dueOf, startOf } from '../lib/note-event';
import { addNote, changeEvent, changeNote, loadNotes, mergeNotes, newNoteId, notesSummary, type NotesPlace } from '../lock/myself-data';

const at = (day: number, h = 0, m = 0, month = 0) => new Date(2027, month, day, h, m).getTime();
const title = (note: AgendaNote) => note.text;
const ev = (id: string, start: number, more: Partial<AgendaNote> = {}, l = 60): AgendaNote => ({ id, text: id, due: start, ev: { b: 0, l }, ...more });

test('the list: missed first, then today, tomorrow, this week and later; a daily one once', () => {
  const now = at(6, 12); // Wednesday
  const notes = [
    ev('missed', at(5, 9)),
    ev('seen', at(5, 10), { told: true }),
    ev('daily', at(6, 18), { every: { u: 'd', n: 1 } }),
    ev('tomorrow', at(7, 9)),
    ev('sunday', at(10, 9)),
    ev('later', at(20, 9)),
  ];
  const list = agendaList(agendaOf(notes, at(1), at(28), title, now), now);
  assert.deepEqual(list.map((p) => [p.part, p.items.map((i) => i.title)]), [
    ['missed', ['missed']],
    ['today', ['daily']],
    ['tomorrow', ['tomorrow']],
    ['week', ['sunday']],
    ['later', ['later']],
  ]);
});

test('a week starts on Monday, and has seven whole days when the clocks change', () => {
  assert.equal(weekOf(at(6, 12)), at(4));
  assert.equal(weekOf(at(4)), at(4));
  assert.equal(weekOf(at(10, 23)), at(4));
  // 28 March 2027: the clocks go forward in Greece.
  const monday = weekOf(at(28, 12, 0, 2));
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((d) => new Date(dayOf(monday, d)).getDate()), [22, 23, 24, 25, 26, 27, 28, 29]);
  const items = agendaOf([ev('daily', at(22, 9, 0, 2), { every: { u: 'd', n: 1 } })], monday, dayOf(monday, 7), title);
  assert.deepEqual(items.map((i) => new Date(i.start).getHours()), [9, 9, 9, 9, 9, 9, 9]);
});

test('a month shows whole weeks, each day once, across the clocks and the year', () => {
  const dates = (days: number[]) => days.map((d) => `${new Date(d).getMonth() + 1}/${new Date(d).getDate()}`);
  // March 2027, whose last Sunday has 23 hours: Monday 1 March to Sunday 4 April.
  const march = monthDays(at(17, 15, 0, 2));
  assert.deepEqual([march.length, dates(march)[0], dates(march).at(-1)], [35, '3/1', '4/4']);
  assert.equal(new Set(dates(march)).size, 35);
  assert.ok(march.every((d) => new Date(d).getHours() === 0));
  // January starts on a Friday; February 2027 is four weeks exactly; October ends on a Sunday of 25 hours.
  assert.deepEqual([dates(monthDays(at(1)))[0], dates(monthDays(at(1))).at(-1)], ['12/28', '1/31']);
  assert.equal(monthDays(at(9, 0, 0, 1)).length, 28);
  assert.deepEqual([monthDays(at(31, 23, 0, 9)).length, dates(monthDays(at(31, 23, 0, 9))).at(-1)], [35, '10/31']);
  // From the 31st, the month after is the next one, never the one after it.
  assert.equal(monthOf(at(31), 1), at(1, 0, 0, 1));
  assert.equal(monthOf(at(31), -1), new Date(2026, 11, 1).getTime());
  assert.equal(monthOf(at(5), 12), new Date(2028, 0, 1).getTime());
});

test('a day of the month holds all that touches it, whole days first; one that ends at midnight is not in the next', () => {
  const items = agendaOf([ev('late', at(6, 20)), ev('early', at(6, 8)), ev('night', at(5, 23), {}, 120), ev('to midnight', at(5, 22)), ev('till 00:00', at(5, 23), {}, 60), ev('whole', at(6), { ev: { b: 0, a: true, l: 1440 } }), ev('reminder', at(6, 0), { ev: undefined })], at(4), at(8), title);
  assert.deepEqual(inDay(items, at(6)).map((i) => i.title), ['whole', 'night', 'reminder', 'early', 'late']);
  assert.deepEqual(inDay(items, at(7)).map((i) => i.title), []);
});

test('events at once stand side by side, one after stands whole; a long one goes on the next day', () => {
  const day = at(6);
  const items = agendaOf([ev('a', at(6, 9)), ev('b', at(6, 9, 30)), ev('c', at(6, 11)), ev('night', at(6, 23), {}, 180)], day, dayOf(day, 2), title);
  const placed = columnOf(items, day);
  assert.deepEqual(placed.map((p) => [p.item.title, p.lane, p.lanes]), [['a', 0, 2], ['b', 1, 2], ['c', 0, 1], ['night', 0, 1]]);
  const next = columnOf(items, dayOf(day, 1));
  assert.deepEqual(next.map((p) => [p.item.title, p.top, p.bottom]), [['night', 0, 120]]);
  const whole = agendaOf([{ id: 'w', text: 'w', due: at(6, 9), ev: { b: -540, a: true } }], day, dayOf(day, 1), title);
  assert.equal(columnOf(whole, day).length, 0);
  assert.equal(wholeDays(whole, day).length, 1);
  assert.equal(wholeDays(whole, dayOf(day, 1)).length, 0);
});

test('dragged: quarters of an hour, the day alone, never out of the day, over a change of the clocks by the clock', () => {
  assert.equal(draggedTo(at(6, 9, 10), 1, 3), at(7, 9, 10));
  assert.equal(draggedTo(at(6, 9), 0, 52), at(6, 9, 45));
  assert.equal(draggedTo(at(6, 9), 0, -5000), at(6));
  assert.equal(draggedTo(at(6, 9), -1, 5000), at(5, 23, 45));
  assert.equal(draggedTo(at(27, 9, 0, 2), 1, 0), at(28, 9, 0, 2));
});

test('a repeating event dragged by a later time moves whole; one moved to a time gone by is not missed', () => {
  const weekly = ev('w', at(4, 9), { every: { u: 'w', n: 1 } });
  const { due, told } = movedNote(weekly, at(18, 9), at(19, 10, 30), at(1));
  assert.equal(due, at(5, 10, 30));
  assert.equal(told, false);
  assert.deepEqual(movedNote(ev('x', at(4, 9)), at(4, 9), at(3, 9), at(3, 12)), { due: at(3, 9), told: true });
  // With a reminder before it, the reminder moves with it.
  const early: AgendaNote = { id: 'e', text: 'e', due: at(4, 8), ev: { b: 60, l: 30 } };
  assert.equal(movedNote(early, at(4, 9), at(4, 11), at(1)).due, at(4, 10));
});

const place = (): NotesPlace => ({ holder: 'space', space: 0, key: randomBytes(32) });

test('an event is kept, moved and put back; a wrong field leaves the note; no time leaves no event', async () => {
  files.clear();
  const mine = place();
  const note = await addNote(mine, { id: newNoteId(), at: 1, text: 'Dentist', due: at(6, 8), ev: { b: 60, l: 45, p: 'Athens' } });
  assert.equal(startOf(note), at(6, 9));
  const change = await changeEvent(mine, note.id, { due: at(7, 8), told: false });
  assert.equal(change!.was.due, at(6, 8));
  const back = await changeEvent(mine, note.id, { due: change!.was.due, told: !!change!.was.told });
  assert.equal(back!.is.due, at(6, 8));
  assert.equal(checkedEvent({ b: 'x' }), null);
  assert.equal(checkedEvent({ b: 0, l: -4, p: 'a\u202eb\n' })!.p, 'a b');
  assert.equal(await changeEvent(mine, newNoteId(), { due: 1 }), null);
  const none = await changeNote(mine, note.id, { due: null });
  assert.equal(none!.ev, undefined);
});

test('a device from before the Agenda moves an event: it stays one here', async () => {
  files.clear();
  const mine = place();
  const note = await addNote(mine, { id: newNoteId(), at: 1, text: 'Dentist', due: at(6, 8), ev: { b: 60, l: 45 } });
  const { ev: _ev, o: _o, ...said } = note;
  await mergeNotes(mine, [{ note: { ...said, v: note.v! + 10, due: at(8, 8) }, make: async () => ({}) }], []);
  const [now] = await loadNotes(mine);
  assert.equal(now.due, at(8, 8));
  assert.deepEqual(now.ev, { b: 60, l: 45 });
});

test('one that does not remind is never missed, and the chat row shows the last note, not an event', () => {
  const quiet = { id: 'a'.repeat(16), at: 2, text: 'q', due: at(5), ev: { b: 0, q: true as const } };
  const { last, due, next } = notesSummary([{ id: 'b'.repeat(16), at: 1, text: 'note' }, quiet], at(6));
  assert.equal(last?.text, 'note');
  assert.equal(due.length, 0);
  assert.equal(next, null);
  assert.equal(dueOf(at(6, 9), { b: 10 }), at(6, 8, 50));
});

test('a weekly event of another calendar shows its next time later on, not a year of them', () => {
  const now = new Date(2026, 11, 28, 9).getTime();
  const items = Array.from({ length: 30 }, (_, n) => ({ key: `k${n}`, title: 'Team', start: new Date(2026, 11, 28 + n * 7, 10).getTime(), long: 60, allDay: false, of: `link|a|uid|${n}` }));
  const daily = Array.from({ length: 10 }, (_, n) => ({ key: `d${n}`, title: 'Stand-up', start: new Date(2026, 11, 28 + n, 11).getTime(), long: 15, allDay: false, of: `link|a|daily|${n}` }));
  const count = (list: typeof items) => agendaList(list, now).map((p) => `${p.part} ${p.items.length}`).join(', ');
  assert.equal(count(items), 'today 1');
  assert.equal(count(items.slice(1)), 'later 1');
  assert.equal(count(daily), 'today 1, tomorrow 1, week 5');
});
