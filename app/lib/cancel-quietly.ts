// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { appointedIn } from '../lock/history';
import { CONTACT_PREFIX } from './calls';
import { loadCurrentSpaceData } from '../lock/space-data';
import { appointedInGroup } from './groups';
import { nearby } from './nearby';
import { nostrOnlyWay } from './nostr-chats';
import { relayFor, sendSealed, spaceChats } from './space-chats';
import { spaceGroups, spaceGroupsAt } from './space-groups';

// Cancels an appointment of ours without its chat's screen (his word of 12-31): an event of another
// calendar that was sent to a chat is gone from its calendar, and the owner said to tell them
// (components/agenda.tsx). It ends the poll that carries it, as End does in the chat.

/** Whether there was one of ours still in the chat to end. Throws when it did not go. */
export async function cancelQuietly(chat: string, i: string): Promise<boolean> {
  if (chat.startsWith('group:')) {
    const id = chat.slice('group:'.length);
    const groups = await spaceGroups();
    const first = appointedInGroup(await groups.messages(id)).filter((m) => m.w.i === i).sort((a, b) => a.at - b.at)[0];
    if (!first || first.from !== '' || first.closed) return false;
    await groups.mark(id, { t: 'close', tag: first.tag }, spaceGroupsAt.transport);
    return true;
  }
  const { e2e, history } = await spaceChats();
  const identity = chat.slice(CONTACT_PREFIX.length);
  const first = appointedIn(history.messages().filter((m) => m.peer === chat)).filter((m) => m.w.i === i).sort((a, b) => a.at - b.at)[0];
  if (!first || first.from !== '' || first.closed) return false;
  const data = await loadCurrentSpaceData();
  const url = data.url.trim();
  const sends = url && data.ownQueue ? relayFor(url, data.token, data.via, data.viaToken) : null;
  const sealed = await e2e.seal(identity, '', data.ownQueue?.senderHex ?? '', { more: { close: { tag: first.tag } } });
  const relay = sends && sealed.sender ? () => sendSealed(sends, sealed, [sealed.packet], 'quiet', () => e2e.firstSent(identity)) : nostrOnlyWay(e2e, identity, sealed, [sealed.packet]);
  await e2e.copiesAfter(sealed.copies, nearby.deliver(identity, sealed.first ? [sealed.first, sealed.packet] : [sealed.packet], relay));
  await history.close(chat, first.tag, true, Date.now());
  return true;
}
