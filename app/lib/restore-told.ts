// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { t } from './i18n';
import type { Module } from './modules';

// What a restore does, said in three short lists before Replace everything (app/backup.tsx): what
// comes back, what starts or connects again, and what does not come back, for the modules this
// edition has (not those on here: a restore replaces everything, on a new phone above all, where
// little is on yet) and for what this backup holds. A network the backup may not have says so. The guide says the same at length (Backups). Nothing of
// the spaces in the backup is read for it: each is still sealed with its own password.

/** What the lists are made from. `sms` and `calls`: whether the backup holds the phone's, and
 *  whether they go back in (`put`) or are left out, as Erevos is not their app here (`left`);
 *  `partsLeft`: its photos, files and voice messages are left out, as chosen; `auto`: automatic
 *  backups can be made here. */
export type RestoreAsked = {
  modules: Iterable<Module>;
  sms: 'put' | 'left' | null;
  calls: 'put' | 'left' | null;
  partsLeft: boolean;
  auto: boolean;
  /** A Collection open here is kept out of backups by choice: its files on this phone go with the restore. */
  collectionOut?: boolean;
};

export type RestoreTold = { back: string[]; again: string[]; gone: string[] };

export function restoreTold({ modules, sms, calls, partsLeft, auto, collectionOut }: RestoreAsked): RestoreTold {
  const on = new Set(modules);
  const back = [
    partsLeft
      ? t('Every space, with its contacts, chats and hidden chats, as they were when the backup was made.')
      : t('Every space, with its contacts, chats, photos, files and hidden chats, as they were when the backup was made.'),
    t('Your settings, such as the language and the notices.'),
  ];
  const again: string[] = [];
  const gone = [t('What was written or received after the backup was made.')];
  if (sms === 'put') back.push(t('The phone’s SMS.'));
  if (calls === 'put') back.push(t('The phone’s calls and blocked numbers.'));
  if (on.has('nostr')) back.push(t('Nostr, if the backup has it: its key and its chats.'));
  if (on.has('xmpp')) back.push(t('XMPP, if the backup has it: the account, its contacts and its chats.'));
  if (on.has('erevos')) {
    again.push(t('Chats that went on after the backup start a new encrypted conversation by themselves. A contact whose Erevos is older may have to send you their contact link again.'));
    again.push(t('A group that moved on much since then: ask to be added again.'));
    again.push(t('Linked computers and browsers: on each, open Linked devices and tap Link again.'));
    again.push(t('A group you made yourself, if it moved on since the backup: its members no longer see what you write there. Make it again and add them.'));
  }
  if (on.has('matrix')) again.push(t('Matrix, if the backup has it: the space signs in again, as a new device. Its Security Key opens the messages from before.'));
  if (on.has('xmpp')) again.push(t('XMPP, if the backup has it: it goes on as a new device, and every encrypted conversation begins again.'));
  if (auto) again.push(t('Automatic backups, on another phone: choose their folder again under Backups.'));
  if (collectionOut) gone.push(t('The Collection you keep out of backups: its photos and files on this phone are deleted, and no backup holds them. Copy them elsewhere first.'));
  if (partsLeft) gone.push(t('The backup’s photos, files and voice messages: you chose to restore without them.'));
  if (sms === 'left') gone.push(t('The SMS in the backup: Erevos is not the SMS app.'));
  if (calls === 'left') gone.push(t('The calls in the backup: Erevos is not the phone app.'));
  if (on.has('xmpp')) gone.push(t('XMPP, if the backup has it: messages encrypted to the old device after the backup.'));
  return { back, again, gone };
}

/** The three lists as the question shows them: each under its heading, one line each; a list with
 *  nothing in it is left out. */
export function restoreText(told: RestoreTold): string {
  const part = (title: string, lines: string[]) => (lines.length ? `${title}\n${lines.map((line) => `• ${line}`).join('\n')}` : '');
  return [part(t('What comes back'), told.back), part(t('What starts or connects again'), told.again), part(t('What does not come back'), told.gone)]
    .filter(Boolean)
    .join('\n\n');
}
