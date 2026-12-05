// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { CONFIG_ONLY, loraWith, MAX_PAYLOAD, PRIVATE_APP, quieted, readFromRadio, restored, toRadioAdmin, toRadioPacket, wantConfig, type Admin, type LoraChange } from './meshtastic';
import { framesOf, SLOW_PREFIX } from './nearby';
import { fromBase64, randomBytes, toBase64 } from './crypto';
import { recover, sparesOf } from './fec';
import { t, mark } from './i18n';

// Erevos over a Meshtastic LoRa radio linked to the phone by Bluetooth or a USB cable (modules/erevos-radio), for
// when there is no internet and no phone near: one slow link of lib/nearby.ts, to every Erevos
// with a radio of the same mesh, kilometres away, through the Meshtastic radios between.
//
// What goes are nearby's packets, end-to-end encrypted already, each in pieces of the most a
// Meshtastic packet carries, to every radio on the radio's first channel, on Meshtastic's port for
// an app's own data. Each radio passes them on, as Meshtastic does, and every phone tries them, as
// a packet does not say who it is for. A radio sends only so much a minute, as the law of its
// region allows, so pieces go one at a time, each once the radio says it took the last.
//
// The radio stays linked while Erevos runs, until it is turned off. What comes before the links are
// listened to (lib/nearby-links.ts, once a space opens) is kept a while for then.
//
// Unless asked to let it (`shares`), Erevos keeps the radio from saying its own name and where it
// is, as Meshtastic radios do now and then to every radio in reach: it sets its role to the one
// that says nothing of itself unless asked, turns its GPS off and removes a fixed position, and
// keeps what they were to put back (keepRadio).
//
// A packet of two pieces or more goes with spare pieces after them (lib/fec.ts): one for every four
// pieces, at most four, made of all of them, so a phone that misses some of its pieces, as LoRa
// loses some on the way, makes them up from the spares, without anything sent again. The pieces are
// as before, and an Erevos from before spares passes the spares by.

/** The link to a radio, as the phone's Bluetooth or USB does it (modules/erevos-radio): an address `usb:…` is a cable. */
export type Mesh = {
  connect(address: string): void;
  disconnect(): void;
  /** Writes a ToRadio. False when the radio is not linked. */
  write(bytes: Uint8Array): boolean;
};

export type LoraStatus = 'off' | 'connecting' | 'starting' | 'up' | 'down';

/**
 * How the radio is, for the LoRa screen. `region` is Meshtastic's code (0 is not set yet), null
 * until read. `hopLimit` is how often a packet may be passed on (0: the radio's own, 3), `txPower`
 * its power in dBm (0: the most its region allows). `notQuiet`: it did not keep the settings that
 * stop it saying its name and where it is.
 */
export type LoraState = {
  status: LoraStatus;
  detail: string;
  address: string;
  name: string;
  region: number | null;
  transmits: boolean;
  hopLimit: number;
  txPower: number;
  waiting: number;
  notQuiet: boolean;
};

/**
 * How long things take, milliseconds; shorter in the checks. `restartWithin`: how long a radio given
 * new settings may take to go down and restart, after which it is taken to need none.
 */
export type LoraTiming = { reconnectAfter: number; answerWithin: number; retryAfter: number; dropAfter: number; restartWithin?: number };

const TIMING: LoraTiming = { reconnectAfter: 30_000, answerWithin: 5_000, retryAfter: 30_000, dropAfter: 15 * 60_000, restartWithin: 20_000 };

