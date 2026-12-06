// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Extra } from './e2e';
import type { Live, Place } from './chat-parts';
import type { Small } from './small-packet';

// Live location: where the phone is, shared with a contact for a while (15 minutes, an hour, as long
// as chosen, or until stopped), and where theirs is, as they share it. Each place goes end-to-end
// encrypted: through the server, Nostr or a phone nearby every minute, as a message that shows
// nowhere but in the chat's live card (Carried.live); and over LoRa, as a small packet (lib/small-packet.ts),
// every five minutes, when the contact was heard over LoRa lately, the chat sends over LoRa too, or
// nothing else took it. While it shares, the phone follows its location with a notice that says only
// "You are sharing your location" (modules/erevos-device LivePlace.kt). A share with no end asks
// again each day whether it should go on. The panic button stops every share, quietly.

// A group's live places (the group map): this phone's share with a group is kept by `g:` and the
// group's id, and each member's place by that and their identity. They go inside the group's own
// messages, encrypted with its key (lib/groups.ts live), never over LoRa, and show only who shares.

/** The key of a share with a group, or of a member's place in it. */
export const groupLiveKey = (group: string): string => `g:${group}`;
export const groupMemberKey = (group: string, identity: string): string => `g:${group}:${identity}`;

/** The group a key is of, and the member's identity when it is a member's place; null for a contact. */
export function liveGroupOf(key: string): { group: string; member: string } | null {
  const m = /^g:([0-9a-f]+)(?::([0-9a-f]+))?$/.exec(key);
  return m ? { group: m[1], member: m[2] ?? '' } : null;
}

/** How a place came: through the server (or Nostr), from a phone nearby, or over LoRa. */
export type LiveWay = 'server' | 'nearby' | 'lora';

/** Where a contact was, as last heard: the place, its height, when their phone found it and when it came, how, how clearly over LoRa (dB), their radio's battery, until when they share (0: no end). */
export type Theirs = Place & { alt?: number; at: number; came: number; way: LiveWay; snr?: number; battery?: number; until: number };

/** A share of this phone's place with a contact: since when, until when (0: until stopped), and when it was last confirmed (a share with no end). */
export type Mine = { since: number; until: number; asked: number };

/** How often a place goes through the internet, and over LoRa, while shared (ms). */
export const NET_EVERY = 60_000;
export const LORA_EVERY = 5 * 60_000;
// A contact not heard from for half an hour may not be reading their queue on their server: a
// place goes to it each quarter of an hour then, not each minute, so the queue does not fill with
// places and refuse their messages (it holds 1000).
export const NET_QUIET_AFTER = 30 * 60_000;
export const NET_QUIET_EVERY = 15 * 60_000;
/** How long a share with no end goes before it asks again whether to go on (ms). */
export const ASK_EVERY = 24 * 3600_000;
/** How many places of each contact the map keeps, for the way they went. */
const TRAIL = 60;
/** A place heard that is older than this is not taken (a packet heard again much later). */
const TOO_OLD = 24 * 3600_000;
/** How far ahead of this phone's clock a place may say it was taken: more is a wrong clock. */
export const FUTURE_SKEW = 2 * 60_000;

/**
 * When a place that came at `now` counts as taken: as it says, unless that is more than
 * FUTURE_SKEW ahead, a sender's clock gone wrong; then when it came. So one place with a time far
 * ahead never makes the true ones after it look older and freezes where a contact is.
 */
export function takenAt(at: number, now: number): number {
  return at > now + FUTURE_SKEW ? now : at;
}

/** What the live share needs of the rest of Erevos, while a space is open. */
export type LiveWays = {
  /** Sends what a message carries to a contact, quiet: through the server, Nostr or a phone nearby. Throws when nothing took it. */
  tell(identity: string, extra: Extra): Promise<void>;
  /** Sends a small packet to a contact over LoRa; false when it did not go (no radio, no key, no air time left). */
  small(identity: string, small: Small): Promise<boolean>;
  /** Whether a LoRa radio is linked now. */
  loraUp(): boolean;
  /** Whether what goes to a contact goes over LoRa too (lib/nearby.ts alsoSlow). */
  slowFor(identity: string): boolean;
  /** Makes the key of small packets with a contact, if none (lib/e2e.ts wantSmall). */
  wantSmall(identity: string): Promise<void>;
  /** This phone's radio's battery, 0 to 100, when known. */
  battery?(): number | undefined;
};

