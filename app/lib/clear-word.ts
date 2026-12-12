// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The word under a button in Easy-read view (#201). It was one text of two lines, and a word wider
// than its button broke in the middle («Λεπτομ έρειες», «Εξαφανι ζόμενο»). Now its words are put on
// at most two lines here, each line drawn on its own and made smaller until it fits, so a word is
// never cut in two.

/** `word` on one line, or on two split where the two halves are most alike in length. */
export function wordLines(word: string): string[] {
  const words = word.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return words;
  let best = 1;
  let bestLong = Infinity;
  for (let i = 1; i < words.length; i++) {
    const long = Math.max(words.slice(0, i).join(' ').length, words.slice(i).join(' ').length);
    if (long < bestLong) {
      bestLong = long;
      best = i;
    }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}
