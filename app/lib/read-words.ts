// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/** What is read of a message: links as «link», as an address read out letter by letter helps no one, and no marks of how the words look. */
export function spokenOf(text: string, link: string): string {
  return text
    .replace(/https?:\/\/\S+/gi, link)
    .replace(/[*_~`]{1,3}(?=\S)|(?<=\S)[*_~`]{1,3}/g, '')
    .trim();
}
