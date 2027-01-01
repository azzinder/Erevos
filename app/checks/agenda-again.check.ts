// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How an event comes again (lib/note-again.ts): on a month's nth weekday, on chosen days, until a
// day, without one of its times; one time of it changed or deleted alone; a reminder seen leaves
// the event in its day; a device that knows only the plain repeat changing it. And what else the
// Agenda shows: proposals not answered (lib/appointment.ts), birthdays (lib/agenda-birthdays.ts),
// and how it was last looked at (lock/myself-data.ts).

import './device-memory';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { birthdayItems } from '../lib/agenda-birthdays';
import { waitingIn } from '../lib/agenda-chats';
import { agendaOf, dayOf, movedNote, type AgendaNote } from '../lib/agenda';
import { unanswered, type Appointed } from '../lib/appointment';
import { checkedCalendars } from '../lib/calendar-links';
import { checkedAgain, dayNumber, dayOfCount, endedBefore, mended, movedWhole, nthOf, settle, timesFrom, withoutTime, type Series } from '../lib/note-again';
import { encodeEnvelope, Parts, type Envelope } from '../lib/link-wire';
import { everyWords } from '../lib/repeat-words';
import { addNote, changeEvent, keepAgendaView, loadAgendaView, loadNotes, markTold, mergeNotes, newNoteId, type NotesPlace } from '../lock/myself-data';

const at = (day: number, hour = 0, minute = 0, month = 0, year = 2027) => new Date(year, month, day, hour, minute).getTime();
const first = (series: Series, n: number, from?: number) => {
  const out: string[] = [];
  for (const one of timesFrom(series, from)) {
    const d = new Date(one);
    out.push(`${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}`);
    if (out.length === n) break;
  }
  return out;
};
const place = (space: number): NotesPlace => ({ holder: 'space', space, key: new Uint8Array(32).fill(space) as never });

test('a month on its third Monday and its last Friday; every two weeks on two days; the 31st comes back', () => {
  assert.deepEqual(first({ start: at(18, 9), every: { u: 'm', n: 1 }, again: { w: { n: 3, d: 1 } } }, 4), ['1/18 9', '2/15 9', '3/15 9', '4/19 9']);
  assert.deepEqual(first({ start: at(29, 9), every: { u: 'm', n: 1 }, again: { w: { n: -1, d: 5 } } }, 4), ['1/29 9', '2/26 9', '3/26 9', '4/30 9']);
  // Begun on a Wednesday: that week's Monday is before it.
  assert.deepEqual(first({ start: at(6, 9), every: { u: 'w', n: 2 }, again: { d: [1, 3] } }, 4), ['1/6 9', '1/18 9', '1/20 9', '2/1 9']);
  assert.deepEqual(first({ start: at(6, 9), every: { u: 'w', n: 1 }, again: { d: [0, 3] } }, 3), ['1/6 9', '1/10 9', '1/13 9']);
  assert.deepEqual(first({ start: at(31, 9), every: { u: 'm', n: 1 } }, 4), ['1/31 9', '2/28 9', '3/31 9', '4/30 9']);
  // Looked at years later, it starts there, not at the first.
  assert.deepEqual(first({ start: at(31, 9), every: { u: 'm', n: 1 } }, 2, at(1, 0, 0, 1, 2031)), ['2/28 9', '3/31 9']);
  assert.deepEqual(first({ start: at(1, 9), every: { u: 'd', n: 3 } }, 2, at(3, 0, 0, 5)), ['6/3 9', '6/6 9']);
  assert.deepEqual(nthOf(at(29)), { n: 5, last: true, d: 5 });
});

test('it ends on its last day, or after so many; a day left out does not come', () => {
  const weekly: Series = { start: at(4, 9), every: { u: 'w', n: 1 }, again: { u: 20270118, x: [20270111] } };
  assert.deepEqual(first(weekly, 9), ['1/4 9', '1/18 9']);
  assert.equal(dayOfCount({ start: at(18, 9), every: { u: 'm', n: 1 }, again: { w: { n: 3, d: 1 } } }, 3), 20270315);
  assert.equal(dayOfCount({ start: at(18, 9), every: { u: 'd', n: 1 } }, 1), 20270118);
});

