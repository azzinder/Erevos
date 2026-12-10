// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { OtherLink } from '../lock/contacts-data';

// One person on every network (#141, components/other-networks.tsx): any chat is joined to any
// other, an Erevos contact's, a contact card's or one on another network (XMPP, Nostr, Matrix, and in
// Erevos+ its own), only by hand, never because a name, a photo or a number looks the same. A
// person is every chat joined to another, whichever way round and through whichever: joined to one
// of them, a chat is joined to all. Each chat keeps its own keys and its own check of them, and
// opens on its own network: nothing is sent on one network for another.

type CardKeys = { sealed: { id: string } | null; phone: { lookup: string } | null; erevos: string };

/**
 * Every name a contact card's joins may be kept under: its Erevos contact's first, as its chat
 * names it too, then the contact kept in Erevos and the phone's. A contact moved between the phone
 * and Erevos keeps its joins under the others.
 */
export function cardOwners(card: CardKeys): string[] {
  return [card.erevos ? `erevos:${card.erevos}` : '', card.sealed ? `sealed:${card.sealed.id}` : '', card.phone?.lookup ? `phone:${card.phone.lookup}` : ''].filter(Boolean);
}

/** The card's first name for its joins; '' when it has none. */
export const cardOwner = (card: CardKeys): string => cardOwners(card)[0] ?? '';

/**
 * A chat's name for its joins, from the home list's row: an Erevos contact's `erevos:` and its key;
 * a network's chat as it is named there; '' for a group, an SMS conversation or one only invited to.
 */
export function chatKey(row: { identity: string; sms?: string; invited?: boolean }): string {
  if (row.sms || row.invited || row.identity.startsWith('group:')) return '';
  if (/^[0-9a-f]{64}$/.test(row.identity)) return `erevos:${row.identity}`;
  return /^[a-z][a-z0-9]{1,15}:\S/.test(row.identity) && !/^(sealed|phone|group|contact):/.test(row.identity) ? row.identity : '';
}

/** The network of a chat by its name for joins ('erevos', 'xmpp', 'telegram', ...); '' for a card's. */
export const networkOf = (key: string): string => {
  const network = /^([a-z][a-z0-9]{1,15}):/.exec(key)?.[1] ?? '';
  return network === 'sealed' || network === 'phone' ? '' : network;
};

/** The account a chat is with, as its network writes it (a JID, an npub, a Matrix room); '' for an Erevos contact. */
export const accountOf = (key: string): string => (key.startsWith('erevos:') ? '' : key.replace(/^[a-z][a-z0-9]{1,15}:/, ''));

/** Every name joined, however, to any of `keys` (a card's, or a chat's own): `keys` too. */
export function personOf(keys: readonly string[], links: readonly OtherLink[]): Set<string> {
  const found = new Set(keys.filter(Boolean));
  for (let grew = found.size > 0; grew; ) {
    grew = false;
    for (const { owner, row } of links) {
      if (found.has(owner) !== found.has(row)) {
        found.add(found.has(owner) ? row : owner);
        grew = true;
      }
    }
  }
  return found;
}

/** The chats joined to `keys`, not theirs: in the order joined. */
export function joinedTo(keys: readonly string[], links: readonly OtherLink[]): string[] {
  const person = personOf(keys, links);
  const own = new Set(keys);
  const out: string[] = [];
  for (const { owner, row } of links) for (const key of [owner, row]) if (person.has(key) && !own.has(key) && !out.includes(key)) out.push(key);
  return out;
}

/** The links with `other` joined to the chat or card `keys` (by its first name): the person it was in comes along. */
export function joined(links: readonly OtherLink[], keys: readonly string[], other: string): OtherLink[] {
  const self = keys[0];
  if (!self || !other || keys.includes(other) || personOf(keys, links).has(other)) return [...links];
  return [...links, { owner: self, row: other }];
}

/**
 * The links with `key` parted from its person: none of its own joins stay, and the chats it held
 * together stay together, each joined to the first of them.
 */
export function parted(links: readonly OtherLink[], key: string): OtherLink[] {
  const near: string[] = [];
  for (const { owner, row } of links) {
    if (owner === key && !near.includes(row)) near.push(row);
    if (row === key && !near.includes(owner)) near.push(owner);
  }
  const kept = links.filter((link) => link.owner !== key && link.row !== key);
  const [first, ...rest] = near;
  for (const other of rest) if (!personOf([first], kept).has(other)) kept.push({ owner: first, row: other });
  return kept;
}
