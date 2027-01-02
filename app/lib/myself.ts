// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { device } from '../modules/erevos-device';
import { currentSpace } from '../lock/keys';
import { plural } from './i18n';
import { type Every } from './note-repeat';
import { addCheck, setCheck, toggleCheck } from './note-text';
import { MAX_NOTE_TEXT, addFolder, addNote, addNotes, changeFolder, changeNote, editNote, binNote, emptyBin, isDue, keepNotesForm, loadBin, loadNotesForm, noteHistory, restoreNote, setNoteCard, setNoteApart, setNotePin, isWaiting, loadFolders, loadNotes, loadNotesLook, markTold, newNoteId, onNotesCame, removeNote, saveNotesLook, setDrawing, type Note, type Binned, type NotesPlace, type NoteVersion } from '../lock/myself-data';
import type { Look } from '../theme/look';
import type { NoteColor } from './note-card';
import type { NotePin } from './note-pin';

// Chat with myself and its reminders (app/myself.tsx, and Remind me on the home screen): the open
// space's notes (lock/myself-data.ts). On Android the phone itself tells a reminder at its time,
// with Erevos closed and the space locked (modules/erevos-device, Reminders.kt), in a notice that
// says only that a reminder came: nothing of the note leaves the space. Tapped, it opens Chat with
// myself after the password. Everywhere, a reminder whose time has come shows in the chat and on its
// row at the top of the chats until the chat is opened, so it is not missed where no notice came: on
// a computer, in the web app, with notices turned off, or in another space than the one opened.
// Seen in the chat, it no longer counts in the notice, which goes once it tells of none.
// Each hidden place has its notes too, in its own Chat with myself (app/chat.tsx): the phone tells
// their reminders only where the place receives while closed (lock/hidden-keep.ts), in the same
// notice, and they show once its PIN opens it.

/** The open space's notes. */
export const myselfPlace = (): NotesPlace => ({ holder: 'space', ...currentSpace() });

/** Whose notes: a space's or a hidden place's, and whether the phone tells their reminders at their time. */
export type NotesAt = { place: NotesPlace; arm: boolean };

export const spaceNotes = (): NotesAt => ({ place: myselfPlace(), arm: true });

export { isDue, isWaiting, notesSummary } from '../lock/myself-data';
export type { Binned, Note, NoteColor, NoteVersion };

const listeners = new Set<() => void>();

/** Calls `listener` after the notes change, here or on the Chat with myself screen. */
export function onNotesChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Tells the screens that notes changed: said by the Agenda (lib/agenda-notes.ts), which changes them itself. */
export const notesMoved = (): void => changed();

function changed(): void {
  for (const listener of [...listeners]) listener();
}

// The space's notes that came from another of the account's devices (lib/devices.ts), or changed
// there: their reminders as there, told by this phone at their time too, and out of its notice once
// seen there; then the screens.
onNotesCame((_place, notes, gone) => {
  for (const note of notes) {
    if (isWaiting(note)) device?.remind?.(note.id, note.due!);
    else if (note.told) device?.seenReminders?.([note.id]);
    else if (note.due === undefined) device?.forgetReminder?.(note.id);
  }
  for (const id of gone) device?.forgetReminder?.(id);
  changed();
});

/** Asks the phone to tell the reminders still to come, again: after a backup was put back, or on another phone. Each is kept by its id, so asking twice is the same. */
export function armReminders(notes: Note[], now = Date.now()): void {
  for (const note of notes) if (isWaiting(note, now)) device?.remind?.(note.id, note.due!);
}

/** A hidden place's reminders still to come, told by the phone from now on, or no longer: its switch to receive while closed was turned on or off. */
export async function armPlaceReminders(place: NotesPlace, on: boolean, now = Date.now()): Promise<void> {
  const notes = await loadNotes(place);
  if (on) armReminders(notes, now);
  else for (const note of notes) if (isWaiting(note, now)) device?.forgetReminder?.(note.id);
}

export async function myNotes(at = spaceNotes()): Promise<Note[]> {
  return loadNotes(at.place);
}

