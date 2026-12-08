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
import { ICS_BYTES, ICS_MOST, icsDue, icsNoteText, isIcs, readIcs, writeIcs } from '../lib/ics';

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
