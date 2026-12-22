// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Times of the history, from and up to (milliseconds, both within): what a pack of it covers, and
// what of it did not come to a linked device (lib/devices.ts takePacks), kept in few, in order.

export type Span = [number, number];

/** Most kept apart; past it the two nearest are one, with what is between them. */
export const MAX_SPANS = 32;

export function readSpan(v: unknown): Span | null {
  if (!Array.isArray(v) || v.length !== 2) return null;
  const [from, to] = v as unknown[];
  return Number.isSafeInteger(from) && Number.isSafeInteger(to) && (from as number) >= 0 && (to as number) >= (from as number) ? [from as number, to as number] : null;
}

export function readSpans(v: unknown): Span[] {
  return (Array.isArray(v) ? v.slice(0, MAX_SPANS).map(readSpan).filter((s): s is Span => s !== null) : []).reduce<Span[]>((all, span) => withSpan(all, span), []);
}

/** `spans` and `one` too. */
export function withSpan(spans: Span[], one: Span): Span[] {
  const all: Span[] = [];
  for (const [from, to] of [...spans, one].sort((a, b) => a[0] - b[0])) {
    const last = all[all.length - 1];
    if (last && from <= last[1] + 1) last[1] = Math.max(last[1], to);
    else all.push([from, to]);
  }
  while (all.length > MAX_SPANS) {
    let near = 1;
    for (let i = 2; i < all.length; i++) if (all[i][0] - all[i - 1][1] < all[near][0] - all[near - 1][1]) near = i;
    all[near - 1][1] = all[near][1];
    all.splice(near, 1);
  }
  return all;
}

/** `spans` without what `one` covers. */
export function withoutSpan(spans: Span[], one: Span): Span[] {
  return spans.flatMap(([from, to]): Span[] => {
    if (one[1] < from || one[0] > to) return [[from, to]];
    return [...(from < one[0] ? [[from, one[0] - 1] as Span] : []), ...(to > one[1] ? [[one[1] + 1, to] as Span] : [])];
  });
}
