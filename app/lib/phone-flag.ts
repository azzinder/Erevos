// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useSyncExternalStore } from 'react';

import { secureGet, secureSet } from './secure';

// A choice of this phone's, on or off, the same in every space and hidden chat, so it says nothing
// of which was open. Read once as Erevos starts, and then at once from memory; kept as '1' or '0',
// and what was never chosen, or cannot be read, is as it was first.

export type PhoneFlag = {
  /** On now. */
  on(): boolean;
  /** Reads what was kept. */
  load(): Promise<boolean>;
  /** Keeps it. Throws when the phone could not, and then nothing changed. */
  save(next: boolean): Promise<void>;
  /** Told of each change; returns how to stop. */
  watch(changed: () => void): () => void;
};

export function phoneFlag(key: string, first: boolean): PhoneFlag {
  let now = first;
  // Chosen here before what was kept came back: the choice stands.
  let chosen = false;
  const waiting = new Set<() => void>();
  const set = (next: boolean) => {
    if (next === now) return;
    now = next;
    for (const changed of [...waiting]) changed();
  };
  return {
    on: () => now,
    async load() {
      const kept = await secureGet(key).catch(() => null);
      if (!chosen) set(kept === '1' ? true : kept === '0' ? false : first);
      return now;
    },
    async save(next) {
      await secureSet(key, next ? '1' : '0');
      chosen = true;
      set(next);
    },
    watch(changed) {
      waiting.add(changed);
      return () => void waiting.delete(changed);
    },
  };
}

export const usePhoneFlag = (flag: PhoneFlag): boolean => useSyncExternalStore(flag.watch, flag.on, flag.on);
