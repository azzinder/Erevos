// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// For the log for testing (#220): what Erevos does from the moment a password or a fingerprint
// opened the space that waited behind the password screen, counted for a few seconds. How many
// times the home screen, its rows and the space's screens were drawn and for how long, when the
// password screen was gone, which of the space's own kept values were read and how long reading
// them kept Erevos busy, and when nothing else could run. Numbers, and the names code gives (a
// drawing's, a kept value's file); nothing of a chat, and nothing of hidden chats. Nothing is
// counted outside that moment.

type Counting = {
  round: number;
  began: number;
  /** What was drawn or done, by name: how many times, and for how long in all (ms). */
  drew: Map<string, { n: number; ms: number }>;
  /** The space's kept values read: how many, for how long in all (ms), and the longest ones. */
  reads: { n: number; ms: number; longest: { name: string; ms: number }[] };
  /** When the root was first drawn for this opening. */
  rootAt: number | null;
  /** Whether the password screen's going was said already. */
  shown: boolean;
};

let counting: Counting | null = null;
let rounds = 0;

// A name the log keeps as a field (lib/debug-log.ts takes small letters, digits and hyphens only:
// a field named otherwise never reaches it, as `homeMs` did not in the first test build with it).
const NAME = /^[a-z][a-z0-9-]{0,19}$/;
/** At most this many names are counted, so a mistake cannot fill a line of the log. */
const NAMES_MOST = 8;
/** A kept value whose reading kept Erevos busy this long (ms) or longer is named. */
export const READ_LONG_MS = 50;
/** At most this many readings are named, the longest first. */
const READS_MOST = 3;

/**
 * The space behind the password screen was just opened (at `began`): what is drawn, read and done
 * is counted from now. Says which opening this is, for unlockCounted.
 */
export function unlockCounts(began = Date.now()): number {
  rounds += 1;
  counting = { round: rounds, began, drew: new Map(), reads: { n: 0, ms: 0, longest: [] }, rootAt: null, shown: false };
  return rounds;
}

/**
 * `what` (a short name in small letters, said by code: `rows`, `screens`) was drawn or done once
 * more, and it took this long (ms). Counted only right after a fast unlock.
 */
export function unlockDrew(what: string, ms = 0): void {
  if (!counting || !NAME.test(what) || what.endsWith('-ms') || what === 'ms' || what === 'reads') return;
  const was = counting.drew.get(what);
  if (!was && counting.drew.size >= NAMES_MOST) return;
  counting.drew.set(what, { n: (was?.n ?? 0) + 1, ms: (was?.ms ?? 0) + Math.max(0, ms) });
}

/** The home screen was drawn once, and it took this long (ms). */
export function homeDrew(ms: number): void {
  unlockDrew('home', ms);
}

/** How many times the home screen was drawn since the space opened, and for how long in all (ms). */
export function homeDraws(): { draws: number; ms: number } {
  const home = counting?.drew.get('home');
  return home ? { draws: home.n, ms: Math.round(home.ms) } : { draws: 0, ms: 0 };
}

/**
 * One of the open space's own kept values (`name`, its file's: lock/sealed-file.ts) was read, and
 * reading it kept Erevos busy this long (ms), the waits for the phone's storage not counted.
 * Counted only right after a fast unlock; a hidden chat's value is never told here.
 */
export function unlockRead(name: string, ms: number): void {
  if (!counting) return;
  const reads = counting.reads;
  const took = Math.max(0, ms);
  reads.n += 1;
  reads.ms += took;
  if (took < READ_LONG_MS || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(name)) return;
  reads.longest.push({ name, ms: Math.round(took) });
  reads.longest.sort((a, b) => b.ms - a.ms);
  reads.longest.length = Math.min(reads.longest.length, READS_MOST);
}

/** The kept values whose reading took READ_LONG_MS or longer since the space opened, the longest first. */
export function unlockReads(): { name: string; ms: number }[] {
  return counting ? counting.reads.longest.map((read) => ({ ...read })) : [];
}

/** The root was drawn (at `now`): the first time since the space opened is kept, for unlockShown. */
export function unlockRootDrawn(now = Date.now()): void {
  if (counting && counting.rootAt === null) counting.rootAt = now;
}

/**
 * The password screen is gone and the space's screens show (at `now`): how long after the space
 * opened (`ms`), and how long the drawing that took it away lasted, from the root down (`render`).
 * Said once for an opening; null after that, and when nothing is counted.
 */
export function unlockShown(now = Date.now()): { ms: number; render: number } | null {
  if (!counting || counting.shown) return null;
  counting.shown = true;
  return { ms: Math.max(0, now - counting.began), render: Math.max(0, now - (counting.rootAt ?? now)) };
}

/**
 * What was counted since the space opened, as the log's fields: `home` and `home-ms` always, each
 * other name with its `-ms` when it took any time, and the kept values read (`reads`, `read-ms`).
 */
export function unlockCount(): Record<string, number> {
  const fields: Record<string, number> = { home: 0, 'home-ms': 0 };
  if (!counting) return { ...fields, reads: 0, 'read-ms': 0 };
  for (const [what, { n, ms }] of counting.drew) {
    fields[what] = n;
    if (what === 'home' || ms > 0) fields[`${what}-ms`] = Math.round(ms);
  }
  return { ...fields, reads: counting.reads.n, 'read-ms': Math.round(counting.reads.ms) };
}

/**
 * Opening `round` was counted long enough. Ends the counting only while it is still that opening's:
 * locked and opened again meanwhile, the next opening counts its own, and this one's time coming
 * must not end it, or it would say that nothing was drawn (FABLE! ν1). Whether it was still its own.
 */
export function unlockCounted(round: number): boolean {
  if (counting?.round !== round) return false;
  counting = null;
  return true;
}

/** How often unlockGaps is told the time (ms): about a frame. */
export const GAP_EVERY_MS = 16;
/** Nothing running for this long (ms) or longer is kept as a gap. */
export const GAP_MS = 150;
/** At most this many gaps are kept. */
const GAPS_MOST = 6;

/**
 * Finds when Erevos could run nothing else, from `began` and for `span` ms: told the time every
 * `every` ms by a timer (`seen`), a telling that comes `least` ms late or more is a gap, kept with
 * when it began after `began` (`from`) and how long it lasted (`ms`). A telling after `span` is
 * not kept: Erevos left and come back says nothing of it being busy.
 */
export function unlockGaps(began: number, span: number, every = GAP_EVERY_MS, least = GAP_MS): { seen: (now: number) => void; found: () => { from: number; ms: number }[] } {
  const found: { from: number; ms: number }[] = [];
  let last = began;
  return {
    seen(now) {
      if (now - last - every >= least && now - began <= span && found.length < GAPS_MOST) found.push({ from: Math.max(0, last - began), ms: now - last });
      last = now;
    },
    found: () => found.map((gap) => ({ ...gap })),
  };
}
