// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useSyncExternalStore } from 'react';

// What this phone sent and received by each way since Erevos was opened (Settings, Server and
// networks, Your network; components/net-count.tsx): bytes as the ways carry them, encrypted, counted
// here in memory and nowhere else. Closed, Erevos forgets them; nothing of it is kept or sent, and
// it says nothing of whom a message was for.

export type CountedWay = 'server' | 'tor' | 'nostr' | 'nearby' | 'lora';
export type Counted = { up: number; down: number };
export const COUNTED: readonly CountedWay[] = ['server', 'tor', 'nostr', 'nearby', 'lora'];

const nothing = (): Record<CountedWay, Counted> => ({ server: { up: 0, down: 0 }, tor: { up: 0, down: 0 }, nostr: { up: 0, down: 0 }, nearby: { up: 0, down: 0 }, lora: { up: 0, down: 0 } });

let now = nothing();
let since = Date.now();
const waiting = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;

// At most twice a second, however much comes: a file is thousands of pieces.
function told() {
  if (timer || waiting.size === 0) return;
  timer = setTimeout(() => {
    timer = null;
    now = { ...now };
    for (const one of [...waiting]) one();
  }, 500);
}

const good = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** `up` bytes sent and `down` received by `way`. */
export function counted(way: CountedWay, up: number, down: number): void {
  const was = now[way];
  was.up += good(up);
  was.down += good(down);
  told();
}

export const countsNow = (): Readonly<Record<CountedWay, Readonly<Counted>>> => now;
export const countedSince = (): number => since;

/** From nothing again: asked for on the page, and as a space closes (components/call-host.tsx), so the next says nothing of it. */
export function forgetCounts(): void {
  now = nothing();
  since = Date.now();
  for (const one of [...waiting]) one();
}

function watch(changed: () => void): () => void {
  waiting.add(changed);
  return () => void waiting.delete(changed);
}

export const useCounts = () => useSyncExternalStore(watch, countsNow, countsNow);
