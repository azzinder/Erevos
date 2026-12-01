// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { BARE_PART, backupPhoneCalls, backupPhoneSms, type Backup } from '../lock/backup';
import { thisPhone } from '../lock/restored';
import { callCounts } from './backup-calls';
import { smsCounts } from './backup-sms';

// What a backup says of itself once its password opened it, before anything is replaced
// (app/backup.tsx): when it was made, so one older than the chats since is not put back unawares
// (what was said after it is not in it); on this phone or another; how large it is with its
// photos, files and voice messages; and how many of the phone's SMS and calls it holds. Nothing of
// the spaces in it, each still sealed with its own password: not even how many there are, as
// nothing on the backup screen says that.

export type BackupSummary = {
  /** When it was made (ms), as it says inside, else as its name says; 0 when neither does. */
  made: number;
  /** Whether it was made on this phone; null when it does not say (one from before phones were named). */
  here: boolean | null;
  /** Its size with its parts, bytes. */
  size: number;
  /** How many of the phone's SMS and MMS it holds; null when it holds none. */
  sms: { sms: number; mms: number } | null;
  /** How many of the phone's calls and blocked numbers it holds; null when it holds none. */
  calls: { calls: number; blocked: number } | null;
};

/** When a backup was made as its name says (erevos-backup-2026-11-30-0501, lock/backup.ts backupName), on this phone's clock; 0 when it does not. */
export function madeByName(name: string): number {
  const found = /erevos-backup-(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})/.exec(name);
  if (!found) return 0;
  const [year, month, day, hour, minute] = found.slice(1).map(Number);
  const at = new Date(year, month - 1, day, hour, minute);
  // One that is no date (a month 13) is none.
  return at.getFullYear() === year && at.getMonth() === month - 1 && at.getDate() === day && at.getHours() === hour && at.getMinutes() === minute ? at.getTime() : 0;
}

/** What `backup`, opened, says of itself; `name` is its file's, as it came. */
export async function backupSummary(backup: Backup, name: string): Promise<BackupSummary> {
  const parts = backup.parts;
  const phone = parts?.phone ?? '';
  const here = phone ? phone === (await thisPhone()) : null;
  // The parts are each of one size, but those a backup made by hand does not say: about that of a full one.
  const partsSize = parts ? (parts.made ? parts.made.reduce((sum, record) => sum + record.size, 0) : parts.names.length * BARE_PART) : 0;
  const sms = backupPhoneSms(backup);
  const smsHeld = sms ? smsCounts(sms) : null;
  const calls = backupPhoneCalls(backup);
  const callsHeld = calls ? callCounts(calls) : null;
  return {
    made: parts?.at || madeByName(name),
    here,
    size: backup.size + partsSize,
    sms: smsHeld ? { sms: smsHeld.sms, mms: smsHeld.mms } : null,
    calls: callsHeld,
  };
}
