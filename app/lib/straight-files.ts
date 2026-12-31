// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { AUTO_TAKE, chunkPlan, MAX_FILE, openChunk } from './attachments';
import { connectionConfig, describedSdp, type Connection, type DataChannel, type Rtc } from './call';
import { fromHex, randomBytes, toHex } from './crypto';
import { localHost } from './outing-give';
import { bytesOf } from './straight-road';
import type { StraightFile, StraightSignal } from './straight-signal';
import type { ChunkStore } from './sync/chunks';
import { lanWay, type ChunkChannel, type ChunkOffer } from './sync/lan-chunks';

// Photos and files straight from phone to phone (#275), in SPEED only (lib/direct.ts): while both
// phones have Erevos open, a file goes to a contact without the server. Only a linked device, on
// either side, still has a copy through its own phone's server (lib/devices.ts). In every other mode, for a chat that goes only through Tor, and while the app's VPN is on, no
// step of this is ever made or answered, and the file goes through the server as before.
//
// The file is encrypted into chunks first (lib/attachments.ts keepFile), as for the server. The phone
// giving offers it, end-to-end encrypted: on the same Wi-Fi by the fast channel the account's own
// devices use (lib/sync/lan-chunks.ts), and over the internet by a connection as a call's or
// «typing»'s (lib/typing-links.ts). The one taking brings the chunks in order by the first way that
// works, opens each with the file's key before it keeps it, and says when it has them all. Only
// then does the message with the file go, naming the transfer: that phone has the file already. When
// it does not get through, or stops on the way, the file goes through the server, whole; its message
// names the transfer, so the phone taking goes on from the chunks it has.
//
// What a contact learns by it is what a call in SPEED tells: the phone's internet address. An offer
// is answered as a «typing» link is (StraightPlace.mayAnswer): only while this phone shows online to
// them anyway. A file too large to be taken by itself is asked about first.
//
// The phone taking keeps the chunks under a name of its own: the one the other phone has them by is
// that phone's to choose, and would otherwise tell it, or write over, what is here already.
//
// The chunks that came are noted as unfinished work (`hold`, lib/pending-chunks.ts) until their
// message comes, so whatever stops Erevos in between, the next start deletes them; the message then
// finds none, and asks for the file through the server (`m`).

/** The smallest file worth a connection of its own: a smaller one is through the server sooner than two phones connect, or goes over the link their messages have already (StraightFiles.took). */
export const STRAIGHT_LEAST = 1000 * 1000;
/** How long things are waited for, milliseconds. */
export type Waits = {
  /** The first word of the other phone. */
  answer: number;
  /** Its owner's yes. */
  owner: number;
  /** Something to come or go, before the transfer is let go. */
  stall: number;
  /** Before a contact it did not work with is tried again. */
  rest: number;
  /** For the message of the chunks that came. */
  kept: number;
};
export const WAITS: Waits = { answer: 12_000, owner: 60_000, stall: 25_000, rest: 10 * 60_000, kept: 60 * 60_000 };
/** The most files taken at once, and that wait for their message from one contact. */
const TAKES_MOST = 3;
const WAITING_MOST = 3;
/** How often the phone giving hears how far it is, on the same Wi-Fi. */
const TELL_EVERY = 5_000;
/** The most addresses tried on the same Wi-Fi. */
const HOSTS_TRIED = 2;
/** How far an offer's time may be from this phone's clock: past the wait for its answer, and clocks that differ. */
const OFFER_LASTS = 60_000;
const LABEL = 'erevos-file';
// Both sides open the same channel by its number (lib/typing-links.ts has 7, lib/straight-road.ts 9).
const CHANNEL_ID = 8;
// A chunk goes over the connection in parts of this size, each after the chunk's number and its place in it.
export const PART = 16 * 1024;
const PART_HEAD = 8;

