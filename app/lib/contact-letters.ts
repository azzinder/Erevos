// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The contacts by their first letter (#174, his card on the mock-up of Calls and Contacts): each
// letter's contacts one pane of glass under the letter, and the letters down the side to jump to.

/** The letter a name is listed under: its first letter, in capitals, without accents; «#» for a number or a sign. */
export function letterOf(name: string): string {
  const first = Array.from(name.trim())[0] ?? '';
  const bare = first.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleUpperCase();
  return /\p{L}/u.test(bare) ? bare : '#';
}

export type LetterItem<C> =
  | { kind: 'letter'; key: string; letter: string }
  | { kind: 'card'; key: string; card: C; first: boolean; last: boolean };

/** The contacts, in their order, with a letter over each run of the same letter (`letters`), or as one run without. */
export function withLetters<C extends { key: string; name: string }>(cards: readonly C[], letters: boolean): LetterItem<C>[] {
  const items: LetterItem<C>[] = [];
  cards.forEach((card, i) => {
    const letter = letterOf(card.name);
    const before = cards[i - 1];
    const after = cards[i + 1];
    const starts = !before || (letters && letterOf(before.name) !== letter);
    const ends = !after || (letters && letterOf(after.name) !== letter);
    if (letters && starts) items.push({ kind: 'letter', key: `letter:${letter}:${i}`, letter });
    items.push({ kind: 'card', key: card.key, card, first: starts, last: ends });
  });
  return items;
}

/** The letters there are, each with where it is in the items, for the column down the side. */
export function letterIndex(items: readonly LetterItem<unknown>[]): { letter: string; index: number }[] {
  const seen = new Set<string>();
  const out: { letter: string; index: number }[] = [];
  items.forEach((item, index) => {
    if (item.kind === 'letter' && !seen.has(item.letter)) {
      seen.add(item.letter);
      out.push({ letter: item.letter, index });
    }
  });
  return out;
}
