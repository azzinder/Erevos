// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { appointedIn } from '../lock/history';
import { unanswered, type Appointment, type Draft } from './appointment';
import type { Change, Missing, SendChange } from './calendar-changes';
import { CONTACT_PREFIX } from './calls';
import { canGroup, hasCore } from './core';
import { appointedInGroup } from './groups';
import { shownName } from './inbox';
import { spaceChats } from './space-chats';
import { spaceGroups } from './space-groups';

// Who an appointment can be proposed to from the Agenda (components/agenda.tsx): the open space's
// contacts and groups. A hidden place gives its own (app/chat.tsx).

/** `to`: `contact:…` or `group:…`, as an event keeps the chat it was agreed in. */
export type AgendaChat = { to: string; name: string };

/** An appointment proposed in a chat and not answered yet; `ours`: it waits for our answer. */
export type Waiting = { chat: string; w: Appointment; ours: boolean };

/**
 * A place's chats, and how one opens with an appointment to look at before it goes. A hidden place's
 * also send a change of an event, and cancel one, once the owner said yes, and take what its Agenda
 * found to ask, shown over them too (components/calendar-asks.tsx).
 */
export type AgendaChats = {
  list: () => Promise<AgendaChat[]>;
  propose: (to: string, draft: Draft) => void;
  /** Opens one. */
  open: (to: string) => void;
  /** What is proposed in them and waits for an answer. */
  waiting: () => Promise<Waiting[]>;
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

/** What waits for an answer in a place's contacts' chats and its groups (`groups`: each with its messages). */
export function waitingIn(messages: Parameters<typeof appointedIn>[0], groups: { id: string; messages: Parameters<typeof appointedInGroup>[0] }[]): Waiting[] {
  const chats = new Map<string, Parameters<typeof appointedIn>[0][number][]>();
  for (const m of messages) if (m.poll?.w) chats.set(m.peer, [...(chats.get(m.peer) ?? []), m]);
  return [
    ...[...chats].flatMap(([chat, list]) => unanswered(appointedIn(list)).map((one) => ({ chat, ...one }))),
    ...groups.flatMap((g) => unanswered(appointedInGroup(g.messages), true).map((one) => ({ chat: `group:${g.id}`, ...one }))),
  ];
}

export async function spaceWaiting(): Promise<Waiting[]> {
  if (!hasCore()) return [];
  const [chats, groups] = await Promise.all([spaceChats().catch(() => null), canGroup() ? spaceGroups().catch(() => null) : null]);
  const inside = (groups?.list() ?? []).filter((g) => g.status === 'in');
  return waitingIn(chats?.history.messages() ?? [], inside.map(({ id }) => ({ id, messages: groups!.messages(id) })));
}
