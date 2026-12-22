// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Place } from './chat-parts';
import { lookNow } from './look-now';
import { announceReceived, tellContact } from './receiver';
import { spaceChats, spaceChatsNow, type SpaceChats } from './space-chats';
import { askAll, eraseContacts, keepSos, sosContacts, sosText, type SosSettings } from './sos';

export { loadSos, saveSos } from './sos-kept';

// The SOS of the space open (lib/sos.ts): read and kept (lib/sos-kept.ts), and sent to the chats
// chosen; and the asks to delete on the other side as the panic button wipes.

/**
 * Sends the SOS now to the contacts chosen who are still contacts, with `place` when it was found
 * (`asked`: it was looked for). Each waits in its chat and goes as soon as a way is open (lib/waiting.ts).
 * Says the tags it has in its chats, for sosWaits to say which left, and what the phone could not
 * write down of it (lib/sos.ts keepSos).
 */
export async function sendSos(settings: SosSettings, place: Place | null, asked: boolean, chats?: SpaceChats, send?: () => Promise<unknown>, now = Date.now()): Promise<{ tags: string[]; failed: unknown }> {
  const open = chats ?? (await spaceChats());
  const to = sosContacts(settings, open.e2e.contacts());
  if (to.length === 0) return { tags: [], failed: null };
  const kept = await keepSos(open.history, to, sosText(settings.words, place, asked), place, now);
  // The chats show it; it is sent from here, and waited for, so the space closing waits for it
  // (lib/sos-count.ts sosBeforeClose). With the space open the look that sends what waits goes at
  // once too, should a send under way have read what waits before the SOS was in it.
  if (spaceChatsNow() === open) {
    announceReceived();
    lookNow();
  }
  if (send) await send().catch(() => undefined);
  else lookNow();
  return kept;
}

/** How many of an SOS's messages (`tags`) still wait on this phone: the others left it. */
export function sosWaits({ history }: Pick<SpaceChats, 'history'>, tags: readonly string[]): number {
  const waiting = new Set(history.waiting().map((m) => m.tag));
  return tags.filter((tag) => waiting.has(tag)).length;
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
