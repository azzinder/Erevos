// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The rows of a group's chat for its one message list (components/message-list.tsx), the oldest
// first, as in a contact's chat (lib/thread-rows.ts). Each has a key that stays its own as more
// come: a message by its tag, which is what goes to it (a quote, one found, a pin, where it was
// left) uses; a note of who joined or left, which has no tag, by when it was written. The same twice
// (a message kept twice, two notes in one millisecond) is told apart by how many came before it.

export type GroupRow<M> = { key: string; message: M };

/** The key of the row of the group's message with this tag. */
export const groupKey = (tag: string): string => `g:${tag}`;

export function groupRows<M extends { tag: string; at: number }>(messages: readonly M[]): GroupRow<M>[] {
  const seen = new Map<string, number>();
  return messages.map((message) => {
    const base = message.tag ? groupKey(message.tag) : `n:${message.at}`;
    const before = seen.get(base) ?? 0;
    seen.set(base, before + 1);
    return { key: before === 0 ? base : `${base}~${before}`, message };
  });
}
