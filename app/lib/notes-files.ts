// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { keepFile, MAX_FILE, readFile, bytesSource, type Source } from './attachments';
import { t } from './i18n';
import { breathe, jexOf, markdownZipOf, MAX_NOTES_FILE, notesFileKind, NotesFileError, readJex, readMarkdown, readMarkdownZipInParts, type NoteIn, type NoteOut, type Reading } from './joplin';
import { isShownPicture, notesPageOf } from './notes-page';
import { bringNotes, myNotes, type Note, type NotesAt } from './myself';
import { MAX_NOTES } from '../lock/myself-data';
import { utf8Decode, utf8Encode } from './crypto';
import { drawingName, drawingSvg, unpackDrawing } from './drawing';
import { CLEAN_MOST, cleanImage, photoSize } from './photo';
import { deleteChunks } from '../lock/attachment-files';

// Chat with myself's notes out to a file and in from one (#231, lib/joplin.ts): out as a Joplin
// export (.jex), a .zip of Markdown, or one web page (lib/notes-page.ts), saved where the owner picks (lib/save-file.ts), all notes or
// a folder's; in from a .jex, a .zip of Markdown, or one Markdown file. Once out, the file is not
// encrypted: anyone who has it reads the notes. Photos and files go with their notes, up to
// MAX_OUT_FILES together; past that, and a note locked with a PIN of its own and a voice message,
// they stay in Erevos and are counted. A drawing goes as a picture (SVG). In, each photo or file is encrypted as a note's is, a photo
// first cleaned of where, when and with what it was taken, as every photo is.

/** How much the photos and files going out with their notes may be together, as the file is made whole. */
export const MAX_OUT_FILES = 100 * 1000 * 1000;
/** The same for a web page, where they are a third larger and a browser opens them all at once. */
export const MAX_PAGE_PHOTOS = 50 * 1000 * 1000;

/** A file of notes made: its name, type and bytes, how many notes are in it, and how many stayed in Erevos. */
export type NotesFile = { name: string; mime: string; bytes: Uint8Array; count: number; left: number };

const day = (at: number) => new Date(at).toISOString().slice(0, 10);

/**
 * The notes (a folder's, with `folder`) as a file of `kind`; null when there is none to put in it.
 * The web page has the photos and drawings, no other files, and not the Agenda's events, as the Timeline.
 */
