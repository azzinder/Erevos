// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { AppState } from 'react-native';

import { addListWidget, CAN_LIST_NOTE, clearListNote, heardListTicks, listNote, onListTick, setListNote } from '../modules/erevos-widget';
import { keepNotesWidget, loadNotesWidget } from '../lock/myself-data';
import { onLangChange, t } from './i18n';
import { myNotes, onNotesChanged, spaceNotes, tickFromHome, type Note, type NotesAt } from './myself';
import { dropListNotes } from './list-note';
import { notePaint, titled } from './note-card';

// A note of Chat with myself on the phone's home screen (#314, modules/erevos-widget
// NoteListWidget.kt): a list ticked there without opening Erevos, or any note with words. Only the
// one its owner chose, after being told that whoever sees the screen reads it and that its words
// stay on the phone with no password; never one locked with a PIN, nor one of hidden chats.
//
// What shows there is a copy. Which space it is of is kept in that space's own notes
// (lock/myself-data.ts `widget`), never beside the copy, so the phone does not tell how many spaces
// there are, and another space open leaves it alone. While its space is open, the copy follows the
// note, and what was ticked there goes into the note, by the words of each box: ticked while Erevos
// was closed, it waits there. The note deleted, locked or emptied, the copy goes at once.

/** What the widget shows, its colours with it: always the dark ones, as it stands on any wallpaper. */
export type ListFace = {
  id: string;
  title: string;
  /** Its lines: a box ticked or not (`done`), or words with none. */
  rows: { text: string; done?: boolean }[];
  /** The words of a note with no boxes. */
  words: string;
  top: string;
  foot: string;
  edge: string;
  ink: string;
  soft: string;
  /** What a screen reader says of a box. */
  ticked: string;
  open: string;
};

/** The most lines and letters kept there. */
export const MAX_ROWS = 60;
const MAX_LINE = 200;
const MAX_WORDS = 1500;

const plain = (text: string, most: number) => (text.length > most ? `${text.slice(0, most).trimEnd()}…` : text);

/** Whether a note can go on the home screen: one with words, not locked, no event, and of no hidden chats. */
export const canShowHome = (note: Note, at?: NotesAt): boolean => CAN_LIST_NOTE && (at?.place.holder ?? 'space') === 'space' && !note.pin && !note.ev && note.text.trim() !== '';

export function listFace(note: Note): ListFace {
  const { title, parts } = titled(note.text);
  const boxes = parts.some((part) => part.kind === 'check');
  const rows = boxes
    ? parts
        .flatMap((part): ListFace['rows'] => (part.kind === 'check' ? [{ text: part.text.trim(), done: part.done }] : part.text.split('\n').filter((line) => line.trim()).map((text) => ({ text: plain(text.trim(), MAX_LINE) }))))
        .slice(0, MAX_ROWS)
    : [];
  const words = boxes ? '' : plain(parts.map((part) => (part.kind === 'item' ? `• ${part.text}` : part.text)).join('\n').trim(), MAX_WORDS);
  const paint = note.c ? notePaint(note.c, 'dark') : { top: '#1B2130', foot: '#151A27', edge: '#343C4F', ink: '#FFFFFF', soft: '#C6CDDA' };
  return { id: note.id, title: plain(title, MAX_LINE), rows, words, ...paint, ticked: t('Ticked'), open: t('Not ticked') };
}

/** A note asked to be put there, whose widget is not there yet, is let go of after so long: the phone's question was not answered. */
export const ASKED_MS = 2 * 60_000;

let turn: Promise<unknown> = Promise.resolve();
const inTurn = <T>(run: () => Promise<T>): Promise<T> => {
  const next = turn.then(run, run);
  turn = next.catch(() => undefined);
  return next;
};

/** Brings the home screen's note and the open space's together: what was ticked there into the note, then the note as it is there. */
export const syncNoteWidget = (now = Date.now): Promise<void> => inTurn(() => sync(now()));

