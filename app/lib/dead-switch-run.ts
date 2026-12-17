// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { WAITING, type Message } from '../lock/history';
import { announceReceived, currentSends } from './receiver';
import { inTurn, stopSafety } from './safety';
import type { SpaceChats } from './space-chats';
import { dropHeld, takeBack } from './waiting';

const CONTACT_PREFIX = 'contact:';

// The person-in-danger switch's safety messages as they are (lib/dead-switch.ts), and stopping them all.

/** The safety messages waiting in the space's chats, to its own contacts: soonest first. */
export function deadSwitchMessages({ history }: Pick<SpaceChats, 'history'>, now = Date.now()): Message[] {
  return history
    .messages()
    .filter((m) => m.mine && !!m.safety && m.at > now && m.peer.startsWith(CONTACT_PREFIX) && (m.mark === WAITING || !!m.held))
    .sort((a, b) => a.at - b.at);
}

/**
 * Stops every safety message waiting: one the server holds is taken back from it first, in turn with
 * its being held anew, and kept as it is when the server cannot be asked or it went already.
 * Says how many were stopped, of how many.
 */
export async function stopDeadSwitch(chats: SpaceChats, now = Date.now()): Promise<{ stopped: number; of: number }> {
  const list = deadSwitchMessages(chats, now);
  let stopped = 0;
  for (const message of list) {
    const gone = await inTurn(message.tag, async () => {
      const kept = chats.history.messages().find((m) => m.peer === message.peer && m.tag === message.tag);
      if (!kept) return true;
      if (kept.held) {
        const dropped = await takeBack(currentSends(), kept.held).catch(() => false);
        if (!dropped) return false;
        await chats.e2e.letGoCopies(kept.peer.slice(CONTACT_PREFIX.length), kept.tag).catch(() => undefined);
      }
      stopSafety(kept.tag);
      await chats.history.remove(kept.peer, kept.tag);
      return true;
    });
    if (gone) stopped += 1;
  }
  if (stopped > 0) {
    void dropHeld(chats.e2e, currentSends()).catch(() => undefined);
    announceReceived();
  }
  return { stopped, of: list.length };
}
