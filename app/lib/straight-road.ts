// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { DataChannel } from './call';

// Messages straight from phone to phone, in SPEED: the packets of a chat, sealed end to end as for
// the server (lib/e2e.ts), over a second data channel of the link two phones make for «typing»
// (lib/typing-links.ts), one that keeps their order and loses none. The other phone says it has them
// only once it opened and kept them; until then they are not taken as gone, and with no word from it
// for a few seconds, a no, or the channel cut, the same packets go through the server, where a
// second copy of one that did come opens nothing and shows nothing (lib/space-typing.ts).
//
// What goes over it: a line that names what follows and how long each packet is, `{"i":1,"s":[900]}`,
// and then the packets' bytes, in parts of PART at most. The other phone answers with the number it
// was given and a word: `p` as each part comes and while it keeps them, so a slow phone is waited
// for and one that is gone is not, then `y`, kept, or `n`, not now.
//
// A small photo or file goes so too, before the message that names it: `"f":1` in its line says that
// its first packet, sealed as any other, tells the file and its key, and that the rest are its
// encrypted chunks as they are (lib/space-straight.ts).

const LABEL = 'erevos-said';
// Both sides open the same channel by its number (lib/typing-links.ts has 7, lib/straight-files.ts 8).
const CHANNEL_ID = 9;
export const PART = 16 * 1024;
/** The most bytes given at once, and that wait here to be opened: more goes through the server. */
export const GIVE_MOST = 1000 * 1000;
/** The same for a file: one chunk of the largest size (lib/attachments.ts), and the packet that tells it. */
export const FILE_GIVE_MOST = 1024 * 1024 + 64 * 1024;
const WAITING_MOST = 4 * GIVE_MOST;
/** The most packets in one give: a voice message's parts, and a conversation's first packet. */
const PACKETS_MOST = 65;
const LINE_MOST = 1000;

/** How long things are waited for, milliseconds. */
export type RoadWaits = {
  /** A word of the other phone, whatever it says, while something given waits for one. */
  silence: number;
  /** Something given, in all. */
  most: number;
  /** The same for a file. */
  file: number;
  /** Between two words that what came is being kept. */
  working: number;
};
export const ROAD_WAITS: RoadWaits = { silence: 3000, most: 20_000, file: 60_000, working: 1000 };

export type RoadPlace = {
  /** Opens and keeps what came: true once it is kept, false when it is not taken now. */
  take(packets: Uint8Array[]): Promise<boolean>;
  /** The same for a file: the packet that tells it, then its chunks. */
  takeFile(packets: Uint8Array[]): Promise<boolean>;
  /** Something came or went. */
  used(): void;
  /** The channel does not carry what it should: silent, cut, or not what this says. */
  broke(): void;
};

/** The bytes a data channel gave, or null for words. */
export const bytesOf = (data: unknown): Uint8Array | null =>
  data instanceof ArrayBuffer ? new Uint8Array(data) : ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : null;

type Line = { i: number; s: number[]; f?: 1 } | { i: number; k: 'p' | 'y' | 'n' };

/** A line of the channel as it came: checked, or null. */
export function checkedLine(text: unknown): Line | null {
  if (typeof text !== 'string' || text.length > LINE_MOST) return null;
  try {
    const { i, s, k, f } = JSON.parse(text) as Record<string, unknown>;
    if (typeof i !== 'number' || !Number.isSafeInteger(i) || i < 1) return null;
    if (k === 'p' || k === 'y' || k === 'n') return { i, k };
    if (!Array.isArray(s) || s.length < 1 || s.length > PACKETS_MOST) return null;
    if (f !== undefined && (f !== 1 || s.length < 2)) return null;
    if (!s.every((n) => Number.isSafeInteger(n) && n > 0) || s.reduce((sum: number, n: number) => sum + n, 0) > (f ? FILE_GIVE_MOST : GIVE_MOST)) return null;
    return { i, s: s as number[], ...(f ? { f: 1 as const } : {}) };
  } catch {
    return null;
  }
}

type Given = { end: (kept: boolean) => void; timer: ReturnType<typeof setTimeout> };
type Coming = { i: number; file: boolean; packets: Uint8Array[]; at: number; got: number };

/** One link's channel for messages. */
export class StraightRoad {
  private readonly channel: DataChannel;
  private readonly place: RoadPlace;
  private readonly waits: RoadWaits;
  private readonly given = new Map<number, Given>();
  private silence: ReturnType<typeof setTimeout> | null = null;
  private next = 1;
  private coming: Coming | null = null;
  private taking: Promise<void> = Promise.resolve();
  private waiting = 0;
  private over = false;

  constructor(channel: DataChannel, place: RoadPlace, waits: Partial<RoadWaits> = {}) {
    this.channel = channel;
    this.place = place;
    this.waits = { ...ROAD_WAITS, ...waits };
    channel.addEventListener('message', (event) => this.heard(event.data));
    channel.addEventListener('close', () => this.fail());
  }