// A piece: 'E' '1', the packet's id (4 bytes), its number and how many there are (4 bits each),
// then its bytes.
const MAGIC = [0x45, 0x31];
const HEAD = MAGIC.length + 5;
const PIECE = MAX_PAYLOAD - HEAD;
const MAX_PIECES = 16;
// A spare piece: 'E' '2', the packet's id, its number among the spares and how many pieces (4 bits
// each), how many spares (4 bits, the low ones), the packet's length (2 bytes), then its bytes, as
// many as each piece has. A packet with spares has pieces that leave room for this longer head.
const SPARE_MAGIC = [0x45, 0x32];
const SPARE_HEAD = SPARE_MAGIC.length + 8;
const SPARE_PIECE = MAX_PAYLOAD - SPARE_HEAD;
// One spare for every four pieces, at most four.
const sparesFor = (count: number) => (count < 2 ? 0 : Math.min(4, Math.ceil(count / 4)));
// Packets already put together, by sender and id, so their spares that come after are passed by.
const MAX_DONE = 64;
// Pieces waiting for the radio, at most: a few messages.
const MAX_WAITING = 48;
// A packet coming in pieces is dropped if the rest takes longer than this.
const PIECES_WITHIN = 10 * 60_000;
const MAX_GATHERING = 32;
// Packets that came, kept for chats opened later: how many, and how long.
const MAX_KEPT = 50;
const KEPT_FOR = 6 * 3600_000;
// Meshtastic's error code for a packet that went to no radio, as one for this radio only would.
const SHOULD_RELEASE = 35;

const RESTARTING = mark('The radio restarts with its new settings, and links again.');

// A frame of nearby's with one whole packet (framesOf in lib/nearby.ts). Only those go over LoRa.
const WHOLE = /^EVN1:[0-9a-f]{8}:0:1:([A-Za-z0-9+/]+={0,2})$/;

const newId = () => {
  const b = randomBytes(4);
  return ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0 || 1;
};

/** The pieces a packet goes in on LoRa, and its spare pieces after them, or null when it is too large. */
export function piecesOf(packet: Uint8Array): Uint8Array[] | null {
  // With spares, if they leave it no more than MAX_PIECES pieces; else as before, with none.
  const withSpares = Math.max(1, Math.ceil(packet.length / SPARE_PIECE));
  const count = withSpares >= 2 && withSpares <= MAX_PIECES ? withSpares : Math.max(1, Math.ceil(packet.length / PIECE));
  if (count > MAX_PIECES) return null;
  const spares = count === withSpares ? sparesFor(count) : 0;
  const size = Math.ceil(packet.length / count);
  const id = randomBytes(4);
  const parts = Array.from({ length: count }, (_, n) => packet.subarray(n * size, (n + 1) * size));
  const pieces = parts.map((part, n) => {
    const piece = new Uint8Array(HEAD + part.length);
    piece.set(MAGIC, 0);
    piece.set(id, MAGIC.length);
    piece[MAGIC.length + 4] = (n << 4) | (count - 1);
    piece.set(part, HEAD);
    return piece;
  });
  const spare = sparesOf(parts, spares, size).map((bytes, j) => {
    const piece = new Uint8Array(SPARE_HEAD + size);
    piece.set(SPARE_MAGIC, 0);
    piece.set(id, SPARE_MAGIC.length);
    piece[SPARE_MAGIC.length + 4] = (j << 4) | (count - 1);
    piece[SPARE_MAGIC.length + 5] = spares - 1;
    piece[SPARE_MAGIC.length + 6] = packet.length >> 8;
    piece[SPARE_MAGIC.length + 7] = packet.length & 0xff;
    piece.set(bytes, SPARE_HEAD);
    return piece;
  });
  return [...pieces, ...spare];
}

type Timer = ReturnType<typeof setTimeout>;

/**
 * Where a packet sent over LoRa is, as its radio told: `waiting` for the radio, which sends only so
 * much an hour; `sent` on the air, with no word yet whether another radio heard it (older radios
 * never say); `passed` on by another radio, every piece it needs; `unheard`, sent and tried again
 * with no radio passing it on; `dropped`, as the radio could not send it within the quarter hour,
 * or was unlinked first.
 */
export type LoraSent = 'waiting' | 'sent' | 'passed' | 'unheard' | 'dropped';

