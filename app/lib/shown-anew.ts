// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Message } from './chat-screen';

/**
 * The chat's messages with the history read whole again (`whole`), as once a look at the relay
 * that was under way as the chat opened ended: in place of those shown as it held them before
 * (`was`, their ids) and of any shown since that it holds too, by contact and tag; the rest, as
 * the radio brought them or as they are sent, after. A message already shown keeps its id (#211):
 * the list draws each message by its id, so a new id would draw it again from nothing, and all of
 * them at once looked like a flash as the chat opened.
 */
export function shownAnew(whole: Message[], list: Message[], was: Set<number>): Message[] {
  const key = (m: Message) => `${m.peer}\n${m.tag}`;
  const shownIds = new Map<string, number>();
  for (const m of list) if (m.tag && !shownIds.has(key(m))) shownIds.set(key(m), m.id);
  const used = new Set<number>();
  const kept = whole.map((m) => {
    const id = m.tag ? shownIds.get(key(m)) : undefined;
    if (id === undefined || used.has(id)) return m;
    used.add(id);
    return { ...m, id };
  });
  const held = new Set(whole.filter((m) => m.tag).map(key));
  return [...kept, ...list.filter((m) => !was.has(m.id) && !(m.tag && held.has(key(m))))];
}
