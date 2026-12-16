// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { utf8Encode } from './crypto';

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

const MAGIC = [0x45, 0x50];
const VERSION = 1;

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
  return !!bytes && bytes.length > 3 && bytes[0] === MAGIC[0] && bytes[1] === MAGIC[1] && bytes[2] > VERSION;
}
