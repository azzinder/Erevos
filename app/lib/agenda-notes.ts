// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { toHex, sha256Bytes, utf8Encode } from './crypto';
import { currentSpace } from '../lock/keys';
import { addNotes, changeEvent, loadNotes, newNoteId, putNote, removeNote, type EventChange, type Note, type NotesPlace } from '../lock/myself-data';
import { device } from '../modules/erevos-device';
import { importPlan, type BroughtIn } from './calendar-found';
import { t } from './i18n';
import { isWaiting, notesMoved, myselfPlace, type NotesAt } from './myself';

// The Agenda's events as notes (lock/myself-data.ts): written, moved, deleted and put back, each
// with its reminder told by the phone at its new time and no longer at the old one. An event of a
// hidden place may show in the open space's Agenda too, only as "Busy" or under a name its owner
// typed (Note.ev.o): a note of the open space's own, which says nothing of where it came from, and
// which moves and goes with the hidden one whenever that is changed with the place open.

const here = (): NotesAt => ({ place: myselfPlace(), arm: true });

/** The phone tells a note's reminder at its time, or no longer. */
export function ringFor(note: Note | null, id: string, arm: boolean): void {
  if (note && arm && isWaiting(note)) device?.remind?.(id, note.due!);
  else device?.forgetReminder?.(id);
}

const hidden = (place: NotesPlace) => place.holder !== 'space';
// The open space a hidden place is of, while it is the one open.
const openOf = (place: NotesPlace): NotesPlace | null => {
  try {
    return hidden(place) && currentSpace().space === place.space ? myselfPlace() : null;
  } catch {
    return null;
  }
};

/** Keeps a new event. */
export async function writeEvent(at: NotesAt | undefined, event: Omit<Note, 'id' | 'at'>): Promise<Note> {
  const { place, arm } = at ?? here();
  const note = await putNote(place, newNoteId(), () => event);
  ringFor(note, note!.id, arm);
  notesMoved();
  return note!;
}

/** Changes an event; the note as it was, to put back, or null when it is gone. */
export async function editEvent(at: NotesAt | undefined, id: string, change: EventChange): Promise<Note | null> {
  const { place, arm } = at ?? here();
  const done = await changeEvent(place, id, change);
  if (!done) return null;
  ringFor(done.is, id, arm);
  await follow(place, done.is).catch(() => undefined);
  notesMoved();
  return done.was;
}

/** Puts an event back as it was: moved, changed or deleted. */
export async function putBack(at: NotesAt | undefined, was: Note): Promise<void> {
  const { place, arm } = at ?? here();
  const { id, at: _at, v: _v, o: _o, ...rest } = was;
  const note = await putNote(place, id, () => rest);
  ringFor(note, id, arm);
  if (note) await follow(place, note).catch(() => undefined);
  notesMoved();
}

/** Deletes an event; the note it was. */
export async function dropEvent(at: NotesAt | undefined, id: string): Promise<Note | null> {
  const { place } = at ?? here();
  device?.forgetReminder?.(id);
  const gone = await removeNote(place, id);
  const open = gone?.ev?.o ? openOf(place) : null;
  if (gone?.ev?.o && open) {
    device?.forgetReminder?.(gone.ev.o);
    await removeNote(open, gone.ev.o);
  }
  notesMoved();
  return gone;
}

// The open space's note of a hidden event, at the hidden one's time. Deleted there by its owner, it
// stays deleted: a change here does not bring it back, only putting back or asking anew does.
async function follow(place: NotesPlace, note: Note, name?: string): Promise<void> {
  const open = note.ev?.o ? openOf(place) : null;
  if (!open || note.due === undefined) return;
  const { due, every, again, told, ev } = note;
  const shown = await putNote(open, ev!.o!, (now) => {
    if (!now && name === undefined) return null;
    return { text: name ?? now!.text, due, ...(every ? { every } : {}), ...(again ? { again } : {}), ...(told ? { told } : {}), ev: { b: ev!.b, ...(ev!.l ? { l: ev!.l } : {}), ...(ev!.a ? { a: true as const } : {}), ...(ev!.q ? { q: true as const } : {}) } };
  });
  ringFor(shown, ev!.o!, true);
}

/** Shows a hidden place's event in the open space's Agenda too, as `name` or "Busy" (''), or no longer (null). */
export async function showInOpen(at: NotesAt, note: Note, name: string | null): Promise<void> {
  const open = openOf(at.place);
  if (!open || !note.ev) return;
  if (name === null) {
    const { o: id, ...ev } = note.ev;
    if (!id) return;
    device?.forgetReminder?.(id);
    await removeNote(open, id);
    await changeEvent(at.place, note.id, { ev });
  } else {
    const id = note.ev.o ?? newNoteId();
    const done = await changeEvent(at.place, note.id, { ev: { ...note.ev, o: id } });
    if (done) await follow(at.place, done.is, name.trim().slice(0, 120) || t('Busy'));
  }
  notesMoved();
}

/** The name a hidden event has in the open Agenda now, or null when it is not there. */
export async function nameInOpen(at: NotesAt, note: Note): Promise<string | null> {
  const open = note.ev?.o ? openOf(at.place) : null;
  if (!open) return null;
  return (await loadNotes(open)).find((one) => one.id === note.ev!.o)?.text ?? null;
}

/** The id of the note an appointment makes, the same on each of the account's devices, told once or twice. */
export const appointedId = (chat: string, i: string): string => toHex(sha256Bytes(utf8Encode(`erevos appointment|${chat}|${i}`))).slice(0, 16);

/** A short mark of what an event was brought in from: the same each time, and not what it is. */
export const originMark = (of: string): string => toHex(sha256Bytes(utf8Encode(`erevos calendar|${of}`))).slice(0, 32);

/** Brings events in: new ones added, those brought in before changed where the calendar changed them, none twice. */
export async function bringEvents(at: NotesAt | undefined, came: readonly BroughtIn[]): Promise<{ added: number; changed: number; same: number; full: number }> {
  const { place, arm } = at ?? here();
  const now = Date.now();
  const plan = importPlan(await loadNotes(place), came);
  const made = plan.add.map((one): Note => ({ ...one, id: newNoteId(), at: now, ...(one.due <= now && !one.every ? { told: true as const } : {}) }));
  const added = made.length > 0 ? await addNotes(place, made) : 0;
  for (const note of made.slice(0, added)) ringFor(note, note.id, arm);
  for (const { id, to } of plan.change) {
    const done = await changeEvent(place, id, { text: to.text, due: to.due, every: to.every ?? null, again: null, ev: to.ev, ...(to.due <= now && !to.every ? { told: true } : {}) });
    if (done) ringFor(done.is, id, arm);
  }
  notesMoved();
  return { added, changed: plan.change.length, same: plan.same, full: made.length - added };
}
