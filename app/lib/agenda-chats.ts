// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Draft } from './appointment';
import type { Change, Missing, SendChange } from './calendar-changes';
import { CONTACT_PREFIX } from './calls';
import { canGroup, hasCore } from './core';
import { shownName } from './inbox';
import { spaceChats } from './space-chats';
import { spaceGroups } from './space-groups';

// Who an appointment can be proposed to from the Agenda (components/agenda.tsx): the open space's
// contacts and groups. A hidden place gives its own (app/chat.tsx).

/** `to`: `contact:…` or `group:…`, as an event keeps the chat it was agreed in. */
export type AgendaChat = { to: string; name: string };

/**
 * A place's chats, and how one opens with an appointment to look at before it goes. A hidden place's
 * also send a change of an event, and cancel one, once the owner said yes, and take what its Agenda
 * found to ask, shown over them too (components/calendar-asks.tsx).
 */
export type AgendaChats = {
  list: () => Promise<AgendaChat[]>;
  propose: (to: string, draft: Draft) => void;
  hidden?: { send: SendChange; cancel: (chat: string, i: string) => Promise<boolean>; asked: (asks: { changed: Change[]; missing: Missing[] }) => void };
};

const byName = (a: AgendaChat, b: AgendaChat) => a.name.localeCompare(b.name);

export async function spaceAgendaChats(): Promise<AgendaChat[]> {
  if (!hasCore()) return [];
  const [chats, groups] = await Promise.all([spaceChats().catch(() => null), canGroup() ? spaceGroups().catch(() => null) : null]);
  return [
    ...(chats?.e2e.contacts() ?? []).filter((c) => !c.request).map((c) => ({ to: `${CONTACT_PREFIX}${c.identity}`, name: shownName(c) })).sort(byName),
    ...(groups?.list() ?? []).filter((g) => g.status === 'in').map((g) => ({ to: `group:${g.id}`, name: g.name })).sort(byName),
  ];
}
