// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { changeCalendars, loadCalendars, type NotesPlace } from '../lock/myself-data';
import { appointmentPoll } from './appointment-words';
import { followStep, nowIn, saidOf } from './calendar-follow';
import type { EventSaid, Followed } from './calendar-links';
import { pollWords, type Poll } from './chat-parts';
import type { Appointment, Draft } from './appointment';
import { t } from './i18n';
import { OtherCalendars } from './other-calendars';

// The changes of the events sent with "Send its changes too" (lib/calendar-follow.ts), looked for as
// Erevos opens, and as the Agenda reads the calendars: each change goes to its chat once, encrypted
// as any message there. Only the open space's go by themselves. Of an event sent from hidden chats
// the owner is asked, as those chats open (components/calendar-asks.tsx, his word of 12-31): who
// can change their calendar must not make a hidden chat send. What was sent there, and to whom, is
// kept only inside them.

const DAY = 86_400_000;

export type Missing = Followed;

/** A change of an event sent, not sent yet: what its chat would be told (`w`), and what the calendar says now. */
export type Change = { one: Followed; w: Appointment; said: EventSaid; of: string };

export type SendChange = (chat: string, words: string, parts: { poll: Poll }) => Promise<void>;

let running: Promise<unknown> = Promise.resolve();
// One look after the other: two at once would send a change twice.
function inTurn<T>(run: () => Promise<T>): Promise<T> {
  const mine = running.catch(() => undefined).then(run);
  running = mine;
  return mine;
}

const is = (one: Followed) => (f: Followed) => f.of === one.of && f.c === one.c && f.m === one.m;
const edit = (place: NotesPlace, one: Followed, to: (f: Followed) => Followed | null) =>
  changeCalendars(place, (c) => ({ ...c, followed: c.followed.flatMap((f) => (is(one)(f) ? (to(f) ?? []) : [f])) }));

const told = (place: NotesPlace, one: Followed, of: string, said: EventSaid) => edit(place, one, ({ no: _no, ...f }) => ({ ...f, of, said }));

async function look(place: NotesPlace, read: OtherCalendars | undefined, now: number): Promise<{ changed: Change[]; missing: Missing[] }> {
  const { followed } = await loadCalendars(place);
  const changed: Change[] = [];
  const missing: Missing[] = [];
  if (followed.length === 0) return { changed, missing };
  const calendars = read ?? new OtherCalendars(place);
  if (!read) await calendars.refresh();
  const found = await calendars.times(now - 30 * DAY, now + 400 * DAY);
  for (const one of followed) {
    const there = nowIn(one, found);
    const step = followStep(one, there ? saidOf(there) : null, calendars.answered(one.of), now, t('No title'));
    const of = there?.of ?? one.of;
    if (step.what === 'missing') missing.push(one);
    if (step.what === 'over') await edit(place, one, () => null);
    if (step.what === 'note') await told(place, one, of, step.said);
    if (step.what === 'send') changed.push({ one, w: step.w, said: step.said, of });
  }
  return { changed, missing };
}

async function sendOne(place: NotesPlace, { one, w, said, of }: Change, send: SendChange): Promise<void> {
  const poll = appointmentPoll(w);
  await send(one.c, pollWords(poll), { poll });
  await told(place, one, of, said);
}

/** Sends what changed; the events that are no longer in their calendar, for the owner to be asked about. `read`: calendars just read. */
export function followChanges(place: NotesPlace, read: OtherCalendars | undefined, send: SendChange, now = Date.now()): Promise<Missing[]> {
  return inTurn(async () => {
    const { changed, missing } = await look(place, read, now);
    // One not kept in its chat stays as it was, so it is tried again the next time.
    for (const change of changed) await sendOne(place, change, send).catch(() => undefined);
    return missing;
  });
}

/** What changed or is gone, sending nothing: for a hidden place, whose owner is asked. */
export const changesToAsk = (place: NotesPlace, read?: OtherCalendars, now = Date.now()): Promise<{ changed: Change[]; missing: Missing[] }> => inTurn(() => look(place, read, now));

/** The owner said yes. Throws when it was not kept in its chat: asked again then. */
export const sendChange = (place: NotesPlace, change: Change, send: SendChange): Promise<void> => inTurn(() => sendOne(place, change, send));

/** The owner said no: this change is not asked of again, a later one is. */
export const leaveChange = (place: NotesPlace, { one, said }: Change): Promise<unknown> => edit(place, one, (f) => ({ ...f, no: said }));

/** An event of another calendar went to `chat` from the Agenda of `place`, its changes to follow (components/event-sheet.tsx). */
export function followSent(place: NotesPlace, from: Draft, chat: string, { i, t: title, p }: { i: string; t?: string; p?: true }): Promise<unknown> {
  const said = { start: from.at, long: from.l, allDay: !!from.a, title: from.t === t('No title') ? '' : from.t, place: from.p ?? '' };
  return from.of ? startFollowing(place, { of: from.of, c: chat, m: i, said, ...(title ? { t: title } : {}), ...(p ? { p } : {}) }) : Promise.resolve();
}

/** Its changes go no more. */
export const stopFollowing = (place: NotesPlace, one: Followed) => edit(place, one, () => null);

/** An event was sent to a chat: its changes go too from now on. */
export const startFollowing = (place: NotesPlace, one: Followed) => changeCalendars(place, (c) => ({ ...c, followed: [...c.followed, one] }));
