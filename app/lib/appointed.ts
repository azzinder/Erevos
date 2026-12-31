// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { changeCalendars, loadCalendars, loadNotes, putNote, removeNote, type NotesPlace } from '../lock/myself-data';
import { currentSpace } from '../lock/keys';
import { device } from '../modules/erevos-device';
import { appointedId, dropEvent, putBack, ringFor } from './agenda-notes';
import { agreedOf, appointedNote, knownOf, onAppointed, type Appointed, type Told } from './appointment';
import { notesMoved } from './myself';

// An appointment agreed in a chat goes into the Agenda of the place the chat is in, open or hidden
// (his word of 12-31), and out of it once it no longer holds: worked out each time from all of its
// messages, so an answer told twice, late, or by another of the account's devices ends the same.
// An event of another calendar sent with its changes to follow (lib/calendar-follow.ts) shows in
// its sender's Agenda from there already, and makes no second one.

export async function keepAppointed({ place, chat, messages }: Told<NotesPlace>, now = Date.now(), arm = place.holder === 'space'): Promise<void> {
  const i = messages[0]?.w.i;
  if (!i) return;
  const id = appointedId(chat, i);
  const kept = (await loadNotes(place)).find((note) => note.id === id) ?? null;
  const holds = agreedOf(messages, kept?.ev);
  // What is left in the chat says nothing of it.
  if (holds === undefined) return;
  if (!holds) {
    if (!kept) return;
    device?.forgetReminder?.(id);
    await removeNote(place, id);
    notesMoved();
    return;
  }
  if (holds.from === '' && (await loadCalendars(place)).followed.some((one) => one.m === i && one.c === chat)) return;
  const note = await putNote(place, id, (was) => {
    const next = appointedNote(chat, holds.w, was, now, knownOf(messages, holds, was?.ev));
    const same = was && was.text === next.text && (was.due ?? 0) + (was.ev?.b ?? 0) * 60_000 === next.due + next.ev.b * 60_000 && was.ev?.l === next.ev.l && was.ev?.p === next.ev.p && was.ev?.h === next.ev.h;
    return same ? null : { ...(was?.folder ? { folder: was.folder } : {}), ...next };
  });
  if (!note) return;
  // One shown in the open Agenda moves there too.
  if (note.ev?.o) await putBack({ place, arm }, note);
  else ringFor(note, id, arm);
  notesMoved();
}

/**
 * A contact's chat moved from `from` to `to`, as into hidden chats: what the Agenda of `from` holds
 * of it goes along, with the name and reminder given to it, and nothing of it stays there. The
 * calendars an event was sent from are the other place's own: its changes go no more.
 */
export async function moveAppointed(from: NotesPlace, to: NotesPlace, chat: string, messages: readonly Appointed[]): Promise<void> {
  // Another space tells its own reminders once it opens.
  const arm = to.holder === 'space' && currentSpace().space === to.space;
  const going = (await loadNotes(from)).filter((note) => note.ev?.c === chat);
  for (const note of going) {
    const { id, at: _at, v: _v, o: _o, folder: _folder, ev, ...rest } = note;
    const { o: _open, ...kept } = ev!;
    // Put in first and taken out after, as the chat itself is (lock/move-chat.ts).
    const put = await putNote(to, id, () => ({ ...rest, ev: kept }));
    await dropEvent({ place: from, arm: true }, id);
    if (put) ringFor(put, id, arm);
  }
  await changeCalendars(from, (c) => (c.followed.some((one) => one.c === chat) ? { ...c, followed: c.followed.filter((one) => one.c !== chat) } : c));
  for (const i of new Set(messages.map((m) => m.w.i))) await keepAppointed({ place: to, chat, messages: messages.filter((m) => m.w.i === i) }, Date.now(), arm);
  notesMoved();
}

let running: Promise<unknown> = Promise.resolve();
/** From the start of Erevos: each told after the other. */
export function startAppointed(): void {
  onAppointed<NotesPlace>((told) => {
    running = running.then(() => keepAppointed(told)).catch(() => undefined);
  });
}
/** Once all told is kept, for checks. */
export const appointedSettled = (): Promise<unknown> => running;
