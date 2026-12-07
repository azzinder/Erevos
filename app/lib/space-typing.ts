// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { currentSpace } from '../lock/keys';
import { loadCurrentSpaceData, updateSpaceData } from '../lock/space-data';
import type { Rtc } from './call';
import { callHelpers, directNow, onDirect } from './direct';
import type { E2E } from './e2e';
import type { Groups, GroupTransport } from './groups';
import { nearby } from './nearby';
import { relayFor, sendSealed, spaceChats } from './space-chats';
import { TypingLinks, type LinkSaid, type LinkSignal } from './typing-links';

// «Typing…» in the open space's chats and groups (#123): whether it is said at all (SpaceData.sayTyping,
// on unless turned off), and how: straight between the two phones in SPEED, where a link is open
// (lib/typing-links.ts), else through the server, end to end encrypted, as before: in a contact's
// chat with the message that says it (app/chat.tsx typed), in a group to each member that has no
// open link (lib/groups.ts typing). Never in hidden chats, nor in public groups.

/** How often, at most, typing is said to a group, milliseconds: as to a contact (lib/chat-screen.ts TYPING_EVERY). */
export const GROUP_TYPING_EVERY = 4000;

let sayKept: { of: object; on: boolean } | null = null;

/** Whether the open space says «typing…» (SpaceData.sayTyping), as last read; on until read. */
export function sayTypingNow(): boolean {
  try {
    const of = currentSpace();
    if (sayKept?.of === of) return sayKept.on;
    void loadCurrentSpaceData().then(
      (data) => {
        sayKept = { of, on: data.sayTyping };
      },
      () => undefined,
    );
  } catch {
    return false;
  }
  return true;
}

/** Turns «Say when I am writing» on or off for the open space: kept, and links close when off. */
export async function setSayTyping(on: boolean): Promise<void> {
  const of = currentSpace();
  await updateSpaceData(of.space, of.key, { sayTyping: on });
  sayKept = { of, on };
  if (!on) links?.closeAll();
}

// The contact's chat may have a link: SPEED, not through Tor, not hidden, not a message request, and «typing» said at all.
function linkAllowed(e2e: E2E, identity: string): boolean {
  if (!directNow() || !sayTypingNow() || e2e.torChat(identity)) return false;
  const contact = e2e.contacts().find((c) => c.identity === identity);
  return !!contact && !contact.hide && !contact.request;
}

const heardListeners = new Set<(peer: string, said: LinkSaid) => void>();

/** Calls `listener` as «typing» comes over a link, from the contact `peer`. Returns how to stop. */
export function onLinkTyping(listener: (peer: string, said: LinkSaid) => void): () => void {
  heardListeners.add(listener);
  return () => {
    heardListeners.delete(listener);
  };
}

let links: TypingLinks | null = null;
let chatsNow: E2E | null = null;

/** The open space's links, made with `rtc` the first time. */
export function spaceLinks(rtc: Rtc): TypingLinks {
  if (links) return links;
  links = new TypingLinks({
    rtc,
    allowed: (peer) => !!chatsNow && linkAllowed(chatsNow, peer),
    async helpers() {
      return callHelpers(await loadCurrentSpaceData())[0] ?? [];
    },
    async send(peer: string, signal: LinkSignal) {
      const { e2e } = await spaceChats();
      const data = await loadCurrentSpaceData();
      const url = data.url.trim();
      const sends = url && data.ownQueue ? (relayFor(url, data.token, data.via, data.viaToken) ?? { url, token: data.token.trim() || undefined }) : null;
      const sealed = await e2e.seal(peer, '', data.ownQueue?.senderHex ?? '', { more: { tl: signal } });
      // Quiet, as typing is: never a notification, never kept to send again.
      const relay = sends && sealed.sender ? () => sendSealed(sends, sealed, [sealed.packet], 'quiet', () => e2e.firstSent(peer)) : null;
      await e2e.copiesAfter(sealed.copies, nearby.deliver(peer, sealed.first ? [sealed.first, sealed.packet] : [sealed.packet], relay));
    },
    heard: (peer, said) => heardListeners.forEach((listener) => listener(peer, said)),
  });
  onDirect(() => {
    if (!directNow()) links?.closeAll();
  });
  return links;
}

/** The chats the links are for, as the space opens; null as it closes, when every link closes. */
export function linksFor(e2e: E2E | null): void {
  if (chatsNow !== e2e) links?.closeAll();
  chatsNow = e2e;
  sayKept = null;
}

/** A signal of a link from a contact of the space, as it came. */
export function linkSignal(rtc: Rtc, peer: string, signal: LinkSignal): void {
  void spaceLinks(rtc).signal(peer, signal).catch(() => undefined);
}

/**
 * Says to a group of the space that this phone writes there now: straight to each member with an
 * open link, and to the rest through the server, in one group message (lib/groups.ts typing). A
 * link is wanted with each member who is a contact shown online, so the next goes straight.
 */
export async function sayGroupTyping(rtc: Rtc | null, groups: Groups, group: string, transport: GroupTransport): Promise<void> {
  if (!sayTypingNow()) return;
  const told = new Set<string>();
  const e2e = chatsNow;
  if (rtc && e2e && directNow()) {
    const all = spaceLinks(rtc);
    const members = await groups.members(group).catch(() => []);
    for (const m of members) {
      const id = m.about?.id;
      if (m.me || !id || e2e.onlineUntil(id) <= 0) continue;
      if (all.say(id, { t: 1, g: group })) told.add(id);
      else all.want(id);
    }
  }
  await groups.typing(group, transport, told);
}

const groupListeners = new Set<(group: string, from: string) => void>();

/** A member writes in a group now: through the server (lib/groups.ts onTyping) or straight. */
export function groupTypingHeard(group: string, from: string): void {
  groupListeners.forEach((listener) => listener(group, from));
}

/** Calls `listener` as a member writes in one of the space's groups now. Returns how to stop. */
export function onGroupTyping(listener: (group: string, from: string) => void): () => void {
  groupListeners.add(listener);
  return () => {
    groupListeners.delete(listener);
  };
}

// What comes straight over a link for a group goes where the group's own does.
onLinkTyping((peer, said) => {
  if (said.g) groupTypingHeard(said.g, peer);
});
