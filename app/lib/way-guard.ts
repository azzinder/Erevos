// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { mark, t } from './i18n';

// How each way to a person keeps their messages, in the words of a contact's card (its «Where you
// talk», the unified contact card): one short word for each, the same on every network, and the
// safest way first, the one Message and Call take.
//   encrypted  end-to-end: Erevos, Signal, Session, an encrypted Matrix room, XMPP with OMEMO, Nostr
//   service    the service itself reads them (a Telegram chat that is not secret)
//   meta       Messenger's own encryption, which Meta runs
//   none       not encrypted: SMS, a Matrix room or an XMPP chat without it
export type WayGuard = 'encrypted' | 'service' | 'meta' | 'none';

const WORD: Record<WayGuard, string> = {
  encrypted: mark('Encrypted'),
  service: mark('{network} sees them'),
  meta: mark("Meta's encryption"),
  none: mark('Not encrypted'),
};

/** The word for `guard`; `network` names the service that reads them, for `service`. */
export const wayWord = (guard: WayGuard, network: string): string => t(WORD[guard], { network });

/** The tone of each, as the protection label colours it (lib/protection.ts PROTECTION_TONE). */
export const WAY_TONE: Record<WayGuard, 'success' | 'warning' | 'danger'> = {
  encrypted: 'success',
  meta: 'warning',
  service: 'warning',
  none: 'danger',
};

const RANK: Record<WayGuard, number> = { encrypted: 0, meta: 1, service: 2, none: 3 };

/**
 * The ways in the order Message and Call take them: the safest first and, as safe, Erevos's own
 * before any other network's, then as given. One whose guard is not known yet (its network not
 * read yet) goes before one not encrypted at all: it may well be, and SMS surely is not.
 */
export function safestFirst<W extends { network: string; guard: WayGuard | null }>(ways: readonly W[]): W[] {
  const rank = (way: W) => (way.guard ? RANK[way.guard] : 2.5) * 2 + (way.network === 'erevos' ? 0 : 1);
  return ways
    .map((way, at) => ({ way, at }))
    .sort((a, b) => rank(a.way) - rank(b.way) || a.at - b.at)
    .map(({ way }) => way);
}
