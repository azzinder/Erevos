// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { note } from '../lib/debug-log';
import { deleteFile, readBytes, readFile, writeBytes, writeFile } from '../lib/files';
import { onSpaceChange, openSpaceNumber } from './keys';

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
// Those that are one owner's alone: a page of the messages of a space, or of hidden chats of it.
// They are named only while their owner is open on the screen (ownerShown, ownersGone): named
// otherwise, they would show the notice in another space, stop its backups, and let it set aside
// a file that is not its own, all of which would say that there is another space, or hidden
// chats. Read while their owner is not open (hidden chats that receive while closed, the chats of
// another space as a chat moves there), they wait unnamed, and are named if it opens.
const owned = new Map<string, string>();
const waiting = new Map<string, string>();
const shown = new Set<string>();
const listeners = new Set<() => void>();

const told = () => {
  for (const listener of [...listeners]) listener();
};

/** The owner of a page of messages: `holder` ('space', 'hidden', 'hidden2'…) of space `space`. */
export const pageOwner = (holder: string, space: number): string => `${holder}:${space}`;

/** `owner` opened on the screen: what was found damaged of its own is named now. */
export function ownerShown(owner: string): void {
  shown.add(owner);
  let any = false;
  for (const [name, whose] of [...waiting]) {
    if (whose !== owner) continue;
    waiting.delete(name);
    damaged.add(name);
    asBytes.add(name);
    owned.set(name, owner);
    any = true;
  }
  if (any) told();
}

/** The owners `gone` picks closed (all of them with none): their own files are named no longer, nor wait to be. */
export function ownersGone(gone: (owner: string) => boolean = () => true): void {
  for (const owner of [...shown]) if (gone(owner)) shown.delete(owner);
  for (const [name, whose] of [...waiting]) if (gone(whose)) waiting.delete(name);
  let any = false;
  for (const [name, whose] of [...owned]) {
    if (!gone(whose)) continue;
    owned.delete(name);
    asBytes.delete(name);
    damaged.delete(name);
    any = true;
  }
  if (any) told();
}

// A space opened, or closed: what was another's is named no longer, and the open one's own is.
onSpaceChange((space) => {
  ownersGone();
  if (space !== undefined) ownerShown(pageOwner('space', space));
});
if (openSpaceNumber() !== undefined) shown.add(pageOwner('space', openSpaceNumber()!));

/** Names a file as there and unreadable; with `owner` (pageOwner), only while that owner is open. Owned files are kept as bytes. */
export function fileDamaged(name: string, bytes = false, owner?: string): void {
  if (owner && !shown.has(owner)) {
    waiting.set(name, owner);
    return;
  }
  if (damaged.has(name)) return;
  damaged.add(name);
  if (bytes) asBytes.add(name);
  if (owner) owned.set(name, owner);
  // A line in the log of Settings → Tests, when it is on: which kind of file, never which one (its
  // name's letters only), so that "my chats are gone" has a trace to start from.
  note('files', 'damaged', { kind: name.replace(/[^a-z-]+.*$/, '') });
  for (const listener of [...listeners]) listener();
}

/** A file read whole again, as after a restore: no longer named. */
export function fileSound(name: string): void {
  if (!damaged.delete(name)) return;
  owned.delete(name);
  asBytes.delete(name);
  waiting.delete(name);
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
