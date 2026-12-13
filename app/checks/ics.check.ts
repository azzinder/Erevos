// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Calendar files as reminders (lib/ics.ts, #115): the events a file holds, with what, where and
// when each reminds (its earliest alarm before it, or its start), in order; a file that is not one,
// or too large, gives none; and a reminder written as a file reads back as it was.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { utf8Decode, utf8Encode } from '../lib/crypto';
import { ICS_BYTES, ICS_MOST, icsDue, icsNoteText, isIcs, readIcs, writeIcs, zonedTime } from '../lib/ics';

const file = (...lines: string[]) => utf8Encode(lines.join('\r\n'));

test('a calendar file is told by its type or its name', () => {
  assert.equal(isIcs({ mime: 'text/calendar', name: 'x' }), true);
  assert.equal(isIcs({ mime: 'application/octet-stream', name: 'Invite.ICS' }), true);
  assert.equal(isIcs({ mime: 'text/plain', name: 'notes.txt' }), false);
});

test('events are read with what, where and when, the earliest alarm before them, in order', () => {
  const events = readIcs(
    file(
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'SUMMARY:Dentist\\, Dr. K',
      'LOCATION:Main street 4\;',
      ' second floor',
      'DTSTART:20270310T090000Z',
      'BEGIN:VALARM',
      'TRIGGER:-PT15M',
      'SUMMARY:not the title',
      'END:VALARM',
      'BEGIN:VALARM',
      'TRIGGER:-P1D',
      'END:VALARM',
      'BEGIN:VALARM',
      'TRIGGER;RELATED=END:-PT5M',
      'END:VALARM',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'SUMMARY:Name day',
      'DTSTART;VALUE=DATE:20270301',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'SUMMARY:No start',
      'END:VEVENT',
      'END:VCALENDAR',
    ),
  );
  assert.equal(events.length, 2);
  const [day, dentist] = events;
  assert.equal(day.title, 'Name day');
  assert.equal(day.allDay, true);
  assert.equal(day.start, new Date(2027, 2, 1).getTime());
  assert.equal(day.due, day.start);
  assert.equal(dentist.title, 'Dentist, Dr. K');
  assert.equal(dentist.place, 'Main street 4;second floor');
  assert.equal(dentist.start, Date.UTC(2027, 2, 10, 9, 0, 0));
  assert.equal(dentist.due, Date.UTC(2027, 2, 9, 9, 0, 0));
  assert.equal(dentist.allDay, false);
  assert.equal(icsNoteText(dentist), 'Dentist, Dr. K\nMain street 4;second floor');
  assert.equal(icsNoteText({ ...day, title: '', place: '' }), '—');
});

test('an alarm after the start, a bad time, or what is not a calendar gives no earlier reminder', () => {
  const [after] = readIcs(file('BEGIN:VEVENT', 'DTSTART:20270310T090000', 'BEGIN:VALARM', 'TRIGGER:PT10M', 'END:VALARM', 'END:VEVENT'));
  assert.equal(after.due, after.start);
  assert.equal(after.start, new Date(2027, 2, 10, 9, 0, 0).getTime());
  assert.deepEqual(readIcs(file('BEGIN:VEVENT', 'DTSTART:20271340T990000Z', 'END:VEVENT')), []);
  assert.deepEqual(readIcs(utf8Encode('hello')), []);
  assert.deepEqual(readIcs(new Uint8Array([0xff, 0xfe, 0x00])), []);
  assert.deepEqual(readIcs(new Uint8Array(ICS_BYTES + 1)), []);
});

test('a day the calendar does not have is refused, not moved to another day (ICS-02)', () => {
  const start = (value: string) => readIcs(file('BEGIN:VEVENT', `DTSTART:${value}`, 'END:VEVENT'))[0]?.start;
  assert.equal(start('20280229T090000Z'), Date.UTC(2028, 1, 29, 9));
  assert.equal(start('20000229'), new Date(2000, 1, 29).getTime());
  assert.equal(start('20271231T235959Z'), Date.UTC(2027, 11, 31, 23, 59, 59));
  for (const bad of ['20270230T090000Z', '20270010T090000Z', '20270229T090000Z', '21000229', '20270431T090000', '20271301T090000Z', '20270100T090000Z']) {
    assert.equal(start(bad), undefined, bad);
  }
  // In a named zone too.
  assert.deepEqual(readIcs(file('BEGIN:VEVENT', 'DTSTART;TZID=Europe/Athens:20270230T090000', 'END:VEVENT')), []);
});

test('at most so many events are read from one file', () => {
  const lines = ['BEGIN:VCALENDAR'];
  for (let n = 0; n < ICS_MOST + 10; n++) lines.push('BEGIN:VEVENT', `SUMMARY:${n}`, 'DTSTART:20270310T090000Z', 'END:VEVENT');
  assert.equal(readIcs(file(...lines, 'END:VCALENDAR')).length, ICS_MOST);
});

test('a reminder written as a calendar file reads back as it was', () => {
  const at = Date.UTC(2027, 0, 5, 18, 30, 0);
  const bytes = writeIcs('Bring the keys, please; and\nthe map\\', at, 'abc@erevos', Date.UTC(2026, 11, 8));
  const text = utf8Decode(bytes);
  assert.match(text, /^BEGIN:VCALENDAR\r\n/);
  assert.match(text, /\r\nUID:abc@erevos\r\n/);
  assert.match(text, /\r\nDTSTART:20270105T183000Z\r\n/);
  const [event] = readIcs(bytes);
  assert.equal(event.title, 'Bring the keys, please; and\nthe map\\');
  assert.equal(event.due, at);
});

