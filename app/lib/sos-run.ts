// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { currentSpace } from '../lock/keys';
import { loadExtra, prepareExtras, saveExtra } from '../lock/space-extra';
import type { Place } from './chat-parts';
import { lookNow } from './look-now';
import { announceReceived, tellContact } from './receiver';
import { spaceChats, spaceChatsNow, type SpaceChats } from './space-chats';
import { askAll, eraseContacts, keepSos, NO_SOS, noSos, readSos, sosContacts, sosText, type SosSettings } from './sos';

// The SOS of the space open (lib/sos.ts): read and kept in its own entry, sealed with the space's
// key, and sent to the chats chosen.

/** The SOS of the space open, or none. */
export async function loadSos(): Promise<SosSettings> {
  const { space, key } = currentSpace();
  if (!key) return NO_SOS;
  try {
    const text = await loadExtra('sos', space, key);
    return text ? readSos(JSON.parse(text)) : NO_SOS;
  } catch {
    return NO_SOS;
  }
}

/** Keeps the SOS of the space open; none chosen empties its entry. */
export async function saveSos(settings: SosSettings): Promise<void> {
  const { space, key } = currentSpace();
  if (!key) throw new Error('No space is open.');
  await prepareExtras(space, key);
  const clean = readSos(settings);
  await saveExtra('sos', space, key, noSos(clean) ? null : JSON.stringify(clean));
}

/**
 * Sends the SOS now to the contacts chosen who are still contacts, with `place` when it was found
 * (`asked`: it was looked for). Each waits in its chat and goes as soon as a way is open (lib/waiting.ts).
 * Says how many chats it is in.
 */
export async function sendSos(settings: SosSettings, place: Place | null, asked: boolean, chats?: SpaceChats, send?: () => Promise<unknown>, now = Date.now()): Promise<number> {
  const open = chats ?? (await spaceChats());
  const to = sosContacts(settings, open.e2e.contacts());
  if (to.length === 0) return 0;
  await keepSos(open.history, to, sosText(settings.words, place, asked), place, now);
  // The chats show it; it is sent from here, and waited for, so the space closing waits for it
  // (lib/sos-count.ts sosBeforeClose). Without a sender the look that sends what waits goes at once.
  if (spaceChatsNow() === open) announceReceived();
  if (send) await send().catch(() => undefined);
  else lookNow();
  return to.length;
}

/**
 * Asks the phone of each contact chosen on the panic screen (lib/sos.ts eraseContacts) to delete the
 * messages of their chat with this one, as Delete messages → Both phones does: sealed for them, to
 * their server, or nearby. Never fails: the wipe goes on all the same. Says how many went in time.
 */
export async function eraseTheirs(settings: SosSettings): Promise<number> {
  let to: string[];
  try {
    to = eraseContacts(settings, (await spaceChats()).e2e.contacts());
  } catch {
    return 0;
  }
  return askAll(to, (identity) => tellContact(identity, { erase: { all: true } }));
}
