// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useSyncExternalStore } from 'react';

import { phoneFlag } from './phone-flag';

// Looking for phones nearby put to rest for a while, the switch left on: for a quarter of an hour or
// an hour, and then it looks again by itself (lib/nearby-links.ts). In memory only: Erevos closed and
// opened again looks as the switch says, so a rest can never be forgotten and last for ever. A screen
// that needs the links, Near me, still has them.

export const REST_MS = [15 * 60_000, 60 * 60_000] as const;

let until = 0;
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

const tell = () => {
  for (const listener of [...listeners]) listener();
};

/** When the rest is over, or 0 with none. */
export const restUntil = (now = Date.now()): number => (until > now ? until : 0);

/** Rests for `ms` from now, in place of a rest already on; 0 ends it. */
export function rest(ms: number): void {
  if (timer) clearTimeout(timer);
  timer = null;
  until = ms > 0 ? Date.now() + ms : 0;
  if (ms > 0)
    timer = setTimeout(() => {
      timer = null;
      until = 0;
      tell();
    }, ms);
  tell();
}

/** The phone slept past the end of a rest, its timer with it: seen as Erevos shows again. */
export function restSeen(): void {
  if (until && until <= Date.now()) rest(0);
}

/** Told as a rest starts, changes or ends. Returns how to stop. */
export function onRest(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useRest = (): number => useSyncExternalStore(onRest, () => until, () => 0);

/** Bluetooth's long range too, on the phones that have it: off until turned on, as it costs battery. */
export const farBluetooth = phoneFlag('erevos.nearby.far', false);