/** What the transfers of some chats need: the open space's, or those of the hidden chats open. */
export type StraightPlace = {
  rtc(): Rtc | null;
  channel(): ChunkChannel | null;
  store: ChunkStore;
  /** Whether a file may go straight to or from `peer` now: SPEED, an accepted contact, not through Tor, no VPN. */
  allowed(peer: string): boolean;
  /** Whether `peer` shows online now. */
  online(peer: string): boolean;
  /** Whether an offer from `peer` is answered now: this phone shows online to them, and Erevos shows. */
  mayAnswer(peer: string): boolean;
  helpers(): Promise<string[]>;
  /** Sends a step to `peer`, end-to-end encrypted. */
  send(peer: string, signal: StraightSignal): Promise<void>;
  /** Asks the owner whether to take a large file; null when their chat is not on the screen. */
  ask(peer: string, file: StraightFile): Promise<boolean> | null;
  /** Notes chunks as unfinished work, and that they are not any more. */
  hold(id: string, count: number): Promise<void>;
  release(id: string): Promise<void>;
  /** The message with the tag `tag` told `peer` of a file they do not have: it goes again, through the server. */
  again(peer: string, tag: string): Promise<void>;
};

type Give = { i: string; peer: string; file: StraightFile; key: string | null; connection: Connection | null; timer: ReturnType<typeof setTimeout> | null; gave: boolean; end: (done: boolean) => void; progress?: (done: number, count: number) => void };
type Take = { i: string; peer: string; id: string; file: StraightFile; have: number; stopped: boolean; whole: boolean; running: boolean; connection: Connection | null; stop: () => void; expires: ReturnType<typeof setTimeout> | null };

/** What the message of a file finds here of its transfer: the name of the chunks, and whether all came. */
export type Came = { id: string; count: number; whole: boolean };

const net24 = (host: string) => host.split('.').slice(0, 3).join('.');

/** The addresses of `theirs` on a network one of `ours` is on too, by their first three numbers, HOSTS_TRIED at most. */
export function onSameNet(theirs: readonly string[], ours: readonly string[]): string[] {
  const here = new Set(ours.filter(localHost).map(net24));
  return theirs.filter((host) => localHost(host) && here.has(net24(host))).slice(0, HOSTS_TRIED);
}

/** The parts the chunk `n` goes in over a connection. */
export function partsOf(n: number, sealed: Uint8Array): Uint8Array[] {
  const parts: Uint8Array[] = [];
  for (let at = 0; at < sealed.length; at += PART) {
    const body = sealed.subarray(at, at + PART);
    const part = new Uint8Array(PART_HEAD + body.length);
    const view = new DataView(part.buffer);
    view.setUint32(0, n);
    view.setUint32(4, at);
    part.set(body, PART_HEAD);
    parts.push(part);
  }
  return parts;
}

/** The files that go straight, of one place's chats. */
export class StraightFiles {
  private readonly place: StraightPlace;
  private readonly gives = new Map<string, Give>();
  private readonly takes = new Map<string, Take>();
  private readonly resting = new Map<string, number>();
  // The small file each contact told of last, whose bytes come right behind (took).
  private readonly told = new Map<string, { i: string; file: StraightFile }>();
  private ended = false;
  private readonly waits: Waits;

  constructor(place: StraightPlace, waits: Partial<Waits> = {}) {
    this.place = place;
    this.waits = { ...WAITS, ...waits };
  }

  /** Whether a file of `size` bytes is worth offering straight to `peer` now. */
  can(peer: string, size: number): boolean {
    return (
      size >= STRAIGHT_LEAST &&
      size <= MAX_FILE &&
      this.place.allowed(peer) &&
      this.place.online(peer) &&
      (this.resting.get(peer) ?? 0) <= Date.now() &&
      ![...this.gives.values()].some((give) => give.peer === peer)
    );
  }