async function sync(now: number): Promise<void> {
  if (!CAN_LIST_NOTE) return;
  const at = spaceNotes();
  const mine = await loadNotesWidget(at.place);
  if (!mine) return;
  const there = listNote();
  // First what was ticked there, also when the note is there no more.
  const ticks = (there?.ticks ?? []).filter((one) => one.id === mine);
  const find = async () => (await myNotes(at)).find((note) => note.id === mine);
  let note = await find();
  if (ticks.length > 0) {
    if (note && canShowHome(note, at)) {
      await tickFromHome(mine, ticks, at);
      note = await find();
    }
    heardListTicks(mine, Math.max(...ticks.map((one) => one.n)));
  }
  // Taken off the home screen, or another space's note put in its place.
  if (there?.id !== mine) {
    await keepNotesWidget(at.place, null);
    return;
  }
  const drop = async () => {
    clearListNote();
    await keepNotesWidget(at.place, null);
  };
  if (!there.placed) {
    if (Math.abs(now - there.at) > ASKED_MS) await drop();
    return;
  }
  if (!note || !canShowHome(note, at)) {
    await drop();
    return;
  }
  setListNote(JSON.stringify(listFace(note)));
}

/** Puts a note on the home screen, its owner having said yes; in place of the one there now, if any. */
export const putOnHome = (note: Note): Promise<'shown' | 'asked' | 'no'> =>
  inTurn(async () => {
    const at = spaceNotes();
    if (!canShowHome(note, at)) return 'no';
    // Said to be this space's first: the copy is never there with no space that answers for it.
    const was = await loadNotesWidget(at.place);
    await keepNotesWidget(at.place, note.id);
    const how = addListWidget(JSON.stringify(listFace(note)));
    if (how === 'no') await keepNotesWidget(at.place, was);
    // The phone's question not answered, the copy goes once its time is over, not only when Erevos is next looked at.
    if (how === 'asked') setTimeout(() => void syncNoteWidget().catch(() => undefined), ASKED_MS + 1000);
    return how;
  });

/** Takes the note off the home screen; the widget stays, saying how to put one. */
export const takeOffHome = (): Promise<void> =>
  inTurn(async () => {
    // What was ticked there and not heard of yet goes into the note first: none of its words stay behind.
    await sync(Date.now());
    const at = spaceNotes();
    const mine = await loadNotesWidget(at.place);
    if (mine && listNote()?.id === mine) clearListNote();
    await keepNotesWidget(at.place, null);
  });

/**
 * Other spaces are about to stop opening (app/security.tsx: the second password or the lock goes):
 * a note there that is not the open space's goes, with what was ticked on it. The copy does not say
 * whose it is, so that of a space that still opens goes too, and is put there again from it. Before
 * the password goes: cut short between the two, no space is left behind with its note in sight.
 */
export const dropOthersNote = (): Promise<void> =>
  inTurn(async () => {
    if (CAN_LIST_NOTE) dropListNotes(await loadNotesWidget(spaceNotes().place));
  });

/** The note of the open space that is on the home screen, or null. */
export async function noteOnHome(): Promise<string | null> {
  if (!CAN_LIST_NOTE) return null;
  const mine = await loadNotesWidget(spaceNotes().place);
  return mine && listNote()?.id === mine ? mine : null;
}

/** Whether another note is there now, which this one would take the place of. */
export const homeTaken = (id: string): boolean => {
  const there = listNote();
  return !!there?.id && there.placed && there.id !== id;
};

/** While a space is open (app/_layout.tsx): follows its note there. */
export function startNoteWidget(): () => void {
  if (!CAN_LIST_NOTE) return () => undefined;
  let waiting: ReturnType<typeof setTimeout> | null = null;
  const look = () => void syncNoteWidget().catch(() => undefined);
  // Several changes one after another are one look.
  const soon = () => {
    if (waiting) clearTimeout(waiting);
    waiting = setTimeout(look, 300);
  };
  look();
  const offs = [onNotesChanged(soon), onListTick(look), onLangChange(soon)];
  const shown = AppState.addEventListener('change', (state) => state === 'active' && soon());
  return () => {
    if (waiting) clearTimeout(waiting);
    offs.forEach((off) => off());
    shown.remove();
  };
}
