// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { connectionConfig, describedSdp, type Connection, type DataChannel, type Rtc } from './call';
import { randomBytes, toHex } from './crypto';
import type { LinkSignal } from './link-signal';
import { StraightRoad, type RoadWaits } from './straight-road';

export { checkedLinkSignal, type LinkSignal } from './link-signal';

// «Typing…» straight between two phones (#123), in SPEED only (lib/direct.ts): while a chat with a
// contact, or a group they are in, is open, and they show online, a small connection of its own
// goes straight between the two phones over the internet, as a call does, with one data channel and
// nothing else, and «typing» goes over it instead of through the server, which then never sees when
// anyone writes. Its two descriptions go as signals end to end encrypted (Carried.tl), through the
// server or nearby, as a call's do, so the channel's own encryption (DTLS) is tied to the contact:
// what comes over it is theirs. Each phone sees the other's internet address, as in a call in SPEED;
// a phone not in SPEED, or for whom the chat goes through Tor, or a contact hidden from the list or
// a message request, never makes one and answers an offer with no (`x`), so its address is never in an answer. With no link, or one not
// open yet, «typing» goes through the server as before (app/chat.tsx typed, lib/groups.ts typing).
// A link unused for LINK_IDLE closes; one that does not open within LINK_WAIT, or is refused, is not
// tried again with that contact for TRY_AGAIN. One is offered, and an offer answered, only while this phone shows
// online to that contact and Erevos shows (LinkPlace.mayAnswer), as «typing» is said, and at most
// once each ANSWER_EVERY: else it is let go, unanswered, so a contact cannot learn by offers alone
// when this phone is open, nor its address, more than a message read would tell them.
//
// Between two phones that both take them (LinkPlace.take, said in the signals as `m`), the link has a
// second channel, for the chat's messages and marks themselves (lib/straight-road.ts). It is made
// whether «typing» is said or not; a link that would carry neither is not made.

/** What goes over a link: typing to us, in group `g` or in our chat. */
export type LinkSaid = { t: 1; g?: string };

export const LINK_IDLE = 3 * 60_000;
export const LINK_WAIT = 20_000;
export const TRY_AGAIN = 10 * 60_000;
/** How long a contact is not tried again after an open link went silent or was cut: until they answer again. */
export const AFTER_CUT = 2 * 60_000;
/** The least time between two answers to one contact. */
export const ANSWER_EVERY = 2 * 60_000;
/** The most links at once: one per contact. */
export const LINKS_MOST = 12;
const LABEL = 'erevos-typing';
// Both sides open the same channel by its number, so neither waits for the other to announce it.
const CHANNEL_ID = 7;
const MAX_SAID = 200;

/** What came over a link: checked, or null. */
export function checkedLinkSaid(text: unknown): LinkSaid | null {
  if (typeof text !== 'string' || text.length > MAX_SAID) return null;
  try {
    const v = JSON.parse(text) as Record<string, unknown>;
    if (v.t !== 1) return null;
    if (v.g === undefined) return { t: 1 };
    if (typeof v.g === 'string' && /^[0-9a-f]{64}$/.test(v.g)) return { t: 1, g: v.g };
  } catch {
    // Not ours.
  }
  return null;
}

/** Where links are made: for the open space's chats (lib/space-links.ts). */
export type LinkPlace = {
  rtc: Rtc | null;
  /** Whether a link with `peer` may be made or answered now: SPEED, a contact of these chats, not through Tor, not hidden from the list, not a request. */
  allowed(peer: string): boolean;
  /** Whether a link with `peer` is offered, or their offer answered, now: this phone shows online to them, as they do, and Erevos shows. Unsaid, always. */
  mayAnswer?(peer: string): boolean;
  /** The helper servers asked for this phone's internet address (lib/direct.ts callHelpers). */
  helpers(peer: string): Promise<string[]>;
  /** Sends a signal to `peer`, end to end encrypted. */
  send(peer: string, signal: LinkSignal): Promise<void>;
  /** What came over the link with `peer`. */
  heard(peer: string, said: LinkSaid): void;
  /** Whether «typing» is said in these chats. Unsaid, always. */
  typing?(): boolean;
  /** Whether these chats take messages over their links now (take). Unsaid, never. */
  takes?(): boolean;
  /** Opens and keeps the packets of a message that came over the link with `peer`: true once they are kept. */
  take?(peer: string, packets: Uint8Array[]): Promise<boolean>;
  /** The same for a small file: the packet that tells it, and its chunks. Unsaid, none is taken. */
  takeFile?(peer: string, packets: Uint8Array[]): Promise<boolean>;
};

