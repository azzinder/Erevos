// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { note } from '../lib/debug-log';
import { deleteFile, readBytes, readFile, writeBytes, writeFile } from '../lib/files';

// A sealed file (sealed-file.ts) that is there and cannot be read is not an empty one: read as
// empty, the next save would write random values over every other space's and hidden chat's value
// in it, and the automatic backups after it would keep the emptied state until the good backups
// are gone (12-21 AI-assisted security review). So such a file is named here, nothing is saved
// over it, no automatic backup runs, and the home screen says so (components/backup-banner.tsx)
// until a backup is restored, or its owner chooses to start that file anew: it is then set aside
// under DAMAGED, never deleted.

/** The end of the name a damaged file is set aside under. */
export const DAMAGED = '.damaged';

const damaged = new Set<string>();
// Those kept as bytes, not text (a page of messages, history.ts): set aside as bytes too.
const asBytes = new Set<string>();
const listeners = new Set<() => void>();

/** Names a file as there and unreadable. */
export function fileDamaged(name: string, bytes = false): void {
  if (damaged.has(name)) return;
  damaged.add(name);
  if (bytes) asBytes.add(name);
  // A line in the log of Settings → Tests, when it is on: which kind of file, never which one (its
  // name's letters only), so that "my chats are gone" has a trace to start from.
  note('files', 'damaged', { kind: name.replace(/[^a-z-]+.*$/, '') });
  for (const listener of [...listeners]) listener();
}

/** A file read whole again, as after a restore: no longer named. */
export function fileSound(name: string): void {
  if (!damaged.delete(name)) return;
  for (const listener of [...listeners]) listener();
}

/** The files found there and unreadable since Erevos started. */
export function damagedFiles(): string[] {
  return [...damaged].sort();
}

export function onDamagedFiles(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Sets every damaged file aside, as it is, and lets Erevos start each anew: its owner's choice. */
export async function startDamagedAnew(): Promise<void> {
  for (const name of damagedFiles()) {
    if (asBytes.delete(name)) {
      const raw = await readBytes(name).catch(() => null);
      if (raw !== null) await writeBytes(name + DAMAGED, raw).catch(() => undefined);
    } else {
      const raw = await readFile(name).catch(() => null);
      if (raw !== null) await writeFile(name + DAMAGED, raw).catch(() => undefined);
    }
    await deleteFile(name);
    fileSound(name);
  }
}
