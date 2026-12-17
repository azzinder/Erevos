// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { sha256Bytes, utf8Encode } from './crypto';

// A message on paper (app/paper.tsx): a text to one contact, end-to-end encrypted as any message of
// their chat is, put in one QR code to print, keep as a picture or show on a screen, and carried by
// hand. Only their Erevos opens it, with a photo of the code (Contacts → ⋯ → Read a paper message),
// and it shows in their chat as one that came; that it came goes back to this phone as for any
// message, by the server or Nostr once one can be reached. Nothing new is sealed for it and nothing is
// in plain words: the code holds the same packets the server would have carried (lib/e2e.ts seal),
// as an SMS does (lib/sms-packets.ts). Whoever finds the paper cannot read the message. While they
// have not answered yet the chat's first packet goes too, and it is not sealed: as on the way to a
// server, it shows the keys that start the chat (lib/e2e.ts first, docs/protocol.md §6), never the words.
//
//   0  'E' 'P'
//   2  VERSION
//   3  how many packets (1 or 2: a chat's first packet, while they have not answered yet, then the message)
//   4  each packet: its length (2 bytes, big-endian), then its bytes
//
// Binary in the code (lib/qr.ts): about 1.1 KB for a message, 2.6 KB with a first packet, which
// still fits one code of the largest size, read from a print or a screen.
//
// Or the same bytes in 2-4 smaller codes (#235), each with medium error correction, so a cheap
// printer or a creased paper still reads: each code holds a part, with its own header, and the
// parts put together in order are the one code's bytes above, as they were.
//
//   0  'E' 'P'
//   2  PARTS_VERSION
//   3  how many parts (2-4)
//   4  which one (0 for the first)
//   5  the first 4 bytes of the SHA-256 of the one code's bytes: the parts of one paper, and whole
//   9  this part of the one code's bytes
//
// A header of Erevos's own and not QR's Structured Append, so that every reader Erevos has reads
// the parts (zxing-cpp, ZXing, and jsQR on the web and on a computer, which knows no Structured
// Append), and an Erevos from before them says it needs updating: a part's third byte is newer.

const MAGIC = [0x45, 0x50];
const VERSION = 1;
const PARTS_VERSION = 2;
const PART_HEADER = 9;

/** The most bytes of the one code's that a part holds: up to 4 parts of a medium code of version 22 at most. */
export const PART_MOST = 740;

/** The most bytes one QR code holds (version 40, low error correction). */
export const MAX_PAPER = 2953;

/** The most bytes a sealed message of the smallest size but one takes (lib/e2e.ts SMALL_PLAINTEXT; about 1.1 KB). */
export const SMALL_PACKET_MOST = 1200;

/** The most bytes the chat's first packet may take beside it in one code (Extra.firstMost). */
export const PAPER_FIRST_MOST = MAX_PAPER - 4 - 2 - 2 - SMALL_PACKET_MOST;

/** The longest text, in UTF-8 bytes as the message carries it: what fits in a sealed message of the smallest size. */
export const MAX_PAPER_TEXT = 600;

/**
 * How long `text` is as the message carries it: its UTF-8 bytes inside the message's JSON, where a
 * line break or a quote takes two and a control letter six. Counted so, the longest that fits always
 * fits in one code, so nothing is sealed (and a key of the chat spent) for a code that cannot be made.
 */
export function paperLength(text: string): number {
  return utf8Encode(JSON.stringify(text.trim())).length - 2;
}

/** Whether `text` may go on paper: not empty, and short enough. */
export function fitsPaper(text: string): boolean {
  const length = paperLength(text);
  return length > 0 && length <= MAX_PAPER_TEXT;
}

/** The bytes of the code for these packets. Throws when they do not fit in one. */
export function paperOf(packets: Uint8Array[]): Uint8Array {
  if (packets.length < 1 || packets.length > 2 || packets.some((p) => p.length === 0 || p.length > 0xffff)) throw new Error('packets');
  const length = 4 + packets.reduce((sum, p) => sum + 2 + p.length, 0);
  if (length > MAX_PAPER) throw new Error('too long');
  const out = new Uint8Array(length);
  out.set([...MAGIC, VERSION, packets.length]);
  let at = 4;
  for (const packet of packets) {
    out[at] = packet.length >> 8;
    out[at + 1] = packet.length & 0xff;
    out.set(packet, at + 2);
    at += 2 + packet.length;
  }
  return out;
}

