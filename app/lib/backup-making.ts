// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useSyncExternalStore } from 'react';

import type { Checked } from './backup-check';
import { backupProgress, backupProgressEnded } from './backup-notice';

// A backup into a folder being made (Settings → Backups → Make a backup): how far it is, and what
// came of it, kept outside the screen. So leaving the screen, or Erevos, while it is made and
// coming back shows it still going, and then how it ended, as if the screen had stayed open. A
// backup being restored says how far it is the same way (`restoring`), under Restore a backup and
// in its own notice, until Erevos closes the space to open the backup's.
//
// Only in the space it was begun in. What came of it names the backup's file and folder, and counts
// the phone's SMS and calls: a space opened after that one closed is shown none of it, nor that a
// backup is being made. So when the space closes (app/_layout.tsx closeSpace) all of it goes, and a
// backup still being made then ends unseen: what it says is kept only in the turn it began in, and
// the phone's notice that names the backup (lib/backup-notice.ts) is not shown for it either. How
// far it is shows in Android's notification area as well (backupProgress), until it ends or its
// space closes.

export interface Making {
  step: string;
  percent: number | null;
  /** A backup being restored, not made. */
  restoring?: boolean;
}

export interface MadeNote {
  text: string;
  bad: boolean;
  /** What the check right after it found (lib/backup-check.ts), and where: none where it cannot be
   *  checked. `later` where the folder is another app's, which may still be sending it on. */
  checked?: { where: string; checked: Checked; later?: boolean };
  /** Checks the same backup again (Check again), with what that needs, its key too: kept only while
   *  the space it was made in stays open, as the rest of the note is. */
  again?: () => Promise<Checked | null>;
}

export interface BackupMaking {
  making: Making | null;
  note: MadeNote | null;
}

/** What one backup says as it is made: kept while the space it began in stays open, dropped after. */
export interface BackupTold {
  making: (making: Making | null) => void;
  note: (note: MadeNote | null) => void;
  /** Whether that space is still the one open: the phone's own notice that it is done is for it too. */
  kept: () => boolean;
}

const NOTHING: BackupMaking = { making: null, note: null };
let state: BackupMaking = NOTHING;
// How far an automatic backup is (lib/backup-folder.ts runAutoBackup), as well when it was asked for
// by hand (Back up and check now): kept outside the screen too, so coming back to Backups while it
// goes shows it, not a button as if none had been asked for. Null when none is being made.
let auto: Making | null = null;
// Goes up each time a space closes.
let turn = 0;
const listeners = new Set<() => void>();

function set(next: BackupMaking): void {
  state = next;
  for (const listener of listeners) listener();
}

export function backupMaking(): BackupMaking {
  return state;
}

/** A backup begins: how far it is (null once done) and what came of it go through what this gives. */
export function beginBackupMaking(): BackupTold {
  const mine = turn;
  return {
    making: (making) => {
      if (mine !== turn) return;
      set({ ...state, making });
      if (making) backupProgress(making.step, making.percent, making.restoring === true);
      else backupProgressEnded();
    },
    note: (note) => {
      if (mine === turn) set({ ...state, note });
    },
    kept: () => mine === turn,
  };
}

/** An automatic backup begins: how far it is (null once done) goes through what this gives, in the
 *  space it began in only, as a backup made by hand does. */
export function beginAutoBackupShown(): (making: Making | null) => void {
  const mine = turn;
  return (making) => {
    if (mine !== turn) return;
    auto = making;
    for (const listener of listeners) listener();
  };
}

export function autoBackupShown(): Making | null {
  return auto;
}

export function useAutoBackupShown(): Making | null {
  return useSyncExternalStore(onBackupMaking, autoBackupShown, autoBackupShown);
}

/** What came of the last backup shows no more: the screen says something else now. */
export function clearBackupMadeNote(): void {
  if (state.note) set({ ...state, note: null });
}

/** The space closed: nothing of a backup made in it stays, and one still being made says no more. */
export function forgetBackupMaking(): void {
  turn++;
  backupProgressEnded();
  auto = null;
  if (state !== NOTHING) set(NOTHING);
  else for (const listener of listeners) listener();
}

export function onBackupMaking(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useBackupMaking(): BackupMaking {
  return useSyncExternalStore(onBackupMaking, backupMaking, backupMaking);
}
