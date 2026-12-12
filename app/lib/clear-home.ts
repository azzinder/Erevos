// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The home screen in Clear view (Κ6, Κ7): what is read sorted under Today, This week and Older, and
// the one card that says what is wrong, when something is: messages that cannot go out, no server
// yet, or what is missing to receive with Erevos closed. When all is well, nothing is said.

/** When a chat's last message came, for the headings of Clear view's list. */
export type TimeBand = 'today' | 'week' | 'older';

/** The band of a time `at` seen at `now`: the same day; the six days before; or before them. */
export function timeBand(at: number, now: number): TimeBand {
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  const today = day.getTime();
  if (at >= today) return 'today';
  day.setDate(day.getDate() - 6);
  return at >= day.getTime() ? 'week' : 'older';
}

/** The rows, newest first as they come, with a heading before each band that has any: no empty one. */
export function inTimeBands<R extends { at: number }>(rows: readonly R[], now: number): (R | { section: TimeBand })[] {
  const out: (R | { section: TimeBand })[] = [];
  let last: TimeBand | null = null;
  const order: TimeBand[] = ['today', 'week', 'older'];
  // In band order, whatever order the list had (a pinned-by-hand row may stand out of time).
  for (const band of order) {
    const these = rows.filter((row) => timeBand(row.at, now) === band);
    if (!these.length) continue;
    if (band !== last) out.push({ section: band });
    last = band;
    out.push(...these);
  }
  return out;
}

/** What is wrong, for Clear view's one card (Κ6 4): the first that holds, or null when all is well. */
export type ClearProblem = { kind: 'no-server' } | { kind: 'no-way'; waiting: number } | { kind: 'no-receive'; missing: string[] };

/**
 * The one problem to show, in this order: no server yet (nothing can go out), no way out working
 * while the ways were read, then something missing to receive with Erevos closed. Turned off on
 * purpose (receiving only while Erevos shows) is a choice, not a problem. Still being read: nothing.
 */
export function clearProblem(at: {
  erevos: boolean;
  relay: 'unknown' | 'ready' | 'no-queue' | 'none' | string;
  ways: 'sends' | 'starts' | 'waits' | 'none' | null;
  waiting: number;
  receive: { kind: 'ready' } | { kind: 'off' } | { kind: 'needs'; missing: string[] } | null;
}): ClearProblem | null {
  if (at.erevos && at.relay !== 'unknown' && at.relay !== 'ready') return { kind: 'no-server' };
  if (at.erevos && at.relay === 'ready' && (at.ways === 'none' || (at.ways === 'waits' && at.waiting > 0))) return { kind: 'no-way', waiting: at.waiting };
  if (at.receive?.kind === 'needs') return { kind: 'no-receive', missing: at.receive.missing };
  return null;
}
