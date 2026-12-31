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

export type FollowStep =
  | { what: 'same' | 'over' | 'missing' | 'unread' }
  /** The calendar changed in what does not go to the chat: only noted here. */
  | { what: 'note'; said: EventSaid }
  | { what: 'send'; said: EventSaid; w: Appointment };

/** What to do of one followed, from what its calendar says now (`now`: null when it is not in it, `answered` when the calendar was read). */
export function followStep(one: Followed, now: EventSaid | null, answered: boolean, at: number, untitled: string): FollowStep {
  const { said } = one;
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