/** Writes a note, with a photo, file or voice message, reminding at `due` when it is given. */
export async function writeNote(note: Omit<Note, 'id' | 'at'>, at = spaceNotes()): Promise<Note> {
  const kept = await addNote(at.place, { ...note, id: newNoteId(), at: Date.now() });
  if (kept.due !== undefined && at.arm) device?.remind?.(kept.id, kept.due);
  changed();
  return kept;
}

/** Keeps notes brought in from a file (lib/notes-files.ts), each by when it was written; their reminders still to come told. How many were kept. */
export async function bringNotes(notes: Omit<Note, 'id'>[], at = spaceNotes()): Promise<number> {
  const made = notes.map((note): Note => ({ ...note, id: newNoteId() }));
  const kept = await addNotes(at.place, made);
  if (at.arm) armReminders(made.slice(0, kept));
  changed();
  return kept;
}

/** Sets when a note reminds, or with null that it no longer does. */
export async function remindAt(id: string, due: number | null, at = spaceNotes()): Promise<Note | null> {
  const note = await changeNote(at.place, id, { due });
  if (due === null || !note || !at.arm) device?.forgetReminder?.(id);
  else device?.remind?.(id, due);
  changed();
  return note;
}

/** The reminders that came are seen: the chat was opened. */
export async function seenReminders(notes: Note[], now = Date.now(), at = spaceNotes()): Promise<void> {
  const due = notes.filter((note) => isDue(note, now)).map((note) => note.id);
  if (due.length === 0) return;
  const again = await markTold(at.place, due);
  device?.seenReminders?.(due);
  // Those that come again wait for their next time.
  if (at.arm) for (const note of again) device?.remind?.(note.id, note.due!);
  changed();
}

/** Changes a note's words (#231); with `edited` false (a box ticked) it is not said to be changed. */
export async function changeWords(id: string, text: string, edited = true, at = spaceNotes()): Promise<Note | null> {
  const note = await editNote(at.place, id, text, edited);
  changed();
  return note;
}

/** Ticks a note's box on `line`, or no longer, from the words kept: not said to be changed. */
export async function tickBox(id: string, line: number, at = spaceNotes()): Promise<Note | null> {
  const note = await editNote(at.place, id, (was) => toggleCheck(was, line), false);
  changed();
  return note;
}

/** Ticks the boxes ticked on the home screen (lib/note-widget.ts), from the words kept: not said to be changed. */
export async function tickFromHome(id: string, ticks: readonly { text: string; nth: number; done: boolean }[], at = spaceNotes()): Promise<Note | null> {
  const note = await editNote(at.place, id, (was) => ticks.reduce((text, one) => setCheck(text, one.text, one.nth, one.done), was), false);
  changed();
  return note;
}

/** Adds a box to a note's list, after its last one, to the words kept; null when it is gone, or holds no more. */
export async function addBox(id: string, words: string, at = spaceNotes()): Promise<Note | null> {
  let full = false;
  const note = await editNote(at.place, id, (was) => {
    const next = addCheck(was, words);
    full = next.length > MAX_NOTE_TEXT;
    return full ? was : next;
  });
  changed();
  return full ? null : note;
}

/** Changes a drawing (#231 phase Δ) to `d`, packed (lib/drawing.ts), only while it is still `from`: else NoteChangedError. */
export async function changeDrawing(id: string, d: string, from: string, at = spaceNotes()): Promise<Note | null> {
  const note = await setDrawing(at.place, id, d, from);
  changed();
  return note;
}

/**
 * Locks a note's words with a PIN (`pin`, sealed: lib/note-pin.ts), or with null takes it off, the
 * note holding `text`; `edited` when its words changed. Only as `from` says the note still is (the
 * words locked, or the lock opened): else NoteChangedError.
 */
export async function lockNote(id: string, pin: NotePin | null, text: string, edited: boolean, from: { text: string } | { pin: NotePin }, at = spaceNotes()): Promise<Note | null> {
  const note = await setNotePin(at.place, id, pin, text, edited, from);
  changed();
  return note;
}