// What became of each packet sent, by packetKey: its pieces, how many it needs to be put together,
// how many wait for the radio, how many it took, and what it said of them. Kept an hour, at most 200.
type Track = { need: number; queued: number; taken: number; passed: number; unheard: number; at: number };
const MAX_TRACKS = 200;
const TRACK_FOR = 3600_000;
// The radio's ids of the pieces it took, with whose packet they are, to read what it says of them.
const MAX_IDS = 256;
// What a radio says of a piece (Routing.Error): sent, and tried again with no radio passing it on;
// and not sent, as it sent as much as its region allows for now.
const MAX_RETRANSMIT = 5;
const DUTY_CYCLE_LIMIT = 9;

/** A short name for a packet, to ask what became of it over LoRa (Lora.sentState). */
export function packetKey(packet: Uint8Array): string {
  // FNV-1a, twice, 64 bits all told.
  let a = 0x811c9dc5;
  let b = 0x01000193 ^ packet.length;
  for (let i = 0; i < packet.length; i++) {
    a = Math.imul(a ^ packet[i], 0x01000193) >>> 0;
    b = Math.imul(b ^ packet[i] ^ (i & 0xff), 0x01000193) >>> 0;
  }
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}

// A piece waiting for the radio, and whose packet it is.
type Queued = { piece: Uint8Array; at: number; key: string };

// A packet coming in pieces: those that came, the spares that came, and, once a spare came, how
// long the packet is and how many spares it has.
type Gathering = { pieces: (Uint8Array | null)[]; spares: Map<number, Uint8Array>; length: number; at: number };

/** The phone's LoRa radio, and what goes over it. The app has one (`lora` in lib/radio.ts). */
export class Lora {
  private address = '';
  private status: LoraStatus = 'off';
  private detail = '';
  private node = 0;
  private name = '';
  private region: number | null = null;
  private transmits = true;
  private hopLimit = 0;
  private txPower = 0;
  // Its LoRa settings, as it sent them (Config.lora).
  private loraSettings: Uint8Array | null = null;
  // Its settings that say who and where it is, as it sent them (Config.device, Config.position).
  private device: Uint8Array | null = null;
  private position: Uint8Array | null = null;
  // Pieces to send, oldest first, and the one the radio is asked to send now.
  private queue: Queued[] = [];
  private sending: { id: number; timer: Timer; item: Queued } | null = null;
  private readonly tracks = new Map<string, Track>();
  private readonly ids = new Map<number, Queued>();
  private resting: Timer | null = null;
  private full = false;
  // Refused a packet as the queue was full: the link is told again once there is room.
  private refused = false;
  // Given new settings, after which it restarts; and how long that may take.
  private restarting = false;
  private restartTimer: Timer | null = null;
  // Linked, while it is given its settings (settleWith): not ready for messages until then.
  private settling = false;
  private settle: (() => Promise<boolean>) | null = null;
  private notQuiet = false;
  private reconnect: Timer | null = null;
  private readonly gathering = new Map<string, Gathering>();
  private readonly done: string[] = [];
  private kept: { text: string; at: number }[] = [];
  private readonly linkListeners = new Set<(link: string) => void>();
  private readonly textListeners = new Set<(link: string, text: string) => void>();
  private readonly changeListeners = new Set<() => void>();

  private readonly mesh: Mesh;
  private readonly timing: LoraTiming;

  constructor(mesh: Mesh, timing: LoraTiming = TIMING) {
    this.mesh = mesh;
    this.timing = timing;
  }

  private changed() {
    this.changeListeners.forEach((listener) => listener());
  }

  /** Links to the radio at this Bluetooth address, and keeps linking to it, until `turnOff`. */
  turnOn(address: string): void {
    if (this.address === address && this.status !== 'off' && this.status !== 'down') return;
    this.stop();
    this.address = address;
    this.connect();
  }

  turnOff(): void {
    this.stop();
    this.address = '';
    this.status = 'off';
    this.detail = '';
    this.changed();
  }

