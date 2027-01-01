// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { AgendaItem } from './agenda';
import { dayIn, parseBirthday } from './contacts';
import { t } from './i18n';

// The contacts' birthdays in the Agenda, only read: in the open space those of the contacts kept
// only in Erevos and, once Erevos may read them, of the phone's; in a hidden place only those kept
// in it (lib/contact-book.ts, birthdaysOf). Nothing is asked of Android for them, and none is kept
// beside the notes. Self-contained on purpose, so it can run under plain Node for checks.

export type Born = { name: string; birthday: string; href: string };

const COLOR = '#f43f5e';

/** Those from `from` until `to`, a whole day each. */
export function birthdayItems(born: readonly Born[], from: number, to: number): AgendaItem[] {
  const out: AgendaItem[] = [];
  for (const one of born) {
    const b = parseBirthday(one.birthday);
    if (!b) continue;
    for (let year = new Date(from).getFullYear(); year <= new Date(to).getFullYear(); year++) {
      const start = dayIn(b, year).getTime();
      if (start < from || start >= to || (b.year !== null && year < b.year)) continue;
      out.push({ key: `born|${one.href}|${year}`, title: t('Birthday: {name}', { name: one.name }), start, long: 24 * 60, allDay: true, from: { name: t('Contacts'), color: COLOR }, born: { href: one.href, age: b.year !== null && year > b.year ? year - b.year : null } });
    }
  }
  return out;
}
