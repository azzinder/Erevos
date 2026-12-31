// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { currentSpace } from '../lock/keys';
import { loadCurrentSpaceData, updateSpaceData } from '../lock/space-data';
import type { Rtc } from './call';
import { callHelpers, linksNow, onDirect } from './direct';
import type { E2E } from './e2e';
import type { Groups, GroupTransport } from './groups';
import { nearby } from './nearby';
import { relayFor, sendSealed, spaceChats } from './space-chats';
import { TypingLinks, type LinkSaid, type LinkSignal } from './typing-links';

// «Typing…» in the open space's chats and groups, and in the hidden chats open (#123): whether it
// is said at all (SpaceData.sayTyping, on unless turned off; hidden chats say it as before), and how:
// straight between the two phones in SPEED, where a link is open (lib/typing-links.ts), else through
// the server, end to end encrypted, as before: in a contact's chat with the message that says it
// (app/chat.tsx typed), in a group to each member that has no open link (lib/groups.ts typing).
// Never in public groups. The space's chats and the hidden chats open have links of their own, each
// made with their own chats' contacts and sent their own way, so one never answers for the other.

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

/** Turns «Say when I am writing» on or off for the open space: kept, and the space's links close when off, unless its messages go over them. */
export async function setSayTyping(on: boolean): Promise<void> {
  const of = currentSpace();
  await updateSpaceData(of.space, of.key, { sayTyping: on });
  sayKept = { of, on };
  if (!on && !takesNow(false)) links?.closeAll();
}

// A contact's chat may have a link: SPEED, not through Tor, not hidden from the list, not a message
// request. What for is asked apart: «typing», where these chats say it, and messages.
function linkAllowed(e2e: E2E, identity: string): boolean {
  if (!linksNow() || e2e.torChat(identity)) return false;
  const contact = e2e.contacts().find((c) => c.identity === identity);
  return !!contact && !contact.hide && !contact.request;
}

// What came over a link, for the space's chats (false) or the hidden chats open (true).
// A link is offered, and an offer answered, as «typing» is said (app/chat.tsx typed): while they
// show online, as they see this phone, and Erevos shows.
// Whether Erevos shows is told by the chat screen (lib/receiver.ts appShown, which takes this file
// through the groups, so it cannot be taken here).
let shownNow: () => boolean = () => false;
// These chats tell that contact now that they are open (lib/e2e.ts tellsOpenNow: «Last seen» on,
// on the screen, not the space's while hidden chats are open nor hidden chats once closed, never a
// chat that appears offline nor a request), so neither answers for the other, and those told
// nothing of it hear nothing, not even no.
const mayAnswer = (e2e: E2E | null, identity: string): boolean => !!e2e && shownNow() && e2e.tellsOpenNow(identity) && e2e.onlineUntil(identity) > 0;

/** How links know whether Erevos shows now: an offer is answered only then. */
export function linksShownBy(shown: () => boolean): void {
  shownNow = shown;
}

const heardListeners = new Set<{ hidden: boolean; listener: (peer: string, said: LinkSaid) => void }>();
const heard = (hidden: boolean) => (peer: string, said: LinkSaid) => {
  heardListeners.forEach((one) => {
    if (one.hidden === hidden) one.listener(peer, said);
  });
  // What comes straight for a group goes where the group's own does.
  if (said.g) groupTypingHeard(said.g, peer);
};

/** Calls `listener` as «typing» comes over a link, from the contact `peer`: of the space's chats, or of the hidden chats open (`hidden`). Returns how to stop. */
export function onLinkTyping(listener: (peer: string, said: LinkSaid) => void, hidden = false): () => void {
  const one = { hidden, listener };
  heardListeners.add(one);
  return () => {
    heardListeners.delete(one);
  };
}

const helpers = async () => callHelpers(await loadCurrentSpaceData())[0] ?? [];

// Messages and marks straight, over the same links (lib/straight-road.ts): what opens and keeps
// what comes so, in the space's chats (false) and in the hidden chats open (true). Set by the chat
// screen, on Android alone: elsewhere no link says that it takes them, and all goes as before.
type Taker = (peer: string, packet: Uint8Array) => Promise<boolean>;
const takers = new Map<boolean, Taker>();
const chatsOf = (hidden: boolean): E2E | null => (hidden ? (hiddenNow?.e2e ?? null) : chatsNow);

/** The chat screen opens and keeps each packet that comes straight from a contact (`taker`), true once it is kept: of the space's chats, or of the hidden ones (`hidden`). Returns how to stop. */
export function takeStraight(taker: Taker, hidden: boolean): () => void {
  takers.set(hidden, taker);
  return () => {
    if (takers.get(hidden) === taker) takers.delete(hidden);
  };
}

// A linked device sends through the account's phone, and has its messages from it.
const takesNow = (hidden: boolean): boolean => takers.has(hidden) && !!chatsOf(hidden) && !chatsOf(hidden)!.throughPhone();

// What came is opened only while this phone shows open to them, as an offer is answered: in the
// background it goes through the server, which says it came with a notice, as before.
const take = (hidden: boolean) => async (peer: string, packets: Uint8Array[]): Promise<boolean> => {
  let kept = true;
  for (const packet of packets) {
    const e2e = chatsOf(hidden);
    const taker = takers.get(hidden);
    if (!e2e || !taker || !shownNow() || !e2e.tellsOpenNow(peer)) return false;
    kept = (await taker(peer, packet)) && kept;
  }
  return kept;
};

