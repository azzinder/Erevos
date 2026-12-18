// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, type Href } from 'expo-router';

import { lockedChat, smsOwnOf } from './chat-protect';
import { matrixHistory, nostrHistory, SMS_DRAWN, smsHistory, xmppHistory } from './chat-history-adapters';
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
import { SmsLink } from './sms-link';
import { currentSpace } from '../lock/keys';
import { onSmsEvent, smsMessages, smsReady } from '../modules/erevos-sms';
import type { SmsOwn } from '../lock/sms-own';
import { keepUnsent } from './waiting';
import { shownIn as xmppShown } from './xmpp-rules';
import { onXmppChange, xmppNow, xmppSend } from './xmpp-store';
import { xmppDevices } from './xmpp';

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

// The SMS conversations locked with a PIN of their own in the space (lib/chat-protect.ts), kept only
// while a view of a person is open (FABLE! f1): read afresh as one opens and each time it reads the
// SMS, and dropped as the last closes, so a PIN set meanwhile is seen and nothing stays after the
// space closes. Until read, every one counts as locked and shows nothing.
let smsOwn: { space: number; list: readonly SmsOwn[] } | null = null;
const smsRead = new Set<() => void>();
async function readSmsOwn(): Promise<void> {
  let open;
  try {
    open = currentSpace();
  } catch {
    smsOwn = null;
    return;
  }
  const space = open.space;
  const link = await SmsLink.open(space, open.key).catch(() => null);
  // Not kept with no view open to use it, nor for a space no longer open.
  if (smsRead.size === 0) return;
  let still: number | null = null;
  try {
    still = currentSpace().space;
  } catch {
    still = null;
  }
  if (still !== space) return;
  const before = smsOwn;
  smsOwn = link ? { space, list: link.state.own ?? [] } : null;
  const same = !!before && !!smsOwn && before.space === smsOwn.space && JSON.stringify(before.list) === JSON.stringify(smsOwn.list);
  if (!same) for (const again of [...smsRead]) again();
}
function smsLocked(key: string): boolean {
  let space: number;
  try {
    space = currentSpace().space;
  } catch {
    return true;
  }
  if (!smsOwn || smsOwn.space !== space) return true;
  return lockedChat(smsOwnOf(smsOwn.list, accountOf(key)));
}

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
    guard: () => 'encrypted',
  });
  // An SMS conversation (#248): its SMS and MMS as its screen reads them; a text is written in its
  // own screen, which says it goes unencrypted and on which SIM, and may hold it a moment to undo.
  addPersonWay('sms', {
    name: 'SMS',
    // Its PIN looked at afresh first: one set since the view opened keeps its messages out.
    history: async (key) => {
      if (!smsReady()) return [];
      await readSmsOwn();
      return smsLocked(key) ? [] : smsHistory(await smsMessages(accountOf(key), SMS_DRAWN));
    },
    onChange: (again) => {
      smsRead.add(again);
      void readSmsOwn();
      const came = onSmsEvent('onSms', () => {
        void readSmsOwn();
        again();
      });
      return () => {
        smsRead.delete(again);
        came.remove();
        if (smsRead.size === 0) smsOwn = null;
      };
    },
    locked: smsLocked,
    on: () => moduleOn('sms') && smsReady(),
    open: (key, draft) => opened(`/sms?to=${encodeURIComponent(accountOf(key))}`, accountOf(key), draft),
    guard: () => 'none',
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
    guard: (key) => {
      const room = matrixNow().state?.rooms[accountOf(key)];
      return room ? (room.encrypted ? 'encrypted' : 'none') : null;
    },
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
    // OMEMO only where neither side goes without it and they have a device for it; a channel never is.
    guard: (key) => {
      const state = xmppNow().state;
      const chat = state?.chats[accountOf(key)];
      if (!state || !chat) return null;
      if (chat.plain || (chat.room && !chat.room.private)) return 'none';
      return chat.room || xmppDevices(state, accountOf(key)).length > 0 ? 'encrypted' : 'none';
    },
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
    guard: () => 'encrypted',
  });
}