  /** Gives `file`, its chunks kept here, straight to `peer`: the transfer's id, and whether all of it came there. */
  async give(peer: string, file: StraightFile, progress?: (done: number, count: number) => void): Promise<{ i: string; done: boolean }> {
    const i = toHex(randomBytes(8));
    let end: (done: boolean) => void = () => undefined;
    const ended = new Promise<boolean>((resolve) => (end = resolve));
    const give: Give = { i, peer, file, key: null, connection: null, timer: null, gave: false, end, progress };
    this.gives.set(i, give);
    try {
      const at = await this.lanOffer(give);
      const s = await this.describe(give);
      if (this.gives.get(i) !== give || !this.place.allowed(peer) || (!at && !s)) return { i, done: false };
      await this.place.send(peer, { i, k: 'o', u: Date.now(), f: file, ...(at ? { at } : {}), ...(s ? { s } : {}) });
      this.wait(give, this.waits.answer);
      const done = await ended;
      if (!done) {
        this.resting.set(peer, Date.now() + this.waits.rest);
        await this.place.send(peer, { i, k: 'x' }).catch(() => undefined);
      }
      return { i, done };
    } catch {
      return { i, done: false };
    } finally {
      this.close(give);
    }
  }

  /** A step from `peer`, as it came in an encrypted message. */
  async signal(peer: string, signal: StraightSignal): Promise<void> {
    if (signal.k === 'o') return this.offered(peer, signal);
    if (signal.k === 'b') return void this.told.set(peer, { i: signal.i, file: signal.f });
    if (signal.k === 'm') return this.place.again(peer, signal.t);
    const give = this.gives.get(signal.i);
    if (give?.peer === peer) return this.stepped(give, signal);
    const take = this.takes.get(signal.i);
    if (take?.peer === peer && signal.k === 'x') take.stop();
  }

  /**
   * The chunks the message of the file with `key` from `peer` names by its transfer `i`: theirs from
   * now on, whether all are here or some. Null when none are, as after Erevos was closed since.
   */
  came(peer: string, i: string, { key, chunk, size, via }: { key: string; chunk: number; size: number; via?: string }): Came | null {
    const take = this.takes.get(i);
    if (!take || take.peer !== peer || take.file.key !== key || take.file.chunk !== chunk || take.file.size !== size) return null;
    // Its message says all of it came straight, and it did not: what is here waits for the one through the server.
    if (via === 'straight' && !take.whole) return null;
    // Still coming while its message came through the server: that goes on from what is here.
    take.stop();
    this.takes.delete(i);
    if (take.expires) clearTimeout(take.expires);
    void this.place.release(take.id).catch(() => undefined);
    return { id: take.id, count: take.file.count, whole: take.whole };
  }

  /**
   * The chunks of the small file `peer` told of last (`b`), come whole over the link the chat's
   * messages have (lib/straight-road.ts), each opened with the file's key before it is kept: true
   * once all are, and wait for their message as those of any other do.
   */
  async took(peer: string, chunks: readonly Uint8Array[]): Promise<boolean> {
    const told = this.told.get(peer);
    this.told.delete(peer);
    if (!told) return false;
    const { i, file } = told;
    const plan = chunkPlan(file.size);
    if (this.ended || !this.place.allowed(peer) || !this.place.mayAnswer(peer) || this.takes.has(i)) return false;
    if (file.size >= STRAIGHT_LEAST || plan.chunk !== file.chunk || plan.count !== file.count || chunks.length !== file.count) return false;
    if ([...this.takes.values()].filter((take) => take.peer === peer).length >= WAITING_MOST) return false;
    const take: Take = { i, peer, id: toHex(randomBytes(16)), file, have: 0, stopped: false, whole: false, running: true, connection: null, stop: () => undefined, expires: null };
    take.stop = () => {
      take.stopped = true;
    };
    this.takes.set(i, take);
    let held = false;
    try {
      const key = fromHex(file.key);
      chunks.forEach((sealed, n) => openChunk(key, n, sealed, file.chunk));
      held = true;
      await this.place.hold(take.id, file.count);
      for (const sealed of chunks) await this.place.store.save(take.id, take.have++, sealed);
      take.whole = !take.stopped && !this.ended;
    } catch {
      // Not its bytes, or no room: it goes through the server.
    }
    take.running = false;
    if (take.whole) this.waitsForMessage(take);
    else await this.drop(take, held);
    return take.whole;
  }

