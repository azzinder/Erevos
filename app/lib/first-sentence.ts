// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/** Where a long text's first sentence ends, when what follows is long enough to be worth folding away; else null. */
export function firstSentenceEnd(text: string, least = 90): number | null {
  // A full stop, then a space, then a capital letter, a quote or a bracket: not "e.g. this", nor "3.5".
  const found = /[.!;](?=\s+[\p{Lu}"“«‘(])/u.exec(text);
  if (!found) return null;
  const end = found.index + 1;
  return text.length - end >= least ? end : null;
}