  /** The road over `connection`: null where it can have none. */
  static over(connection: { createDataChannel?: (label: string, init: { negotiated: boolean; id: number; ordered?: boolean }) => DataChannel }, place: RoadPlace, waits?: Partial<RoadWaits>): StraightRoad | null {
    const channel = connection.createDataChannel?.(LABEL, { negotiated: true, id: CHANNEL_ID, ordered: true }) ?? null;
    return channel ? new StraightRoad(channel, place, waits) : null;
  }

  /** Whether something can be given now. */
  isOpen(): boolean {
    return !this.over && this.channel.readyState === 'open';
  }

  /** Gives `packets`, in order: true once the other phone said it kept them, else false, and they go another way. `file`: the first tells a file, and the rest are its chunks. */
  give(packets: Uint8Array[], file = false): Promise<boolean> {
    const size = packets.reduce((sum, packet) => sum + packet.length, 0);
    if (!this.isOpen() || packets.length < 1 || packets.length > PACKETS_MOST || size > (file ? FILE_GIVE_MOST : GIVE_MOST) || packets.some((packet) => packet.length === 0)) return Promise.resolve(false);
    const i = this.next++;
    return new Promise<boolean>((resolve) => {
      const end = (kept: boolean) => {
        if (!this.given.delete(i)) return;
        clearTimeout(timer);
        if (this.given.size === 0 && this.silence) {
          clearTimeout(this.silence);
          this.silence = null;
        }
        resolve(kept);
      };
      const timer = setTimeout(() => end(false), file ? this.waits.file : this.waits.most);
      this.given.set(i, { end, timer });
      if (!this.silence) this.listen();
      try {
        this.channel.send(JSON.stringify({ i, s: packets.map((packet) => packet.length), ...(file ? { f: 1 } : {}) }));
        for (const packet of packets) for (let at = 0; at < packet.length; at += PART) this.channel.send(packet.subarray(at, at + PART));
        this.place.used();
      } catch {
        this.broke();
      }
    });
  }

  /** The link closes: what was given and not said to be kept goes another way. */
  close(): void {
    this.fail();
    try {
      this.channel.close();
    } catch {
      // Closed already.
    }
  }

  private fail(): void {
    this.over = true;
    this.coming = null;
    for (const { end } of [...this.given.values()]) end(false);
  }

  private broke(): void {
    if (this.over) return;
    this.fail();
    this.place.broke();
  }

  // Waits for a word anew.
  private listen(): void {
    if (this.silence) clearTimeout(this.silence);
    this.silence = this.given.size > 0 ? setTimeout(() => this.broke(), this.waits.silence) : null;
  }

  private heard(data: unknown): void {
    if (this.over) return;
    this.listen();
    const bytes = bytesOf(data);
    if (bytes) return this.part(bytes);
    const line = checkedLine(data);
    if (!line) return this.broke();
    if ('k' in line) {
      if (line.k !== 'p') this.given.get(line.i)?.end(line.k === 'y');
      return;
    }
    // One is named only once all of the one before came.
    if (this.coming) return this.broke();
    this.coming = { i: line.i, file: line.f === 1, packets: line.s.map((length) => new Uint8Array(length)), at: 0, got: 0 };
  }

  private part(bytes: Uint8Array): void {
    const coming = this.coming;
    if (!coming || bytes.length === 0 || bytes.length > PART) return this.broke();
    const packet = coming.packets[coming.at];
    if (coming.got + bytes.length > packet.length) return this.broke();
    packet.set(bytes, coming.got);
    coming.got += bytes.length;
    this.place.used();
    if (coming.got === packet.length) {
      coming.at++;
      coming.got = 0;
    }
    if (coming.at < coming.packets.length) return this.say(coming.i, 'p');
    this.coming = null;
    const size = coming.packets.reduce((sum, one) => sum + one.length, 0);
    if (this.waiting + size > WAITING_MOST) return this.say(coming.i, 'n');
    this.say(coming.i, 'p');
    this.waiting += size;
    this.taking = this.taking.then(() => this.keep(coming)).finally(() => {
      this.waiting -= size;
    });
  }

  // One after another, as they came. While it is kept, that is said, so it is waited for.
  private async keep({ i, file, packets }: Coming): Promise<void> {
    // No longer than the other phone waits for it at all, nor once the channel is gone.
    const until = Date.now() + (file ? this.waits.file : this.waits.most);
    const working = setInterval(() => (this.isOpen() && Date.now() < until ? this.say(i, 'p') : clearInterval(working)), this.waits.working);
    let kept = false;
    try {
      // Cut meanwhile: it goes through the server, and is opened as it comes from there.
      kept = !this.over && (await (file ? this.place.takeFile(packets) : this.place.take(packets)));
    } catch {
      // Not kept: it goes another way.
    } finally {
      clearInterval(working);
    }
    this.say(i, kept ? 'y' : 'n');
  }

  private say(i: number, k: 'p' | 'y' | 'n'): void {
    if (!this.isOpen()) return;
    try {
      this.channel.send(JSON.stringify({ i, k }));
    } catch {
      this.broke();
    }
  }
}
