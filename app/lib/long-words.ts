// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Which messages show folded in a chat, with «Show more» under them (components/fold-text.tsx): a
// text as long as a screen pushes the rest of the chat away. By its length alone, so nothing is
// measured and the list keeps its place as it draws.

/** Over this many letters, or lines, a message folds. */
export const FOLD_OVER = 900;
export const FOLD_LINES_OVER = 20;

/** How many lines of it show while folded. */
export const FOLD_LINES = 12;

/** Whether the words are long enough to fold. */
export function foldsWords(text: string): boolean {
  if (text.length > FOLD_OVER) return true;
  let lines = 1;
  for (let at = text.indexOf('\n'); at >= 0; at = text.indexOf('\n', at + 1)) if (++lines > FOLD_LINES_OVER) return true;
  return false;
}
