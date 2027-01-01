// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { locale, t } from './i18n';
import { numberDay, type Again } from './note-again';
import { everyLabel } from './myself';
import type { Every } from './note-repeat';

// How an event comes again, in words (lib/note-again.ts), for its sheet, the Agenda and its note.

// Each whole, as a weekday has its own gender and case in each language.
const NTH: Record<number, (() => string)[]> = {
  1: [() => t('On the first Sunday'), () => t('On the first Monday'), () => t('On the first Tuesday'), () => t('On the first Wednesday'), () => t('On the first Thursday'), () => t('On the first Friday'), () => t('On the first Saturday')],
  2: [() => t('On the second Sunday'), () => t('On the second Monday'), () => t('On the second Tuesday'), () => t('On the second Wednesday'), () => t('On the second Thursday'), () => t('On the second Friday'), () => t('On the second Saturday')],
  3: [() => t('On the third Sunday'), () => t('On the third Monday'), () => t('On the third Tuesday'), () => t('On the third Wednesday'), () => t('On the third Thursday'), () => t('On the third Friday'), () => t('On the third Saturday')],
  4: [() => t('On the fourth Sunday'), () => t('On the fourth Monday'), () => t('On the fourth Tuesday'), () => t('On the fourth Wednesday'), () => t('On the fourth Thursday'), () => t('On the fourth Friday'), () => t('On the fourth Saturday')],
  [-1]: [() => t('On the last Sunday'), () => t('On the last Monday'), () => t('On the last Tuesday'), () => t('On the last Wednesday'), () => t('On the last Thursday'), () => t('On the last Friday'), () => t('On the last Saturday')],
};

/** Which of its weekdays in the month, in words: On the third Monday. */
export const nthWords = ({ n, d }: NonNullable<Again['w']>): string => NTH[n][d]();

const shown = (at: number, options: Intl.DateTimeFormatOptions): string => {
  try {
    return new Date(at).toLocaleDateString(locale(), options);
  } catch {
    return new Date(at).toDateString();
  }
};

/** A weekday's short name, 0 for Sunday. 3 January 2027 was one. */
export const weekdayShort = (d: number): string => shown(new Date(2027, 0, 3 + d).getTime(), { weekday: 'short' });

/** A day of a repeat's end, its year too. */
export const endDay = (day: number): string => shown(numberDay(day, new Date(2027, 0, 1, 12).getTime()), { day: 'numeric', month: 'short', year: 'numeric' });

/** All of how one comes again: "Every month. On the third Monday. Until 30 Jun 2027." */
export function everyWords(every: Every, again?: Again): string {
  return [
    everyLabel(every),
    every.u === 'w' && again?.d ? `${[1, 2, 3, 4, 5, 6, 0].filter((d) => again.d!.includes(d)).map(weekdayShort).join(', ')}.` : '',
    every.u === 'm' && again?.w ? `${nthWords(again.w)}.` : '',
    again?.u !== undefined ? t('Until {day}.', { day: endDay(again.u) }) : '',
  ]
    .filter(Boolean)
    .join(' ');
}
