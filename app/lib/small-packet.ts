// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { gcm } from '@noble/ciphers/aes.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { randomBytes, utf8Decode, utf8Encode } from './crypto';

// The small packet: what goes over LoRa in one Meshtastic packet, about 0.6 s on the air, where a
// whole Erevos message takes four and 6.6 s (lib/lora.ts). Where the phone is, an SOS, that one was
// seen, a short text of an outing, that a message came. It is sealed with a key of its own, made by
// one phone and handed to the others inside an ordinary end-to-end encrypted Erevos message
// (SmallKey): a pair's, for two contacts, or an outing's, for its members. Each member seals with
// the key, under a number of its own (`me`) and a count that never goes back (`count`), so no two
// packets share a nonce; what came is taken once (Seen). AES-256-GCM, its 16-byte tag over the head
// too.
//
//   0  'E' '3'
//   2  the key's mark this hour (4 bytes): HMAC-SHA256(mark key, hour), so packets of one key are
//      told apart from others' without saying which key. The sender's number and count are in the
//      clear, so one who listens can tie a sender's packets together across hours, never read them
//   6  the sender's number (4 bytes)
//  10  its count (4 bytes, big-endian)
//  14  what it says, sealed, then the tag (16 bytes)
//
// The nonce is the sender's number and the count, then four zero bytes. Clocks a little apart still
// meet: the hour before and after are tried too. What it says starts with its kind (one byte).

export const SMALL_MAGIC = [0x45, 0x33];
const HEAD = 14;
const TAG = 16;
/** The most a small packet's words take, in bytes, so it stays one Meshtastic packet. */
export const MAX_SMALL_TEXT = 160;
// Under Meshtastic's 228 bytes for an app's data (lib/meshtastic.ts MAX_PAYLOAD).
const MAX_SMALL = 228;

/** A key for small packets: its bytes, this phone's number under it, its count so far, and until when it holds (ms; 0: no end). */
export type SmallKey = { key: Uint8Array; me: number; count: number; until: number };

/** What a small packet says. */
export type Small =
  | { kind: 'place'; at: number; lat: number; lon: number; alt?: number; acc?: number; battery?: number; heard?: number }
  | { kind: 'sos'; at: number; lat: number; lon: number; acc?: number; battery?: number }
  | { kind: 'seen'; of: number; count: number }
  | { kind: 'text'; at: number; text: string }
  | { kind: 'came'; tag: string };

const KINDS = { place: 1, sos: 2, seen: 3, text: 4, came: 5 } as const;
const NONE16 = 0x8000;
const NONE_BATTERY = 0xff;
/** The bytes that say whom an outing's member heard: 40 bits, more than an outing's 33 members. */
const HEARD_BYTES = 5;

/** A new key for small packets, this phone's number under it chosen at random. */
export function newSmallKey(until = 0): SmallKey {
  return { key: randomBytes(32), me: randomNumber(), count: 0, until };
}

/** This phone's own number under a key made by another, at random. */
export function randomNumber(): number {
  const b = randomBytes(4);
  return ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0 || 1;
}

const subKey = (key: Uint8Array, what: string) => hmac(sha256, key, utf8Encode(`erevos-small-${what}`));

/** The key's mark for an hour (hours since 1970), as the head carries it. */
export function markOf(key: Uint8Array, hour: number): Uint8Array {
  const h = new Uint8Array(8);
  new DataView(h.buffer).setBigUint64(0, BigInt(hour));
  return hmac(sha256, subKey(key, 'mark'), h).slice(0, 4);
}

const hourOf = (ms: number) => Math.floor(ms / 3600_000);

function nonceOf(me: number, count: number): Uint8Array {
  const nonce = new Uint8Array(12);
  const view = new DataView(nonce.buffer);
  view.setUint32(0, me);
  view.setUint32(4, count);
  return nonce;
}

const int32 = (view: DataView, at: number, value: number) => view.setInt32(at, Math.round(value));
const deg = (value: number) => Math.round(value * 1e7);

