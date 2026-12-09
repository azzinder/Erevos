// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { OtherLink } from '../lock/contacts-data';

// One card for a person on every network (#141, components/other-networks.tsx): their chats on
// XMPP, Nostr or Matrix are joined to their card only by hand, never because a name, a photo or a
// number looks the same. Each chat keeps its own keys and its own check of them, and the card
// opens each on its own network: nothing is sent on one network for another.

/** The card's lasting name for its joins: the contact kept in Erevos, else the phone's, else the Erevos contact alone. */
export function cardOwner(card: { sealed: { id: string } | null; phone: { lookup: string } | null; erevos: string }): string {
  if (card.sealed) return `sealed:${card.sealed.id}`;
  if (card.phone?.lookup) return `phone:${card.phone.lookup}`;
  return card.erevos ? `erevos:${card.erevos}` : '';
}

export type OtherNetwork = 'xmpp' | 'nostr' | 'matrix';

/** The network of a chat as the home list names it. */
export const networkOf = (row: string): OtherNetwork | null => (/^(xmpp|nostr|matrix):/.exec(row)?.[1] as OtherNetwork | undefined) ?? null;

/** What can be joined to `owner`: chats on another network, not one only invited to, not joined to it or to another card already. */
export function joinable<R extends { identity: string; network?: string; invited?: boolean }>(rows: readonly R[], others: readonly OtherLink[]): R[] {
  const taken = new Set(others.map((o) => o.row));
  return rows.filter((row) => !!row.network && !row.invited && networkOf(row.identity) !== null && !taken.has(row.identity));
}

/** The chats joined to `owner`, in the order joined. */
export const joinedTo = (owner: string, others: readonly OtherLink[]): string[] => others.filter((o) => o.owner === owner).map((o) => o.row);
