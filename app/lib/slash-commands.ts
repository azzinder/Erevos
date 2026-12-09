// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Quick commands (#145 Π): "/" at the start of an empty field lists what it can open, each by a
// word in the app's language (and its English word too), which narrows as it is typed: a place,
// a reminder, a poll, an outing, the disappearing timer. A tap opens the screen that does it, as
// the "+" panel does; nothing is sent.

export type SlashCommand = { key: string; word: string; title: string; run: () => void };

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** What is typed after "/", while the field holds only "/" and a word; null otherwise. */
export function slashTyped(value: string): string | null {
  const m = /^\/(\S*)$/u.exec(value);
  return m ? m[1] : null;
}

/** The commands whose word, or English word, starts as typed, accents and case aside. */
export function slashMatches<T extends { key: string; word: string }>(typed: string, commands: readonly T[], english: (key: string) => string = (key) => key): T[] {
  const want = plain(typed);
  return commands.filter((c) => plain(c.word).startsWith(want) || plain(english(c.key)).startsWith(want));
}
