// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { InboxRow } from './inbox';

// The chats a person may be joined across (#141, components/other-networks.tsx), from each network
// that has its own: XMPP, Nostr and Matrix there; an edition with more networks adds theirs here
// (addPersonChats), so any chat is joined to any other, all ways.

/** A chat that can be joined to a person: its name for joins (lib/person-links.ts chatKey), its home row, its network's name as shown. */
export type PersonChat = { key: string; row: InboxRow; network: string };

type Source = () => PersonChat[];
const sources = new Set<Source>();

/** Adds the chats of a network of an edition's own. Returns how to take them away. */
export function addPersonChats(source: Source): () => void {
  sources.add(source);
  return () => {
    sources.delete(source);
  };
}

/** The chats of the networks added (addPersonChats), each once. */
export function addedPersonChats(): PersonChat[] {
  const out = new Map<string, PersonChat>();
  for (const source of sources) {
    try {
      for (const chat of source()) if (chat.key && !out.has(chat.key)) out.set(chat.key, chat);
    } catch {
      // A network that cannot say its chats now has none to offer.
    }
  }
  return [...out.values()];
}