  private stop() {
    if (this.address) this.mesh.disconnect();
    if (this.reconnect) clearTimeout(this.reconnect);
    this.reconnect = null;
    this.idle();
    this.queue = [];
    for (const track of this.tracks.values()) track.queued = 0;
    this.ids.clear();
    this.gathering.clear();
    this.node = 0;
    this.name = '';
    this.region = null;
    this.loraSettings = null;
    this.device = null;
    this.position = null;
    this.notQuiet = false;
  }

  private idle() {
    if (this.sending) clearTimeout(this.sending.timer);
    if (this.resting) clearTimeout(this.resting);
    if (this.restartTimer) clearTimeout(this.restartTimer);
    this.sending = null;
    this.resting = null;
    this.restartTimer = null;
    this.full = false;
    this.settling = false;
  }

  private connect() {
    this.reconnect = null;
    this.status = 'connecting';
    this.detail = '';
    this.changed();
    this.mesh.connect(this.address);
  }

  state(): LoraState {
    const { detail, address, name, region, transmits, hopLimit, txPower, notQuiet } = this;
    // Still being given its settings, it is shown as reading them.
    const status = this.status === 'up' && this.settling ? 'starting' : this.status;
    return { status, detail, address, name, region, transmits, hopLimit, txPower, waiting: this.queue.length, notQuiet };
  }

  /** The slow link to the mesh (lib/nearby.ts), while the radio is linked and has its settings. */
  link(): string | null {
    return this.status === 'up' && !this.settling ? this.linkId() : null;
  }

  /**
   * What is done each time the radio links, before it takes messages: giving it its settings
   * (keepRadio). Says whether it restarts with them: then it is ready only once linked again.
   */
  settleWith(settle: () => Promise<boolean>): void {
    this.settle = settle;
  }

  /** Whether a piece is on its way to the radio now: no settings are written then, as it would restart under it. */
  busy(): boolean {
    return this.sending !== null;
  }

  // The link's id, once the radio said its node number: it stays the same for this radio.
  private linkId(): string | null {
    return this.node ? `${SLOW_PREFIX}${this.node.toString(16).padStart(8, '0')}` : null;
  }

  /** The radio's device and position settings, as it sent them, while it is linked. */
  ownSettings(): { device: Uint8Array; position: Uint8Array } | null {
    return this.status === 'up' && this.device && this.position ? { device: this.device, position: this.position } : null;
  }

  /**
   * Sets the radio's own settings, together: it restarts with them if it needs to, and links again.
   * False when it is not linked.
   */
  applySettings(settings: Admin[]): boolean {
    if (this.status !== 'up' || settings.length === 0 || this.sending) return false;
    for (const admin of [{ begin: true } as const, ...settings, { commit: true } as const]) {
      if (!this.mesh.write(toRadioAdmin(this.node, newId(), admin))) return false;
    }
    this.restarting = true;
    this.detail = t(RESTARTING);
    // Nothing goes to it till it restarted; one that needed no restart is ready a while later.
    if (this.restartTimer) clearTimeout(this.restartTimer);
    this.restartTimer = setTimeout(() => {
      this.restartTimer = null;
      if (!this.restarting || this.status !== 'up') return;
      this.restarting = false;
      this.detail = '';
      this.ready();
    }, this.timing.restartWithin ?? 20_000);
    this.changed();
    return true;
  }

  // Ready for messages: it says so to the links, and sends what waits.
  private ready() {
    this.settling = false;
    this.changed();
    this.linkUp();
    this.pump();
  }

  /**
   * Changes the radio's LoRa settings (its region, hops, power, whether it sends), the rest as they
   * were: it restarts with them, and links again. False when it is not linked or did not say them.
   */
  changeLora(change: LoraChange): boolean {
    if (!this.loraSettings) return false;
    return this.applySettings([{ lora: loraWith(this.loraSettings, change) }]);
  }

  /** Says whether the radio kept the settings that keep it quiet (keepRadio), for the LoRa screen. */
  setNotQuiet(on: boolean): void {
    if (this.notQuiet === on) return;
    this.notQuiet = on;
    this.changed();
  }

