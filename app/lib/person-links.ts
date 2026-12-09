// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { OtherLink } from '../lock/contacts-data';

// One card for a person on every network (#141, components/other-networks.tsx): their chats on
// XMPP, Nostr or Matrix are joined to their card only by hand, never because a name, a photo or a
// number looks the same. Each chat keeps its own keys and its own check of them, and the card
// opens each on its own network: nothing is sent on one network for another.

type CardKeys = { sealed: { id: string } | null; phone: { lookup: string } | null; erevos: string };

/**
 * Every name the card's joins may be kept under, the lasting one first: the contact kept in Erevos,
 * else the phone's, else the Erevos contact alone. A contact moved between the phone and Erevos
 * keeps its joins under the others, and they move to the first when seen.
 */
export function cardOwners(card: CardKeys): string[] {
  return [card.sealed ? `sealed:${card.sealed.id}` : '', card.phone?.lookup ? `phone:${card.phone.lookup}` : '', card.erevos ? `erevos:${card.erevos}` : ''].filter(Boolean);
}

/** The card's lasting name for its joins; '' when it has none. */
export const cardOwner = (card: CardKeys): string => cardOwners(card)[0] ?? '';

/** The account a chat is with, as its network writes it (a JID, an npub, a Matrix room). */
export const accountOf = (row: string): string => row.replace(/^(xmpp|nostr|matrix):/, '');

export type OtherNetwork = 'xmpp' | 'nostr' | 'matrix';

/** The network of a chat as the home list names it. */
export const networkOf = (row: string): OtherNetwork | null => (/^(xmpp|nostr|matrix):/.exec(row)?.[1] as OtherNetwork | undefined) ?? null;

/** What can be joined to `owner`: chats on another network, not one only invited to, not joined to it or to another card already. */
export function joinable<R extends { identity: string; network?: string; invited?: boolean }>(rows: readonly R[], others: readonly OtherLink[]): R[] {
  const taken = new Set(others.map((o) => o.row));
  return rows.filter((row) => !!row.network && !row.invited && networkOf(row.identity) !== null && !taken.has(row.identity));
}

/** The chats joined to any of `owners`, in the order joined. */
export const joinedTo = (owners: string | readonly string[], others: readonly OtherLink[]): string[] => {
  const all = typeof owners === 'string' ? [owners] : owners;
  return others.filter((o) => all.includes(o.owner)).map((o) => o.row);
};
