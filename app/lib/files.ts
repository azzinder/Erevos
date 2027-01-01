// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Platform } from 'react-native';

import { busy } from './busy';
import { SHELL, shellFetch } from './shell';
import { webDeleteFile, webListFiles, webReadFile, webWriteFile } from './web-store';

// Files in the app's own folder, for what is too large for the OS keystore (lib/secure.ts). Only
// sealed data goes here. A write goes to a new file first and then takes the old one's place, so
// a write cut short leaves the old file whole. Text, or bytes (voice messages). On a computer the
// desktop app keeps them in its own folder the same way (lib/shell.ts), and the web app in the
// browser's storage (lib/web-store.ts).

type FileSystemModule = typeof import('expo-file-system');

function fileSystem(): FileSystemModule | null {
  if (Platform.OS === 'web') return null;
  try {
    return require('expo-file-system') as FileSystemModule;
  } catch {
    return null;
  }
}

const memory = new Map<string, string>();
// Bytes, where there is no file system: they last as long as the app is open.
const blobs = new Map<string, Uint8Array>();

const path = (name: string) => `/__file?name=${encodeURIComponent(name)}`;

/** A file of the app's is there and could not be read (the shell says so): never the same as "not written yet". */
export class FileUnreadError extends Error {
  constructor(name: string) {
    super(`The file ${name} cannot be read now`);
    this.name = 'FileUnreadError';
  }
}

const READ_TRIES = 4;
const READ_WAIT_MS = 200;

// 204: not written yet. Anything but that or the file itself: it is there and was not read (held
// by another program for a moment, as on Windows, or a disk's fault). Asked again a few times,
// and then it fails: read as null, the caller would begin empty and save the empty over the good
// file (12-21 AI-assisted security review).
async function shellRead(name: string): Promise<Response | null> {
  for (let tried = 1; ; tried++) {
    const response = await shellFetch(path(name));
    if (response.status === 204) return null;
    if (response.ok) return response;
    if (tried >= READ_TRIES) throw new FileUnreadError(name);
    await new Promise((resolve) => setTimeout(resolve, READ_WAIT_MS * tried));
  }
}

// A write the shell could not do is an error, not a write.
async function shellWrite(name: string, body: BodyInit): Promise<void> {
  const response = await shellFetch(path(name), { method: 'PUT', body });
  if (!response.ok) throw new Error(`The file ${name} could not be written`);
}

// A file is written as `name.new`, which then takes the place of `name`. On Android that is not
// one step: the library deletes `name` first and renames after it, so an app killed or a phone
// going off between the two leaves `name.new` alone, whole. Read then, it takes its place now:
// without this the file counted as never written, and what it held was lost for good (12-21
// AI-assisted security review).
type AppFile = InstanceType<FileSystemModule['File']>;

function recovered(file: AppFile, next: AppFile): AppFile {
  if (file.exists || !next.exists) return file;
  try {
    next.moveSync(file);
  } catch {
    // Read as it is, under the name it has.
    return next;
  }
  return file.exists ? file : next;
}

export async function readFile(name: string): Promise<string | null> {
  const fs = fileSystem();
  if (fs) {
    return busy('store', () => {
      const file = recovered(new fs.File(fs.Paths.document, name), new fs.File(fs.Paths.document, `${name}.new`));
      return file.exists ? file.text() : null;
    });
  }
  if (SHELL) return (await shellRead(name))?.text() ?? null;
  if (Platform.OS === 'web') {
    const value = await webReadFile(name);
    return typeof value === 'string' ? value : null;
  }
  return memory.get(name) ?? null;
}

export async function writeFile(name: string, text: string): Promise<void> {
  const fs = fileSystem();
  if (fs) {
    busy('store', () => {
      const next = new fs.File(fs.Paths.document, `${name}.new`);
      next.writeSync(text);
      next.moveSync(new fs.File(fs.Paths.document, name), { overwrite: true });
    });
    return;
  }
  if (SHELL) {
    await shellWrite(name, text);
    return;
  }
  if (Platform.OS === 'web') await webWriteFile(name, text);
  else memory.set(name, text);
}

export async function readBytes(name: string): Promise<Uint8Array | null> {
  const fs = fileSystem();
  if (fs) {
    return busy('store', () => {
      const file = recovered(new fs.File(fs.Paths.document, name), new fs.File(fs.Paths.document, `${name}.new`));
      return file.exists ? file.bytes() : null;
    });
  }
  if (SHELL) {
    const response = await shellRead(name);
    return response ? new Uint8Array(await response.arrayBuffer()) : null;
  }
  if (Platform.OS === 'web') {
    const value = await webReadFile(name);
    return value instanceof Uint8Array ? value : null;
  }
  return blobs.get(name) ?? null;
}