/** The live shares of the space open, and the places heard. One for the app (`live`), more in the checks. */
export class LiveShares {
  private readonly mine = new Map<string, Mine>();
  private readonly theirs = new Map<string, Theirs[]>();
  private readonly sent = new Map<string, { net: number; lora: number; netFailed: boolean }>();
  // When each contact was last heard from, any way: then they read their queue.
  private readonly answeredAt = new Map<string, number>();
  private readonly listeners = new Set<() => void>();
  private ways: LiveWays | null = null;
  private here: (Place & { alt?: number; at: number }) | null = null;
  // Keeps the shares when they change: given while a space is open (lib/live-run.ts).
  keep: ((mine: Record<string, Mine>) => void) | null = null;

  /** Calls `listener` when a share starts or stops, or a place comes. Returns how to stop. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private changed() {
    this.listeners.forEach((listener) => listener());
  }

  private kept() {
    this.keep?.(Object.fromEntries(this.mine));
    this.changed();
  }

  /** The shares kept from before, as a space opens: those that ended meanwhile are dropped. */
  load(saved: Record<string, Mine> | null, now = Date.now()): void {
    this.mine.clear();
    for (const [identity, share] of Object.entries(saved ?? {})) {
      if (share && Number.isFinite(share.since) && Number.isFinite(share.until) && (share.until === 0 || share.until > now)) {
        this.mine.set(identity, { since: share.since, until: share.until, asked: Number.isFinite(share.asked) ? share.asked : share.since });
      }
    }
    this.changed();
  }

  /** Forgets everything, as the space closes. */
  clear(): void {
    this.mine.clear();
    this.theirs.clear();
    this.sent.clear();
    this.answeredAt.clear();
    this.here = null;
    this.ways = null;
    this.changed();
  }

  /** The ways to send, while a space is open; null as it closes. */
  setWays(ways: LiveWays | null): void {
    this.ways = ways;
  }

  /** Starts sharing this phone's place with a contact, for `minutes` (0: until stopped). */
  async start(identity: string, minutes: number, now = Date.now()): Promise<void> {
    this.mine.set(identity, { since: now, until: minutes > 0 ? now + minutes * 60_000 : 0, asked: now });
    this.sent.delete(identity);
    await this.ways?.wantSmall(identity).catch(() => undefined);
    this.kept();
    if (this.here) await this.send(now);
  }

  /** Stops sharing with a contact, and tells them, unless `quiet` (the panic button). */
  async stop(identity: string, quiet = false): Promise<void> {
    if (!this.mine.delete(identity)) return;
    this.sent.delete(identity);
    this.kept();
    if (!quiet) await this.ways?.tell(identity, { more: { live: { stop: true } } }).catch(() => undefined);
  }

  /** Stops every share: told to each, unless `quiet`. */
  async stopAll(quiet = false): Promise<void> {
    // All at once, then told: none goes on while the others are told.
    const all = [...this.mine.keys()];
    if (all.length === 0) return;
    this.mine.clear();
    this.sent.clear();
    this.kept();
    if (!quiet) for (const identity of all) await this.ways?.tell(identity, { more: { live: { stop: true } } }).catch(() => undefined);
  }

  /** The shares now, by contact. */
  sharing(): [string, Mine][] {
    return [...this.mine];
  }

  isSharing(identity: string): Mine | null {
    return this.mine.get(identity) ?? null;
  }

  /** Where this phone was last, while it shares. */
  herePlace(): (Place & { alt?: number; at: number }) | null {
    return this.here;
  }

  /** Whether any share goes on, so the phone follows its place. */
  any(): boolean {
    return this.mine.size > 0;
  }

  /** The shares with no end that went a day since they were last confirmed: to ask whether they go on. */
  dueToAsk(now = Date.now()): string[] {
    return [...this.mine].filter(([, share]) => share.until === 0 && now - share.asked >= ASK_EVERY).map(([identity]) => identity);
  }

  /** The owner said a share with no end goes on: asked again in a day. */
  confirm(identity: string, now = Date.now()): void {
    const share = this.mine.get(identity);
    if (!share) return;
    this.mine.set(identity, { ...share, asked: now });
    this.kept();
  }

  /**
   * Where the phone is now, as it follows its place: it goes to each contact shared with, through
   * the internet each minute and over LoRa every five, as LiveWays allow. Shares that ended stop.
   */
  async moved(place: Place & { alt?: number; at: number }, now = Date.now()): Promise<void> {
    this.here = place;
    await this.send(now);
  }

