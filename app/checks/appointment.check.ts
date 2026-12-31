// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Appointments proposed in chats (lib/appointment.ts, lib/appointed.ts) and events of other
// calendars sent to them (lib/calendar-changes.ts): what each answer puts in the Agenda and takes
// out, told twice or late; a new time that waits for its Yes; changes that follow, only from who
// sent it first, sent once, kept for later when the chat could not take them, and nothing sent or
// cancelled because a calendar did not answer; and a hidden appointment in the open Agenda.
// Run with: npm run check
/// <reference types="node" />
process.env.TZ = 'Europe/Athens';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { reminders } from './device-memory';
import { files } from './files-memory';
import { dropEvent, editEvent, nameInOpen, putBack, showInOpen, writeEvent } from '../lib/agenda-notes';
import { agreedOf, appointedNote, checkedAppointment, saidAppointment, standing, type Appointed, type Appointment } from '../lib/appointment';
import { appointmentPoll } from '../lib/appointment-words';
import { keepAppointed, appointedSettled, moveAppointed, startAppointed } from '../lib/appointed';
import { changesToAsk, followChanges, leaveChange, sendChange, startFollowing } from '../lib/calendar-changes';
import { nowIn } from '../lib/calendar-follow';
import { checkedPoll, pollWords, type Poll } from '../lib/chat-parts';
import { randomBytes, utf8Encode } from '../lib/crypto';
import type { NotesAt } from '../lib/myself';
import { startOf } from '../lib/note-event';
import { OtherCalendars } from '../lib/other-calendars';
import { addCalendarLink } from '../lib/other-calendars';
import type { Http } from '../lib/net-http';
import { History } from '../lock/history';
import { setCurrentSpace } from '../lock/keys';
import { loadCalendars, loadNotes, type NotesPlace } from '../lock/myself-data';

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const HOUR = 3_600_000;
const NOW = Date.now();
const at = Math.ceil((NOW + 48 * HOUR) / HOUR) * HOUR;
const w = (more: Partial<Appointment> = {}): Appointment => ({ i: 'a'.repeat(12), t: 'Dinner', at, l: 90, ...more });
let n = 0;
const msg = (from: string, more: Partial<Appointed> = {}, ap: Partial<Appointment> = {}): Appointed => ({ tag: String(++n), at: n, from, w: w(ap), theirs: [], ...more });
const chat = `contact:${'b'.repeat(64)}`;
const place = (holder: NotesPlace['holder'] = 'space', key = randomBytes(32)): NotesPlace => ({ holder, space: 0, key });

test('what comes is checked; an Erevos from before gets a poll it knows, with the time in words', () => {
  assert.equal(checkedAppointment({ ...w(), i: 'x' }), null);
  assert.equal(checkedAppointment({ ...w(), l: -1 }), null);
  assert.equal(checkedAppointment({ ...w(), t: '\u202e ' }), null);
  assert.equal(checkedAppointment({ ...w(), at: 1.5 }), null);
  const poll = appointmentPoll(w({ p: 'Harbour' }));
  const came = checkedPoll(JSON.parse(JSON.stringify(poll)))!;
  assert.deepEqual(came.w, w({ p: 'Harbour' }));
  assert.equal(came.o.length, 2);
  assert.match(pollWords(came), /Dinner.*Harbour/);
  // Never on a poll with other options, or of several answers.
  assert.equal(checkedPoll({ ...poll, o: ['a', 'b', 'c'] })!.w, undefined);
  // A whole day stays its date in another time zone.
  const day = saidAppointment(w({ a: true, at: new Date(2027, 4, 6).getTime() }));
  assert.equal(checkedAppointment({ ...day, at: day.at - 9 * HOUR })!.at, new Date(2027, 4, 6).getTime());
});

test('which of its messages holds: a Yes, a new time only after its own Yes, ended, taken back', () => {
  const first = msg('');
  assert.equal(agreedOf([first]), null);
  first.theirs = [[0]];
  assert.equal(agreedOf([first]), first);
  const later = msg('them', {}, { at: at + HOUR });
  assert.equal(agreedOf([first, later]), first);
  later.mine = [1];
  assert.equal(agreedOf([later, first]), first);
  later.mine = [0];
  assert.equal(agreedOf([first, later]), later);
  assert.deepEqual([...standing([first, later]).values()], ['old', 'now']);
  first.closed = 5;
  assert.equal(agreedOf([first, later]), null);
});

