// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { deleteChunks, readChunk, saveChunk, type FileMeta } from '../lock/attachment-files';
import { chunkPlan, keepFile, openChunk, room, type Source } from './attachments';
import { fromHex, randomBytes, toHex } from './crypto';
import type { KeptMap } from './map-list';
import { holdChunks, releaseChunks } from './pending-chunks';
import { ChunkFetch, type ChunkStore, type Wanted } from './sync/chunks';
import { GIFT_MOST, GIFTS_MOST, localHost, type Give, type MapGift } from './outing-give';
import { checkedOffer, lanWay, type ChunkChannel } from './sync/lan-chunks';

// Maps from phone to phone in an outing (#130), out where there is no internet and no server: a
// member who has the outing's maps gives them to the others on the same Wi-Fi, or on one phone's
// hotspot, by the fast channel the account's own devices use for large files (lib/sync/lan-chunks.ts,
// ChunkChannel.kt). The giver encrypts a copy of each map into chunks with a new random key of its
// own (lib/attachments.ts keepFile), listens, and tells each member, end-to-end encrypted as every
// outing message (by the internet, or the phones nearby), where it listens, a key for the outing's
// members alone, and each map's chunks and key. A member's phone missing one of the outing's maps
// brings it by itself, each chunk opened with the map's key before it is kept, then keeps it as its
// maps are kept (lib/map-store.ts keepMade), checked against the SHA-256 the giver said, and
// deletes the chunks. Only maps the outing names, only from its members, only while it goes on.

/** What giving and bringing need of the rest of Erevos. */
export type ShareWays = {
  channel: () => ChunkChannel | null;
  /** A kept map's bytes, as they were; null when it is not kept. */
  mapSource: (id: string) => Promise<Source | null>;
  /** Keeps a map given, its pieces in order, checked against its SHA-256, kept for the outing until `until`. */
  keepMap: (map: KeptMap, bytes: AsyncIterable<Uint8Array>, until: number, progress: (got: number) => void, stopped: () => boolean) => Promise<boolean>;
  /** Whether a map is kept here. */
  has: (id: string) => boolean;
  /** Bytes free on the phone; null where it is not told. */
  free: () => Promise<number | null>;
};

/** Room left free beyond what a map given or brought takes, so the phone still takes messages. */
export const ROOM_SPARE = 300 * 1000 * 1000;

const store: ChunkStore = { read: readChunk, save: saveChunk, drop: deleteChunks };

/** How a map comes from a phone nearby: from whom (their outing number), how far. */
export type Coming = { from: number; got: number; of: number; failed?: boolean; room?: boolean };

/** Gives and brings the maps of the outings of the space open. One for the app, more in the checks. */
export class OutingShare {
  private ways: ShareWays | null = null;
  // What this phone gives, by outing: the key, and the maps' chunks as made.
  private readonly giving = new Map<string, { key: string; gifts: MapGift[] }>();
  private readonly coming = new Map<string, Coming>();
  // What each outing's last giver said, to try again.
  private readonly given = new Map<string, { outing: { id: string; maps: string[]; until: number }; from: number; give: Give }>();
  private readonly fetch = new ChunkFetch(store);
  // Goes up as each space closes: what was under way for it stops.
  private turn = 0;
  private readonly listeners = new Set<() => void>();

