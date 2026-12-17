// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { OtherLink } from '../lock/contacts-data';
import { sameNumber } from '../lock/e2e-data';

// A card's own SMS conversations by its numbers (#248, lib/card-sms.ts), worked out alone.

/** A card by its name for joins (`sealed:` or `phone:`), with its numbers. */
export type CardNumbers = { key: string; numbers: readonly string[] };

/** The links of each card to the SMS conversations of its own numbers (one number each), less those kept apart. */
export function cardSmsLinks(cards: readonly CardNumbers[], addresses: readonly string[], apart: readonly OtherLink[]): OtherLink[] {
  const out: OtherLink[] = [];
  const single = addresses.filter((address) => address && !/[,;]/.test(address));
  for (const card of cards) {
    for (const address of single) {
      if (!card.numbers.some((number) => number && sameNumber(number, address))) continue;
      const row = `sms:${address}`;
      if (apart.some((a) => (a.owner === card.key && a.row === row) || (a.owner === row && a.row === card.key))) continue;
      if (!out.some((o) => o.owner === card.key && o.row === row)) out.push({ owner: card.key, row });
    }
  }
  return out;
}
