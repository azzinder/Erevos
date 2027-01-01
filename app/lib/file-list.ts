// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { busy } from './busy';

// What is in the app's own folder on a phone (lib/files.ts). Directory.list() asks of each file, one
// by one and on the thread the screen answers on, what it is, makes an object of it and asks that its
// name: with the thousands of chunks the chats and the Collection keep there, each list held the
// whole app still, at every unlock too, as the camera's notes are looked for (lock/camera-drop.ts).
// expo-file-system's older call gives only the names, read away from that thread. The folders there
// (maps, speech, translate) come along with it: none is named as a file of Erevos's is.

/** What is used of expo-file-system here. */
export type PhoneFolder = typeof import('expo-file-system');
/** The names in the folder at an address. */
export type Names = (folder: string) => Promise<string[]>;

/** Up to how many files are looked for one by one: each asks the phone on the thread the screen answers on. */
const ONE_BY_ONE = 32;

/** The names of the files that start with `prefix`, those still being written left out. */
export async function namesStarting(fs: PhoneFolder, names: Names, prefix: string): Promise<string[]> {
  const folder = fs.Paths.document;
  let all: string[];
  try {
    all = await names(folder.uri);
  } catch {
    // Where the older call is not there, or fails: the slow way.
    all = busy('store', () =>
      folder
        .list()
        .filter((entry) => entry instanceof fs.File)
        .map((entry) => entry.name),
    );
  }
  return all.filter((name) => name.startsWith(prefix) && !name.endsWith('.new'));
}

/** Which of `wanted`, which start with `prefix`, are there: a few each looked for on its own, more from one list. */
export async function namesThere(fs: PhoneFolder, names: Names, wanted: readonly string[], prefix: string): Promise<Set<string>> {
  if (wanted.length <= ONE_BY_ONE) {
    const folder = fs.Paths.document;
    return busy('store', () => new Set(wanted.filter((name) => new fs.File(folder, name).exists)));
  }
  const all = new Set(await namesStarting(fs, names, prefix));
  return new Set(wanted.filter((name) => all.has(name)));
}
