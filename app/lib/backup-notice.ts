// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A backup made by hand (app/backup.tsx) can take minutes: when it is done, a notice says so, as
// the owner may have left the screen (modules/erevos-device Backups.kt), with its size in all, the
// files beside it with it, as the screen says it too. On a locked phone it says only that Erevos
// has a notice. Nothing on a computer, or in a build before it. While one is being made, another
// notice shows how far it is (backupProgress).

import { leftMinutes, secondsLeft, stepText, type EtaTrack } from './backup-eta';
import { plural, t } from './i18n';
import { device } from '../modules/erevos-device';

/** Says that the backup `name`, with `parts` files beside it, `total` with them, was saved in `folder`. */
export function tellBackupMade(name: string, total: string, folder: string, parts = 0): void {
  tell(
    parts > 0
      ? plural(parts, '{name} and {n} file beside it, {total} in all, are saved in {folder}.', '{name} and {n} files beside it, {total} in all, are saved in {folder}.', { name, total, folder })
      : t('{name} ({size}) is saved in {folder}.', { name, size: total, folder }),
  );
}

/** Says that a backup of `total` in all went to `server`. */
export function tellBackupSent(server: string, total: string): void {
  tell(t('A backup of {total} in all went to {server}.', { total, server }));
}

// While a backup is being made, by hand or by itself, into a folder, to a server or to Google Drive,
// or restored, a quiet notice with a bar shows how far it is (Backups.kt progress), as the backup
// screen does, and goes when it ends: so it can be followed with Erevos in the background. Only once it went on
// for SHOW_AFTER, so one that ends within a few seconds, as most automatic ones do, comes and goes
// unseen as before; then as it changes, at most once each EVERY, as Android drops a notice changed
// faster, and each KEEP_UP all the same, as Android takes it away by itself a few minutes after
// the last, should Erevos stop meanwhile.
const SHOW_AFTER = 3_000;
const EVERY = 1_000;
const KEEP_UP = 60_000;
let pace = { showAfter: SHOW_AFTER, every: EVERY };

type Progress = { step: string; percent: number | null; restoring: boolean };
let latest: Progress | null = null;
let shown: Progress | null = null;
let began = 0;
let shownAt = 0;
let shownMinute: number | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
// Where the step shown began, for about how long it still takes (lib/backup-eta.ts).
const eta: { current: EtaTrack | null } = { current: null };

/** For the checks: how soon the notice shows, and how often it may change; null for the usual. */
export function setBackupProgressPace(set: { showAfter: number; every: number } | null): void {
  pace = set ?? { showAfter: SHOW_AFTER, every: EVERY };
}

/** A backup is being made, or restored (`restoring`): `step` says what it does now, in the app's words, and `percent` how far it is, null while not known. */
export function backupProgress(step: string, percent: number | null, restoring = false): void {
  if (!device?.showBackupProgress) return;
  latest = { step, percent, restoring };
  if (timer) return;
  began = Date.now();
  shown = null;
  eta.current = null;
  timer = setInterval(showProgress, pace.every);
  // Nothing waits for it to end, as Node does not in the checks.
  (timer as unknown as { unref?: () => void }).unref?.();
}

function showProgress(): void {
  const now = Date.now();
  if (!latest || now - began < pace.showAfter) return;
  const left = secondsLeft(eta, latest.step, latest.percent, now);
  // A new guess of the time left shows when its words change, as often as the percent may.
  const minute = left === null ? null : leftMinutes(left);
  if (shown && shown.step === latest.step && shown.percent === latest.percent && shown.restoring === latest.restoring && shownMinute === minute && now - shownAt < KEEP_UP) return;
  shown = latest;
  shownAt = now;
  shownMinute = minute;
  const { step, percent, restoring } = latest;
  try {
    device?.showBackupProgress?.(restoring ? t('Restoring the backup…') : t('Making the backup…'), stepText(step, percent, left), percent ?? -1, t('Backup progress'));
  } catch {
    // A notice is a courtesy: the backup screen shows it too.
  }
}

/** The backup ended, or the space it was made in by hand closed: its notice goes. */
export function backupProgressEnded(): void {
  if (!timer) return;
  clearInterval(timer);
  timer = null;
  latest = null;
  if (!shown) return;
  shown = null;
  try {
    device?.endBackupProgress?.();
  } catch {
    // As above.
  }
}

function tell(text: string): void {
  try {
    device?.tellBackup?.(t('Backup made'), text, t('Backups'));
  } catch {
    // A notice is a courtesy: the backup screen says it too.
  }
}
