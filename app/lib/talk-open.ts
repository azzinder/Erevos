// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { Linking, Platform } from 'react-native';

import { phoneCards, sealedCard, withErevos } from './contact-book';
import { erevosPeopleOf, type ErevosPerson } from './contacts';
import { EDITION } from './edition';
import { t } from './i18n';
import { moduleOn } from './modules';
import { loadPlace, spacePlace } from './sealed-contacts';
import { smsAddress, smsNumbers } from './sms-group';
import { spaceChats } from './space-chats';
import { whoHas } from './talk';
import { smsReady, smsStatus } from '../modules/erevos-sms';

// What Talk in Erevos (lib/talk.ts) reads and opens on the phone.

/** Whether numbers offer Talk in Erevos: on Android, with Erevos's own chats on. Erevos Lite sends no SMS, so invites none. */
export const canTalk = (): boolean => Platform.OS === 'android' && EDITION !== 'lite' && moduleOn('erevos');

/**
 * Who of the open space's Erevos contacts has one of `numbers`, and all of them. The phone's
 * contacts count once Erevos may read them. Throws when the space's chats or contacts cannot be
 * read: someone in Erevos already must not be offered an invite.
 */
export async function findTalk(numbers: string[]): Promise<{ theirs: ErevosPerson[]; people: ErevosPerson[] }> {
  const place = spacePlace();
  const [{ e2e }, data, phone] = await Promise.all([spaceChats(), loadPlace(place), phoneCards().catch(() => [])]);
  const people = erevosPeopleOf(e2e);
  return { theirs: whoHas(numbers, withErevos([...phone, ...data.contacts.map(sealedCard)], data.links, people), people), people };
}

/** The words of an invite by plain SMS. */
export const inviteWords = (link: string): string => t('Join me on Erevos, for messages and calls only we can read: {link}', { link });

/** Opens an SMS to `number` with an invite's words in it, to send or not: in Erevos when it is the phone's SMS app, else in the phone's. */
export async function writeInvite(number: string, link: string): Promise<void> {
  const text = inviteWords(link);
  const to = smsAddress(smsNumbers(number));
  if (smsReady() && smsStatus()?.isDefault && moduleOn('sms')) router.push(`/sms?to=${encodeURIComponent(to)}&text=${encodeURIComponent(text)}&plain=1`);
  else await Linking.openURL(`sms:${to}?body=${encodeURIComponent(text)}`);
}