test('a change that follows counts by itself only from who sent it first, said so, and got a Yes', () => {
  const first = msg('them', { mine: [0] }, { f: true });
  const change = msg('them', {}, { f: true, u: true, at: at + HOUR });
  assert.equal(agreedOf([first, change]), change);
  assert.equal(agreedOf([{ ...first, mine: undefined }, change]), null);
  assert.equal(agreedOf([{ ...first, w: w() }, change])?.tag, first.tag);
  assert.equal(agreedOf([first, { ...change, from: 'other' }]), first);
  assert.equal(agreedOf([first, { ...change, mine: [1] }]), null);
  // The first gone from a chat whose messages disappear: only what is in the Agenda already moves.
  assert.equal(agreedOf([change]), null);
  assert.equal(agreedOf([change], { h: first.tag, w: 'them', f: true }), change);
});

test('once its messages are gone, only a change of who proposed it moves it: nobody else’s, and nothing left there takes it out', async () => {
  for (const chat of [`contact:${'b'.repeat(64)}`, 'group:g']) {
    for (const [first, moves] of [
      [msg('', { theirs: [[0]] }), false],
      [msg('', { theirs: [[0]] }, { f: true }), false],
      [msg('them', { mine: [0] }), false],
      [msg('third', { mine: [0] }, { f: true }), false],
      [msg('them', { mine: [0] }, { f: true }), true],
    ] as const) {
      files.clear();
      const mine = place();
      const look = async (...messages: Appointed[]) => {
        await keepAppointed({ place: mine, chat, messages });
        return (await loadNotes(mine)).map((one) => [one.text, startOf(one), one.ev!.p]);
      };
      const was = [['Dinner', at, undefined]];
      assert.deepEqual(await look(first), was);
      const change = msg('them', {}, { f: true, u: true, at: at + HOUR, t: 'Other', p: 'Elsewhere' });
      // A new time that waits for its answer, got a No, or was ended by who sent it: the Agenda stays.
      const asked = msg('them', {}, { f: true, at: at + 3 * HOUR });
      if (first.from !== 'them') assert.deepEqual(await look({ ...asked, closed: 5 }), was);
      assert.deepEqual(await look(asked), was);
      assert.deepEqual(await look({ ...asked, mine: [1] }), was);
      assert.deepEqual(await look(asked, change), moves ? [['Other', at + HOUR, 'Elsewhere']] : was, `${chat} ${first.from} ${first.w.f}`);
      // Its own Yes still moves it, and the change after it is not let in by that either.
      const agreed = { ...asked, mine: [0] };
      assert.equal((await look(agreed))[0][1], at + 3 * HOUR);
      if (!moves) assert.equal((await look(agreed, change))[0][1], at + 3 * HOUR);
      assert.deepEqual(await look({ ...agreed, closed: 9 }), []);
    }
  }
});

test('told twice it is one event; a No takes it out; a new reminder time is kept as it moves', async () => {
  files.clear();
  const mine = place();
  const yes = msg('them', { mine: [0] });
  await keepAppointed({ place: mine, chat, messages: [yes] });
  await keepAppointed({ place: mine, chat, messages: [yes] });
  let notes = await loadNotes(mine);
  assert.equal(notes.length, 1);
  assert.equal(startOf(notes[0]), at);
  assert.equal(reminders.get(notes[0].id), at - HOUR);
  await editEvent({ place: mine, arm: true }, notes[0].id, { ev: { ...notes[0].ev!, b: 10 }, due: at - 10 * 60_000, text: 'With M.' });
  const moved = msg('', { theirs: [[0]] }, { at: at + 2 * HOUR });
  await keepAppointed({ place: mine, chat, messages: [yes, moved] });
  notes = await loadNotes(mine);
  assert.deepEqual([notes.length, startOf(notes[0]), notes[0].text, notes[0].ev!.b], [1, at + 2 * HOUR, 'With M.', 10]);
  await keepAppointed({ place: mine, chat, messages: [{ ...yes, mine: [1] }, { ...moved, theirs: [[1]] }] });
  assert.equal((await loadNotes(mine)).length, 0);
  assert.equal(reminders.size, 0);
  // One agreed for a time gone by is kept, and is not told as missed.
  assert.equal(appointedNote(chat, w({ at: NOW - HOUR }), null, NOW).told, true);
  assert.equal(appointedNote(chat, w({ at: NOW + HOUR / 2 }), null, NOW).ev.b, 0);
});

