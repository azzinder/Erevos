// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { changeCalendars, loadCalendars, type NotesPlace } from '../lock/myself-data';
import { appointmentPoll } from './appointment-words';
import { followStep, saidOf } from './calendar-follow';
import type { Followed } from './calendar-links';
import { pollWords } from './chat-parts';
import { currentSpace } from '../lock/keys';
import type { Draft } from './appointment';
import { t } from './i18n';
import { OtherCalendars } from './other-calendars';

// The changes of the events sent with "Send its changes too" (lib/calendar-follow.ts), looked for as
// Erevos opens, and as the Agenda reads the calendars: each change goes to its chat once, encrypted
// as any message there. Only the open space's: nothing of a hidden place's chats is sent by itself.

const DAY = 86_400_000;

export type Missing = Followed;

type Send = (chat: string, words: string, parts: { poll: ReturnType<typeof appointmentPoll> }) => Promise<void>;

let running: Promise<Missing[]> = Promise.resolve([]);

/** Sends what changed; the events that are no longer in their calendar, for the owner to be asked about. `read`: calendars just read. */
export function followChanges(place: NotesPlace, read: OtherCalendars | undefined, send: Send, now = Date.now()): Promise<Missing[]> {
  const run = async (): Promise<Missing[]> => {
    const { followed } = await loadCalendars(place);
    if (followed.length === 0) return [];
    const calendars = read ?? new OtherCalendars(place);
    if (!read) await calendars.refresh();
    const found = new Map((await calendars.times(now - 30 * DAY, now + 400 * DAY)).map((one) => [one.of, one]));
    const missing: Missing[] = [];
    for (const one of followed) {
      const there = found.get(one.of);
      const step = followStep(one, there ? saidOf(there) : null, calendars.answered(one.of), now, t('No title'));
      const is = (f: Followed) => f.of === one.of && f.c === one.c && f.m === one.m;
      if (step.what === 'missing') missing.push(one);
      if (step.what === 'over') await changeCalendars(place, (c) => ({ ...c, followed: c.followed.filter((f) => !is(f)) }));
      if (step.what === 'send') {
        const poll = appointmentPoll(step.w);
        try {
          await send(one.c, pollWords(poll), { poll });
        } catch {
          // Not kept in its chat: as it was, so it is tried again the next time.
          continue;
        }
      }
      if (step.what === 'send' || step.what === 'note') await changeCalendars(place, (c) => ({ ...c, followed: c.followed.map((f) => (is(f) ? { ...f, said: step.said } : f)) }));
    }
    return missing;
  };
  running = running.catch(() => []).then(run);
  return running;
}

/** An event of another calendar went to `chat` from the open space, its changes to follow (components/event-sheet.tsx). */
export function followSent(from: Draft, chat: string, { i, t: title, p }: { i: string; t?: string; p?: true }): Promise<unknown> {
  const said = { start: from.at, long: from.l, allDay: !!from.a, title: from.t === t('No title') ? '' : from.t, place: from.p ?? '' };
  return from.of ? startFollowing({ holder: 'space', ...currentSpace() }, { of: from.of, c: chat, m: i, said, ...(title ? { t: title } : {}), ...(p ? { p } : {}) }) : Promise.resolve();
}

/** Its changes go no more. */
export const stopFollowing = (place: NotesPlace, one: Followed) =>
  changeCalendars(place, (c) => ({ ...c, followed: c.followed.filter((f) => !(f.of === one.of && f.c === one.c && f.m === one.m)) }));

/** An event was sent to a chat: its changes go too from now on. */
export const startFollowing = (place: NotesPlace, one: Followed) => changeCalendars(place, (c) => ({ ...c, followed: [...c.followed, one] }));