  /** Says to `peer` that the file of their message `tag` is not here, so it goes through the server. */
  missing(peer: string, i: string, tag: string): Promise<void> {
    return this.place.send(peer, { i, k: 'm', t: tag });
  }

  /** The chats close: every transfer ends, and what came and waits for its message is deleted, its key forgotten. */
  end(): void {
    this.ended = true;
    this.told.clear();
    this.closeAll();
    for (const take of [...this.takes.values()]) if (!take.running) void this.drop(take, true);
  }

  /** The chats open again. */
  begin(): void {
    this.ended = false;
  }

  /** Ends every transfer, as they leave SPEED. What came waits for its message still. */
  closeAll(): void {
    for (const give of [...this.gives.values()]) give.end(false);
    for (const take of [...this.takes.values()]) take.stop();
  }

  // ---- Giving ----

  private wait(give: Give, ms: number): void {
    if (give.timer) clearTimeout(give.timer);
    give.timer = setTimeout(() => give.end(false), ms);
  }

  private close(give: Give): void {
    this.gives.delete(give.i);
    if (give.timer) clearTimeout(give.timer);
    if (give.key) this.place.channel()?.forget(give.key);
    closed(give.connection);
  }

  // Where this phone gives the file on the same Wi-Fi, with a key for this file alone; null on none.
  private async lanOffer(give: Give): Promise<ChunkOffer | null> {
    const channel = this.place.channel();
    const at = (await channel?.serve(true).catch(() => null)) ?? null;
    const hosts = at?.hosts.filter(localHost).slice(0, 8) ?? [];
    if (!channel || !at || at.port <= 0 || hosts.length === 0) return null;
    give.key = toHex(randomBytes(32));
    channel.allow(give.key, [give.file.id]);
    return { hosts, port: at.port, key: give.key };
  }

  // The way over the internet, ready on this side: its description, or null when there is none.
  private async describe(give: Give): Promise<string | null> {
    const rtc = this.place.rtc();
    if (!rtc) return null;
    try {
      const connection = rtc.connect(connectionConfig(null, await this.place.helpers().catch(() => [])));
      give.connection = connection;
      const channel = connection.createDataChannel?.(LABEL, { negotiated: true, id: CHANNEL_ID, ordered: true }) ?? null;
      if (!channel) return null;
      channel.addEventListener('message', (event) => void this.asked(give, channel, event.data).catch(() => give.end(false)));
      // Once the last chunk went, they close it: their word that it came goes by the server, after.
      const cut = () => {
        if (!give.gave) give.end(false);
      };
      channel.addEventListener('close', cut);
      connection.addEventListener('connectionstatechange', () => {
        if (connection.connectionState === 'failed') cut();
      });
      await connection.setLocalDescription(await connection.createOffer());
      return await describedSdp(connection, false, true);
    } catch {
      return null;
    }
  }

  private async stepped(give: Give, signal: StraightSignal): Promise<void> {
    switch (signal.k) {
      case 'w':
        return this.wait(give, this.waits.owner);
      case 't':
        give.progress?.(Math.min(signal.n, give.file.count), give.file.count);
        return this.wait(give, this.waits.stall);
      case 'a':
        this.wait(give, this.waits.stall);
        await give.connection?.setRemoteDescription({ type: 'answer', sdp: signal.s }).catch(() => give.end(false));
        return;
      case 'd':
        give.progress?.(give.file.count, give.file.count);
        return give.end(true);
      case 'x':
        return give.end(false);
    }
  }

