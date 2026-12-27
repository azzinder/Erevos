// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { checkedWhole, checkProblem, type Checked } from './backup-check';
import { toCome } from './backup-clock';
import { t } from './i18n';

// What the card at the top of Backups says (app/backup.tsx, components/backup-health.tsx): the last
// automatic backup known to be there, when and where, whether it is older than it should be, and
// what went wrong last, before any of the choices under it. Only what the phone already keeps is
// read: when each place last took one (lib/backup-folder.ts, lib/backup-cloud.ts,
// lib/google-drive.ts) and what the last check of it found (lib/backup-check.ts).

/** One place automatic backups go to: when it last took one (0 if never), why it last could not,
 *  and the last check of it. */
export type BackupPlace = { where: 'folder' | 'server' | 'drive'; last: number; error: string; checked: Checked | null };

/** `off`: there are no automatic backups. Otherwise the newest backup that is confirmed (`at`, 0 if
 *  none, in `where`), and `problem`, '' when nothing is wrong: `none` made yet, `ok`, `late` (older
 *  than automatic backups should leave it, or, with `at` 0, made while the clock was ahead, so when
 *  is not known), or `failed` (the last one, or the check after it). */
export type BackupHealth =
  | { kind: 'off' }
  | { kind: 'none' | 'ok' | 'late' | 'failed'; at: number; where: BackupPlace['where'] | null; problem: string };

const DAY = 24 * 3600 * 1000;

/** How old the newest backup may get before it is late: twice what was chosen, a day at least, as
 *  one is made only while Erevos is open. `every` in days. */
export const lateAfter = (every: number): number => Math.max(2 * every, 1) * DAY;

// A place's backup counts unless the last check of it, made since, did not find it whole.
const confirmed = (place: BackupPlace): number =>
  place.checked && place.checked.at >= place.last && !checkedWhole(place.checked) ? 0 : place.last;

/**
 * The health of automatic backups: `auto` is null when they are off, else how often (`every`, days)
 * and why the last one failed (''), with every place they go to.
 */
export function backupHealth(auto: { every: number; error: string } | null, places: readonly BackupPlace[], now = Date.now()): BackupHealth {
  if (!auto) return { kind: 'off' };
  let at = 0;
  let where: BackupPlace['where'] | null = null;
  // One made while the clock was ahead: when is not known, so it is never "all is well" (#281).
  let unknown = false;
  for (const place of places) {
    const last = confirmed(place);
    if (toCome(last, now)) unknown = true;
    else if (last > at) {
      at = last;
      where = place.where;
    }
  }
  const failed = auto.error || places.find((place) => place.error)?.error || '';
  const unwhole = places.find((place) => place.checked && !checkedWhole(place.checked))?.checked;
  const problem = failed
    ? t('The last one failed: {error} Erevos tries again next time it opens.', { error: failed })
    : unwhole
      ? checkProblem(unwhole)
      : '';
  const kind = problem ? 'failed' : !at ? (unknown ? 'late' : 'none') : now - at > lateAfter(auto.every) ? 'late' : 'ok';
  return { kind, at, where, problem };
}

/** What a backup holds, in a line: every space, and the phone's SMS and calls where they go in too. */
export function coverageLine(sms: boolean, calls: boolean): string {
  if (sms && calls) return t('It holds every space, with its chats, photos and files, and the phone’s SMS and calls.');
  if (sms) return t('It holds every space, with its chats, photos and files, and the phone’s SMS.');
  if (calls) return t('It holds every space, with its chats, photos and files, and the phone’s calls.');
  return t('It holds every space, with its chats, photos and files.');
}