test('a reminder seen waits for the next time, and the event stays in its day', async () => {
  const mine = place(1);
  const now = Date.now();
  // Every day, begun three days ago, an hour from now, reminded two hours before: seen already today.
  const start = Math.floor(now / 60_000) * 60_000 + 3_600_000;
  const s = new Date(start);
  const begun = new Date(s.getFullYear(), s.getMonth(), s.getDate() - 3, s.getHours(), s.getMinutes()).getTime();
  const note = await addNote(mine, { id: newNoteId(), at: 1, text: 'Pills', due: begun - 120 * 60_000, every: { u: 'd', n: 1 }, ev: { b: 120, l: 30 } });
  const [waits] = await markTold(mine, [note.id]);
  assert.equal(waits.due, new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1, s.getHours(), s.getMinutes()).getTime() - 120 * 60_000);
  const shown = agendaOf([waits as AgendaNote], dayOf(start), dayOf(start, 1), (n) => n.text, now);
  assert.deepEqual(shown.map((one) => one.start), [start]);
  assert.equal(agendaOf([waits as AgendaNote], dayOf(start, -9), dayOf(start), (n) => n.text, now).length, 3);
  // On the 1st with a reminder the day before: the next is the 1st, not the 29th.
  const next = settle({ start: at(1, 9, 0, 2), every: { u: 'm', n: 1 } }, { b: 1440 }, at(28, 12, 0, 1))!;
  assert.equal(next.due + 1440 * 60_000, at(1, 9, 0, 3));
});

test('after its last time it is told, and waits no more', async () => {
  const mine = place(2);
  const note = await addNote(mine, { id: newNoteId(), at: 1, text: 'Course', due: at(4, 9, 0, 0, 2026), every: { u: 'w', n: 1 }, again: { u: 20260118 }, ev: { b: 0, l: 60 } });
  assert.deepEqual(await markTold(mine, [note.id]), []);
  const [kept] = await loadNotes(mine);
  assert.equal(kept.told, true);
  assert.equal(kept.due, at(18, 9, 0, 0, 2026));
  assert.deepEqual(kept.again, { f: 20260104, u: 20260118 });
});

const monday: AgendaNote = { id: 'm', text: 'm', due: at(4, 9), every: { u: 'w', n: 1 }, ev: { b: 0, l: 60 } };

test('one time taken out: the next waits, the only one leaves nothing; ended before a time, it has those before', () => {
  const now = at(3, 12);
  assert.deepEqual(withoutTime(monday, at(11, 9), now), { due: at(4, 9), every: { u: 'w', n: 1 }, again: { x: [20270111] }, told: false });
  const head = withoutTime(monday, at(4, 9), now)!;
  assert.equal(head.due, at(11, 9));
  assert.equal(withoutTime({ ...monday, again: { u: 20270104 } }, at(4, 9), now), null);
  assert.deepEqual(endedBefore(monday, at(18, 9), now)!.again, { u: 20270117 });
  assert.equal(endedBefore(monday, at(4, 9), now), null);
});

test('all moved by one of its times: the day, the hour, what was left out, and which weekday of the month', () => {
  const now = at(3, 12);
  const moved = movedNote({ ...monday, again: { x: [20270111], u: 20270125 } }, at(18, 9), at(19, 10), now);
  assert.equal(moved.due, at(5, 10));
  assert.deepEqual(moved.again, { f: 20270105, x: [20270112], u: 20270126 });
  const third: AgendaNote = { ...monday, due: at(18, 9), every: { u: 'm', n: 1 }, again: { w: { n: 3, d: 1 }, x: [20270315] } };
  const tuesday = movedWhole(third, at(15, 9, 0, 1), at(16, 9, 0, 1), third.ev, undefined, now)!;
  assert.deepEqual(tuesday.again.w, { n: 3, d: 2 });
  assert.deepEqual(tuesday.again.x, [20270316]);
  assert.equal(tuesday.due, at(19, 9));
  // Of two days of the week only the one dragged moves.
  const two = movedWhole({ ...monday, again: { d: [1, 3] } }, at(6, 9), at(7, 9), monday.ev, undefined, now)!;
  assert.deepEqual(first({ start: two.due, every: two.every, again: two.again }, 3), ['1/4 9', '1/7 9', '1/11 9']);
});

