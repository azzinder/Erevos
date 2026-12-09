// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Who reacted to a group's message, for its list (components/reactions-sheet.tsx, #145 Ν): a tab
// for each emoji with how many, and the people, newest first by when this phone heard each, or by
// emoji, the most used first. A reaction from before times were kept has none: it goes last.

export type Reacted = { who: string; emoji: string; at?: number };
export type ReactionSort = 'time' | 'count';

/** Each emoji used with how many, the most used first, ties by the newest of each. */
export function reactionTabs(list: readonly Reacted[]): { emoji: string; n: number }[] {
  const by = new Map<string, { n: number; at: number }>();
  for (const r of list) {
    const was = by.get(r.emoji) ?? { n: 0, at: 0 };
    by.set(r.emoji, { n: was.n + 1, at: Math.max(was.at, r.at ?? 0) });
  }
  return [...by.entries()].sort((a, b) => b[1].n - a[1].n || b[1].at - a[1].at).map(([emoji, { n }]) => ({ emoji, n }));
}

/** Those of a tab (`emoji`, or every one with null), in the order asked. */
export function reactedIn(list: readonly Reacted[], emoji: string | null, sort: ReactionSort): Reacted[] {
  const some = list.filter((r) => emoji === null || r.emoji === emoji);
  const newest = (a: Reacted, b: Reacted) => (b.at ?? 0) - (a.at ?? 0);
  if (sort === 'time') return [...some].sort(newest);
  const rank = new Map(reactionTabs(list).map((tab, i) => [tab.emoji, i]));
  return [...some].sort((a, b) => (rank.get(a.emoji) ?? 0) - (rank.get(b.emoji) ?? 0) || newest(a, b));
}