type Link = { id: string; ours: boolean; connection: Connection; channel: DataChannel | null; road: StraightRoad | null; open: boolean; used: number; timer: ReturnType<typeof setTimeout> | null };

/** The links of a place, by contact. */
export class TypingLinks {
  private readonly links = new Map<string, Link>();
  private readonly resting = new Map<string, number>();
  private readonly answered = new Map<string, number>();
  private readonly place: LinkPlace;
  private readonly now: () => number;
  private readonly waits: Partial<RoadWaits>;

  constructor(place: LinkPlace, now: () => number = Date.now, waits: Partial<RoadWaits> = {}) {
    this.place = place;
    this.now = now;
    this.waits = waits;
  }

  /** Whether the link with `peer` is open. */
  isOpen(peer: string): boolean {
    return this.links.get(peer)?.open === true;
  }

  /** How many links there are, open or opening. */
  count(): number {
    return this.links.size;
  }

  /** A chat with `peer` (or a group with them) is open, and they show online: a link is made, if it may be. */
  want(peer: string): void {
    const held = this.links.get(peer);
    if (held) {
      held.used = this.now();
      return;
    }
    if (!this.place.rtc || !this.place.allowed(peer) || this.links.size >= LINKS_MOST || (!this.takes() && !this.types())) return;
    // An offer tells this phone's address, so none goes to someone it says nothing else to.
    if (this.place.mayAnswer?.(peer) === false) return;
    if ((this.resting.get(peer) ?? 0) > this.now()) return;
    void this.offer(peer).catch(() => this.drop(peer, true));
  }

  /** Says `said` over the link with `peer`: false when there is no open link, and it goes through the server. */
  say(peer: string, said: LinkSaid): boolean {
    const link = this.links.get(peer);
    if (!link?.open || !link.channel || link.channel.readyState !== 'open') return false;
    if (!this.place.allowed(peer)) {
      this.drop(peer, false);
      return false;
    }
    try {
      link.channel.send(JSON.stringify(said));
      link.used = this.now();
      return true;
    } catch {
      this.drop(peer, false);
      return false;
    }
  }

  /** Whether a message may be given to `peer` over the link now. */
  carries(peer: string): boolean {
    const link = this.links.get(peer);
    return !!link?.open && !!link.road?.isOpen() && this.place.allowed(peer);
  }

  /** Gives the packets of a message to `peer` over the link: true once their phone said it kept them; else false, and the same packets go through the server. `file`: the first tells a small file, and the rest are its chunks. */
  async give(peer: string, packets: Uint8Array[], file = false): Promise<boolean> {
    const link = this.links.get(peer);
    if (!link?.open || !link.road) return false;
    if (!this.place.allowed(peer)) {
      this.drop(peer, false);
      return false;
    }
    return link.road.give(packets, file);
  }

  /** A signal from `peer`, as it came in an encrypted message. */
  async signal(peer: string, signal: LinkSignal): Promise<void> {
    const held = this.links.get(peer);
    if (signal.k === 'x') {
      if (held?.id === signal.i) this.drop(peer, true);
      return;
    }
    if (signal.k === 'a') {
      if (!held?.ours || held.id !== signal.i || held.open) return;
      if (signal.m && this.takes()) this.roadOf(peer, held);
      // Neither «typing» nor messages would go over it.
      else if (!this.types()) return this.drop(peer, true);
      await held.connection.setRemoteDescription({ type: 'answer', sdp: signal.s! }).catch(() => this.drop(peer, true));
      return;
    }
    // An offer. Both phones may offer at once: the offer with the lower id goes on, the other is let go.
    if (held) {
      if (held.ours && !held.open && held.id < signal.i) return;
      this.drop(peer, false);
    }
    // Not shown online to them now, or answered them a moment ago: let go, with no word.
    if (this.place.mayAnswer?.(peer) === false || this.now() - (this.answered.get(peer) ?? -Infinity) < ANSWER_EVERY) return;
    this.answered.set(peer, this.now());
    const road = signal.m === 1 && this.takes();
    if (!this.place.rtc || !this.place.allowed(peer) || this.links.size >= LINKS_MOST || (!road && !this.types())) {
      await this.place.send(peer, { i: signal.i, k: 'x' }).catch(() => undefined);
      return;
    }
    const helpers = await this.place.helpers(peer).catch(() => [] as string[]);
    const link = this.make(peer, signal.i, false, helpers);
    if (road) this.roadOf(peer, link);
    try {
      await link.connection.setRemoteDescription({ type: 'offer', sdp: signal.s! });
      await link.connection.setLocalDescription(await link.connection.createAnswer());
      const sdp = await describedSdp(link.connection, false, true);
      if (this.links.get(peer) !== link) return;
      await this.place.send(peer, { i: link.id, k: 'a', s: sdp, ...(link.road ? { m: 1 as const } : {}) });
    } catch {
      if (this.links.get(peer) === link) this.drop(peer, true);
    }
  }