test('a device from before keeps what it does not know, and a time it counted wrong is put right', async () => {
  const mine = place(3);
  const soon = new Date();
  const start = new Date(soon.getFullYear(), soon.getMonth() + 2, 1, 9).getTime();
  const nth = nthOf(start);
  const again = { w: { n: nth.n, d: nth.d }, x: [dayNumber(start) + 9999] };
  const note = await addNote(mine, { id: newNoteId(), at: 1, text: 'Club', due: start, every: { u: 'm', n: 1 }, again: { w: again.w }, ev: { b: 0, l: 60 } });
  const { again: _again, o: _o, ...said } = note;
  const wrong = new Date(soon.getFullYear(), soon.getMonth() + 3, 28, 9).getTime();
  await mergeNotes(mine, [{ note: { ...said, due: wrong, v: note.v! + 5 }, make: async () => ({}) }], []);
  const [kept] = await loadNotes(mine);
  assert.deepEqual(kept.again?.w, again.w);
  assert.equal(nthOf(kept.due!).d, nth.d);
  // One that knows, and says there is none, takes it off.
  await mergeNotes(mine, [{ note: { ...said, again: {}, v: kept.v! + 5 }, make: async () => ({}) }], []);
  assert.equal((await loadNotes(mine))[0].again, undefined);
  assert.equal(mended({ due: at(5, 9), every: { u: 'd', n: 2 }, again: { f: 20270104 }, ev: { b: 0 } }, at(1)).due, at(5, 9));
});

test('how it repeats goes to the other devices, said even when it is nothing', () => {
  const note = { id: 'a'.repeat(16), at: 1, v: 2, text: 'Club', due: at(18, 9), every: { u: 'm' as const, n: 1 }, ev: { b: 0 } };
  const over = (again?: unknown) => {
    let out: unknown;
    for (const bytes of encodeEnvelope({ k: 'notes', list: [{ ...note, ...(again ? { again } : {}) }], gone: [] } as unknown as Envelope, null)) out = new Parts().take('p', bytes) ?? out;
    const { list } = ((out as { envelope?: unknown }).envelope ?? out) as { list: { again?: unknown }[] };
    return list[0].again;
  };
  assert.deepEqual(over({ w: { n: 3, d: 1 }, u: 20271231, x: ['no', 20270315] }), { w: { n: 3, d: 1 }, u: 20271231, x: [20270315] });
  assert.deepEqual(over({}), {});
  assert.equal(over(), undefined);
  const devices = readFileSync(new URL('../lib/devices.ts', import.meta.url), 'utf8');
  assert.match(devices, /every: note\.every, again: note\.again \?\? \{\}/);
  assert.match(devices, /n\.again \? \{ again: n\.again \}/);
});

test('no repeat, nothing of how it repeats; what is wrong in it is left out', async () => {
  const mine = place(4);
  const note = await addNote(mine, { id: newNoteId(), at: 1, text: 'x', due: at(4, 9), every: { u: 'w', n: 1 }, again: { u: 20270201 }, ev: { b: 0 } });
  const done = await changeEvent(mine, note.id, { every: null, again: null });
  assert.equal(done!.is.again, undefined);
  assert.deepEqual(checkedAgain({ f: 20270231, u: 'x', x: [20270101, 5, 20270101], d: [1], w: { n: 5, d: 1 } }), { x: [20270101] });
  assert.equal(checkedAgain([]), null);
  assert.match(everyWords({ u: 'm', n: 1 }, { w: { n: 3, d: 1 }, u: 20270630 }), /^Every month\. On the third Monday\. Until .*2027.*\.$/);
});