  /** Calls `listener` when the radio changes. Returns how to stop. */
  onChange(listener: () => void): () => void {
    this.changeListeners.add(listener);
    return () => {
      this.changeListeners.delete(listener);
    };
  }

  /** Calls `listener` with the link each time it is up, now too if it is. Returns how to stop. */
  onLink(listener: (link: string) => void): () => void {
    this.linkListeners.add(listener);
    const link = this.link();
    if (link) listener(link);
    return () => {
      this.linkListeners.delete(listener);
    };
  }

  /** Calls `listener` with each packet that comes, as a frame of nearby's: first those kept. Returns how to stop. */
  onText(listener: (link: string, text: string) => void): () => void {
    this.textListeners.add(listener);
    const link = this.linkId();
    this.kept = this.kept.filter(({ at }) => Date.now() - at < KEPT_FOR);
    if (link) for (const { text } of this.kept) listener(link, text);
    return () => {
      this.textListeners.delete(listener);
    };
  }

  private linkUp() {
    const link = this.link();
    if (link) this.linkListeners.forEach((listener) => listener(link));
  }

  /** Sends a frame of nearby's on the link. False when the radio is not linked, or has too much to send. */
  sendFrame(link: string, text: string): boolean {
    if (link !== this.link()) return false;
    const whole = WHOLE.exec(text);
    if (!whole) return false;
    const pieces = piecesOf(fromBase64(whole[1]));
    if (!pieces) return false;
    if (this.queue.length + pieces.length > MAX_WAITING) {
      this.refused = true;
      return false;
    }
    const at = Date.now();
    const key = packetKey(fromBase64(whole[1]));
    for (const piece of pieces) this.queue.push({ piece, at, key });
    this.keepTrack(key, pieces, at);
    this.pump();
    this.changed();
    return true;
  }

  // Asks the radio to send the next piece, when it is free and took the last one.
  private pump() {
    if (this.status !== 'up' || this.settling || this.restarting || this.sending || this.resting || this.full) return;
    const now = Date.now();
    this.queue = this.queue.filter((item) => {
      if (now - item.at < this.timing.dropAfter) return true;
      const track = this.tracks.get(item.key);
      if (track) track.queued--;
      return false;
    });
    if (this.refused && this.queue.length <= MAX_WAITING / 2) {
      this.refused = false;
      this.linkUp();
    }
    const next = this.queue[0];
    if (!next) {
      this.changed();
      return;
    }
    const id = newId();
    // Hop limit 0 asks the radio for its own, as Meshtastic's apps do. The radio sends a piece
    // again if it hears no radio pass it on.
    const sent = this.mesh.write(toRadioPacket({ id, channel: 0, portnum: PRIVATE_APP, payload: next.piece, hopLimit: 0, wantAck: true }));
    if (!sent) return;
    // A radio that says nothing back took it, as older ones do not tell.
    this.sending = {
      id,
      item: next,
      timer: setTimeout(() => {
        this.sending = null;
        this.took(id, next);
        this.pump();
      }, this.timing.answerWithin),
    };
  }

  /**
   * What the phone's Bluetooth says of the radio (modules/erevos-radio). Down, it links again a
   * while later, unless not `again`: not paired, or no Meshtastic radio.
   */
  meshState(state: 'connecting' | 'up' | 'down', detail = '', again = true): void {
    if (!this.address) return;
    if (state === 'connecting') {
      this.status = 'connecting';
    } else if (state === 'up') {
      // Linked: it tells its settings first, then what it hears.
      this.status = 'starting';
      this.mesh.write(wantConfig(CONFIG_ONLY));
    } else {
      this.status = 'down';
      this.detail = this.restarting ? t(RESTARTING) : detail;
      this.restarting = false;
      this.idle();
      if (again && !this.reconnect) this.reconnect = setTimeout(() => this.connect(), this.timing.reconnectAfter);
    }
    this.changed();
  }

