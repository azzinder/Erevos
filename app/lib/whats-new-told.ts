// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { secureGet, secureSet } from './secure';
import { VERSION_NAME } from './version-name';

// What's new told once after an update (#191): the first time Erevos opens after it was updated,
// a line from Erevos itself at the top of the chats says so, and one tap opens What's new
// (app/whats-new.tsx, lib/whats-new.ts); opened or closed with its ×, it goes until the next
// update. A new install tells nothing: what is new to it is all of it. A test build of the same
// version (another build number) tells again, as what is not out yet changes between them. The
// owner can turn it off in What's new. Kept for the phone, not the space, as the app is the phone's.

const KEY = 'erevos.whats-new-told';

/** What is kept: the version and build last told or installed (`at`, "3.0.0-rc.12#127"), and whether the line is off. */
export type Told = { at: string; off: boolean };

/** This app as kept: its version, and its build when it has one. */
export const builtAs = (version: string, build: number): string => (build > 0 ? `${version}#${build}` : version);

export function toldOf(text: string | null): Told | null {
  try {
    const v = JSON.parse(text ?? '') as { at?: unknown; off?: unknown };
    if (typeof v?.at !== 'string' || !VERSION_NAME.test(v.at.split('#')[0]) || v.at.length > 40) return null;
    return { at: v.at, off: v.off === true };
  } catch {
    return null;
  }
}

/**
 * What to do as Erevos opens: `tell` the version that runs, `keep` it quietly (a new install, or one
 * with the line off), or nothing (`same`) when it was told already.
 */
export function onOpen(kept: Told | null, version: string, build: number): 'tell' | 'keep' | 'same' {
  if (!VERSION_NAME.test(version)) return 'same';
  const now = builtAs(version, build);
  if (kept?.at === now) return 'same';
  return kept && !kept.off ? 'tell' : 'keep';
}

/** The version to tell of now, or null; a new install, or one with the line off, is kept as told. */
export async function toldNow(version: string, build: number, hasNews: boolean): Promise<string | null> {
  const kept = toldOf(await secureGet(KEY));
  const what = onOpen(kept, version, build);
  if (what === 'tell' && hasNews) return version;
  if (what !== 'same' && !(what === 'tell' && hasNews)) await secureSet(KEY, JSON.stringify({ at: builtAs(version, build), off: kept?.off ?? false }));
  return null;
}

/** The line was opened or closed: it goes until the next update. */
export async function toldSeen(version: string, build: number): Promise<void> {
  const kept = toldOf(await secureGet(KEY));
  await secureSet(KEY, JSON.stringify({ at: builtAs(version, build), off: kept?.off ?? false }));
}

/** Whether the line shows after an update (What's new). */
export async function toldOn(): Promise<boolean> {
  return !(toldOf(await secureGet(KEY))?.off ?? false);
}

export async function setToldOn(version: string, build: number, on: boolean): Promise<void> {
  const kept = toldOf(await secureGet(KEY));
  await secureSet(KEY, JSON.stringify({ at: kept?.at ?? builtAs(version, build), off: !on }));
}