test('a proposal shows until it is answered, ended, or its time goes by', () => {
  const now = at(1);
  const w = { i: 'a'.repeat(12), t: 'Coffee', at: at(5, 9), l: 60 };
  const one = (more: Partial<Appointed> = {}): Appointed => ({ tag: 't1', at: 1, from: '', w, theirs: [undefined], ...more });
  assert.deepEqual(unanswered([one()], false, now), [{ w, ours: false }]);
  assert.deepEqual(unanswered([one({ from: 'them' })], false, now), [{ w, ours: true }]);
  for (const over of [one({ theirs: [[0]] }), one({ theirs: [[1]] }), one({ closed: 2 }), one({ from: 'them', mine: [1] }), one({ w: { ...w, at: at(1, 0, 0, 11, 2026) } })]) assert.deepEqual(unanswered([over], false, now), []);
  // In a group one No leaves it to the others.
  assert.equal(unanswered([one({ theirs: [[1]] })], true, now).length, 1);
  // A new time of an agreed one: only the new one waits. The first ended takes it with it.
  const later = one({ tag: 't2', at: 5, w: { ...w, at: at(6, 9), o: w.at } });
  assert.deepEqual(unanswered([one({ theirs: [[0]] }), later], false, now).map((x) => x.w.at), [at(6, 9)]);
  assert.deepEqual(unanswered([one({ closed: 9 }), later], false, now), []);
  const message = { peer: 'contact:x', mine: true, at: 1, text: '', tag: 't1', poll: { q: '', o: [], w: { ...w, at: Date.now() + 1e8 } } };
  assert.deepEqual(waitingIn([message, { ...message, peer: 'contact:y', theirVote: [0] }] as never, []).map((x) => x.chat), ['contact:x']);
});

test('birthdays: each year, the 29th on the 28th, none before one was born', () => {
  const items = birthdayItems([{ name: 'Maria', birthday: '2024-02-29', href: '/a' }, { name: 'Nikos', birthday: '--12-31', href: '/b' }], at(1, 0, 0, 0, 2023), at(1, 0, 0, 5, 2025));
  assert.deepEqual(items.map((one) => [one.title, one.start, one.born!.age]), [
    ['Birthday: Maria', at(29, 0, 0, 1, 2024), null],
    ['Birthday: Maria', at(28, 0, 0, 1, 2025), 1],
    ['Birthday: Nikos', at(31, 0, 0, 11, 2023), null],
    ['Birthday: Nikos', at(31, 0, 0, 11, 2024), null],
  ]);
  assert.equal(checkedCalendars({ noBirthdays: true }).noBirthdays, true);
  assert.equal(checkedCalendars(null).noBirthdays, undefined);
});

test('the Agenda opens as it was left, each place its own, a note kept after', async () => {
  const [one, two] = [place(5), place(6)];
  assert.equal(await loadAgendaView(one), 'list');
  await keepAgendaView(one, 'month');
  await addNote(one, { id: newNoteId(), at: 1, text: 'x' });
  await mergeNotes(one, [{ note: { id: newNoteId(), at: 2, text: 'y', v: 9 }, make: async () => ({}) }], []);
  assert.equal(await loadAgendaView(one), 'month');
  assert.equal(await loadAgendaView(two), 'list');
});

test('a hidden place never shows the phone’s birthdays; a time set apart is agreed with nobody', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const born = /export async function birthdaysOf[\s\S]*?\n}/.exec(read('../lib/contact-book.ts'))![0];
  assert.match(born, /const hidden = place\.holder !== 'space'/);
  assert.match(born, /hidden \? openHiddenPlace\(\) : /);
  assert.equal(born.match(/phoneCards\(/g)!.length, 1);
  assert.match(born, /!hidden && contactsStatus\(\)\.read \? phoneCards\(\)/);
  assert.match(read('../components/agenda.tsx'), /const \{ o, i: _i, c: _c, m: _m, h: _h, w: _w, f: _f, \.\.\.ev \} = event\.ev;/);
});