  /** A FromRadio the radio sent. */
  meshData(bytes: Uint8Array, now = Date.now()): void {
    let said: ReturnType<typeof readFromRadio>;
    try {
      said = readFromRadio(bytes);
    } catch {
      return;
    }
    if (said.kind === 'myInfo') {
      this.node = said.node;
    } else if (said.kind === 'nodeInfo') {
      if (said.node === this.node) this.name = said.longName;
    } else if (said.kind === 'lora') {
      this.region = said.region;
      this.transmits = said.txEnabled;
      this.hopLimit = said.hopLimit;
      this.txPower = said.txPower;
      this.loraSettings = said.bytes;
    } else if (said.kind === 'device') {
      this.device = said.bytes;
    } else if (said.kind === 'position') {
      this.position = said.bytes;
    } else if (said.kind === 'configComplete') {
      if (this.status !== 'starting' || said.id !== CONFIG_ONLY) return;
      this.status = 'up';
      this.detail = '';
      this.restarting = false;
      if (this.restartTimer) clearTimeout(this.restartTimer);
      this.restartTimer = null;
      const settle = this.settle;
      if (!settle) {
        this.ready();
        return;
      }
      // Its settings first: if it restarts with them, it is ready once linked again (#113).
      this.settling = true;
      this.changed();
      settle()
        .catch(() => false)
        .then((restarts) => {
          if (this.status !== 'up' || !this.settling || (restarts && this.restarting)) return;
          this.ready();
        });
    } else if (said.kind === 'rebooted') {
      this.idle();
      this.status = 'starting';
      this.mesh.write(wantConfig(CONFIG_ONLY));
      this.changed();
    } else if (said.kind === 'queue') {
      this.queueSaid(said.res, said.free, said.packetId);
    } else if (said.kind === 'routing') {
      if (said.from === this.node || said.from === 0) this.routingSaid(said.requestId, said.error);
    } else if (said.kind === 'packet') {
      if (said.portnum === PRIVATE_APP && said.from !== this.node) this.pieceIn(said.from, said.payload, now);
    }
  }

  // The radio took a piece to send: off the queue, kept by its id to read what it says of it.
  private took(id: number, item: Queued) {
    const at = this.queue.indexOf(item);
    if (at >= 0) this.queue.splice(at, 1);
    const track = this.tracks.get(item.key);
    if (track && at >= 0) {
      track.queued--;
      track.taken++;
    }
    this.ids.set(id, item);
    while (this.ids.size > MAX_IDS) this.ids.delete(this.ids.keys().next().value as number);
    this.changed();
  }

  // What the radio says of a piece it took (Routing): another radio passed it on, or none did after
  // its tries; or it could not send it as its hour's air time was spent, so it waits again.
  private routingSaid(id: number, error: number) {
    const item = this.ids.get(id);
    if (!item) return;
    this.ids.delete(id);
    const track = this.tracks.get(item.key);
    if (!track) return;
    track.taken--;
    if (error === DUTY_CYCLE_LIMIT) {
      track.queued++;
      this.queue.splice(this.sending ? 1 : 0, 0, item);
      if (!this.resting) {
        this.resting = setTimeout(() => {
          this.resting = null;
          this.pump();
        }, this.timing.retryAfter);
      }
    } else {
      track.taken++;
      if (error === 0) track.passed++;
      else track.unheard++;
    }
    this.changed();
  }

  // Begins keeping what becomes of a packet sent, its pieces queued.
  private keepTrack(key: string, pieces: Uint8Array[], at: number) {
    for (const [k, track] of this.tracks) if (at - track.at > TRACK_FOR) this.tracks.delete(k);
    const need = pieces.filter((piece) => piece[1] === MAGIC[1]).length;
    const was = this.tracks.get(key);
    // Sent again: what was said of it before stays, its new pieces wait.
    this.tracks.delete(key);
    this.tracks.set(key, was ? { ...was, queued: was.queued + pieces.length, at } : { need, queued: pieces.length, taken: 0, passed: 0, unheard: 0, at });
    while (this.tracks.size > MAX_TRACKS) this.tracks.delete(this.tracks.keys().next().value as string);
  }