test('an event reminds at its alarm, or at its start once the alarm has gone by, and not once it started', () => {
  const event = { title: 'x', place: '', start: 10_000, due: 4_000, allDay: false };
  assert.equal(icsDue(event, 1_000), 4_000);
  assert.equal(icsDue(event, 5_000), 10_000);
  assert.equal(icsDue(event, 10_000), null);
});

test('a time in a named zone is read in that zone, summer time too, whatever the phone is set to', () => {
  const one = (start: string) => readIcs(file('BEGIN:VEVENT', 'SUMMARY:x', start, 'END:VEVENT'))[0];
  // New York in winter (UTC-5) and in summer (UTC-4); Athens in winter (UTC+2) and in summer (UTC+3).
  assert.equal(one('DTSTART;TZID=America/New_York:20270115T090000').start, Date.UTC(2027, 0, 15, 14, 0, 0));
  assert.equal(one('DTSTART;TZID=America/New_York:20270701T090000').start, Date.UTC(2027, 6, 1, 13, 0, 0));
  assert.equal(one('DTSTART;TZID=Europe/Athens:20270110T100000').start, Date.UTC(2027, 0, 10, 8, 0, 0));
  assert.equal(one('DTSTART;TZID="Europe/Athens":20270710T100000').start, Date.UTC(2027, 6, 10, 7, 0, 0));
  // As Outlook writes them, and with a path before the name.
  assert.equal(one('DTSTART;TZID=GTB Standard Time:20270710T100000').start, Date.UTC(2027, 6, 10, 7, 0, 0));
  assert.equal(one('DTSTART;TZID=Eastern Standard Time:20270115T090000').start, Date.UTC(2027, 0, 15, 14, 0, 0));
  assert.equal(one('DTSTART;TZID=/mozilla.org/20070129_1/Europe/Athens:20270110T100000').start, Date.UTC(2027, 0, 10, 8, 0, 0));
  assert.equal(one('DTSTART;TZID=Europe/Athens:20270110T100000').zoneUnknown, undefined);
  // The alarm counts from the start in its zone.
  const [alarmed] = readIcs(file('BEGIN:VEVENT', 'DTSTART;TZID=America/New_York:20270701T090000', 'BEGIN:VALARM', 'TRIGGER:-PT30M', 'END:VALARM', 'END:VEVENT'));
  assert.equal(alarmed.due, Date.UTC(2027, 6, 1, 12, 30, 0));
});

test('as the clocks change: a time skipped is an hour later, a time shown twice is the first', () => {
  // New York goes forward on 14 March 2027 at 02:00 and back on 7 November at 02:00.
  assert.equal(zonedTime('America/New_York', 2027, 2, 14, 2, 30, 0), Date.UTC(2027, 2, 14, 7, 30, 0));
  assert.equal(zonedTime('America/New_York', 2027, 2, 14, 1, 30, 0), Date.UTC(2027, 2, 14, 6, 30, 0));
  assert.equal(zonedTime('America/New_York', 2027, 2, 14, 3, 30, 0), Date.UTC(2027, 2, 14, 7, 30, 0));
  assert.equal(zonedTime('America/New_York', 2027, 10, 7, 1, 30, 0), Date.UTC(2027, 10, 7, 5, 30, 0));
  // Athens goes forward on 28 March 2027 at 03:00 and back on 31 October at 04:00.
  assert.equal(zonedTime('Europe/Athens', 2027, 2, 28, 3, 30, 0), Date.UTC(2027, 2, 28, 1, 30, 0));
  assert.equal(zonedTime('Europe/Athens', 2027, 9, 31, 3, 30, 0), Date.UTC(2027, 9, 31, 0, 30, 0));
  assert.equal(zonedTime('Europe/Athens', 2027, 9, 31, 4, 30, 0), Date.UTC(2027, 9, 31, 2, 30, 0));
});

test('a zone the phone does not know is taken as its own time, and the event says so; all day stays the phone\'s day', () => {
  const [unknown] = readIcs(file('BEGIN:VEVENT', 'DTSTART;TZID=Mars/Olympus_Mons:20270310T090000', 'END:VEVENT'));
  assert.equal(unknown.start, new Date(2027, 2, 10, 9, 0, 0).getTime());
  assert.equal(unknown.zoneUnknown, true);
  assert.equal(zonedTime('Nowhere Standard Time', 2027, 0, 1, 0, 0, 0), null);
  // A date with no time is the phone's own day, its zone or none.
  for (const start of ['DTSTART;VALUE=DATE:20270301', 'DTSTART;TZID=America/New_York;VALUE=DATE:20270301']) {
    const [day] = readIcs(file('BEGIN:VEVENT', start, 'END:VEVENT'));
    assert.equal(day.allDay, true);
    assert.equal(day.start, new Date(2027, 2, 1).getTime());
    assert.equal(day.zoneUnknown, undefined);
  }
  // UTC stays UTC, with a zone named or not.
  const [utc] = readIcs(file('BEGIN:VEVENT', 'DTSTART;TZID=America/New_York:20270310T090000Z', 'END:VEVENT'));
  assert.equal(utc.start, Date.UTC(2027, 2, 10, 9, 0, 0));
});