export async function writeBytes(name: string, bytes: Uint8Array): Promise<void> {
  const fs = fileSystem();
  if (fs) {
    busy('store', () => {
      const next = new fs.File(fs.Paths.document, `${name}.new`);
      next.writeSync(bytes);
      next.moveSync(new fs.File(fs.Paths.document, name), { overwrite: true });
    });
    return;
  }
  if (SHELL) {
    await shellWrite(name, bytes as BodyInit);
    return;
  }
  if (Platform.OS === 'web') await webWriteFile(name, bytes);
  else blobs.set(name, bytes);
}

/** The names of the files whose names start with `prefix`. */
export async function listFiles(prefix: string): Promise<string[]> {
  const fs = fileSystem();
  if (fs) {
    return new fs.Directory(fs.Paths.document)
      .list()
      .filter((entry) => entry instanceof fs.File && entry.name.startsWith(prefix) && !entry.name.endsWith('.new'))
      .map((entry) => entry.name);
  }
  if (SHELL) return (await (await shellFetch(`/__files?prefix=${encodeURIComponent(prefix)}`)).json()) as string[];
  if (Platform.OS === 'web') return webListFiles(prefix);
  return [...new Set([...memory.keys(), ...blobs.keys()])].filter((name) => name.startsWith(prefix));
}

/**
 * Which of `names` are here. On a phone each is looked for on its own, as listing a folder that
 * holds every chat's and the Collection's chunks takes long; elsewhere from one list of those
 * starting with `prefix`.
 */
export async function filesThere(names: readonly string[], prefix: string): Promise<Set<string>> {
  const fs = fileSystem();
  if (fs) {
    const folder = fs.Paths.document;
    return busy('store', () => new Set(names.filter((name) => new fs.File(folder, name).exists)));
  }
  const all = new Set(await listFiles(prefix));
  return new Set(names.filter((name) => all.has(name)));
}

// How many files' stamps are asked for at once, before the screen is let answer (fileStamps).
const STAMPS_AT_ONCE = 200;

/**
 * What tells whether each of `names`, which start with `prefix`, was written again since: its size
 * and when it was last written, as one text, by its name; none for one not here. Automatic backups
 * name again a part whose files all have the stamps they had (lock/backup.ts). In a browser and on
 * Sailfish OS, where neither is told, none at all: there no file counts as unchanged.
 */
export async function fileStamps(names: readonly string[], prefix: string): Promise<Map<string, string>> {
  const stamps = new Map<string, string>();
  const fs = fileSystem();
  if (fs) {
    for (let i = 0; i < names.length; i++) {
      // Asked on the thread the screen answers on: it answers between each STAMPS_AT_ONCE files.
      if (i > 0 && i % STAMPS_AT_ONCE === 0) await new Promise((go) => setTimeout(go, 0));
      const name = names[i];
      const file = new fs.File(fs.Paths.document, name);
      const at = file.exists ? file.lastModified : null;
      if (typeof at === 'number') stamps.set(name, `${file.size}:${at}`);
    }
    return stamps;
  }
  if (SHELL !== 'electron') return stamps;
  const response = await shellFetch(`/__files?prefix=${encodeURIComponent(prefix)}&stamps=1`);
  const listed = response.ok ? ((await response.json()) as unknown) : null;
  if (!listed || typeof listed !== 'object' || Array.isArray(listed)) return stamps;
  const wanted = new Set(names);
  for (const [name, stamp] of Object.entries(listed as Record<string, unknown>)) if (wanted.has(name) && typeof stamp === 'string') stamps.set(name, stamp);
  return stamps;
}

export async function deleteFile(name: string): Promise<void> {
  const fs = fileSystem();
  if (fs) {
    busy('store', () => {
      const file = new fs.File(fs.Paths.document, name);
      if (file.exists) file.delete();
    });
    return;
  }
  if (SHELL) {
    await shellFetch(path(name), { method: 'DELETE' });
    return;
  }
  if (Platform.OS === 'web') await webDeleteFile(name);
  memory.delete(name);
  blobs.delete(name);
}

/**
 * How many bytes are still free where these files are kept: on a phone its own storage, in a
 * browser what the browser still gives this site. Null where it is not told (the desktop app, a
 * browser that does not say): there a write finds it full.
 */
export async function freeRoom(): Promise<number | null> {
  const fs = fileSystem();
  if (fs) {
    try {
      const free = fs.Paths.availableDiskSpace;
      return typeof free === 'number' && Number.isFinite(free) && free >= 0 ? free : null;
    } catch {
      return null;
    }
  }
  if (SHELL || Platform.OS !== 'web') return null;
  const storage = (globalThis as { navigator?: { storage?: { estimate?: () => Promise<{ quota?: number; usage?: number }> } } }).navigator?.storage;
  try {
    const { quota, usage } = (await storage?.estimate?.()) ?? {};
    return typeof quota === 'number' && typeof usage === 'number' ? Math.max(0, quota - usage) : null;
  } catch {
    return null;
  }
}