test('a hidden chat’s appointment stays in its own place; shown in the open one, only as busy, and moves with it', async () => {
  files.clear();
  const spaceKey = randomBytes(32);
  setCurrentSpace(0, spaceKey);
  const open = place('space', spaceKey);
  const secret: NotesAt = { place: place('hidden'), arm: false };
  await keepAppointed({ place: secret.place, chat, messages: [msg('them', { mine: [0] })] });
  assert.equal((await loadNotes(open)).length, 0);
  let [note] = await loadNotes(secret.place);
  assert.equal(await nameInOpen(secret, note), null);
  await showInOpen(secret, note, '');
  const [busy] = await loadNotes(open);
  assert.equal(busy.text, 'Busy');
  const said = JSON.stringify(busy);
  assert.ok(!said.includes('Dinner') && !said.includes('b'.repeat(64)) && !said.includes('a'.repeat(12)), said);
  [note] = await loadNotes(secret.place);
  const was = await editEvent(secret, note.id, { due: note.due! + HOUR });
  assert.equal((await loadNotes(open))[0].due, note.due! + HOUR);
  await putBack(secret, was!);
  assert.equal((await loadNotes(open))[0].due, note.due);
  // Deleted in the open one, a move of the hidden one does not bring it back.
  await dropEvent({ place: open, arm: true }, busy.id);
  await editEvent(secret, note.id, { due: note.due! + HOUR });
  assert.equal((await loadNotes(open)).length, 0);
  await showInOpen(secret, (await loadNotes(secret.place))[0], 'Gym');
  assert.equal((await loadNotes(open))[0].text, 'Gym');
  await dropEvent(secret, note.id);
  assert.equal((await loadNotes(open)).length, 0);
});

test('an answer kept in a chat reaches the Agenda, and one’s own history on another device ends the same', async () => {
  files.clear();
  startAppointed();
  const mine = place();
  const history = await History.open(mine.holder, mine.space, mine.key);
  const tag = 'c'.repeat(12);
  await history.add({ peer: chat, text: 'x', mine: false, tag, lasts: 0, at: NOW, mark: 0, poll: appointmentPoll(w()) } as never);
  await history.vote(chat, tag, true, [0]);
  await appointedSettled();
  assert.equal((await loadNotes(mine)).length, 1);
  await history.close(chat, tag, false, NOW + 1);
  await appointedSettled();
  assert.equal((await loadNotes(mine)).length, 0);
});