  /** What became of a packet sent over LoRa (by packetKey), as its radio told; null if this phone did not send it lately. */
  sentState(key: string): LoraSent | null {
    const track = this.tracks.get(key);
    if (!track) return null;
    if (track.passed >= track.need) return 'passed';
    if (track.queued > 0) return 'waiting';
    // Fewer pieces than it needs went: it cannot be put together.
    if (track.taken < track.need) return 'dropped';
    // The radio said of all those it took, and too few were passed on.
    if (track.unheard > 0 && track.passed + track.unheard >= track.taken) return 'unheard';
    return 'sent';
  }

  private queueSaid(res: number, free: number, packetId: number) {
    this.full = free === 0;
    const sending = this.sending;
    if (sending && packetId === sending.id) {
      clearTimeout(sending.timer);
      this.sending = null;
      if (res === 0 || res === SHOULD_RELEASE) {
        this.took(sending.id, sending.item);
      } else {
        // Its queue is full, or it sent as much as its region allows for now: the same piece, later.
        this.resting = setTimeout(() => {
          this.resting = null;
          this.pump();
        }, this.timing.retryAfter);
      }
    }
    this.pump();
  }

  private pieceIn(from: number, piece: Uint8Array, now: number) {
    if (piece.length <= HEAD || piece[0] !== MAGIC[0] || (piece[1] !== MAGIC[1] && piece[1] !== SPARE_MAGIC[1])) return;
    const spare = piece[1] === SPARE_MAGIC[1];
    if (spare && piece.length <= SPARE_HEAD) return;
    const n = piece[MAGIC.length + 4] >> 4;
    const count = (piece[MAGIC.length + 4] & 0x0f) + 1;
    if (!spare && n >= count) return;
    const key = `${from} ${Array.from(piece.subarray(MAGIC.length, MAGIC.length + 4)).join('.')}`;
    if (this.done.includes(key)) return;
    for (const [other, g] of this.gathering) if (now - g.at > PIECES_WITHIN) this.gathering.delete(other);
    const g: Gathering = this.gathering.get(key) ?? { pieces: new Array<Uint8Array | null>(count).fill(null), spares: new Map(), length: 0, at: now };
    if (g.pieces.length !== count) return;
    if (spare) {
      const spares = (piece[SPARE_MAGIC.length + 5] & 0x0f) + 1;
      const length = (piece[SPARE_MAGIC.length + 6] << 8) | piece[SPARE_MAGIC.length + 7];
      const size = Math.ceil(length / count);
      // A spare that does not fit what the pieces say, or the spares before it, is passed by.
      if (n >= spares || length === 0 || piece.length - SPARE_HEAD !== size || (g.length && g.length !== length)) return;
      g.length = length;
      g.spares.set(n, piece.slice(SPARE_HEAD));
    } else {
      g.pieces[n] = piece.slice(HEAD);
    }
    this.gathering.set(key, g);
    while (this.gathering.size > MAX_GATHERING) this.gathering.delete(this.gathering.keys().next().value!);
    const packet = whole(g);
    if (!packet) return;
    this.gathering.delete(key);
    this.done.push(key);
    if (this.done.length > MAX_DONE) this.done.shift();
    const [text] = framesOf(packet) ?? [];
    const link = this.linkId();
    if (!text || !link) return;
    this.kept.push({ text, at: now });
    if (this.kept.length > MAX_KEPT) this.kept.shift();
    this.textListeners.forEach((listener) => listener(link, text));
  }
}

