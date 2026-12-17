// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { ContactsData, OtherLink } from '../lock/contacts-data';

import { moduleOn } from './modules';
import { phoneCards } from './contact-book';
import { cardSmsLinks, type CardNumbers } from './card-sms-links';
import { smsReady, smsStatus, smsThreads } from '../modules/erevos-sms';

export { cardSmsLinks, type CardNumbers };

// A contact card's SMS conversations (#248, his 12-17 card «Ναι, μόνο του»): the conversation with
// one of the card's own numbers, exactly that number, is that card's chat without a join, as an
// Erevos contact's SMS is in its chat; so it is one with every chat joined to the card. Never by a
// name, a photo or a number that only looks the same; and one the owner parts («Not them») is kept
// apart (ContactsData.apart).

/**
 * The space's cards with numbers: those kept only in Erevos, and the phone's only when one is joined
 * to a chat (read then, as the phone gives them).
 */
export async function cardNumbers(data: ContactsData): Promise<CardNumbers[]> {
  const sealed = data.contacts.map((c) => ({ key: `sealed:${c.id}`, numbers: c.phones.map((p) => p.value) }));
  const lookups = new Set([...data.others, ...data.apart].flatMap((l) => [l.owner, l.row]).filter((k) => k.startsWith('phone:')).map((k) => k.slice(6)));
  if (lookups.size === 0) return sealed;
  const phone = await phoneCards().catch(() => []);
  return [...sealed, ...phone.filter((c) => c.phone && lookups.has(c.phone.lookup)).map((c) => ({ key: `phone:${c.phone!.lookup}`, numbers: c.phones.map((p) => p.value) }))];
}

/** The phone's SMS conversations' numbers, once Erevos is its SMS app and the SMS are on. */
export async function smsAddresses(): Promise<string[]> {
  if (!moduleOn('sms') || !smsReady() || !smsStatus()?.isDefault) return [];
  return (await smsThreads().catch(() => [])).map((t) => t.address);
}

/** The space's joins, and its cards' own SMS conversations (for a card's screen and the one view). */
export async function personLinksOf(data: ContactsData): Promise<OtherLink[]> {
  const [cards, addresses] = await Promise.all([cardNumbers(data), smsAddresses()]);
  return [...data.others, ...cardSmsLinks(cards, addresses, data.apart)];
}
