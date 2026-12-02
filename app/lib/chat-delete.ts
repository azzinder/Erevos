// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Archive } from '../lock/archive';
import { currentSpace } from '../lock/keys';

import { CONTACT_PREFIX } from './chat-screen';
import { changedHere } from './devices';
import { spaceChats } from './space-chats';

// Delete messages from home's list of chats, held down (components/chat-actions.tsx, #100): the
// messages of the open space's chat with a contact go from this phone, the contact stays, and the
// account's linked devices do the same, as This phone does in the chat's Details (app/chat.tsx
// forgetChatHere). The chat is not opened for it, so nothing in it is marked read, and nothing of
// it rides on an address, which any app or web page can open (lib/open-link.ts): it is asked for
// only by a tap in the list. Deleting on the contact's phone too stays in the chat's Details.

/** Whether the chat with the contact (identity, hex) goes on from imported messages, which Delete messages leaves. */
export async function importedStay(identity: string): Promise<boolean> {
  try {
    const { space, key } = currentSpace();
    return (await Archive.open('space', space, key)).linked(identity).length > 0;
  } catch {
    return false;
  }
}

/** Deletes the messages of the open space's chat with the contact from this phone, and from the account's linked devices. */
export async function deleteChatHere(identity: string): Promise<void> {
  const { history } = await spaceChats();
  await history.clear(`${CONTACT_PREFIX}${identity}`);
  changedHere({ c: identity, gone: true });
}