  /** Closes the link with `peer`. */
  close(peer: string): void {
    this.drop(peer, false);
  }

  /** Closes every link: the space closes, or leaves SPEED. */
  closeAll(): void {
    for (const peer of [...this.links.keys()]) this.drop(peer, false);
    this.resting.clear();
    this.answered.clear();
  }

  private async offer(peer: string): Promise<void> {
    const helpers = await this.place.helpers(peer);
    if (this.links.has(peer)) return;
    const link = this.make(peer, toHex(randomBytes(8)), true, helpers);
    await link.connection.setLocalDescription(await link.connection.createOffer());
    const sdp = await describedSdp(link.connection, false, true);
    if (this.links.get(peer) !== link) return;
    await this.place.send(peer, { i: link.id, k: 'o', s: sdp, ...(this.takes() ? { m: 1 as const } : {}) });
  }

  private types(): boolean {
    return this.place.typing?.() !== false;
  }

  private takes(): boolean {
    return !!this.place.take && this.place.takes?.() === true;
  }

  // The link's channel for messages, on both sides once each knows the other takes them.
  private roadOf(peer: string, link: Link): void {
    if (this.links.get(peer) !== link || link.road) return;
    const ours = () => this.links.get(peer) === link;
    link.road = StraightRoad.over(
      link.connection,
      {
        take: (packets) => (ours() && this.place.allowed(peer) ? this.place.take!(peer, packets) : Promise.resolve(false)),
        takeFile: async (packets) => ours() && this.place.allowed(peer) && !!this.place.takeFile && this.place.takeFile(peer, packets),
        used: () => {
          link.used = this.now();
        },
        broke: () => {
          if (ours()) this.drop(peer, true, AFTER_CUT);
        },
      },
      this.waits,
    );
  }

  private make(peer: string, id: string, ours: boolean, helpers: string[]): Link {
    const connection = this.place.rtc!.connect(connectionConfig(null, helpers));
    const link: Link = { id, ours, connection, channel: null, road: null, open: false, used: this.now(), timer: null };
    this.links.set(peer, link);
    const channel = connection.createDataChannel?.(LABEL, { negotiated: true, id: CHANNEL_ID, ordered: false, maxRetransmits: 0 }) ?? null;
    if (!channel) {
      this.drop(peer, true);
      return link;
    }
    link.channel = channel;
    channel.addEventListener('open', () => {
      if (this.links.get(peer) !== link) return;
      link.open = true;
      link.used = this.now();
    });
    channel.addEventListener('close', () => {
      if (this.links.get(peer) === link) this.drop(peer, false);
    });
    channel.addEventListener('message', (event: { data?: unknown }) => {
      if (this.links.get(peer) !== link) return;
      const said = checkedLinkSaid(event.data);
      if (!said) return;
      link.used = this.now();
      this.place.heard(peer, said);
    });
    connection.addEventListener('connectionstatechange', () => {
      if (this.links.get(peer) !== link) return;
      if (connection.connectionState === 'failed' || connection.connectionState === 'closed') this.drop(peer, !link.open);
    });
    // Not open in time: let go, and not tried again for a while. Open: closed once unused.
    link.timer = setTimeout(() => this.tick(peer, link), LINK_WAIT);
    return link;
  }

  private tick(peer: string, link: Link): void {
    if (this.links.get(peer) !== link) return;
    if (!link.open) return this.drop(peer, true);
    const idle = this.now() - link.used;
    if (idle >= LINK_IDLE || !this.place.allowed(peer)) return this.drop(peer, false);
    link.timer = setTimeout(() => this.tick(peer, link), Math.max(1000, LINK_IDLE - idle));
  }

  private drop(peer: string, rest: boolean, lasts = TRY_AGAIN): void {
    const link = this.links.get(peer);
    if (rest) this.resting.set(peer, this.now() + lasts);
    if (!link) return;
    this.links.delete(peer);
    if (link.timer) clearTimeout(link.timer);
    link.road?.close();
    try {
      link.channel?.close();
    } catch {
      // Closed already.
    }
    try {
      link.connection.close();
    } catch {
      // Closed already.
    }
  }
}
