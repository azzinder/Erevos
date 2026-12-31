// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Poll } from './chat-parts';
import { newTag, WAITING } from '../lock/history';
import { currentSpace } from '../lock/keys';
import { CONTACT_PREFIX } from './calls';
import { announceSpaceChats } from './devices';
import { waitingSender } from './receiver';
import { spaceChatsNow } from './space-chats';
import { spaceGroupsAt, spaceGroupsNow } from './space-groups';

// A message of the open space's sent without its chat's screen: a reply from a notice
// (lib/notice-reply.ts), or a change of an event sent to a chat (lib/calendar-follow.ts). It goes as
// one written in the chat: kept first, waiting, then sent, so with no connection it goes later by
// itself. Throws when it could not be kept: the space closed meanwhile, or the chat has to ask its
// owner something first.

const openSpace = () => {
  try {
    return currentSpace();
  } catch {
    return null;
  }
};

export async function sendQuietly(chat: string, words: string, parts: { poll?: Poll } = {}): Promise<void> {
  if (chat.startsWith('group:')) {
    const groups = spaceGroupsNow();
    if (!groups) throw new Error('No groups are open.');
    await groups.send(chat.slice('group:'.length), words, spaceGroupsAt.transport, parts);
    return;
  }
  const chats = spaceChatsNow();
  if (!chats) throw new Error('No chats are open.');
  const of = currentSpace();
  const identity = chat.slice(CONTACT_PREFIX.length);
  if (!chats.e2e.contacts().some((c) => c.identity === identity && !c.request)) throw new Error('No such contact.');
  // Their account has a new device, which the phone asks about before it sends (app/chat.tsx).
  if (chats.e2e.devicesNew(identity)) throw new Error('The chat asks first.');
  await chats.history.add({ peer: chat, text: words, mine: true, tag: newTag(), lasts: 0, mark: WAITING, at: Date.now(), ...parts });
  announceSpaceChats();
  // One already under way may have passed the message by: once more then.
  void (async () => {
    for (let n = 0; n < 2 && openSpace() === of; n++) {
      await waitingSender(chats, true)();
      if (!chats.history.messages().some((m) => m.mine && m.mark === WAITING && m.at <= Date.now())) break;
    }
  })()
    .catch(() => undefined)
    .then(announceSpaceChats);
}