/** The packets a code holds, or null when it is no paper message of Erevos's (or a newer one's). */
export function packetsOfPaper(bytes: Uint8Array | null): Uint8Array[] | null {
  if (!bytes || bytes.length < 7 || bytes[0] !== MAGIC[0] || bytes[1] !== MAGIC[1] || bytes[2] !== VERSION) return null;
  const count = bytes[3];
  if (count < 1 || count > 2) return null;
  const packets: Uint8Array[] = [];
  let at = 4;
  for (let i = 0; i < count; i++) {
    if (at + 2 > bytes.length) return null;
    const length = (bytes[at] << 8) | bytes[at + 1];
    if (length === 0 || at + 2 + length > bytes.length) return null;
    packets.push(bytes.slice(at + 2, at + 2 + length));
    at += 2 + length;
  }
  return at === bytes.length ? packets : null;
}

/** Whether a code is a paper message of a newer Erevos than this one. */
export function paperIsNewer(bytes: Uint8Array | null): boolean {
  return !!bytes && bytes.length > 3 && bytes[0] === MAGIC[0] && bytes[1] === MAGIC[1] && bytes[2] > PARTS_VERSION;
}

/** The same paper message in 2-4 smaller codes, the bytes of each in order. */
export function paperParts(code: Uint8Array): Uint8Array[] {
  if (!packetsOfPaper(code)) throw new Error('not a paper');
  const count = Math.min(4, Math.max(2, Math.ceil(code.length / PART_MOST)));
  const id = sha256Bytes(code).slice(0, 4);
  const parts: Uint8Array[] = [];
  for (let i = 0, at = 0; i < count; i++) {
    const end = Math.round((code.length * (i + 1)) / count);
    const part = new Uint8Array(PART_HEADER + end - at);
    part.set([...MAGIC, PARTS_VERSION, count, i, ...id]);
    part.set(code.subarray(at, end), PART_HEADER);
    parts.push(part);
    at = end;
  }
  return parts;
}

/** A part of a paper message read: which of how many, of which paper. */
export type PaperPart = { count: number; index: number; id: string; bytes: Uint8Array };

/** The part a code holds, or null when it is no part of a paper message. */
export function paperPartOf(bytes: Uint8Array | null): PaperPart | null {
  if (!bytes || bytes.length <= PART_HEADER || bytes[0] !== MAGIC[0] || bytes[1] !== MAGIC[1] || bytes[2] !== PARTS_VERSION) return null;
  const count = bytes[3];
  const index = bytes[4];
  if (count < 2 || count > 4 || index >= count) return null;
  const id = [...bytes.subarray(5, PART_HEADER)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return { count, index, id, bytes: bytes.slice(PART_HEADER) };
}

/** What gathering parts says after a code: the one code's bytes once all are in, else how many of how many. */
export type Gathered = Uint8Array | { have: number; of: number };

/**
 * Gathers the parts of a paper message as they are read, in any order and any number of times
 * each: says the one code's bytes once a paper's parts are all in, and how many there are until
 * then. A code that is no part is said as it is (a paper in one code, or no paper at all). Parts
 * that do not make their paper's bytes together are dropped.
 */
export function paperGatherer(): (bytes: Uint8Array) => Gathered {
  const papers = new Map<string, (Uint8Array | undefined)[]>();
  return (bytes) => {
    const part = paperPartOf(bytes);
    if (!part) return bytes;
    let parts = papers.get(part.id);
    if (!parts || parts.length !== part.count) {
      parts = new Array<Uint8Array | undefined>(part.count).fill(undefined);
      papers.set(part.id, parts);
    }
    parts[part.index] = part.bytes;
    const have = parts.filter(Boolean).length;
    if (have < part.count) return { have, of: part.count };
    const whole = new Uint8Array(parts.reduce((sum, p) => sum + (p?.length ?? 0), 0));
    let at = 0;
    for (const p of parts) {
      whole.set(p!, at);
      at += p!.length;
    }
    papers.delete(part.id);
    const id = [...sha256Bytes(whole).slice(0, 4)].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (id !== part.id) return { have: 0, of: part.count };
    return whole;
  };
}
