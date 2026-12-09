// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The ring on what the keyboard is on, in the browser and the computer app (#138,
// components/focus-ring.tsx puts it in the page).

export const FOCUS_STYLE_ID = 'erevos-focus-ring';

/** The rules, for the look's colour. */
export function focusCss(look: string): string {
  // Only a colour as the look gives it (#rgb … #rrggbbaa): nothing else goes into the page's rules.
  const color = /^#[0-9a-fA-F]{3,8}$/.test(look) ? look : '#3B82F6';
  return [
    `:focus-visible { outline: 2px solid ${color} !important; outline-offset: 2px !important; }`,
    `input:focus-visible, textarea:focus-visible { outline: 2px solid ${color} !important; outline-offset: 0 !important; }`,
  ].join('\n');
}