/** What a small packet says, as bytes. Throws when it cannot be said so (a text too long). */
export function encodeSmall(small: Small): Uint8Array {
  switch (small.kind) {
    case 'place':
    case 'sos': {
      // An outing's place may say, after, whom the phone heard lately (5 bytes, a bit for each
      // member by the order of their numbers: lib/outing.ts).
      const heard = small.kind === 'place' && small.heard !== undefined ? small.heard : null;
      const out = new Uint8Array(1 + 4 + 4 + 4 + 2 + 2 + 1 + (heard === null ? 0 : HEARD_BYTES));
      const view = new DataView(out.buffer);
      out[0] = KINDS[small.kind];
      view.setUint32(1, Math.floor(small.at / 1000));
      int32(view, 5, deg(small.lat));
      int32(view, 9, deg(small.lon));
      const alt = small.kind === 'place' && small.alt !== undefined ? Math.max(-32767, Math.min(32767, Math.round(small.alt))) : null;
      view.setUint16(13, alt === null ? NONE16 : alt & 0xffff);
      view.setUint16(15, small.acc === undefined ? 0xffff : Math.max(0, Math.min(0xfffe, Math.round(small.acc))));
      out[17] = small.battery === undefined ? NONE_BATTERY : Math.max(0, Math.min(100, Math.round(small.battery)));
      if (heard !== null) for (let i = 0; i < HEARD_BYTES; i++) out[18 + i] = Math.floor(heard / 2 ** (8 * i)) & 0xff;
      return out;
    }
    case 'seen': {
      const out = new Uint8Array(9);
      const view = new DataView(out.buffer);
      out[0] = KINDS.seen;
      view.setUint32(1, small.of >>> 0);
      view.setUint32(5, small.count >>> 0);
      return out;
    }
    case 'text': {
      const words = utf8Encode(small.text);
      if (words.length > MAX_SMALL_TEXT) throw new Error('Too long for a small packet');
      const out = new Uint8Array(5 + words.length);
      new DataView(out.buffer).setUint32(1, Math.floor(small.at / 1000));
      out[0] = KINDS.text;
      out.set(words, 5);
      return out;
    }
    case 'came': {
      const tag = utf8Encode(small.tag);
      if (tag.length > 64) throw new Error('Too long for a small packet');
      const out = new Uint8Array(1 + tag.length);
      out[0] = KINDS.came;
      out.set(tag, 1);
      return out;
    }
  }
}

/** What a small packet's bytes say, or null when they are nothing known. */
export function decodeSmall(bytes: Uint8Array): Small | null {
  if (bytes.length < 1) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const kind = bytes[0];
  if ((kind === KINDS.place || kind === KINDS.sos) && (bytes.length === 18 || (kind === KINDS.place && bytes.length === 18 + HEARD_BYTES))) {
    const lat = view.getInt32(5) / 1e7;
    const lon = view.getInt32(9) / 1e7;
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
    const altRaw = view.getUint16(13);
    const accRaw = view.getUint16(15);
    const at = view.getUint32(1) * 1000;
    const more = {
      ...(accRaw !== 0xffff ? { acc: accRaw } : {}),
      ...(bytes[17] !== NONE_BATTERY && bytes[17] <= 100 ? { battery: bytes[17] } : {}),
    };
    if (kind === KINDS.sos) return { kind: 'sos', at, lat, lon, ...more };
    let heard: number | undefined;
    if (bytes.length > 18) {
      heard = 0;
      for (let i = 0; i < HEARD_BYTES; i++) heard += bytes[18 + i] * 2 ** (8 * i);
    }
    return { kind: 'place', at, lat, lon, ...(altRaw !== NONE16 ? { alt: altRaw > 0x7fff ? altRaw - 0x10000 : altRaw } : {}), ...more, ...(heard !== undefined ? { heard } : {}) };
  }
  if (kind === KINDS.seen && bytes.length === 9) return { kind: 'seen', of: view.getUint32(1), count: view.getUint32(5) };
  if (kind === KINDS.text && bytes.length >= 5 && bytes.length <= 5 + MAX_SMALL_TEXT) {
    const text = clean(utf8Decode(bytes.subarray(5)));
    return text ? { kind: 'text', at: view.getUint32(1) * 1000, text } : null;
  }
  if (kind === KINDS.came && bytes.length >= 2 && bytes.length <= 65) {
    const tag = utf8Decode(bytes.subarray(1));
    return /^[A-Za-z0-9_-]{1,64}$/.test(tag) ? { kind: 'came', tag } : null;
  }
  return null;
}

