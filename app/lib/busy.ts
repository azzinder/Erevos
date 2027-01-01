// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What kept Erevos busy, for the log for testing (lib/debug-log.ts noteStall): how long its own
// work on the thread the screen answers on went to encryption, to the phone's storage, to reading
// and writing kept data as text, and to drawing. Only a kind and a time, never of what. Counted
// only while the log's looks run (lib/debug-log-run.ts); otherwise what is here runs as it is.

export type BusyKind = 'crypto' | 'store' | 'data' | 'draw';
export type Busy = Partial<Record<BusyKind, number>>;

let counting = false;
let spent: Busy = {};
// All that was counted since counting began, whatever its kind: what grew it while something else
// ran was inside that, and is not counted there again.
let sum = 0;
let round = 0;

const clock = (): number => (typeof performance === 'object' && typeof performance.now === 'function' ? performance.now() : Date.now());

/** Counts from now on, from nothing, or no more. */
export function countBusy(on: boolean): void {
  counting = on;
  spent = {};
  sum = 0;
  round += 1;
}

const nothing = () => undefined;

/** Starts work of `kind`; the function it gives ends it, once. What else was counted between is not counted in it. */
export function busyFrom(kind: BusyKind): () => void {
  if (!counting) return nothing;
  const began = clock();
  const before = sum;
  const of = round;
  let ended = false;
  return () => {
    if (ended || !counting || of !== round) return;
    ended = true;
    const own = Math.max(0, clock() - began - (sum - before));
    spent[kind] = (spent[kind] ?? 0) + own;
    sum += own;
  };
}

/** Runs `run`, counted as `kind`: the work it does before it returns, not what it waits for after. */
export function busy<T>(kind: BusyKind, run: () => T): T {
  if (!counting) return run();
  const end = busyFrom(kind);
  try {
    return run();
  } finally {
    end();
  }
}

/** What was counted since the last time, by kind (ms), and starts again from nothing. */
export function takeBusy(): Busy {
  const taken = spent;
  spent = {};
  return taken;
}