export async function notesFile(kind: 'jex' | 'md' | 'page', folder: string | null, at?: NotesAt, now = Date.now()): Promise<NotesFile | null> {
  const all = (await myNotes(at)).filter((note) => (folder === null || note.folder === folder) && !(kind === 'page' && note.ev));
  const most = kind === 'page' ? MAX_PAGE_PHOTOS : MAX_OUT_FILES;
  const out: NoteOut[] = [];
  let left = 0;
  let files = 0;
  for (const note of all) {
    if (note.pin || note.voice) {
      left++;
      continue;
    }
    let file: NoteOut['file'];
    if (note.file && !note.file.from && files + note.file.size <= most && (kind !== 'page' || isShownPicture(note.file.mime))) {
      const bytes = await readFile(note.file).catch(() => null);
      if (bytes) {
        files += bytes.length;
        file = { name: note.file.name, mime: note.file.mime, bytes };
      }
    }
    // A drawing goes as a picture (SVG) with its words: out there it is not drawn again, only seen.
    const strokes = note.d ? unpackDrawing(note.d) : null;
    if (strokes) {
      const bytes = utf8Encode(drawingSvg(strokes));
      if (files + bytes.length <= most) {
        files += bytes.length;
        file = { name: drawingName(note.at, 'svg'), mime: 'image/svg+xml', bytes };
      } else {
        left++;
        if (!note.text) continue;
      }
    }
    if (note.file && !file) {
      // Its photo or file not with it: the note goes only if it has words, and counts as left.
      left++;
      if (!note.text) continue;
    }
    out.push({ id: note.id, at: note.at, text: note.text, ...(note.e !== undefined ? { e: note.e } : {}), ...(note.due !== undefined && !note.told ? { due: note.due } : {}), ...(note.folder ? { folder: note.folder } : {}), ...(note.hl ? { hl: note.hl } : {}), ...(file ? { file } : {}) });
  }
  if (out.length === 0) return null;
  const noFolder = t('Chat with myself');
  const stem = `${folder ?? noFolder} ${day(now)}`.replace(/[\\/:*?"<>|]/g, ' ');
  if (kind === 'page') return { name: `${stem}.html`, mime: 'text/html', bytes: notesPageOf(out, folder ?? noFolder, now), count: out.length, left };
  return kind === 'jex'
    ? { name: `${stem}.jex`, mime: 'application/x-tar', bytes: jexOf(out, noFolder, now), count: out.length, left }
    : { name: `${stem}.zip`, mime: 'application/zip', bytes: markdownZipOf(out, noFolder), count: out.length, left };
}

/** How much of a picked file is read at once, with a breath between. */
const READ_PART = 4 * 1000 * 1000;

// The file whole, a part at a time: how far it is goes to `progress` (0 to 1), Cancel heard between parts.
async function readAll(source: Source, signal?: AbortSignal, progress?: (part: number) => void): Promise<Uint8Array> {
  if (source.size > MAX_NOTES_FILE) throw new NotesFileError(t('This file is too large: 200 MB at most.'));
  const all = new Uint8Array(source.size);
  for (let at = 0; at < source.size; ) {
    const part = await source.read(at, Math.min(READ_PART, source.size - at));
    if (part.length === 0) throw new NotesFileError(t('Not a Joplin export (.jex) nor Markdown (.md, .zip).'));
    all.set(part, at);
    at += part.length;
    progress?.(at / source.size);
    await breathe(signal);
  }
  return all;
}

/** What came in from a file: notes kept, photos or files too large to keep left out, and notes that did not fit (MAX_NOTES). */
export type NotesIn = { kept: number; left: number; full: number };

// How far a file coming in is, by its steps: read, opened, its photos and files kept, the notes added.
const READ = 0.3;
const OPENED = 0.5;
const FILES = 0.97;

/**
 * Brings in the notes of a picked file (`name`, `source`): a .jex, a .zip of Markdown, or a Markdown file.
 * Throws NotesFileError for any other. A part at a time, with a breath between: how far it is goes to
 * `reading.progress` (0 to 1); once `reading.signal` is aborted it stops (NotesStopped) and nothing of the
 * file stays, until its notes are being added, which is done whole.
 */
export async function bringNotesFile(name: string, source: Source, at?: NotesAt, reading: Reading = {}): Promise<NotesIn> {
  const { signal } = reading;
  const say = (part: number) => reading.progress?.(Math.min(1, Math.max(0, part)));
  const head = await source.read(0, Math.min(source.size, 512));
  const kind = notesFileKind(name, head);
  if (!kind) throw new NotesFileError(t('Not a Joplin export (.jex) nor Markdown (.md, .zip).'));
  say(0);
  const bytes = await readAll(source, signal, (part) => say(part * READ));
  let notes: NoteIn[];
  try {
    notes =
      kind === 'jex'
        ? readJex(bytes)
        : kind === 'zip'
          ? await readMarkdownZipInParts(bytes, { signal, progress: (part) => say(READ + part * (OPENED - READ)) })
          : readMarkdown(name, utf8Decode(bytes));
  } catch (error) {
    if (error instanceof NotesFileError) throw new NotesFileError(t('Not a Joplin export (.jex) nor Markdown (.md, .zip).'));
    throw error;
  }
  say(OPENED);
  await breathe(signal);
  // Only as many as there is room for: the photos and files of the others are not kept at all.
  const room = Math.max(0, MAX_NOTES - (await myNotes(at)).length);
  const over = Math.max(0, notes.length - room);
  if (over > 0) notes = notes.slice(0, room);
  const made: Omit<Note, 'id'>[] = [];
  let left = 0;
  try {
    for (let i = 0; i < notes.length; i++) {
      const note = notes[i];
      let file: Note['file'];
      if (note.file) {
        if (note.file.bytes.length > MAX_FILE) {
          left++;
          if (!note.text) continue;
        } else {
          // A photo goes in as every photo does, without what it says besides its picture (where, when,
          // the phone: lib/photo.ts); one of a kind not cleaned here (HEIC, say) comes in as a file, as it is.
          const clean = note.file.mime.startsWith('image/') && note.file.bytes.length <= CLEAN_MOST ? cleanImage(note.file.bytes) : null;
          file = clean
            ? await keepFile(bytesSource(clean), { name: note.file.name, mime: note.file.mime, kind: 'photo', ...(photoSize(clean) ?? {}) })
            : await keepFile(bytesSource(note.file.bytes), { name: note.file.name, mime: note.file.mime, kind: 'file' });
        }
      }
      made.push({ at: note.at, text: note.text, ...(note.folder ? { folder: note.folder } : {}), ...(note.due !== undefined ? { due: note.due } : {}), ...(file ? { file } : {}) });
      if (note.file || i % 100 === 99) {
        say(OPENED + ((i + 1) / notes.length) * (FILES - OPENED));
        await breathe(signal);
      }
    }
  } catch (error) {
    // Stopped, or a file not kept: the photos and files kept so far go, as the notes never came.
    for (const note of made) if (note.file) await deleteChunks(note.file.id, note.file.count).catch(() => undefined);
    throw error;
  }
  say(FILES);
  const kept = made.length > 0 ? await bringNotes(made, at) : 0;
  // Past the most notes there can be: the files of those not kept go too.
  for (const note of made.slice(kept)) if (note.file) await deleteChunks(note.file.id, note.file.count).catch(() => undefined);
  say(1);
  return { kept, left, full: over + made.length - kept };
}
