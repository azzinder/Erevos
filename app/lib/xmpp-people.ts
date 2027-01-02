// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { children, type XmlElement } from './xmpp-xml';

// Who is who in an XMPP group whose members' addresses are not shown (a channel): a name there is
// whoever has it now, and anyone may take one that was let go. A room with occupant ids (XEP-0421)
// gives each person an id of their own in it, the same whatever they call themselves and whenever
// they come back, which says nothing of their address. Erevos tells people apart by it: whose
// message may be changed or taken back (lib/xmpp-actions.ts), which are ours, what colour they have,
// and it says under a name when its person had another before, or when it was another person's.

export const NS_OCCUPANT = 'urn:xmpp:occupant-id:0';
const LONGEST = 256;

/** The id the room gave whoever sent `stanza`, in a room that says it gives them: one without says nothing, and what a member writes there themselves is not believed. */
export function occupantOf(stanza: XmlElement, gives: boolean | undefined): string | undefined {
  if (!gives) return undefined;
  const ids = children(stanza, 'occupant-id', NS_OCCUPANT).map((one) => one.attrs.id ?? '');
  return ids.length === 1 && ids[0] && ids[0].length <= LONGEST ? ids[0] : undefined;
}

type Said = { id: string; mine: boolean; by?: string; who?: string; oid?: string; call?: true };

/** What a person is told apart by in a group: their address where the room says it, else their id there, else the name they have. */
export const personKey = (message: Pick<Said, 'by' | 'who' | 'oid'>): string => message.who || message.oid || message.by || '';

/** What to say under a name: its person wrote as `before` until now, or someone else wrote under it until now. */
export type NameNote = { before: string } | 'other';

/** The messages, the oldest first, where a name needs a word: a person's first under a name that is new for them, and the first after a name went to someone else. Only of people the room tells apart. */
export function nameNotes(messages: Said[]): Map<string, NameNote> {
  const notes = new Map<string, NameNote>();
  const nameNow = new Map<string, string>();
  const holder = new Map<string, string>();
  // Someone with two apps in a group may have a name in each: each is said once.
  const known = new Set<string>();
  for (const message of messages) {
    const key = message.who || message.oid;
    if (!key || !message.by || message.mine || message.call) continue;
    const before = nameNow.get(key);
    const other = holder.get(message.by);
    // That the name was someone else's says more than what this person was called.
    if (other !== undefined && other !== key) notes.set(message.id, 'other');
    else if (before !== undefined && before !== message.by && !known.has(`${key} ${message.by}`)) notes.set(message.id, { before });
    known.add(`${key} ${message.by}`);
    nameNow.set(key, message.by);
    holder.set(message.by, key);
  }
  return notes;
}
