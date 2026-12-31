// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Appointment } from './appointment';
import type { CalendarTime } from './ics-calendar';
import type { EventSaid, Followed } from './calendar-links';

// An event of another calendar sent to a chat with "Send its changes too" (his word of 12-31): what
// became of it since, and what of that goes to the chat. A title the owner changed before sending,
// and a place left out, never go with a change. One missing from its calendar is only said missing:
// its owner is asked before the chat is told it is cancelled, as a calendar not read whole must
// not cancel anything. Self-contained on purpose, so it can run under plain Node for checks.

const MINUTE = 60_000;
const DAY = 86_400_000;

export const saidOf = (one: Pick<CalendarTime, 'start' | 'long' | 'allDay' | 'title' | 'place'>): EventSaid => ({ start: one.start, long: one.long, allDay: one.allDay, title: one.title, place: one.place });

/**
 * Where a followed event is now among the times its calendar has. One time of an event that comes
 * again is known by when it first was to be, so a change of the whole event, its hour or its day,
 * gives each of its times another name: it is then the one on that day, or, when no time of it is
 * left on that weekday and hour, the nearest within three days. One of many that was only taken out
 * is not found: the others are where they were.
 */
export function nowIn<F extends { of: string; start: number }>(one: Pick<Followed, 'of' | 'said'>, all: readonly F[]): F | undefined {
  const exact = all.find((f) => f.of === one.of);
  if (exact) return exact;
  const name = one.of.slice(0, one.of.lastIndexOf('|') + 1);
  const was = new Date(one.said.start);
  const far = (f: F) => Math.abs(f.start - one.said.start);
  const near = all.filter((f) => f.of.startsWith(name) && !f.of.slice(name.length).includes('|')).sort((a, b) => far(a) - far(b));
  const sameDay = near.find((f) => new Date(f.start).toDateString() === was.toDateString());
  if (sameDay) return sameDay;
  const stays = near.some((f) => {
    const d = new Date(f.start);
    return d.getDay() === was.getDay() && d.getHours() === was.getHours() && d.getMinutes() === was.getMinutes();
  });
  return !stays && near[0] && far(near[0]) <= 3 * DAY ? near[0] : undefined;
}

const alike = (a: EventSaid, b: EventSaid) => a.start === b.start && a.long === b.long && a.allDay === b.allDay && a.title === b.title && a.place === b.place;

export type FollowStep =
  | { what: 'same' | 'over' | 'missing' | 'unread' }
  /** The calendar changed in what does not go to the chat: only noted here. */
  | { what: 'note'; said: EventSaid }
  | { what: 'send'; said: EventSaid; w: Appointment };

/** What to do of one followed, from what its calendar says now (`now`: null when it is not in it, `answered` when the calendar was read). */
export function followStep(one: Followed, now: EventSaid | null, answered: boolean, at: number, untitled: string): FollowStep {
  const { said, no } = one;
  // As the chat was told again: a change once not sent is asked of anew, should it come back.
  if (now && no && alike(now, said)) return { what: 'note', said: now };
  if (now && no && alike(now, no)) return { what: Math.max(now.start + now.long * MINUTE, said.start + said.long * MINUTE) < at - DAY ? 'over' : 'same' };
  if (!now) {
    if (said.start + said.long * MINUTE < at - DAY) return { what: 'over' };
    return { what: answered ? 'missing' : 'unread' };
  }
  const moved = now.start !== said.start || now.long !== said.long || now.allDay !== said.allDay;
  const named = now.title !== said.title;
  const placed = now.place !== said.place;
  if (!moved && !named && !placed) return { what: said.start + said.long * MINUTE < at - DAY ? 'over' : 'same' };
  if (!moved && (!named || one.t !== undefined) && (!placed || one.p)) return { what: 'note', said: now };
  return {
    what: 'send',
    said: now,
    w: {
      i: one.m,
      t: ((one.t ?? now.title) || untitled).slice(0, 120),
      at: now.start,
      l: Math.min(now.long, 28 * 1440),
      ...(now.allDay ? { a: true as const } : {}),
      ...(!one.p && now.place ? { p: now.place } : {}),
      ...(now.start !== said.start ? { o: said.start } : {}),
      f: true,
      u: true,
    },
  };
}
