// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { listFiles, readFile, writeFile } from '../lib/files';

// Every key of Erevos is in the OS keystore (lib/secure.ts). Should the keystore lose them, as
// some phones do after a system update, or give back nothing for an entry it can no longer open
// (the library then deletes that entry), Erevos read "no lock, no space" and began as on its very
// first start, over the encrypted files still there, saying nothing (12-21 AI-assisted security
// review). So a small file, outside the keystore, says two things only: that a space was made here
// (`set`), and that the password lock is on (`lock`). Neither is a secret: the lock screen and the
// app's files show as much. A start that finds no lock and no space while this file says there
// was one is not a first start: the keys are lost, the owner is told, and nothing is written until
// they choose (components/moved-out.tsx KeysLost). A wipe says "none" here before it deletes the keys.

const NAME = 'erevos-start';
const PAGES = 'erevos-page-';

export type StartMark = { set: boolean; lock: boolean };

export async function startMark(): Promise<StartMark | null> {
  try {
    const kept = JSON.parse((await readFile(NAME)) ?? 'null') as Partial<StartMark> | null;
    return kept && typeof kept === 'object' ? { set: kept.set === true, lock: kept.lock === true } : null;
  } catch {
    return null;
  }
}

let writes: Promise<void> = Promise.resolve();

/** Keeps what changed of the mark; written only when it differs. Never fails its caller. */
export function markStart(patch: Partial<StartMark>): Promise<void> {
  writes = writes
    .then(async () => {
      const before = await startMark();
      const next = { set: before?.set ?? false, lock: before?.lock ?? false, ...patch };
      if (before && before.set === next.set && before.lock === next.lock) return;
      await writeFile(NAME, JSON.stringify(next));
    })
    .catch(() => undefined);
  return writes;
}

/**
 * Whether the keys were lost: a start with no lock (`locked` false) and no first space kept
 * (`first` true), on a phone where a space was made or the lock was on. Without the mark, as on an
 * Erevos from before it: when pages of messages are still there.
 */
export async function keysLost(locked: boolean, first: boolean): Promise<boolean> {
  if (locked) return false;
  const mark = await startMark();
  if (mark) return mark.lock || (mark.set && first);
  if (!first) return false;
  return (await listFiles(PAGES).catch(() => [])).length > 0;
}
