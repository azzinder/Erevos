// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { fromHex, randomBytes, toHex, utf8Encode } from './crypto';

// A call's sound and picture encrypted a second time, frame by frame, with a key the two phones
// agree in the chat's own encryption, which is post-quantum (PQXDH and its ratchet, docs/spqr.md;
// a group's, MLS with X-Wing, docs/groups.md). WebRTC's own encryption (DTLS-SRTP) agrees its key
// with X25519 alone: a quantum computer could one day break it on a recording of the call. The
// second one needs the chat's key as well (docs/protocol.md §10).
//
// Each side puts half of the key's seed in its call signal (`fk2` in the offer and in the answer,
// lib/call-signal.ts), which goes sealed in the chat; each direction gets a key of its own from
// both halves (frameKeys). A side from before says none, and the call goes with WebRTC's own
// encryption alone, as it always did; the call screen says which (Call.postQuantum).
//
// One frame as it goes, the same on every platform (crates/erevos-ffi/src/call_frames.rs on
// Android, sealFrame here in a browser and on a computer, public/call-frames-worker.js where the
// browser encrypts frames in a worker):
//
//   head (n bytes, as it was) | the rest, AES-256-GCM | tag (16) | nonce (12) | n (1 byte)
//
// The head is left as it was, and authenticated: WebRTC reads the first bytes of a VP8 picture as
// it comes (a key frame's size is in its first 10, any other's kind in its first 3), and Opus's
// first one. Pictures go as VP8 only (vp8Only), whose head is known; the nonce is random.

/** How many bytes each half of a call's frame key is. */
export const FRAME_HALF = 32;
/** What a frame grows by: tag, nonce and the head's length. */
export const FRAME_OVERHEAD = 16 + 12 + 1;
/** The longest head left as it was. */
export const MOST_HEAD = 10;

/** One direction's key each: ours, for what we send, and theirs, for what comes. */
export type FrameKeys = { send: Uint8Array; receive: Uint8Array };

/** A new half of a call's frame key, for our offer or answer: hex. */
export function newFrameHalf(): string {
  return toHex(randomBytes(FRAME_HALF));
}

export function isFrameHalf(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
}

/**
 * The keys of call `id` from the offer's half and the answer's: the caller's for what the caller
 * sends, the one answering's for what it sends. `caller`: we made the offer.
 */
export function frameKeys(id: string, offerHalf: string, answerHalf: string, caller: boolean): FrameKeys {
  const seed = new Uint8Array(FRAME_HALF * 2);
  seed.set(fromHex(offerHalf), 0);
  seed.set(fromHex(answerHalf), FRAME_HALF);
  const salt = utf8Encode('erevos call frames v1');
  const theirs = hkdf(sha256, seed, salt, utf8Encode(`${id} caller`), 32);
  const answering = hkdf(sha256, seed, salt, utf8Encode(`${id} answering`), 32);
  seed.fill(0);
  return caller ? { send: theirs, receive: answering } : { send: answering, receive: theirs };
}

/** How many bytes of a frame's start are left as they are: Opus's first; a VP8 key frame's 10, any other picture's 3. */
export function headOf(video: boolean, frame: Uint8Array): number {
  const n = !video ? 1 : frame.length > 0 && (frame[0]! & 1) === 0 ? 10 : 3;
  return Math.min(n, frame.length);
}

type Subtle = SubtleCrypto;
const subtle = (): Subtle | null => globalThis.crypto?.subtle ?? null;

/** One direction's key as WebCrypto holds it, unreadable from it. */
export async function frameCryptoKey(key: Uint8Array): Promise<CryptoKey> {
  const s = subtle();
  if (!s) throw new Error('No WebCrypto.');
  return s.importKey('raw', new Uint8Array(key), 'AES-GCM', false, ['encrypt', 'decrypt']);
}

/** A frame sealed with `key`; `nonce` only for checks, a random one otherwise. */
export async function sealFrame(key: CryptoKey, video: boolean, frame: Uint8Array, nonce: Uint8Array = randomBytes(12)): Promise<Uint8Array> {
  const n = headOf(video, frame);
  const head = frame.subarray(0, n);
  const sealed = new Uint8Array(
    await subtle()!.encrypt({ name: 'AES-GCM', iv: new Uint8Array(nonce), additionalData: new Uint8Array(head), tagLength: 128 }, key, new Uint8Array(frame.subarray(n))),
  );
  const out = new Uint8Array(frame.length + FRAME_OVERHEAD);
  out.set(head, 0);
  out.set(sealed, n);
  out.set(nonce, frame.length + 16);
  out[out.length - 1] = n;
  return out;
}

