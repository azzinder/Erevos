// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { locale } from './i18n';

/**
 * A month's name on its own (`month` from 0), with a capital: «Ιανουάριος». Asked for alone, Greek
 * gives it as it stands after a day («Ιανουαρίου»), so it is taken out of a month with its year.
 */
export function monthName(month: number, form: 'long' | 'narrow' = 'long', lang = locale()): string {
  const first = new Date(2024, month, 1);
  try {
    let name: string | undefined;
    if (form === 'long') {
      try {
        name = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).formatToParts(first).find((part) => part.type === 'month')?.value;
      } catch {}
    }
    name ||= first.toLocaleDateString(lang, { month: form });
    return name.charAt(0).toLocaleUpperCase(lang) + name.slice(1);
  } catch {
    return String(month + 1);
  }
}