/** The earlier versions of a note's words, on this device, the latest last. */
export function versionsOf(id: string, at = spaceNotes()): Promise<NoteVersion[]> {
  return noteHistory(at.place, id);
}

/** Deletes a note for good, not by way of the bin: an event, which has none. */
export async function deleteNote(id: string, at = spaceNotes()): Promise<void> {
  device?.forgetReminder?.(id);
  await removeNote(at.place, id);
  changed();
}

/** Puts a note in the bin, from where it can be brought back for 30 days (lock/myself-data.ts). */
export async function toBin(id: string, at = spaceNotes()): Promise<void> {
  if (await binNote(at.place, id)) device?.forgetReminder?.(id);
  changed();
}

/** The notes in the bin, the one deleted last first. */
export const notesBin = (at = spaceNotes()): Promise<Binned[]> => loadBin(at.place);

/** Brings a note back from the bin, its reminder too if it is still to come; null when it is not there. */
export async function fromBin(id: string, at = spaceNotes()): Promise<Note | null> {
  const note = await restoreNote(at.place, id);
  if (note && at.arm && isWaiting(note)) device?.remind?.(note.id, note.due!);
  changed();
  return note;
}

/** Deletes notes in the bin for good, `ids` or all. */
export async function dropBin(ids?: readonly string[], at = spaceNotes()): Promise<void> {
  await emptyBin(at.place, ids);
  changed();
}

/** Gives a note's card a colour (null: none), or pins it or not. */
export async function setCard(id: string, card: { color?: NoteColor | null; pinned?: boolean }, at = spaceNotes()): Promise<Note | null> {
  const note = await setNoteCard(at.place, id, card);
  changed();
  return note;
}

/** Whether the notes show as cards here, or as a chat. */
export const notesForm = (at = spaceNotes()): Promise<'cards' | 'chat'> => loadNotesForm(at.place);
export const setNotesForm = (form: 'cards' | 'chat', at = spaceNotes()): Promise<void> => keepNotesForm(at.place, form);

// Folders (lock/myself-data.ts): each note in one or in none; the chat shows them all, or one folder's.

/** The folders, in their order. */
export function noteFolders(at = spaceNotes()): Promise<string[]> {
  return loadFolders(at.place);
}

/** Makes a folder; its name as kept, or '' for an empty name. */
export async function makeFolder(name: string, at = spaceNotes()): Promise<string> {
  const kept = await addFolder(at.place, name);
  changed();
  return kept;
}

/** Puts a note in a folder, or with null in none. */
export async function moveNote(id: string, folder: string | null, at = spaceNotes()): Promise<void> {
  await changeNote(at.place, id, { folder });
  changed();
}

/** Sets a note apart at the top of its year (lib/timeline.ts), or no longer. */
export async function setApart(id: string, apart: boolean, at = spaceNotes()): Promise<void> {
  await setNoteApart(at.place, id, apart);
  changed();
}

/** Renames a folder, or with null removes it, its notes staying, in no folder. */
export async function renameFolder(from: string, to: string | null, at = spaceNotes()): Promise<void> {
  await changeFolder(at.place, from, to);
  changed();
}

/** The chat's own look (theme/look.ts), or null while it takes the space's. */
export function notesLook(at = spaceNotes()): Promise<Look | null> {
  return loadNotesLook(at.place);
}

/** Gives the chat a look of its own, on this device; null gives it the space's again. */
export async function setNotesLook(look: Look | null, at = spaceNotes()): Promise<void> {
  await saveNotesLook(at.place, look);
  changed();
}

/** How often a reminder comes again, in words: "Every month.", "Every 2 weeks.", … */
export function everyLabel(every: Every): string {
  const { n } = every;
  if (every.u === 'd') return plural(n, 'Every day.', 'Every {n} days.');
  if (every.u === 'w') return plural(n, 'Every week.', 'Every {n} weeks.');
  if (every.u === 'm') return plural(n, 'Every month.', 'Every {n} months.');
  return plural(n, 'Every year.', 'Every {n} years.');
}