// Words as they may show: no control or direction marks, one line.
const clean = (text: string) => text.replace(/[\u0000-\u001f\u007f‎‏‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Seals what a small packet says with `key`, under the next count, which it takes (key.count goes
 * up: keep the key after). Throws when the count ran out, or it is too large for one packet.
 */
export function sealSmall(key: SmallKey, small: Small, now = Date.now()): Uint8Array {
  if (key.count >= 0xffffffff) throw new Error('This key is spent');
  const count = key.count + 1;
  const words = encodeSmall(small);
  const head = new Uint8Array(HEAD);
  head.set(SMALL_MAGIC, 0);
  head.set(markOf(key.key, hourOf(now)), 2);
  const view = new DataView(head.buffer);
  view.setUint32(6, key.me);
  view.setUint32(10, count);
  const sealed = gcm(subKey(key.key, 'seal'), nonceOf(key.me, count), head).encrypt(words);
  if (HEAD + sealed.length > MAX_SMALL) throw new Error('Too large for a small packet');
  key.count = count;
  const out = new Uint8Array(HEAD + sealed.length);
  out.set(head, 0);
  out.set(sealed, HEAD);
  return out;
}

/** Whether these bytes are a small packet, by their first two. */
export const isSmall = (bytes: Uint8Array) => bytes.length > HEAD + TAG && bytes[0] === SMALL_MAGIC[0] && bytes[1] === SMALL_MAGIC[1];

/** A small packet opened: with which of the keys tried, from which number, its count, and what it says. */
export type Opened<K> = { with: K; from: number; count: number; small: Small };

/**
 * Opens a small packet with whichever of `keys` it was sealed with, trying only those whose mark
 * for this hour, the one before or the one after matches. Null when none opens it, or it says
 * nothing known. Whether it came before is for the caller (Seen).
 */
export function openSmall<K>(bytes: Uint8Array, keys: { key: Uint8Array; of: K }[], now = Date.now()): Opened<K> | null {
  if (!isSmall(bytes)) return null;
  const head = bytes.subarray(0, HEAD);
  const mark = bytes.subarray(2, 6);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const from = view.getUint32(6);
  const count = view.getUint32(10);
  const hour = hourOf(now);
  for (const { key, of } of keys) {
    if (![hour, hour - 1, hour + 1].some((h) => sameFour(markOf(key, h), mark))) continue;
    try {
      const words = gcm(subKey(key, 'seal'), nonceOf(from, count), head).decrypt(bytes.subarray(HEAD));
      const small = decodeSmall(words);
      return small ? { with: of, from, count, small } : null;
    } catch {
      // Another key with the same mark, by chance: the next.
    }
  }
  return null;
}

const sameFour = (a: Uint8Array, b: Uint8Array) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];

/**
 * What came, by key and sender: the highest count taken, and those below it within the last 64,
 * so a packet that comes twice, or again later from someone who heard it, is taken once, and one
 * that came late is still taken.
 */
export class Seen {
  private readonly last = new Map<string, { top: number; below: bigint }>();

  /** Whether a packet with this count from this sender under this key is new; it is taken if so. */
  take(key: string, from: number, count: number): boolean {
    const id = `${key}:${from}`;
    const was = this.last.get(id);
    if (!was) {
      this.last.set(id, { top: count, below: 0n });
      return true;
    }
    if (count > was.top) {
      const shift = BigInt(Math.min(64, count - was.top));
      const below = shift >= 64n ? 0n : ((was.below << shift) | (1n << (shift - 1n))) & 0xffffffffffffffffn;
      this.last.set(id, { top: count, below });
      return true;
    }
    const back = was.top - count;
    if (back === 0 || back > 64) return false;
    const bit = 1n << BigInt(back - 1);
    if (was.below & bit) return false;
    was.below |= bit;
    return true;
  }

  /** Forgets what came under a key, as it ends. */
  forget(key: string): void {
    for (const id of [...this.last.keys()]) if (id.startsWith(`${key}:`)) this.last.delete(id);
  }

  /** What it holds, to keep across restarts: [key:sender, top, below as hex]. */
  save(): [string, number, string][] {
    return [...this.last].map(([id, { top, below }]) => [id, top, below.toString(16)]);
  }

  static load(saved: unknown): Seen {
    const seen = new Seen();
    seen.add(saved);
    return seen;
  }

  /** Takes in what was kept (save), besides what came since: what came since stays as it is. */
  add(saved: unknown): void {
    if (!Array.isArray(saved)) return;
    for (const one of saved.slice(-2000)) {
      if (Array.isArray(one) && typeof one[0] === 'string' && Number.isSafeInteger(one[1]) && typeof one[2] === 'string' && /^[0-9a-f]{1,16}$/.test(one[2])) {
        if (!this.last.has(one[0])) this.last.set(one[0], { top: one[1], below: BigInt(`0x${one[2]}`) });
      }
    }
  }
}

/** A key's short name, to keep what came under it (Seen) and to look it up. */
export function keyName(key: Uint8Array): string {
  const id = subKey(key, 'id');
  return Array.from(id.subarray(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}
