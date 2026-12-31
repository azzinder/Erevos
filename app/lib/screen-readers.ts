// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { device } from '../modules/erevos-device';
import { phoneFlag } from './phone-flag';
import { secureGet, secureSet } from './secure';

// The apps on this phone that the owner let read the screen (Android's accessibility services,
// modules/erevos-device, Readers.kt). A screen reader for one who cannot see is one; so is most of
// what steals messages from phones, as no encryption hides what the screen shows. Erevos lists
// them (Settings, Privacy and security), and says once when one it was not told of is on. On
// Android 14 and later it can also keep its screens from those that do not say they help people
// with a disability. Nothing of this leaves the phone.

export type Reader = { id: string; name: string; reads: boolean; system: boolean; tool: boolean };

// Known to help, and to read for no one else: screen readers and voice control of Google, Samsung
// and the free TalkBack, and Erevos's own Help.
const KNOWN = new Set([
  'com.google.android.marvin.talkback',
  'com.samsung.android.accessibility.talkback',
  'com.google.android.apps.accessibility.voiceaccess',
  'com.google.android.accessibility.switchaccess',
  'com.android.talkback',
  'app.erevos.help',
]);

export const canListReaders = (): boolean => typeof device?.screenReaders === 'function';

export function readers(): Reader[] {
  try {
    return device?.screenReaders?.() ?? [];
  } catch {
    return [];
  }
}

/** One the owner should know of: it reads the screen, did not come with the phone, and is not a known help. */
export const isStrange = (one: Reader): boolean => one.reads && !one.system && !KNOWN.has(one.id);

const SAID = 'erevos.readers-said';
const MOST = 100;

const readSaid = (kept: string | null): string[] => (kept ?? '').split('\n').filter((id) => /^[\w.]{1,200}$/.test(id));

/** Those not said yet; once said (`sayKnown`), not again while they stay on. */
export async function strangers(now: readonly Reader[] = readers()): Promise<Reader[]> {
  const strange = now.filter(isStrange);
  if (strange.length === 0) return [];
  const said = new Set(readSaid(await secureGet(SAID).catch(() => null)));
  return strange.filter((one) => !said.has(one.id));
}

/** Kept as said: those on now, so one turned off and on again is said again. */
export async function sayKnown(now: readonly Reader[] = readers()): Promise<void> {
  await secureSet(SAID, now.filter(isStrange).map((one) => one.id).slice(0, MOST).join('\n'));
}

/** Android 14 and later: Erevos's screens kept from those that do not say they are a help. Off until turned on. */
export const shutReaders = phoneFlag('erevos.readers-shut', false);
export const canShutReaders = (): boolean => {
  try {
    return device?.shutReadersCan?.() === true;
  } catch {
    return false;
  }
};

export async function setShutReaders(on: boolean): Promise<void> {
  await shutReaders.save(on);
  device?.shutReaders?.(on);
}

export const openReaders = (): boolean => {
  try {
    return device?.openReaders?.() === true;
  } catch {
    return false;
  }
};
