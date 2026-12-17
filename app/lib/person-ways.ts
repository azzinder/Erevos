// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, type Href } from 'expo-router';

import { lockedChat } from './chat-protect';
import { matrixHistory, nostrHistory, xmppHistory } from './chat-history-adapters';
import { forwardTo } from './forward';
import { wordsToSend } from './link-clean';
import { lookNow } from './look-now';
import { shownIn as matrixShown } from './matrix-rules';
import { matrixNow, matrixSend, onMatrixChange } from './matrix-store';
import { moduleOn } from './modules';
import { shownIn as nostrShown } from './nostr-rules';
import { nostrDmNow, nostrDmSend, onNostrDmChange } from './nostr-dm-store';
import { accountOf } from './person-links';
import { addPersonWay, erevosHistory } from './person-thread';
import { announceReceived, onReceived } from './receiver';
import { spaceChatsNow } from './space-chats';
import { keepUnsent } from './waiting';
import { shownIn as xmppShown } from './xmpp-rules';
import { onXmppChange, xmppNow, xmppSend } from './xmpp-store';

// How the one view of a person (#245, app/person-chat.tsx) reaches the space's own chats of each network
// this edition has: Erevos's contacts, Matrix rooms, XMPP and Nostr chats. Only the space's: a
// hidden place's chats are never joined to a person. A text goes as that chat sends one, with its
// links cleaned as there (#236); files, voice and answers stay in each chat's own screen. Opening a
// chat hands it what was typed (lib/forward.ts), which its field starts with.

const opened = (href: string, to: string, draft?: string) => {
  if (draft) forwardTo(to, { text: draft, photo: null });
  router.push(href as Href);
};

const identityOf = (key: string) => key.slice('erevos:'.length);

let added = false;

/** Adds Erevos's own networks to the one view, once. */
export function addOwnPersonWays(): void {
  if (added) return;
  added = true;
  addPersonWay('erevos', {
    name: 'Erevos',
    history: async (key) => {
      const chats = spaceChatsNow();
      return chats ? erevosHistory(chats.history.messages(), identityOf(key), Date.now()) : [];
    },
    onChange: onReceived,
    locked: (key) => {
      const chats = spaceChatsNow();
      // With the space's chats not read yet, as locked: nothing of it shows until they are.
      return !chats || chats.e2e.pinOf(identityOf(key)) !== null;
    },
    // Kept waiting in its chat and sent as the others that wait (lib/waiting.ts), as an SOS is.
    send: async (key, text) => {
      const chats = spaceChatsNow();
      if (!chats || !chats.e2e.contacts().some((c) => c.identity === identityOf(key))) throw new Error('not a contact');
      const words = wordsToSend(text);
      const kept = await keepUnsent(chats.history, [{ peer: `contact:${identityOf(key)}`, at: Date.now(), lasts: 0, parts: {}, text: words, quiet: false }]);
      if (kept !== 1) throw new Error('not kept');
      announceReceived();
      lookNow();
    },
    open: (key, draft) => opened(`/chat?contact=${identityOf(key)}`, `contact:${identityOf(key)}`, draft),
  });
  addPersonWay('matrix', {
    name: 'Matrix',
    history: async (key) => {
      const state = matrixNow().state;
      const room = state?.rooms[accountOf(key)];
      return room ? matrixHistory(matrixShown(room), state!.userId, (who) => room.members[who]?.name || who, !room.direct) : [];
    },
    onChange: onMatrixChange,
    locked: (key) => lockedChat(matrixNow().state?.rooms[accountOf(key)]),
    on: () => moduleOn('matrix'),
    send: (key, text) => matrixSend(accountOf(key), wordsToSend(text)),
    open: (key, draft) => opened(`/matrix-chat?room=${encodeURIComponent(accountOf(key))}`, key, draft),
  });
  addPersonWay('xmpp', {
    name: 'XMPP',
    history: async (key) => {
      const chat = xmppNow().state?.chats[accountOf(key)];
      return chat ? xmppHistory(xmppShown(chat), '', (address) => address, false) : [];
    },
    onChange: onXmppChange,
    locked: (key) => lockedChat(xmppNow().state?.chats[accountOf(key)]),
    on: () => moduleOn('xmpp'),
    // With no OMEMO on their side it throws, and the view opens the chat, whose card asks.
    send: (key, text) => xmppSend(accountOf(key), wordsToSend(text)),
    open: (key, draft) => opened(`/xmpp-chat?jid=${encodeURIComponent(accountOf(key))}`, key, draft),
  });
  addPersonWay('nostr', {
    name: 'Nostr',
    history: async (key) => {
      const chat = nostrDmNow().state?.chats[accountOf(key)];
      return chat ? nostrHistory(nostrShown(chat), (person) => person, false) : [];
    },
    onChange: onNostrDmChange,
    locked: (key) => lockedChat(nostrDmNow().state?.chats[accountOf(key)]),
    on: () => moduleOn('nostr'),
    send: async (key, text) => {
      await nostrDmSend(accountOf(key), wordsToSend(text));
    },
    open: (key, draft) => opened(`/nostr-chat?key=${accountOf(key)}`, key, draft),
  });
}
