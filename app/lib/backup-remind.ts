// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { loadCloudBackup } from './backup-cloud';
import { loadAutoBackup } from './backup-folder';
import { loadDriveBackup } from './google-drive';
import { endRestoring } from '../lock/restored';
import { secureGet, secureSet } from './secure';

// A word on the home screen when no backup was made for REMIND_AFTER (#132): one made by hand, or
// automatic, to a folder, a server or Google Drive. One tap opens Backups; **Not now** says it again
// after LATER. Kept on the device, beside automatic backups' own (lib/backup-folder.ts), never in a
// space: when one was last made, since when this phone counts, and until when it is quiet.

/** No backup for this long: a word on the home screen. */
export const REMIND_AFTER = 14 * 24 * 3600_000;
/** **Not now**: quiet this long. */
export const LATER = 3 * 24 * 3600_000;
const KEY = 'erevos.backup-remind';

export type Remind = { made: number; since: number; later: number };

const listeners = new Set<() => void>();

async function load(now: number): Promise<Remind> {
  try {
    const value = JSON.parse((await secureGet(KEY)) ?? 'null') as Partial<Remind> | null;
    if (value && typeof value.since === 'number') return { made: typeof value.made === 'number' ? value.made : 0, since: value.since, later: typeof value.later === 'number' ? value.later : 0 };
  } catch {
    // Read anew below.
  }
  // Counted from the first look: a phone just set up is not told at once.
  const fresh = { made: 0, since: now, later: 0 };
  await secureSet(KEY, JSON.stringify(fresh)).catch(() => undefined);
  return fresh;
}

async function save(value: Remind) {
  await secureSet(KEY, JSON.stringify(value));
  listeners.forEach((listener) => listener());
}

/** A backup was made, by hand or by itself, now. */
export async function backupMade(now = Date.now()): Promise<void> {
  // A restore cut off is no more to be said: what the phone holds now is what was kept.
  await endRestoring().catch(() => undefined);
  const was = await load(now);
  await save({ ...was, made: Math.max(was.made, now), later: 0 });
}

/** Quiet for LATER. */
export async function remindLater(now = Date.now()): Promise<void> {
  await save({ ...(await load(now)), later: now + LATER });
}

/** Whether to say it: the newest backup, any way, older than REMIND_AFTER, and not asked to wait. `last` the newest one known elsewhere. */
export function remindDue(value: Remind, last: number, now: number): number | null {
  const newest = Math.max(value.made, last);
  const from = Math.max(newest, value.since);
  if (now < value.later || now - from < REMIND_AFTER) return null;
  // How many days since the last backup, or since this phone counts when there is none.
  return Math.floor((now - (newest || value.since)) / (24 * 3600_000));
}

/** Days with no backup, when the home screen should say it; null when not. */
export async function backupReminder(now = Date.now()): Promise<number | null> {
  const value = await load(now);
  const [auto, cloud, drive] = await Promise.all([loadAutoBackup().catch(() => null), loadCloudBackup().catch(() => null), loadDriveBackup().catch(() => null)]);
  return remindDue(value, Math.max(auto?.last ?? 0, cloud?.last ?? 0, drive?.last ?? 0), now);
}

export function onBackupRemind(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