/** A sealed frame opened with `key`, or null when it is not one sealed with it: changed, cut short, or not sealed at all. */
export async function openFrame(key: CryptoKey, sealed: Uint8Array): Promise<Uint8Array | null> {
  if (sealed.length < FRAME_OVERHEAD) return null;
  const body = sealed.length - FRAME_OVERHEAD;
  const n = sealed[sealed.length - 1]!;
  if (n > MOST_HEAD || n > body) return null;
  const head = sealed.subarray(0, n);
  const nonce = sealed.subarray(body + 16, body + 28);
  const both = new Uint8Array(body - n + 16);
  both.set(sealed.subarray(n, body), 0);
  both.set(sealed.subarray(body, body + 16), body - n);
  try {
    const plain = new Uint8Array(await subtle()!.decrypt({ name: 'AES-GCM', iv: new Uint8Array(nonce), additionalData: new Uint8Array(head), tagLength: 128 }, key, both));
    const out = new Uint8Array(body);
    out.set(head, 0);
    out.set(plain, n);
    return out;
  } catch {
    return null;
  }
}

/**
 * A session description whose pictures go as VP8 only, as a call whose frames are encrypted again
 * needs (the head of each is known; H.264's, VP9's and AV1's are not); its sound as it was. What
 * the other side answers then picks VP8. Payloads that repeat or mend others (rtx, red, ulpfec)
 * stay, but for those of the codecs taken out.
 */
export function vp8Only(sdp: string): string {
  const eol = sdp.includes('\r\n') ? '\r\n' : '\n';
  const lines = sdp.split(/\r?\n/);
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.startsWith('m=video ')) {
      out.push(line);
      i++;
      continue;
    }
    let end = i + 1;
    while (end < lines.length && !lines[end]!.startsWith('m=')) end++;
    const section = lines.slice(i + 1, end);
    const codec = new Map<string, string>();
    for (const l of section) {
      const m = /^a=rtpmap:(\d+) ([^/]+)/.exec(l);
      if (m) codec.set(m[1]!, m[2]!.toUpperCase());
    }
    const apt = new Map<string, string>();
    for (const l of section) {
      const m = /^a=fmtp:(\d+) .*\bapt=(\d+)/.exec(l);
      if (m) apt.set(m[1]!, m[2]!);
    }
    const media = new Set(['VP8', 'RTX', 'RED', 'ULPFEC', 'FLEXFEC-03']);
    const keep = (pt: string): boolean => {
      const name = codec.get(pt);
      if (!name || !media.has(name)) return false;
      // One that repeats another (rtx): only of one kept.
      const of = apt.get(pt);
      const base = of === undefined ? undefined : codec.get(of);
      return of === undefined || (base !== undefined && base !== 'RTX' && media.has(base));
    };
    const head = line.split(' ');
    const payloads = head.slice(3);
    const kept = payloads.filter(keep);
    // No VP8 at all: as it was, and the frames of this side are not encrypted again (Call.frames).
    if (!kept.some((pt) => codec.get(pt) === 'VP8')) {
      out.push(line, ...section);
      i = end;
      continue;
    }
    out.push([...head.slice(0, 3), ...kept].join(' '));
    const gone = new Set(payloads.filter((pt) => !kept.includes(pt)));
    for (const l of section) {
      const m = /^a=(?:rtpmap|fmtp|rtcp-fb):(\d+)[ :]/.exec(l);
      if (m && gone.has(m[1]!)) continue;
      out.push(l);
    }
    i = end;
  }
  return out.join(eol);
}

/** Whether a session description's pictures, if any, go as VP8 only: what frame encryption needs of the description it agreed. */
export function videoIsVp8(sdp: string): boolean {
  const sections = sdp.split(/\r?\n(?=m=)/).filter((s) => s.startsWith('m=video ') && !/^m=video 0 /.test(s));
  return sections.every((section) => {
    const payloads = section.split(/\r?\n/)[0]!.split(' ').slice(3);
    const names = payloads.map((pt) => new RegExp(`^a=rtpmap:${pt} ([^/]+)`, 'm').exec(section)?.[1]?.toUpperCase() ?? '');
    return names.every((name) => ['VP8', 'RTX', 'RED', 'ULPFEC', 'FLEXFEC-03'].includes(name)) && names.includes('VP8');
  });
}
