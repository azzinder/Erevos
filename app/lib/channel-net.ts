// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { DoorKept } from '../lock/public-group-data';
import { dropFile, uploadGuarded } from './attachments';
import type { ChannelNet } from './channels';
import type { DoorRelay } from './public-doors';
import { canReadManyAt, createQueue, deleteQueue, fromHex, isQueueNotFound, MAX_ANY, receiveMessage, sameRelay, sendMessage, toHex, waitForAny, type Relay } from './relay';
import { contactTarget } from './space-chats';

// Channels' queues on relays (lib/channels.ts): made, read and deleted straight on this phone's
// relay, as its own queue is. What goes to a channel, or to its readers, goes as a message to a
// contact does: through this phone's relay, sealed for theirs when it is another. Many queues are
// looked at with one request, on the relay's path that takes no token.

/** What the connection that looks at a space's queues of channels is called (lib/relay.ts waitForAny). */
export const channelsWay = (space: number): string => `channels-${space}`;

/**
 * The queues on the relay `place` says, read when each is used. `space`: whose they are. Through
 * Tor a circuit goes by the name of what is asked on it, so two spaces' queues share none.
 */
export function relayChannels(place: () => Promise<DoorRelay>, space: number): ChannelNet {
  const at = (own: Relay, url: string): Relay => (sameRelay(own.url, url) ? own : { url });
  return {
    async open() {
      const { own, relayKey } = await place();
      const queue = await createQueue(own);
      return { relay: own.url, relayKey, recipient: toHex(queue.recipientId), sender: toHex(queue.senderId) };
    },
    async close(door) {
      const { own } = await place();
      await deleteQueue(at(own, door.relay), fromHex(door.recipient));
    },
    async take(door) {
      const { own } = await place();
      return receiveMessage(at(own, door.relay), fromHex(door.recipient));
    },
    async waiting(doors) {
      const { own } = await place();
      const found = new Map<DoorKept, 'none' | 'waiting' | 'gone'>();
      const homes = new Map<string, DoorKept[]>();
      for (const door of doors) {
        const home = [...homes.keys()].find((url) => sameRelay(url, door.relay)) ?? door.relay;
        homes.set(home, [...(homes.get(home) ?? []), door]);
      }
      let failed: unknown = null;
      for (const [url, mine] of homes) {
        const relay = at(own, url);
        for (let from = 0; from < mine.length; from += MAX_ANY) {
          const some = mine.slice(from, from + MAX_ANY);
          try {
            const said = canReadManyAt(relay) ? await waitForAny(relay, some.map((d) => fromHex(d.recipient)), 0, channelsWay(space)) : null;
            // A relay from before that: each queue is looked at as it is taken from.
            some.forEach((d, i) => found.set(d, said ? said[i] : 'waiting'));
          } catch (error) {
            if (isQueueNotFound(error)) some.forEach((d) => found.set(d, 'waiting'));
            else failed = error;
          }
        }
      }
      if (found.size === 0 && failed) throw failed;
      return doors.map((d) => found.get(d) ?? 'none');
    },
    async send(to, packet) {
      const { sends } = await place();
      await sendMessage(contactTarget(sends, to), fromHex(to.sender), packet, 'quiet');
    },
    async upload(ref) {
      return uploadGuarded((await place()).own, ref);
    },
    async lift(up) {
      await dropFile((await place()).own, { relay: up.relay, ids: up.drop ?? up.ids });
    },
  };
}