  // The other phone asks for a chunk over the connection, one at a time, so no more than one waits to go.
  private async asked(give: Give, channel: DataChannel, data: unknown): Promise<void> {
    const n = typeof data === 'string' && /^\d{1,4}$/.test(data) ? Number(data) : -1;
    if (this.gives.get(give.i) !== give || n < 0 || n >= give.file.count) return;
    if (!this.place.allowed(give.peer)) return give.end(false);
    const sealed = await this.place.store.read(give.file.id, n);
    if (!sealed || channel.readyState !== 'open') return give.end(false);
    for (const part of partsOf(n, sealed)) channel.send(part);
    give.gave = n === give.file.count - 1;
    give.progress?.(n, give.file.count);
    this.wait(give, this.waits.stall);
  }

  // ---- Taking ----

  private async offered(peer: string, offer: Extract<StraightSignal, { k: 'o' }>): Promise<void> {
    const { i, f: file } = offer;
    // Not shown online to them now, or found in the queue long after they gave up: let go with no
    // word, as a «typing» link is.
    if (!this.place.mayAnswer(peer) || this.takes.has(i) || Math.abs(Date.now() - offer.u) > OFFER_LASTS) return;
    const no = () => this.place.send(peer, { i, k: 'x' }).catch(() => undefined);
    const plan = chunkPlan(file.size);
    const theirs = [...this.takes.values()].filter((take) => take.peer === peer);
    const running = [...this.takes.values()].filter((take) => take.running);
    if (!this.place.allowed(peer) || file.size > MAX_FILE || plan.chunk !== file.chunk || plan.count !== file.count) return void (await no());
    if (running.length >= TAKES_MOST || running.some((take) => take.peer === peer) || theirs.length >= WAITING_MOST) return void (await no());
    let stop: () => void = () => undefined;
    const stopping = new Promise<void>((resolve) => (stop = resolve));
    const take: Take = { i, peer, id: toHex(randomBytes(16)), file, have: 0, stopped: false, whole: false, running: true, connection: null, stop: () => undefined, expires: null };
    take.stop = () => {
      take.stopped = true;
      closed(take.connection);
      stop();
    };
    this.takes.set(i, take);
    let held = false;
    try {
      if (file.size > AUTO_TAKE) {
        const asked = this.place.ask(peer, file);
        if (!asked) throw new Error('not on the screen');
        await this.place.send(peer, { i, k: 'w' });
        const yes = await Promise.race([asked, stopping.then(() => false), after(this.waits.owner).then(() => false)]);
        if (!yes || take.stopped) throw new Error('not wanted now');
      }
      held = true;
      await this.place.hold(take.id, file.count);
      if (take.stopped) throw new Error('over');
      if (offer.at) await this.overWifi(take, offer.at);
      if (!take.whole && !take.stopped && offer.s) await this.overInternet(take, offer.s, stopping);
      if (!take.whole) throw new Error('cut');
      await this.place.send(peer, { i, k: 'd' });
    } catch {
      if (!take.stopped) await no();
    } finally {
      take.running = false;
      closed(take.connection);
      // Its message came meanwhile, and has the chunks: noted no more, whichever of the two was first.
      if (this.takes.get(i) !== take) {
        if (held) await this.place.release(take.id).catch(() => undefined);
      } else {
        if (!held || take.have === 0 || this.ended) await this.drop(take, held);
        else this.waitsForMessage(take);
      }
    }
  }

  private waitsForMessage(take: Take): void {
    take.expires = setTimeout(() => void this.drop(take, true), this.waits.kept);
    (take.expires as unknown as { unref?: () => void }).unref?.();
  }

  private async drop(take: Take, held: boolean): Promise<void> {
    if (take.expires) clearTimeout(take.expires);
    if (this.takes.get(take.i) === take) this.takes.delete(take.i);
    if (!held) return;
    await this.place.store.drop(take.id, take.file.count).catch(() => undefined);
    await this.place.release(take.id).catch(() => undefined);
  }

