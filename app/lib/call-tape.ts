// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { OggMaker, opusSamples, splitOpus } from './ogg-opus';

// A call's sound put in one Ogg Opus file, as it goes, for its recording (lib/call-record.ts).
//
// Both directions of a call pass through Erevos's own second encryption, frame by frame, as Opus
// (lib/call-frames.ts): there, while a recording goes on, each frame is copied before it is sealed and
// after it is opened, with when it passed. Nothing is decoded and made anew: the file holds the very
// frames of the call, ours as its left sound and theirs as its right one, two mono streams of one Opus
// packet each 20 ms (RFC 7845 section 5.1.1.2, RFC 6716 appendix B). So it costs next to no battery,
// a muted microphone is silence in it as it was in the call, and nothing of it is ever a file that
// is not encrypted.
//
// What comes from the phone's core or the page's worker (takes, below), numbers little-endian:
//
//   now (4 bytes, ms since the recording began), then for each frame:
//   side (1: 0 ours, 1 theirs) | when (4, ms) | length (2) | the Opus packet

/** One packet of the file, milliseconds. */
export const SLOT_MS = 20;
const SLOT_SAMPLES = 960;
/** How long a frame waits for those after it, which say how late it came, milliseconds. */
export const HOLD_MS = 5_000;
// How far ahead of when it came a frame may be put, in packets: one of a clock that runs fast is let go.
const AHEAD = 25;
// 20 ms of silence, as Opus's own encoder says it: full band, one frame.
const SILENCE = Uint8Array.of(0xf8, 0xff, 0xfe);

// The head: two sounds, from two streams of one each (mapping 1), Opus's usual pre-skip, 48 kHz.
const HEAD = Uint8Array.of(...[...'OpusHead'].map((c) => c.charCodeAt(0)), 1, 2, 312 & 0xff, 312 >> 8, 0x80, 0xbb, 0, 0, 0, 0, 1, 2, 0, 0, 1);

type Waiting = { came: number; frame: Uint8Array };

// One direction: its frames that wait to be placed, and those placed.
class Side {
  private waiting: Waiting[] = [];
  private readonly placed = new Map<number, Uint8Array>();
  private last = -1;

  add(came: number, frame: Uint8Array) {
    this.waiting.push({ came, frame });
  }

  // Places what comes before `until`. A frame that came late, in a rush after a silence of the network,
  // goes where it was said: no frame was sent later than those after it, less their number.
  place(until: number) {
    const at: number[] = new Array(this.waiting.length);
    for (let i = this.waiting.length - 1; i >= 0; i--) at[i] = Math.min(this.waiting[i]!.came, i + 1 < at.length ? at[i + 1]! - 1 : Infinity);
    let done = 0;
    for (; done < at.length && at[done]! < until; done++) {
      const slot = Math.max(at[done]!, this.last + 1);
      if (slot - this.waiting[done]!.came > AHEAD) continue;
      this.placed.set(slot, this.waiting[done]!.frame);
      this.last = slot;
    }
    this.waiting.splice(0, done);
  }

  take(slot: number): Uint8Array | undefined {
    const frame = this.placed.get(slot);
    this.placed.delete(slot);
    return frame;
  }
}

/** A packet of one frame as its stream's own in a packet of two: its frame's length after its first byte. */
function delimited(packet: Uint8Array): Uint8Array {
  const length = packet.length - 1;
  const first = length < 252 ? length : 252 + (length & 3);
  const out = new Uint8Array(packet.length + (length < 252 ? 1 : 2));
  out[0] = packet[0]!;
  out[1] = first;
  if (length >= 252) out[2] = (length - first) >> 2;
  out.set(packet.subarray(1), out.length - length);
  return out;
}

/** The packet's frames as packets of one frame of 20 ms each; none when it is another length. */
function frames20(packet: Uint8Array): Uint8Array[] {
  const parts = (packet[0]! & 3) === 0 ? [packet] : splitOpus(packet);
  // Longer than an Opus frame may be: not one.
  if (!parts || parts.some((p) => opusSamples(p) !== SLOT_SAMPLES || p.length > 1276)) return [];
  // An empty frame is one not sent, as nothing was said.
  return parts.map((p) => (p.length > 1 ? p : SILENCE));
}

/** One finished piece of a recording. */
export type Taped = { audio: Uint8Array; ms: number };

export class CallTape {
  private readonly sides = [new Side(), new Side()] as const;
  private ogg: OggMaker | null = null;
  private slot = 0;
  private from = 0;
  private now = 0;
  private heard = false;
  private readonly serial: () => number;

  /** `serial`: a number of its own for each file. */
  constructor(serial: () => number) {
    this.serial = serial;
  }

  /** How long the piece being made is, milliseconds. */
  get ms(): number {
    return (this.slot - this.from) * SLOT_MS;
  }

  /** Takes what came. False when it cannot be read: nothing of it is then taken. */
  add(take: Uint8Array): boolean {
    if (take.length < 4) return false;
    const view = new DataView(take.buffer, take.byteOffset, take.byteLength);
    const got: { side: 0 | 1; came: number; packet: Uint8Array }[] = [];
    for (let at = 4; at < take.length; ) {
      if (at + 7 > take.length) return false;
      const side = take[at]!;
      const length = view.getUint16(at + 5, true);
      if (side > 1 || at + 7 + length > take.length) return false;
      // Its own bytes: what it came in is large, and let go of.
      if (length > 0) got.push({ side: side as 0 | 1, came: Math.floor(view.getUint32(at + 1, true) / SLOT_MS), packet: take.slice(at + 7, at + 7 + length) });
      at += 7 + length;
    }
    for (const { side, came, packet } of got) {
      for (const [i, frame] of frames20(packet).entries()) this.sides[side].add(came + i, frame);
    }
    this.now = Math.max(this.now, Math.floor(view.getUint32(0, true) / SLOT_MS));
    this.write(this.now - HOLD_MS / SLOT_MS);
    return true;
  }

  /**
   * The piece so far as a file, and a new one begins where it ends. `last`: the recording is over,
   * with what still waited. Null when no sound came in it.
   */
  cut(last: boolean): Taped | null {
    if (last) this.write(this.now + 1);
    const ms = this.ms;
    const audio = this.heard ? (this.ogg?.end() ?? null) : null;
    this.ogg = null;
    this.from = this.slot;
    this.heard = false;
    return audio && ms > 0 ? { audio, ms } : null;
  }

  private write(until: number) {
    if (until <= this.slot) return;
    for (const side of this.sides) side.place(until);
    this.ogg ??= new OggMaker(HEAD, this.serial());
    for (; this.slot < until; this.slot++) {
      const ours = this.sides[0].take(this.slot);
      const theirs = this.sides[1].take(this.slot);
      if (ours || theirs) this.heard = true;
      const first = delimited(ours ?? SILENCE);
      const second = theirs ?? SILENCE;
      const packet = new Uint8Array(first.length + second.length);
      packet.set(first, 0);
      packet.set(second, first.length);
      this.ogg.add(packet, SLOT_SAMPLES);
    }
  }
}