const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
const calendar = (...events: { uid: string; start: number; title: string; place?: string }[]) =>
  utf8Encode(['BEGIN:VCALENDAR', ...events.flatMap((e) => ['BEGIN:VEVENT', `UID:${e.uid}`, `DTSTART:${stamp(e.start)}`, 'DURATION:PT1H', `SUMMARY:${e.title}`, ...(e.place ? [`LOCATION:${e.place}`] : []), 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n'));

test('changes of an event sent go once; tried again when the chat could not take them; a silent server cancels nothing', async () => {
  files.clear();
  const mine = place();
  let answer: () => { status: number; bytes: Uint8Array } = () => ({ status: 200, bytes: calendar({ uid: 'x', start: at, title: 'Doctor for the rash', place: 'Clinic' }) });
  const http: Http = async () => answer();
  await addCalendarLink(mine, 'webcal://calendar.example.org/share/abc', http);
  const [link] = (await loadCalendars(mine)).links;
  assert.equal(link.url, 'https://calendar.example.org/share/abc');
  await startFollowing(mine, { of: `link|${link.id}|x|`, c: chat, m: 'd'.repeat(12), said: { start: at, long: 60, allDay: false, title: 'Doctor for the rash', place: 'Clinic' }, t: 'Doctor', p: true });
  const sent: Poll[] = [];
  let fails = false;
  const send = async (_chat: string, _words: string, { poll }: { poll: Poll }) => {
    if (fails) throw new Error('no');
    sent.push(poll);
  };
  const look = async () => {
    const calendars = new OtherCalendars(mine, http);
    await calendars.refresh();
    return followChanges(mine, calendars, send);
  };
  assert.deepEqual(await look(), []);
  assert.equal(sent.length, 0);
  // Its title and place there were kept from the chat: their changes too.
  answer = () => ({ status: 200, bytes: calendar({ uid: 'x', start: at, title: 'Doctor again', place: 'Clinic 2' }) });
  await look();
  assert.equal(sent.length, 0);
  answer = () => ({ status: 200, bytes: calendar({ uid: 'x', start: at + HOUR, title: 'Doctor again', place: 'Clinic 2' }) });
  fails = true;
  await look();
  fails = false;
  await look();
  await look();
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].w, { i: 'd'.repeat(12), t: 'Doctor', at: at + HOUR, l: 60, o: at, f: true, u: true });
  assert.ok(!JSON.stringify(sent).includes('again') && !JSON.stringify(sent).includes('Clinic'));
  // The server is silent, answers something else, or less than the whole: nothing is missing.
  for (const bad of [() => { throw new Error('silent'); }, () => ({ status: 500, bytes: new Uint8Array() }), () => ({ status: 200, bytes: calendar().slice(0, 12) })]) {
    answer = bad as typeof answer;
    assert.deepEqual(await look(), []);
  }
  // Truly gone: its owner is asked, nothing is sent.
  answer = () => ({ status: 200, bytes: calendar({ uid: 'y', start: at, title: 'Other' }) });
  assert.equal((await look()).length, 1);
  assert.equal(sent.length, 1);
});

test('from hidden chats a change is only asked of: sent once after a Yes, not asked again after a No, a later one is', async () => {
  files.clear();
  const spaceKey = randomBytes(32);
  setCurrentSpace(0, spaceKey);
  const secret = place('hidden');
  let start = at;
  let gone = false;
  const http: Http = async () => ({ status: 200, bytes: gone ? calendar({ uid: 'y', start: at, title: 'Other' }) : calendar({ uid: 'x', start, title: 'Dentist', place: '' }) });
  await addCalendarLink(secret, 'https://calendar.example.org/share/abc', http);
  const [link] = (await loadCalendars(secret)).links;
  await startFollowing(secret, { of: `link|${link.id}|x|`, c: chat, m: 'd'.repeat(12), said: { start: at, long: 60, allDay: false, title: 'Dentist', place: '' } });
  const sent: Poll[] = [];
  let fails = true;
  const send = async (_chat: string, _words: string, { poll }: { poll: Poll }) => {
    if (fails) throw new Error('no');
    sent.push(poll);
  };
  const look = async () => {
    const calendars = new OtherCalendars(secret, http);
    await calendars.refresh();
    return changesToAsk(secret, calendars);
  };
  assert.deepEqual(await look(), { changed: [], missing: [] });
  start = at + HOUR;
  let [change] = (await look()).changed;
  assert.equal((await look()).changed.length, 1);
  assert.equal(sent.length, 0);
  // A Yes the chat could not take: asked again, never lost.
  await assert.rejects(sendChange(secret, change, send));
  assert.equal((await look()).changed.length, 1);
  fails = false;
  [change] = (await look()).changed;
  await sendChange(secret, change, send);
  assert.deepEqual(sent.map((p) => p.w), [{ i: 'd'.repeat(12), t: 'Dentist', at: at + HOUR, l: 60, o: at, f: true, u: true }]);
  assert.equal((await look()).changed.length, 0);
  // A No: that one is not asked of again, also after Erevos starts anew; a later one says what the chat knows.
  start = at + 2 * HOUR;
  await leaveChange(secret, (await look()).changed[0]);
  assert.equal((await look()).changed.length, 0);
  assert.ok((await loadCalendars(secret)).followed[0].no);
  start = at + 3 * HOUR;
  assert.equal((await look()).changed[0].w.o, at + HOUR);
  // Back to what the chat knows, then changed as before: asked of once more.
  start = at + HOUR;
  assert.equal((await look()).changed.length, 0);
  start = at + 2 * HOUR;
  assert.equal((await look()).changed.length, 1);
  gone = true;
  assert.equal((await look()).missing.length, 1);
  assert.equal(sent.length, 1);
  // Nothing of it outside the hidden place.
  assert.deepEqual((await loadCalendars(place('space', spaceKey))).followed, []);
});

test('a chat moved into hidden chats takes its appointments along: the Agenda it leaves keeps nothing of them', async () => {
  files.clear();
  reminders.clear();
  const spaceKey = randomBytes(32);
  setCurrentSpace(0, spaceKey);
  const open = place('space', spaceKey);
  const secret = place('hidden');
  const yes = msg('them', { mine: [0] });
  const sentOne = msg('', { theirs: [[0]] }, { i: 'c'.repeat(12), t: 'Dentist', f: true });
  await keepAppointed({ place: open, chat, messages: [yes] });
  await writeEvent({ place: open, arm: true }, { text: 'Mine', due: at, ev: { b: 0 } });
  await editEvent({ place: open, arm: true }, (await loadNotes(open)).find((one) => one.ev?.c)!.id, { text: 'With M.' });
  await startFollowing(open, { of: 'link|0|x|', c: chat, m: 'c'.repeat(12), said: { start: at, long: 60, allDay: false, title: 'Dentist', place: '' } });
  await moveAppointed(open, secret, chat, [yes, sentOne]);
  assert.deepEqual((await loadNotes(open)).map((one) => one.text), ['Mine']);
  assert.ok(!JSON.stringify([await loadNotes(open), await loadCalendars(open)]).includes('b'.repeat(64)));
  assert.equal(reminders.size, 1);
  assert.deepEqual((await loadNotes(secret)).map((one) => one.text).sort(), ['Dentist', 'With M.']);
  // Back again, with one that showed in the open Agenda as busy: once there, not twice.
  await showInOpen({ place: secret, arm: false }, (await loadNotes(secret)).find((one) => one.text === 'With M.')!, '');
  await moveAppointed(secret, open, chat, [yes, sentOne]);
  assert.equal((await loadNotes(secret)).length, 0);
  assert.deepEqual((await loadNotes(open)).map((one) => one.text).sort(), ['Dentist', 'Mine', 'With M.']);
});

test('a chat moved while the other place cannot be written: said so, nothing lost, and done once tried again', async () => {
  files.clear();
  const spaceKey = randomBytes(32);
  setCurrentSpace(0, spaceKey);
  const open = place('space', spaceKey);
  const secret = place('hidden');
  await writeEvent({ place: open, arm: true }, { text: 'With M.', due: at, ev: { b: 0, c: chat } });
  const set = files.set.bind(files);
  files.set = () => {
    throw new Error('The disk is full.');
  };
  try {
    await assert.rejects(moveAppointed(open, secret, chat, []));
  } finally {
    files.set = set;
  }
  assert.deepEqual((await loadNotes(open)).map((one) => one.text), ['With M.']);
  await moveAppointed(open, secret, chat, []);
  assert.equal((await loadNotes(open)).length, 0);
  assert.deepEqual((await loadNotes(secret)).map((one) => one.text), ['With M.']);
  // The chat's screen tries again, and tells its owner when that fails too, at each of the three moves.
  const screen = source('app/chat.tsx');
  assert.match(screen, /go\(\)\.catch\(go\)\.then\(\(\) => true, \(\) => false\)/);
  assert.equal(screen.match(/const along = await moveAgenda\(/g)!.length, 3);
  assert.equal(screen.match(/if \(!along\) setNote\(/g)!.length, 3);
});

test('nothing is sent by itself from hidden chats, nor to a contact with a new device before the owner is asked', () => {
  assert.match(source('components/agenda.tsx'), /place\.place\.holder === 'space' \? \{ changed: \[\], missing: await followChanges\([^:]*: await changesToAsk\(/);
  assert.equal(source('components/agenda.tsx').match(/followChanges\(/g)!.length, 1);
  const send = source('lib/send-quietly.ts');
  const asks = send.indexOf("if (chats.e2e.devicesNew(identity)) throw new Error('The chat asks first.');");
  assert.ok(asks > 0 && asks < send.indexOf('chats.history.add('));
});

test('a calendar that stops answering keeps showing what it said, and says so; http is refused', async () => {
  files.clear();
  const mine = place();
  let ok = true;
  const http: Http = async () => {
    if (!ok) throw new Error('silent');
    return { status: 200, bytes: calendar({ uid: 'x', start: at, title: 'A' }) };
  };
  await addCalendarLink(mine, 'https://calendar.example.org/a.ics', http);
  await addCalendarLink(mine, 'https://calendar.example.org/a.ics', http);
  assert.equal((await loadCalendars(mine)).links.length, 1);
  await assert.rejects(addCalendarLink(mine, 'http://calendar.example.org/a.ics', http));
  await assert.rejects(addCalendarLink(mine, 'https://calendar.example.org/b.ics', async () => ({ status: 200, bytes: utf8Encode('<html>') })));
  const calendars = new OtherCalendars(mine, http);
  await calendars.refresh();
  ok = false;
  await calendars.refresh();
  assert.equal((await calendars.times(at - HOUR, at + HOUR)).length, 1);
  assert.equal(calendars.trouble().length, 1);
});

test('an event written is told by the phone, moved, and deleted with its reminder', async () => {
  files.clear();
  reminders.clear();
  const here: NotesAt = { place: place(), arm: true };
  const note = await writeEvent(here, { text: 'Gym', due: at, ev: { b: 0, l: 60 } });
  assert.equal(reminders.get(note.id), at);
  const was = await editEvent(here, note.id, { due: at + HOUR });
  assert.equal(reminders.get(note.id), at + HOUR);
  await putBack(here, was!);
  assert.equal(reminders.get(note.id), at);
  const gone = await dropEvent(here, note.id);
  assert.equal(reminders.has(note.id), false);
  await putBack(here, gone!);
  assert.equal((await loadNotes(here.place)).length, 1);
  assert.equal(reminders.get(note.id), at);
});

test('a new time agreed and then ended takes the whole out; only proposed and ended, the first stays', () => {
  const w = { i: 'aabbccddeeff', t: 'Coffee', at, l: 60 };
  const first = { tag: '1', at: 1, from: '', w, theirs: [[0]] };
  const moved = { tag: '2', at: 2, from: 'them', w: { ...w, at: at + HOUR, o: at }, theirs: [] };
  assert.equal(agreedOf([first, { ...moved, mine: [0] }])?.tag, '2');
  assert.equal(agreedOf([first, { ...moved, mine: [0], closed: 3 }]), null);
  assert.deepEqual([...standing([first, { ...moved, mine: [0], closed: 3 }])], [['1', 'old'], ['2', 'open']]);
  assert.equal(agreedOf([first, { ...moved, closed: 3 }])?.tag, '1');
  assert.deepEqual([...standing([{ ...first, closed: 4 }, moved])], [['1', 'old'], ['2', 'old']]);
});

test('a whole weekly event moved is followed, to another hour or day; one time of it taken out is missing', () => {
  const day = 86_400_000;
  const week = (first: number, skip = -1) => Array.from({ length: 8 }, (_, n) => ({ of: `link|a|uid|${first + n * 7 * day}`, start: first + n * 7 * day })).filter((_, n) => n !== skip);
  const one = { of: `link|a|uid|${at + 7 * day}`, said: { start: at + 7 * day, long: 60, allDay: false, title: 'Team', place: '' } };
  assert.equal(nowIn(one, week(at))?.start, at + 7 * day);
  assert.equal(nowIn(one, week(at + 2 * HOUR))?.start, at + 7 * day + 2 * HOUR);
  assert.equal(nowIn(one, week(at + day))?.start, at + 8 * day);
  assert.equal(nowIn(one, week(at, 1)), undefined);
  assert.equal(nowIn(one, week(at).map((f) => ({ ...f, of: f.of.replace('uid', 'other') }))), undefined);
});
