// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A whole calendar read from a file or a share link (lib/ics-calendar.ts): how long events last,
// their repeats by the clock of their zone, days left out, moved or cancelled, repeats a note can
// say, and a file cut short on its way, which is not taken for a calendar with less in it.
// Run with: npm run check
/// <reference types="node" />
process.env.TZ = 'Europe/Athens';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { utf8Encode } from '../lib/crypto';
import { calendarTimes, everyOf, readCalendar, ruleOf } from '../lib/ics-calendar';

const cal = (...events: string[][]) => utf8Encode(['BEGIN:VCALENDAR', 'X-WR-CALNAME:Work', ...events.flatMap((e) => ['BEGIN:VEVENT', ...e, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n'));
const at = (day: number, h = 0, m = 0, month = 0, year = 2027) => new Date(year, month, day, h, m).getTime();
const shown = (bytes: Uint8Array, from: number, to: number) => calendarTimes(readCalendar(bytes)!.events, from, to);
const days = (bytes: Uint8Array, from: number, to: number) => shown(bytes, from, to).map((t) => `${new Date(t.start).getMonth() + 1}/${new Date(t.start).getDate()} ${new Date(t.start).getHours()}`);

test('an event with an end, one with a length, a whole day of two days, in the zone it says', () => {
  const file = cal(
    ['UID:a', 'SUMMARY:Call\\, team', 'LOCATION:Room 1', 'DTSTART;TZID=Europe/London:20270106T090000', 'DTEND;TZID=Europe/London:20270106T103000'],
    ['UID:b', 'SUMMARY:B', 'DTSTART:20270106T120000Z', 'DURATION:PT45M'],
    ['UID:c', 'SUMMARY:Trip', 'DTSTART;VALUE=DATE:20270106', 'DTEND;VALUE=DATE:20270108'],
  );
  assert.deepEqual(
    shown(file, at(6), at(7)).map((t) => [t.title, t.start, t.long, t.allDay, t.place]),
    [
      ['Trip', at(6), 2880, true, ''],
      ['Call, team', at(6, 11), 90, false, 'Room 1'],
      ['B', at(6, 14), 45, false, ''],
    ],
  );
  assert.deepEqual(shown(file, at(7), at(8)).map((t) => t.title), ['Trip']);
});

test('weekly on two days until a day, one left out, one moved, one cancelled', () => {
  const file = cal(
    ['UID:w', 'SUMMARY:Gym', 'DTSTART;TZID=Europe/Athens:20270104T180000', 'DURATION:PT1H', 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20270120T220000Z', 'EXDATE;TZID=Europe/Athens:20270106T180000'],
    ['UID:w', 'SUMMARY:Gym moved', 'RECURRENCE-ID;TZID=Europe/Athens:20270111T180000', 'DTSTART;TZID=Europe/Athens:20270112T190000', 'DURATION:PT1H'],
    ['UID:w', 'SUMMARY:Gym', 'STATUS:CANCELLED', 'RECURRENCE-ID;TZID=Europe/Athens:20270113T180000', 'DTSTART;TZID=Europe/Athens:20270113T180000'],
  );
  assert.deepEqual(days(file, at(1), at(31)), ['1/4 18', '1/12 19', '1/18 18', '1/20 18']);
  // Moved, it is still the same event of the calendar.
  const moved = shown(file, at(12), at(13))[0];
  assert.equal(moved.id, `w|${at(11, 18)}`);
});

test('it keeps its clock time over a change of the clocks, and years on it is found at once', () => {
  const file = cal(['UID:d', 'DTSTART;TZID=Europe/Athens:20000101T090000', 'RRULE:FREQ=DAILY']);
  assert.deepEqual(days(file, at(27, 0, 0, 2), at(30, 0, 0, 2)), ['3/27 9', '3/28 9', '3/29 9']);
});

test('the last Friday, the 31st skipped, a birthday, a count, the last working day', () => {
  assert.deepEqual(days(cal(['UID:f', 'DTSTART:20270129T100000', 'RRULE:FREQ=MONTHLY;BYDAY=-1FR']), at(1), at(1, 0, 0, 3)), ['1/29 10', '2/26 10', '3/26 10']);
  assert.deepEqual(days(cal(['UID:m', 'DTSTART:20270131T100000', 'RRULE:FREQ=MONTHLY']), at(1), at(1, 0, 0, 5)), ['1/31 10', '3/31 10', '5/31 10']);
  assert.deepEqual(days(cal(['UID:y', 'DTSTART;VALUE=DATE:19800229', 'RRULE:FREQ=YEARLY']), at(1), at(1, 0, 0, 0, 2029)), ['2/29 0']);
  assert.deepEqual(days(cal(['UID:c', 'DTSTART:20270104T100000', 'RRULE:FREQ=DAILY;INTERVAL=2;COUNT=3']), at(5), at(31)), ['1/6 10', '1/8 10']);
  assert.deepEqual(days(cal(['UID:p', 'DTSTART:20270129T100000', 'RRULE:FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1']), at(1), at(1, 0, 0, 2)), ['1/29 10', '2/26 10']);
});

test('a repeat said in a way not read shows its first time, and says so', () => {
  assert.equal(ruleOf('FREQ=HOURLY'), null);
  assert.equal(ruleOf('FREQ=YEARLY;BYDAY=20MO'), null);
  const file = cal(['UID:h', 'DTSTART:20270104T100000', 'RRULE:FREQ=HOURLY']);
  assert.deepEqual(days(file, at(1), at(31)), ['1/4 10']);
  assert.equal(readCalendar(file)!.events[0].partly, true);
});

test('what a note can say of a repeat, and what it cannot', () => {
  const of = (start: string, rule: string, ...more: string[]) => everyOf(readCalendar(cal(['UID:x', `DTSTART:${start}`, `RRULE:${rule}`, ...more]))!.events[0]);
  assert.deepEqual(of('20270104T100000', 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO'), { u: 'w', n: 2 });
  assert.deepEqual(of('20270104T100000', 'FREQ=YEARLY;BYMONTH=1;BYMONTHDAY=4'), { u: 'y', n: 1 });
  assert.equal(of('20270104T100000', 'FREQ=WEEKLY;BYDAY=MO,WE'), null);
  assert.equal(of('20270131T100000', 'FREQ=MONTHLY'), null);
  assert.equal(of('20270104T100000', 'FREQ=DAILY;COUNT=3'), null);
  assert.equal(of('20270104T100000', 'FREQ=DAILY', 'EXDATE:20270105T100000'), null);
});

test('cut short, a page instead of a calendar, or too large: none, not an empty calendar', () => {
  const whole = cal(['UID:a', 'DTSTART:20270104T100000'], ['UID:b', 'DTSTART:20270105T100000']);
  assert.equal(readCalendar(whole)!.name, 'Work');
  assert.equal(readCalendar(whole.subarray(0, whole.length - 40)), null);
  assert.equal(readCalendar(utf8Encode('<!doctype html><title>Sign in</title>')), null);
  assert.equal(readCalendar(new Uint8Array(8 * 1024 * 1024 + 1)), null);
  assert.deepEqual(readCalendar(utf8Encode('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n'))!.events, []);
});

test("an alarm's own words are not the event's, and a quoted colon does not cut a line", () => {
  const file = cal(['UID:a', 'SUMMARY;LANGUAGE="x:y":Real', 'DTSTART:20270104T100000', 'BEGIN:VALARM', 'SUMMARY:Alarm', 'END:VALARM', 'DESCRIPTION:secret notes', 'ATTENDEE;CN="A: B":mailto:a@example.org']);
  const [event] = readCalendar(file)!.events;
  assert.equal(event.title, 'Real');
  assert.ok(!JSON.stringify(event).includes('secret') && !JSON.stringify(event).includes('example.org'));
});