  private async send(now: number) {
    const here = this.here;
    const ways = this.ways;
    if (!here || !ways) return;
    for (const [identity, share] of [...this.mine]) {
      if (share.until !== 0 && share.until <= now) {
        await this.stop(identity);
        continue;
      }
      const sent = this.sent.get(identity) ?? { net: 0, lora: 0, netFailed: false };
      const quiet = now - Math.max(share.since, this.answeredAt.get(identity) ?? 0) > NET_QUIET_AFTER;
      if (now - sent.net >= (quiet ? NET_QUIET_EVERY : NET_EVERY)) {
        sent.net = now;
        const live: Live = { lat: here.lat, lon: here.lon, ...(here.acc !== undefined ? { acc: here.acc } : {}), ...(here.alt !== undefined ? { alt: here.alt } : {}), at: here.at, until: share.until };
        try {
          await ways.tell(identity, { more: { live } });
          sent.netFailed = false;
        } catch {
          sent.netFailed = true;
        }
      }
      // A group's never goes over LoRa: the air is kept for outings and contacts.
      if (!liveGroupOf(identity) && ways.loraUp() && now - sent.lora >= LORA_EVERY && (sent.netFailed || ways.slowFor(identity))) {
        const battery = ways.battery?.();
        const small: Small = { kind: 'place', at: here.at, lat: here.lat, lon: here.lon, ...(here.alt !== undefined ? { alt: here.alt } : {}), ...(here.acc !== undefined ? { acc: here.acc } : {}), ...(battery !== undefined ? { battery } : {}) };
        if (await ways.small(identity, small).catch(() => false)) sent.lora = now;
      }
      this.sent.set(identity, sent);
    }
  }

  /** Something came from a contact, any way: they read their queue, so places go each minute again. */
  answered(identity: string, now = Date.now()): void {
    this.answeredAt.set(identity, now);
  }

  /** A contact's place came, or that they stopped sharing. */
  heard(identity: string, live: Live, way: LiveWay, now = Date.now(), more: { snr?: number; battery?: number } = {}): void {
    if ('stop' in live) {
      if (this.theirs.delete(identity)) this.changed();
      return;
    }
    if (now - live.at > TOO_OLD) return;
    const at = takenAt(live.at, now);
    const trail = this.theirs.get(identity) ?? [];
    const last = trail[trail.length - 1];
    // An older place, come late or again by another way, is not the latest.
    if (last && at <= last.at) return;
    const place: Theirs = { lat: live.lat, lon: live.lon, ...(live.acc !== undefined ? { acc: live.acc } : {}), ...(live.alt !== undefined ? { alt: live.alt } : {}), at, came: now, way, until: live.until, ...more };
    this.theirs.set(identity, [...trail, place].slice(-TRAIL));
    this.changed();
  }

  /** Where a contact was last, as they share it, unless their share ended. */
  theirPlace(identity: string, now = Date.now()): Theirs | null {
    const trail = this.theirs.get(identity);
    const last = trail?.[trail.length - 1];
    if (!last) return null;
    if (last.until !== 0 && last.until < now) return null;
    return last;
  }

  /** The places a contact went through lately, oldest first. */
  trail(identity: string): Theirs[] {
    return this.theirs.get(identity) ?? [];
  }

  /** The members of a group whose place is known now, by identity. */
  groupEveryone(group: string, now = Date.now()): [string, Theirs][] {
    return this.everyone(now).flatMap(([key, place]) => {
      const of = liveGroupOf(key);
      return of && of.group === group && of.member ? [[of.member, place] as [string, Theirs]] : [];
    });
  }

  /** Forgets the places of a group's members (the group is gone here), or of one, who left it. */
  forgetGroup(group: string, member?: string): void {
    let any = false;
    for (const key of [...this.theirs.keys()]) {
      const of = liveGroupOf(key);
      if (of?.group === group && (member === undefined || of.member === member) && this.theirs.delete(key)) any = true;
    }
    if (any) this.changed();
  }

  /** Everyone whose place is known now, by contact. */
  everyone(now = Date.now()): [string, Theirs][] {
    return [...this.theirs.keys()].map((identity) => [identity, this.theirPlace(identity, now)] as [string, Theirs | null]).filter((x): x is [string, Theirs] => x[1] !== null);
  }
}

/** The app's live shares. */
export const live = new LiveShares();
/**
 * The live shares of the hidden chats open: kept nowhere, shown nowhere else, and stopped as they
 * close (app/chat.tsx), or with the panic button.
 */
export const hiddenLive = new LiveShares();

/** How far and which way one place is from another: metres, and the bearing in degrees (0 north, 90 east). */
export function distanceTo(from: Place, to: Place): { metres: number; bearing: number } {
  const rad = Math.PI / 180;
  const φ1 = from.lat * rad;
  const φ2 = to.lat * rad;
  const Δφ = (to.lat - from.lat) * rad;
  const Δλ = (to.lon - from.lon) * rad;
  const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  const metres = 2 * 6371_000 * Math.asin(Math.min(1, Math.sqrt(a)));
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const bearing = ((Math.atan2(y, x) / rad) + 360) % 360;
  return { metres, bearing };
}

/** The compass point of a bearing, of eight: N, NE, E… as the app's words say them. */
export function compassPoint(bearing: number): 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW' {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
  return points[Math.round(bearing / 45) % 8];
}