  private going(take: Take): boolean {
    return !take.stopped && this.place.allowed(take.peer);
  }

  // By the fast channel, when one of their addresses is on a network this phone is on too.
  private async overWifi(take: Take, at: ChunkOffer): Promise<void> {
    const channel = this.place.channel();
    if (!channel) return;
    const ours = (await channel.serve(true).catch(() => null))?.hosts ?? [];
    const hosts = onSameNet(at.hosts, ours);
    if (hosts.length === 0) return;
    const { id, count, chunk } = take.file;
    const kept = take.id;
    const way = lanWay(channel, { ...at, hosts });
    const want = { id, key: fromHex(take.file.key), chunk, count, kept };
    let told = 0;
    const tell = () => {
      told = Date.now();
      void this.place.send(take.peer, { i: take.i, k: 't', n: take.have }).catch(() => undefined);
    };
    try {
      for (let n = take.have; n < count && this.going(take); n++) {
        // Told before the first too: finding no way there can take a few seconds.
        if (Date.now() - told >= TELL_EVERY) tell();
        if (!(await way.keep!(want, n))) return;
        take.have = n + 1;
      }
      take.whole = take.have === count;
    } catch {
      // Cut off: over the internet from here.
    }
  }

  // Over a connection of its own, each chunk asked for once the one before is kept.
  private async overInternet(take: Take, sdp: string, stopping: Promise<void>): Promise<void> {
    const rtc = this.place.rtc();
    if (!rtc) return;
    const helpers = await this.place.helpers().catch(() => [] as string[]);
    if (!this.going(take)) return;
    const connection = rtc.connect(connectionConfig(null, helpers));
    take.connection = connection;
    const channel = connection.createDataChannel?.(LABEL, { negotiated: true, id: CHANNEL_ID, ordered: true }) ?? null;
    if (!channel) return;
    const { count, chunk } = take.file;
    const key = fromHex(take.file.key);
    await new Promise<void>((resolve) => {
      let timer: ReturnType<typeof setTimeout> | null = null;
      let over = false;
      const end = () => {
        over = true;
        if (timer) clearTimeout(timer);
        resolve();
      };
      const wait = () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(end, this.waits.stall);
      };
      let sealed = new Uint8Array(chunk);
      let got = 0;
      const next = () => {
        if (take.have === count) {
          take.whole = true;
          return end();
        }
        if (!this.going(take) || channel.readyState !== 'open') return end();
        sealed = new Uint8Array(chunk);
        got = 0;
        channel.send(String(take.have));
        wait();
      };
      const part = async (data: unknown) => {
        const bytes = bytesOf(data);
        if (over || !bytes || bytes.length <= PART_HEAD || got === chunk) return;
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const body = bytes.subarray(PART_HEAD);
        // The parts of the chunk asked for, one after another: anything else is not this file.
        if (view.getUint32(0) !== take.have || view.getUint32(4) !== got || got + body.length > chunk) return end();
        sealed.set(body, got);
        got += body.length;
        wait();
        if (got < chunk) return;
        openChunk(key, take.have, sealed, chunk);
        await this.place.store.save(take.id, take.have, sealed);
        take.have++;
        next();
      };
      void stopping.then(end);
      wait();
      channel.addEventListener('open', next);
      channel.addEventListener('close', end);
      channel.addEventListener('message', (event) => void part(event.data).catch(end));
      connection.addEventListener('connectionstatechange', () => {
        if (connection.connectionState === 'failed') end();
      });
      void (async () => {
        await connection.setRemoteDescription({ type: 'offer', sdp });
        await connection.setLocalDescription(await connection.createAnswer());
        const answer = await describedSdp(connection, false, true);
        if (this.going(take) && !over) await this.place.send(take.peer, { i: take.i, k: 'a', s: answer });
      })().catch(end);
    });
  }
}

const after = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function closed(connection: Connection | null): void {
  try {
    connection?.close();
  } catch {
    // Closed already.
  }
}
