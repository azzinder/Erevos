// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The rows of a chat with Matrix, XMPP or Nostr for its one message list
// (components/message-list.tsx), the oldest first, as in a contact's chat (lib/thread-rows.ts) and a
// group's (lib/group-rows.ts). Each has a key that stays its own as more come: a message by its id,
// which is what goes to it (a quote, a pin, a starred one, where it was left) uses. The same id twice
// (a message the server gave twice) is told apart by how many came before it.

export type NetworkRow<M> = { key: string; message: M };

/** The key of the row of the message with this id. */
export const networkKey = (id: string): string => `n:${id}`;

export function networkRows<M>(messages: readonly M[], idOf: (message: M) => string): NetworkRow<M>[] {
  const seen = new Map<string, number>();
  return messages.map((message) => {
    const base = networkKey(idOf(message));
    const before = seen.get(base) ?? 0;
    seen.set(base, before + 1);
    return { key: before === 0 ? base : `${base}~${before}`, message };
  });
}

/** How long after it was sent one of ours still comes up from the message field as it shows (ms). */
export const FRESH_MS = 2500;

/** Whether one of ours was just sent, by when it was (ms). */
export const justSent = (mine: boolean, at: number, now: number): boolean => mine && now - at < FRESH_MS;