  setWays(ways: ShareWays | null): void {
    this.ways = ways;
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private changed() {
    this.listeners.forEach((listener) => listener());
  }

  /**
   * Makes the outing's maps kept here ready to give and listens: what to tell the members. 'none'
   * when this phone has none of them, 'channel' when it cannot give (no fast channel here), 'wifi'
   * when it is on no Wi-Fi or hotspot (only local addresses are told), 'room' when the phone has no
   * room to make them ready.
   */
  async give(outing: { id: string; maps: string[] }, maps: KeptMap[]): Promise<Give | 'none' | 'channel' | 'wifi' | 'room'> {
    const ways = this.ways;
    const channel = ways?.channel() ?? null;
    if (!ways || !channel) return 'channel';
    const mine = maps.filter((m) => outing.maps.includes(m.id) && m.size <= GIFT_MOST).slice(0, GIFTS_MOST);
    if (mine.length === 0) return 'none';
    const at = await channel.serve(true).catch(() => null);
    const offer = at ? checkedOffer({ hosts: at.hosts.filter(localHost), port: at.port, key: '0'.repeat(64) }) : null;
    if (!offer) return 'wifi';
    const turn = this.turn;
    let held = this.giving.get(outing.id);
    if (!held) {
      held = { key: toHex(randomBytes(32)), gifts: [] };
      this.giving.set(outing.id, held);
    }
    let short = false;
    for (const map of mine) {
      if (held.gifts.some((g) => g.map.id === map.id)) continue;
      // Each is copied encrypted for giving: only with room for it, and some to spare.
      const free = await ways.free().catch(() => null);
      if (free !== null && free < map.size + ROOM_SPARE) {
        short = true;
        continue;
      }
      const source = await ways.mapSource(map.id);
      if (!source) continue;
      const meta: Omit<FileMeta, 'size'> = { name: 'map.pmtiles', mime: 'application/octet-stream', kind: 'file' };
      let noted: string | null = null;
      const ref = await keepFile(source, meta, undefined, GIFT_MOST, async (id, count) => {
        noted = id;
        await holdChunks(id, count);
      }).catch(async (error: unknown) => {
        // What it wrote is deleted already (keepFile): only the note of it goes.
        if (noted) await releaseChunks([noted]).catch(() => undefined);
        throw error;
      });
      // The space closed meanwhile: nothing is given for it.
      if (this.turn !== turn) {
        await deleteChunks(ref.id, ref.count).catch(() => undefined);
        await releaseChunks([ref.id]).catch(() => undefined);
        return 'channel';
      }
      held.gifts.push({ map, file: { id: ref.id, key: ref.key, chunk: ref.chunk, count: ref.count } });
    }
    if (held.gifts.length === 0) {
      this.giving.delete(outing.id);
      return short ? 'room' : 'none';
    }
    channel.allow(held.key, held.gifts.map((g) => g.file.id));
    this.changed();
    return { at: { ...offer, key: held.key }, maps: held.gifts };
  }

  /** Whether this phone gives the maps of an outing. */
  givesFor(id: string): boolean {
    return this.giving.has(id);
  }

  /** The outings whose maps this phone gives. */
  givingFor(): string[] {
    return [...this.giving.keys()];
  }

  /** Stops giving an outing's maps: no one takes them any more, and their chunks are deleted. */
  async stopGiving(id: string): Promise<void> {
    const held = this.giving.get(id);
    if (!held) return;
    this.giving.delete(id);
    this.ways?.channel()?.forget(held.key);
    for (const gift of held.gifts) await deleteChunks(gift.file.id, gift.file.count).catch(() => undefined);
    await releaseChunks(held.gifts.map((g) => g.file.id)).catch(() => undefined);
    this.changed();
  }

  /** A member of a going outing gave maps: those it names that are missing here are brought, one at a time. */
  async came(outing: { id: string; maps: string[]; until: number }, from: number, give: Give): Promise<void> {
    const ways = this.ways;
    const channel = ways?.channel() ?? null;
    if (!ways || !channel) return;
    this.given.set(outing.id, { outing, from, give });
    const mine = this.turn;
    const gone = () => this.turn !== mine;
    for (const gift of give.maps) {
      const id = gift.map.id;
      if (!outing.maps.includes(id) || ways.has(id) || (this.coming.has(id) && !this.coming.get(id)!.failed) || gone()) continue;
      // Chunks as a file of that size is made, no other.
      const plan = chunkPlan(gift.map.size);
      if (gift.file.chunk !== plan.chunk || gift.file.count !== plan.count) continue;
      const want: Wanted = { id: gift.file.id, key: fromHex(gift.file.key), chunk: gift.file.chunk, count: gift.file.count };
      const coming: Coming = { from, got: 0, of: gift.map.size };
      // Its chunks, then the map kept: twice its size, and some to spare.
      const free = await ways.free().catch(() => null);
      if (free !== null && free < 2 * gift.map.size + ROOM_SPARE) {
        this.coming.set(id, { ...coming, failed: true, room: true });
        this.changed();
        continue;
      }
      this.coming.set(id, coming);
      this.changed();
      await holdChunks(want.id, want.count).catch(() => undefined);
      try {
        const brought = await this.fetch.bring(want, [lanWay(channel, give.at)], (have) => {
          coming.got = Math.min(gift.map.size, have * room(want.chunk));
          this.changed();
        });
        if (brought.end !== 'done') throw new Error(brought.end);
        coming.got = 0;
        if (gone()) throw new Error('stopped');
        const kept = await ways.keepMap(gift.map, pieces(want), outing.until, (got) => {
          coming.got = got;
          this.changed();
        }, gone);
        if (!kept) throw new Error('stopped');
        this.coming.delete(id);
      } catch {
        if (!gone()) this.coming.set(id, { ...coming, failed: true });
      } finally {
        await deleteChunks(want.id, want.count).catch(() => undefined);
        await releaseChunks([want.id]).catch(() => undefined);
        this.changed();
      }
    }
  }

  /** Tries again the maps of an outing that did not come from the member who gave them last. */
  async again(outing: string): Promise<void> {
    const last = this.given.get(outing);
    if (!last) return;
    for (const id of last.outing.maps) if (this.coming.get(id)?.failed) this.coming.delete(id);
    this.changed();
    await this.came(last.outing, last.from, last.give);
  }

  /** Whether the maps of an outing can be tried again. */
  canAgain(outing: string): boolean {
    return this.given.has(outing);
  }

  /** How a map comes from a phone nearby, if it does. */
  comingOf(id: string): Coming | null {
    return this.coming.get(id) ?? null;
  }

  /** The space closes: nothing more is given or brought, and what was made for it goes. */
  async clear(): Promise<void> {
    this.turn++;
    const channel = this.ways?.channel() ?? null;
    const held = [...this.giving.values()];
    this.giving.clear();
    this.coming.clear();
    this.given.clear();
    this.ways = null;
    this.changed();
    for (const { key, gifts } of held) {
      channel?.forget(key);
      for (const gift of gifts) await deleteChunks(gift.file.id, gift.file.count).catch(() => undefined);
      await releaseChunks(gifts.map((g) => g.file.id)).catch(() => undefined);
    }
  }
}

// A map's bytes as they came, chunk after chunk, each opened with its key.
async function* pieces(want: Wanted): AsyncGenerator<Uint8Array> {
  for (let n = 0; n < want.count; n++) {
    const sealed = await readChunk(want.id, n);
    if (!sealed) throw new Error('a chunk is missing');
    yield openChunk(want.key, n, sealed, want.chunk);
  }
}

/** The app's. */
export const outingShare = new OutingShare();
