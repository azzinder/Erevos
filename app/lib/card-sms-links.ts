// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { OtherLink } from '../lock/contacts-data';

// A card's own SMS conversations by its numbers (#248, lib/card-sms.ts), worked out alone.

/** A card by its name for joins (`sealed:` or `phone:`), with its numbers. */
export type CardNumbers = { key: string; numbers: readonly string[] };

/**
 * A number as the same number is said each way: its digits, with its country code where it has one
 * («+» or «00»), else its last ten (a number written without its code).
 */
function said(number: string): { full: string | null; last: string } {
  const trimmed = number.trim();
  const digits = trimmed.replace(/\D/g, '');
  const coded = trimmed.startsWith('+') ? digits : trimmed.replace(/[^\d+]/g, '').startsWith('00') ? digits.slice(2) : null;
  return { full: coded, last: digits.length >= 10 ? digits.slice(-10) : digits };
}

/** That very number (FABLE! n): with both their country codes, all of it the same; else as written. */
function same(a: { full: string | null; last: string }, b: { full: string | null; last: string }): boolean {
  if (!a.last || !b.last) return false;
  if (a.full !== null && b.full !== null) return a.full === b.full;
  return a.last === b.last;
}

/**
 * The links of each card to the SMS conversations of its own numbers (one number each), less those
 * kept apart. A conversation whose number is on more than one card joins none by itself (FABLE! f1):
 * a shared number (a home's, an office's) never makes two people one.
 */
export function cardSmsLinks(cards: readonly CardNumbers[], addresses: readonly string[], apart: readonly OtherLink[]): OtherLink[] {
  // Each number said once, and the conversations by their last ten digits, so each card looks up its own.
  const byLast = new Map<string, { address: string; said: ReturnType<typeof said> }[]>();
  for (const address of addresses) {
    if (!address || /[,;]/.test(address)) continue;
    const it = said(address);
    if (!it.last) continue;
    byLast.set(it.last, [...(byLast.get(it.last) ?? []), { address, said: it }]);
  }
  const owners = new Map<string, Set<string>>();
  for (const card of cards) {
    for (const number of card.numbers) {
      const mine = said(number);
      for (const thread of byLast.get(mine.last) ?? []) {
        if (!same(mine, thread.said)) continue;
        owners.set(thread.address, (owners.get(thread.address) ?? new Set()).add(card.key));
      }
    }
  }
  const out: OtherLink[] = [];
  for (const [address, keys] of owners) {
    if (keys.size !== 1) continue;
    const owner = [...keys][0]!;
    const row = `sms:${address}`;
    if (apart.some((a) => (a.owner === owner && a.row === row) || (a.owner === row && a.row === owner))) continue;
    out.push({ owner, row });
  }
  return out;
}