// The packet, once all its pieces came, or enough of them and of its spares: else null.
function whole(g: Gathering): Uint8Array | null {
  const count = g.pieces.length;
  if (g.pieces.every((p) => p !== null)) return joined(g.pieces as Uint8Array[]);
  if (!g.length) return null;
  const size = Math.ceil(g.length / count);
  const came = new Map<number, Uint8Array>();
  for (let d = 0; d < count; d++) {
    const p = g.pieces[d];
    if (!p) continue;
    // Each piece is `size` bytes, but the last, which has the rest.
    if (p.length !== (d === count - 1 ? g.length - size * (count - 1) : size)) return null;
    came.set(d, p);
  }
  if (count - came.size > g.spares.size) return null;
  const parts = recover(count, size, came, g.spares);
  if (!parts) return null;
  return joined(parts).subarray(0, g.length);
}

function joined(parts: Uint8Array[]): Uint8Array {
  const packet = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    packet.set(p, offset);
    offset += p.length;
  }
  return packet;
}

/**
 * A Meshtastic radio by its Bluetooth address (or `usb:` and its maker's and product's numbers, by cable), and the name it went by when found. `shares`: it
 * says its own name and where it is, as Meshtastic does; otherwise Erevos keeps it quiet, and
 * `kept` holds its device and position settings (base64) from before, to put back. `most`: the
 * power in dBm the radio wrote back when Erevos set it to the most allowed (0, which the firmware
 * turns into its region's limit, src/mesh/RadioInterface.cpp), and `mostAsked` while that is to be read.
 */
export type SavedRadio = { address: string; name: string; shares?: boolean; kept?: { device: string; position: string }; most?: number; mostAsked?: boolean };

// The most power each region allows, as Meshtastic 2.7 writes it back for 0, for a radio Erevos
// never set: as it comes from the maker (EU_868 27, US 30). Others are said in dBm.
const REGION_MOST: Record<number, number> = { 1: 30, 3: 27 };

/** Whether the radio sends at the most power allowed: 0, what it wrote back when Erevos asked for that, or as it came. */
export function atMostPower(txPower: number, region: number | null, radio: Pick<SavedRadio, 'most'> | null): boolean {
  if (txPower === 0) return true;
  if (radio?.most !== undefined) return txPower === radio.most;
  return region !== null && REGION_MOST[region] === txPower;
}

/** Where the radio set is kept: the phone's secure store (lib/radio.ts). */
export type RadioStore = { get(): Promise<SavedRadio | null>; set(radio: SavedRadio): Promise<void> };

/** Gives the radio back the settings it had (`kept`). False when it is not linked. */
export function putBack(lora: Lora, kept: { device: string; position: string }): boolean {
  return lora.applySettings(restored(fromBase64(kept.device), fromBase64(kept.position)));
}

// Times in a row the radio was set quiet, and still was not when it linked again: then Erevos stops.
const quietTries = new WeakMap<Lora, number>();
const MAX_QUIET_TRIES = 2;

/**
 * Sets the radio linked as the one kept in `store` should be: quiet, keeping what it was to put
 * back, unless it shares; sharing, with its settings from before put back, once. Called each
 * time it links.
 */
export async function keepRadio(lora: Lora, store: RadioStore): Promise<boolean> {
  const radio = await store.get();
  const own = lora.ownSettings();
  if (!radio || !own || radio.address !== lora.state().address) return false;
  if (radio.shares) {
    quietTries.delete(lora);
    lora.setNotQuiet(false);
    if (radio.kept && putBack(lora, radio.kept)) {
      await store.set({ ...radio, kept: undefined });
      return true;
    }
    return false;
  }
  const quiet = quieted(own.device, own.position);
  if (!quiet) {
    quietTries.delete(lora);
    lora.setNotQuiet(false);
    return false;
  }
  const tries = (quietTries.get(lora) ?? 0) + 1;
  quietTries.set(lora, tries);
  if (tries > MAX_QUIET_TRIES) {
    lora.setNotQuiet(true);
    return false;
  }
  if (!radio.kept) await store.set({ ...radio, kept: { device: toBase64(own.device), position: toBase64(own.position) } });
  return lora.applySettings(quiet);
}
