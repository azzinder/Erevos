// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { secureGet, secureSet } from './secure';

// How long Erevos may stay in the background before a space with a password locks again
// (Settings → Privacy and security → Lock and second password, «Lock again after»), for the whole phone: at once, 30 seconds (as always
// before), a minute or 5 minutes. The Collection's open files and the names of contacts follow it,
// as the phone's cover does (app/_layout.tsx); a chat's own PIN and the hidden chats keep their 30
// seconds. «At once» waits as 30 seconds did while Erevos itself picks a photo or file, and on
// Android counts only once Erevos is out of sight, never under a dialog such as a permission's.
export const RELOCK_CHOICES = [0, 30_000, 60_000, 300_000] as const;
export type RelockAfter = (typeof RELOCK_CHOICES)[number];
export const RELOCK_DEFAULT: RelockAfter = 30_000;

const KEY = 'erevos.relock';

let current: RelockAfter = RELOCK_DEFAULT;

/** A kept value read back: one of the choices, or the default for anything else. */
export function relockOf(kept: unknown): RelockAfter {
  const n = typeof kept === 'string' && /^\d+$/.test(kept) ? Number(kept) : NaN;
  return (RELOCK_CHOICES as readonly number[]).includes(n) ? (n as RelockAfter) : RELOCK_DEFAULT;
}

/** The time as last set, and the one `relockAfter` answers from now on. */
export async function loadRelockAfter(): Promise<RelockAfter> {
  current = relockOf(await secureGet(KEY).catch(() => null));
  return current;
}

/** The time as last loaded or set, in ms: RELOCK_DEFAULT before the first load. */
export const relockAfter = (): RelockAfter => current;

/** Keeps the time. Throws when the phone could not keep it. */
export async function saveRelockAfter(ms: RelockAfter): Promise<void> {
  await secureSet(KEY, String(ms));
  current = ms;
}