// A small file that came over a link: its first packet is taken as any message's, which tells the
// file (StraightSignal `b`) to what keeps the other files that go straight (lib/space-straight.ts,
// which sets this), and then that has its chunks.
type FileTaker = (peer: string, chunks: Uint8Array[], hidden: boolean) => Promise<boolean>;
let fileTaker: FileTaker | null = null;
const takeFile = (hidden: boolean) => async (peer: string, [told, ...chunks]: Uint8Array[]): Promise<boolean> =>
  !!fileTaker && (await take(hidden)(peer, [told])) && fileTaker(peer, chunks, hidden);

/** What opens and keeps the chunks of a small file that came over a link, true once they are kept. */
export function takeFilesStraight(taker: FileTaker): void {
  fileTaker = taker;
}

const linksOf = (hidden: boolean): TypingLinks | null => (hidden ? hiddenLinks() : links);

/** Whether a message may go straight to `peer` now: a link that takes them is open, and this chat tells them it is open («Last seen» on). */
export function carriesStraight(peer: string, hidden = false): boolean {
  return takesNow(hidden) && !!chatsOf(hidden)?.tellsOpenNow(peer) && (linksOf(hidden)?.carries(peer) ?? false);
}

/**
 * Gives the packets of a message to `peer` straight, in order: true once their phone kept them.
 * False when it did not say so, and the same packets are to go through the server: those that did
 * come open nothing the second time. `file`: the first tells a small file, and the rest are its chunks.
 */
export async function sayStraight(peer: string, packets: Uint8Array[], hidden = false, file = false): Promise<boolean> {
  return carriesStraight(peer, hidden) && ((await linksOf(hidden)?.give(peer, packets, file)) ?? false);
}

let links: TypingLinks | null = null;
let chatsNow: E2E | null = null;

/** The open space's links, made with `rtc` the first time. */
export function spaceLinks(rtc: Rtc): TypingLinks {
  if (links) return links;
  links = new TypingLinks({
    rtc,
    allowed: (peer) => !!chatsNow && linkAllowed(chatsNow, peer),
    typing: sayTypingNow,
    takes: () => takesNow(false),
    take: take(false),
    takeFile: takeFile(false),
    mayAnswer: (peer) => mayAnswer(chatsNow, peer),
    helpers,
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
    heard: heard(false),
  });
  return links;
}

/** The chats the space's links are for, as the space opens; null as it closes, when every link closes. */
export function linksFor(e2e: E2E | null): void {
  if (chatsNow !== e2e) links?.closeAll();
  chatsNow = e2e;
  sayKept = null;
}

let hiddenNow: { e2e: E2E; links: TypingLinks } | null = null;

/**
 * The hidden chats open have their links, with their own chats' contacts, their signals sent as
 * their messages go (`send`, through their own server); null as they close, when every link of
 * theirs closes. One place of hidden chats is open at a time.
 */
export function hiddenLinksFor(rtc: Rtc, e2e: E2E | null, send?: (peer: string, signal: LinkSignal) => Promise<void>): void {
  if (hiddenNow?.e2e === e2e) return;
  hiddenNow?.links.closeAll();
  hiddenNow = null;
  if (!e2e || !send) return;
  hiddenNow = {
    e2e,
    links: new TypingLinks({ rtc, allowed: (peer) => linkAllowed(e2e, peer), takes: () => takesNow(true), take: take(true), takeFile: takeFile(true), mayAnswer: (peer) => mayAnswer(e2e, peer), helpers, send, heard: heard(true) }),
  };
}

/** The links of the hidden chats open, or null while none are. */
export function hiddenLinks(): TypingLinks | null {
  return hiddenNow?.links ?? null;
}

onDirect(() => {
  if (linksNow()) return;
  links?.closeAll();
  hiddenNow?.links.closeAll();
});

/** A signal of a link from a contact of the space, or of the hidden chats open (`hidden`), as it came. */
export function linkSignal(rtc: Rtc, peer: string, signal: LinkSignal, hidden = false): void {
  const at = hidden ? hiddenLinks() : spaceLinks(rtc);
  void at?.signal(peer, signal).catch(() => undefined);
}

/**
 * Says to a group that this phone writes there now: straight to each member with an open link, and
 * to the rest through the server, in one group message (lib/groups.ts typing). A link is wanted with
 * each member who is a contact shown online, so the next goes straight. A group of the space, or of
 * the hidden chats open (`hidden`), whose own links and contacts are used.
 */
export async function sayGroupTyping(rtc: Rtc | null, groups: Groups, group: string, transport: GroupTransport, hidden = false): Promise<void> {
  if (!hidden && !sayTypingNow()) return;
  // Only members shown online are told, as a contact is in their chat: those this phone knows as
  // contacts. The rest learn nothing, and their queues on the server fill with none of it.
  const e2e = hidden ? (hiddenNow?.e2e ?? null) : chatsNow;
  if (!e2e) return;
  const all = rtc && linksNow() ? (hidden ? hiddenLinks() : spaceLinks(rtc)) : null;
  const rest = new Set<string>();
  const members = await groups.members(group).catch(() => []);
  for (const m of members) {
    const id = m.about?.id;
    if (m.me || !id || e2e.onlineUntil(id) <= 0) continue;
    if (all?.say(id, { t: 1, g: group })) continue;
    all?.want(id);
    rest.add(id);
  }
  await groups.typing(group, transport, rest);
}

const groupListeners = new Set<(group: string, from: string) => void>();

/** A member writes in a group now: through the server (lib/groups.ts onTyping) or straight. */
export function groupTypingHeard(group: string, from: string): void {
  groupListeners.forEach((listener) => listener(group, from));
}

/** Calls `listener` as a member writes in a group of the space, or of the hidden chats open, now. Returns how to stop. */
export function onGroupTyping(listener: (group: string, from: string) => void): () => void {
  groupListeners.add(listener);
  return () => {
    groupListeners.delete(listener);
  };
}
