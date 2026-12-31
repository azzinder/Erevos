// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Which way a package goes to Android (lib/android-installer.ts, #290), apart from the phone's own
// parts so that checks run it.

import type { UpdateEdition } from './update-channel';

/** Who asks the owner: Android for a session of Erevos's own, which ends with a notice of the new
 *  version, or Android's installer screen, which ends with its Open. */
export type AskedBy = 'session' | 'screen';

let going: Promise<AskedBy> | null = null;

/**
 * By a session, or, when it cannot begin, by the installer's screen, once Erevos is in sight
 * (`inSight`): Android opens nothing for an app out of it, and does not say so (#293). A second tap
 * while the first is on its way starts no other.
 */
export function giveToAndroid(ways: { session: () => Promise<boolean>; screen: () => Promise<void>; inSight?: () => Promise<void> }): Promise<AskedBy> {
  going ??= (async (): Promise<AskedBy> => {
    if (await ways.session().catch(() => false)) return 'session';
    await ways.inSight?.();
    await ways.screen();
    return 'screen';
  })().finally(() => {
    going = null;
  });
  return going;
}

/** A package downloaded and checked for a move, as kept beside it (keepForMove): for which edition, and what it must be. */
export type KeptPackage = { to: UpdateEdition; version: string; size: number; sha256: string };

/** What is kept of the package for a move to `to`; null for none, another edition's, or not whole. */
export function readKept(text: string, to: UpdateEdition): KeptPackage | null {
  let kept: Partial<KeptPackage> | null;
  try {
    kept = JSON.parse(text) as Partial<KeptPackage> | null;
  } catch {
    return null;
  }
  if (!kept || typeof kept !== 'object' || kept.to !== to) return null;
  const { version, size, sha256 } = kept;
  // The version is part of the file's name.
  if (typeof version !== 'string' || !/^\d[\w.-]{0,40}$/.test(version)) return null;
  if (!Number.isSafeInteger(size) || size! <= 0 || typeof sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(sha256)) return null;
  return { to, version, size: size!, sha256 };
}
