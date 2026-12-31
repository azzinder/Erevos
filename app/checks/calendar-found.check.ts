// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What is found in the phone's calendars, and bringing a calendar in (lib/calendar-found.ts): whole
// days in their own day, a repeat as one note only when it truly has no exception, brought in again
// without doubles, and what the calendar changed since taken.
// Run with: npm run check
/// <reference types="node" />
process.env.TZ = 'Europe/Athens';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { broughtIn, importPlan, phoneFound } from '../lib/calendar-found';
import { calendarUrl, checkedCalendars, linkName } from '../lib/calendar-links';
import { startOf } from '../lib/note-event';
import type { PhoneTime } from '../modules/erevos-device';

const at = (day: number, h = 0, month = 0) => new Date(2027, month, day, h).getTime();
const calendars = new Map([['1', { name: 'Google', color: '#112233' }]]);
const time = (more: Partial<PhoneTime>): PhoneTime => ({ series: '7', calendar: '1', title: 'Gym', place: '', begin: at(5, 18), end: at(5, 19), allDay: false, rule: null, was: null, ...more });
const mark = (of: string) => `m:${of}`;

test('a whole day kept in UTC is that day here; another calendar’s, and those outside, are left out', () => {
  const day = time({ allDay: true, begin: Date.UTC(2027, 0, 6), end: Date.UTC(2027, 0, 7) });
  const [found] = phoneFound([day, time({ calendar: '2' }), time({ begin: at(9), end: at(9, 1) })], calendars, at(5), at(8));
  assert.deepEqual([found.start, found.long, found.allDay, found.from.name], [at(6), 1440, true, 'Google']);
  assert.equal(phoneFound([day], calendars, at(7), at(8)).length, 0);
});

const weekly = (weeks: number, skip = -1): PhoneTime[] =>
  Array.from({ length: weeks }, (_, k) => k)
    .filter((k) => k !== skip)
    .map((k) => time({ rule: 'FREQ=WEEKLY;WKST=MO;BYDAY=TU', begin: new Date(2027, 0, 5 + 7 * k, 18).getTime(), end: new Date(2027, 0, 5 + 7 * k, 19).getTime() }));

test('a weekly event is one note that comes again; with one week left out, each time is its own', () => {
  const now = at(4);
  const until = new Date(2027, 0, 4 + 365).getTime();
  const whole = broughtIn(phoneFound(weekly(53), calendars, now, until), 15, mark, 'No title', now);
  assert.equal(whole.notes.length, 1);
  assert.deepEqual(whole.notes[0].every, { u: 'w', n: 1 });
  assert.equal(startOf(whole.notes[0]), at(5, 18));
  const cut = broughtIn(phoneFound(weekly(53, 3), calendars, now, until), 15, mark, 'No title', now);
  assert.ok(cut.notes.length > 50 && cut.notes.every((note) => !note.every));
});

test('brought in twice it is there once; a time changed in the calendar is taken; one without a reminder says so', () => {
  const now = at(4);
  const first = broughtIn(phoneFound([time({})], calendars, now, at(30)), null, mark, 'No title', now).notes;
  assert.equal(first[0].ev.q, true);
  const kept = first.map((note, k) => ({ id: String(k + 1), ...note }));
  assert.deepEqual(importPlan(kept, first), { add: [], change: [], same: 1 });
  const moved = broughtIn(phoneFound([time({ begin: at(6, 18), end: at(6, 19) })], calendars, now, at(30)), null, mark, 'No title', now).notes;
  const plan = importPlan(kept, moved);
  assert.deepEqual([plan.add.length, plan.change.length, plan.change[0].id], [0, 1, '1']);
  // The same event twice in one file is one.
  assert.equal(importPlan([], [...first, ...first]).add.length, 1);
});

test('links: https only, webcal over https, whose they are; what is kept wrong is left out', () => {
  assert.equal(calendarUrl(' webcal://p1.calendar.example/x '), 'https://p1.calendar.example/x');
  for (const bad of ['http://a.b/c', 'https://a.b', 'https://user@a.b/c', 'ftp://a.b/c', 'https://a.b/c d', 'javascript:1']) assert.equal(calendarUrl(bad), null, bad);
  assert.equal(linkName('https://calendar.proton.me/api/calendar/v1/url/x'), 'Proton');
  assert.equal(linkName('https://calendar.google.com/calendar/ical/x'), 'Google');
  assert.equal(linkName('https://notproton.me/x'), 'notproton.me');
  const kept = checkedCalendars({ phone: ['1', '1', 'x'], links: [{ id: '0'.repeat(16), name: 'a', url: 'http://a.b/c' }, { id: '1'.repeat(16), name: 'b', url: 'https://a.b/c' }], followed: [{ of: 'x' }] });
  assert.deepEqual([kept.phone, kept.links.length, kept.followed.length], [['1'], 1, 0]);
});
