// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Directory, File, FileMode, Paths, type FileHandle } from 'expo-file-system';

import { eachPiece } from './attachments';
import { folderLabel, pickFolder } from './backup-place';
import { randomBytes, toHex, utf8Encode } from './crypto';
import { secureGet, secureSet } from './secure';
import { freeName, type FileRef } from '../lock/attachment-files';

// Saving a photo or file from a chat out of Erevos, into a folder the owner picks once with
// Android's folder picker (as backups do, lib/backup-place.ts). It is written a piece at a time,
// so a large file never sits whole in memory: into the app's own cache first, as Android may close
// a folder's file while it is still being written, then copied into the folder in one go and the
// cache's copy deleted. A chat written out as text (lib/chat-export.ts) goes the same way. Once
// saved it is outside Erevos, not sealed. On a computer, save-file.web.ts.
//
// The cache's copy is not encrypted either: should Erevos stop before it is deleted (the battery
// ran out, Android stopped Erevos while it wrote), it goes as Erevos next starts, before anything
// is unlocked, and before the next save (clearUnsaved).

const FOLDER = 'erevos.save-folder';
const SAVING = 'erevos-save-';
// The cache folders being written now; any other is left over from a save that never ended.
const writing = new Set<string>();

/** Whether the folder can be changed here: on the phone, yes. */
export const CAN_CHOOSE_FOLDER = true;

/** The folder files are saved in, by name, or null if none was chosen yet. */
export async function saveFolderLabel(): Promise<string | null> {
  const folder = await secureGet(FOLDER);
  return folder ? folderLabel(folder) : null;
}

/**
 * Deletes what a save that never ended left in the cache, unencrypted: every such folder but those
 * being written now. As Erevos starts (app/_layout.tsx) and before each save. Never throws.
 */
export function clearUnsaved(): void {
  try {
    for (const entry of Paths.cache.list()) {
      if (entry instanceof Directory && entry.name.startsWith(SAVING) && !writing.has(entry.uri)) entry.delete();
    }
  } catch {
    // Tried again as Erevos next starts, and with the next save.
  }
}

// The names in the folder, or null when Android no longer lets Erevos see it.
function namesIn(folder: string): Set<string> | null {
  try {
    return new Set(new Directory(folder).list().map((entry) => entry.name));
  } catch {
    return null;
  }
}

/**
 * Saves a message's file in the folder chosen before, or asks for one first (with `choose`, or
 * when there is none, or Android no longer lets Erevos see it). Returns where it went, or null if
 * the owner went back.
 */
export function saveFile(ref: FileRef, choose = false): Promise<string | null> {
  return save(ref.name, choose, (handle) => eachPiece(ref, (piece) => handle.writeBytesSync(piece)));
}

/** Saves bytes as a file named `name`, as saveFile does (a Matrix chat's file, lib/matrix-media.ts). */
export function saveBytes(name: string, _mime: string, bytes: Uint8Array, choose = false): Promise<string | null> {
  return save(name, choose, (handle) => handle.writeBytesSync(bytes));
}

/** Saves words as a file named `name`, as saveFile does. */
export function saveText(name: string, text: string, choose = false): Promise<string | null> {
  return save(name, choose, (handle) => handle.writeBytesSync(utf8Encode(text)));
}

/** The largest file savePieces takes here. */
export const PIECES_MOST = Infinity;

/**
 * Saves a file given a piece at a time (messages carried by hand, lib/stick-chats.ts), in a folder
 * the owner picks each time, as it goes on a stick: the one photos are saved in stays as it was.
 * The first piece is asked for only once the folder is picked. Null if the owner went back.
 */
export function savePieces(name: string, pieces: AsyncIterable<Uint8Array>): Promise<string | null> {
  return save(
    name,
    true,
    async (handle) => {
      for await (const piece of pieces) handle.writeBytesSync(piece);
    },
    false,
  );
}

async function save(named: string, choose: boolean, write: (handle: FileHandle) => unknown, keep = true): Promise<string | null> {
  let folder = choose ? null : await secureGet(FOLDER);
  let taken = folder ? namesIn(folder) : null;
  if (!folder || !taken) {
    folder = await pickFolder();
    if (!folder) return null;
    if (keep) await secureSet(FOLDER, folder);
    taken = namesIn(folder) ?? new Set();
  }
  const name = freeName(named, taken);
  clearUnsaved();
  const staging = new Directory(Paths.cache, `${SAVING}${toHex(randomBytes(8))}`);
  writing.add(staging.uri);
  try {
    staging.create();
    const plain = new File(staging, name);
    plain.create();
    const handle = plain.open(FileMode.Truncate);
    try {
      await write(handle);
    } finally {
      handle.close();
    }
    await plain.copy(new Directory(folder));
  } finally {
    writing.delete(staging.uri);
    if (staging.exists) staging.delete();
  }
  return `${folderLabel(folder)}/${name}`;
}
