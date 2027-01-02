// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { shotsBlocked } from './chat-protect';
import { t } from './i18n';
import type { InboxRow } from './inbox';
import { wordsToSend } from './link-clean';
import { matrixNow } from './matrix-store';
import { nostrDmNow } from './nostr-dm-store';
import type { PcLine } from './pc-chats';
import { pcSource } from './pc-source';
import { chatKey, networkOf } from './person-links';
import { partsOf, personTimeline, personWay, personWords } from './person-thread';
import { addOwnPersonWays } from './person-ways';
import { kindOf } from './read-all';
import { onReceived } from './receiver';
import { sendQuietly } from './send-quietly';
import { spaceChats, spaceChatsNow } from './space-chats';
import { groupMemberSaid, publicMemberName, spaceGroups, spaceGroupsNow } from './space-groups';
import { xmppNow } from './xmpp-store';

// A chat's card on the home screen, open (components/home-stack.tsx): its last messages, and what is
// written there. Erevos's own chats are read as a computer's page is given them (lib/pc-source.ts),
// so what came to be seen once says only that; the other networks' as one person's view reads them
// (lib/person-thread.ts). Showing them there tells the other side nothing: they are read only when
// the chat opens, is marked so, or is answered. A chat locked with its PIN, one whose screenshots
// are blocked and a message request never open in place: their own screen does, which asks and hides
// as it must.

export type HomeLine = { id: string; mine: boolean; by?: string; text: string; at: number };

/** Whether a contact's chat opens only on its own screen; one not read yet does, until it is known. */
export const contactApart = (contact: { shots?: unknown; request?: unknown; locked?: unknown } | undefined): boolean => !contact || !!contact.shots || !!contact.request || !!contact.locked;

/** Whether the chat opens only on its own screen. */
export function opensApart(row: InboxRow): boolean {
  return partsOf(row).some((part) => {
    if (part.locked || part.invited) return true;
    const of = kindOf(part);
    if (of.kind === 'contact') {
      const contact = spaceChatsNow()?.e2e.contacts().find((c) => c.identity === of.identity);
      return contactApart(contact);
    }
    if (of.kind === 'group') {
      const group = spaceGroupsNow()?.list().find((g) => g.id === of.id);
      return !group || group.status !== 'in' || !!group.locked || shotsBlocked(group as { shots?: unknown });
    }
    if (of.kind === 'matrix') return shotsBlocked(matrixNow().state?.rooms[of.room]);
    if (of.kind === 'xmpp') return shotsBlocked(xmppNow().state?.chats[of.jid]);
    if (of.kind === 'nostr') return shotsBlocked(nostrDmNow().state?.chats[of.key]);
    // An SMS conversation's own rules are read with its messages (lastLines), which say none when it is locked.
    return false;
  });
}

// What a line without words is.
function saidOf(line: PcLine): string {
  if (line.w) return line.w;
  return line.x === 'photo' ? t('Photo') : line.x === 'voice' ? t('Voice message') : line.x === 'file' ? t('A file') : line.x === 'once' ? t('Opens once, in the chat') : '…';
}

const sourceNow = () => {
  const chats = spaceChatsNow();
  if (!chats) return null;
  const groups = spaceGroupsNow();
  return pcSource({
    e2e: chats.e2e,
    history: chats.history,
    groups: groups && { list: () => groups.list(), messages: (id) => groups.messages(id), members: async () => [], send: async () => undefined, markRead: async () => undefined },
    publicName: publicMemberName,
    saidName: groupMemberSaid,
    sendWaiting: async () => undefined,
    changed: () => undefined,
    readFile: async () => null,
  });
};

/** The chat's last messages, oldest first. */
export async function lastLines(row: InboxRow, most: number): Promise<HomeLine[]> {
  if (opensApart(row)) return [];
  const of = kindOf(row);
  if (!row.person && (of.kind === 'contact' || of.kind === 'group')) {
    const lines = sourceNow()?.lines(of.kind === 'contact' ? `contact:${of.identity}` : `group:${of.id}`) ?? [];
    return lines.slice(-most).map((line) => ({ id: line.m, mine: !!line.me, ...(line.by ? { by: line.by } : {}), text: saidOf(line), at: line.at }));
  }
  addOwnPersonWays();
  const keys = partsOf(row).map(chatKey).filter(Boolean);
  const parts = await Promise.all(
    keys.map(async (key) => {
      const way = personWay(networkOf(key));
      if (!way || !(way.on?.() ?? true)) return { key, messages: [] };
      // The SMS's locks are read with them: asked after.
      const messages = await way.history(key).catch(() => []);
      return { key, messages: way.locked(key) ? [] : messages };
    }),
  );
  return personTimeline(parts).slice(-most).map((m) => ({ id: `${m.key}|${m.id}`, mine: m.mine, ...(m.by ? { by: m.by } : {}), text: personWords(m) || '…', at: m.at }));
}

/** Told when the chat may have something new. */
export function onChatLines(row: InboxRow, again: () => void): () => void {
  addOwnPersonWays();
  const stops: (() => void)[] = [onReceived(again)];
  for (const network of new Set(partsOf(row).map((part) => networkOf(chatKey(part))).filter((n) => n && n !== 'erevos'))) {
    const stop = personWay(network)?.onChange?.(again);
    if (stop) stops.push(stop);
  }
  let live = true;
  // Erevos's own, should home show before they were read.
  void spaceChats().then(() => live && again(), () => undefined);
  if (kindOf(row).kind === 'group') {
    void spaceGroups().then((groups) => {
      if (!live) return;
      stops.push(groups.onChange(again));
      again();
    }, () => undefined);
  }
  return () => {
    live = false;
    stops.forEach((stop) => stop());
  };
}

// How a text goes from the card: none where only the chat's own screen sends (an SMS, which says there
// that it is not encrypted and on which SIM it goes; one person's chats, which choose the network).
function sender(row: InboxRow): ((text: string) => Promise<void>) | null {
  if (row.person || row.sms || opensApart(row)) return null;
  const of = kindOf(row);
  if (of.kind === 'contact') return (text) => sendQuietly(`contact:${of.identity}`, wordsToSend(text));
  if (of.kind === 'group') return (text) => sendQuietly(`group:${of.id}`, wordsToSend(text));
  addOwnPersonWays();
  const key = chatKey(row);
  const send = personWay(networkOf(key))?.send;
  return key && send ? (text) => send(key, text) : null;
}

export const canWrite = (row: InboxRow): boolean => sender(row) !== null;

/** Sends a text in the chat. Throws when it could not be kept: its own screen says why. */
export async function writeThere(row: InboxRow, text: string): Promise<void> {
  const send = sender(row);
  if (!send) throw new Error('Not from here.');
  await send(text);
}

/**
 * Sends a text from the chat's card, and says what came of it: 'sent'; 'stays' where a network could
 * not send it, for it may wait in its own chat to go again (lib/matrix.ts, lib/xmpp.ts), and the same
 * words taken there too would go twice, so they stay in the card; 'there' where Erevos has to ask
 * something first, or could not keep it, which the chat's own screen does, with the words.
 */
export async function sendFromCard(row: InboxRow, text: string): Promise<'sent' | 'stays' | 'there'> {
  try {
    await writeThere(row, text);
    return 'sent';
  } catch {
    return row.network ? 'stays' : 'there';
  }
}
