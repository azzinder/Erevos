// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { aesGcmOpen, aesGcmSeal, randomBytes, toHex, utf8Encode } from './crypto';

// A map kept on the phone, encrypted (lib/maps.ts): a header, then the map in pieces of 16 KiB, each
// sealed with AES-256-GCM under a key of its own file, made from the maps' key with a salt new at
// each download and the map's id and size (HKDF-SHA256). Each piece's nonce is its number and
// whether it is the last, so pieces cannot be moved, nor the map cut short, without it showing;
// and a key is never used twice with one nonce, as each download has a salt of its own. What a
// piece holds is never written to the phone unsealed. Design: review-7-0-0/2026-12-06-maps-encryption-design.md.

/** How much of the map each sealed piece holds, and what sealing adds to it. */
export const CHUNK = 16 * 1024;
export const TAG = 16;
/** The header: EVM1, version 1, three zeros, the salt, the map's size (big-endian). */
export const HEADER = 32;
const MAGIC = [0x45, 0x56, 0x4d, 0x31];

export class MapSealError extends Error {}

/** A new header for a map of `size` bytes (more than none), with a new salt. */
export function newHeader(size: number): Uint8Array {
  if (!Number.isSafeInteger(size) || size <= 0) throw new MapSealError('no map');
  const header = new Uint8Array(HEADER);
  header.set(MAGIC, 0);
  header[4] = 1;
  header.set(randomBytes(16), 8);
  new DataView(header.buffer).setBigUint64(24, BigInt(size));
  return header;
}

/** What a header says: its salt and the map's size. Throws MapSealError when it is not one. */
export function readHeader(header: Uint8Array): { salt: Uint8Array; size: number } {
  if (header.length < HEADER || MAGIC.some((b, i) => header[i] !== b) || header[4] !== 1) throw new MapSealError('not a sealed map');
  const size = Number(new DataView(header.buffer, header.byteOffset, HEADER).getBigUint64(24));
  if (!Number.isSafeInteger(size) || size <= 0) throw new MapSealError('not a sealed map');
  return { salt: header.slice(8, 24), size };
}

/** The key of one map's file: from the maps' key and its whole header (its version, salt and size, so none can be changed), and the map's id. */
export function fileKey(master: Uint8Array, header: Uint8Array, id: string): Uint8Array {
  const { salt } = readHeader(header);
  return hkdf(sha256, master, salt, utf8Encode(`erevos-map-v1|${id}|${toHex(header.subarray(0, HEADER))}`), 32);
}

/** How many pieces a map of `size` bytes has. */
export function chunks(size: number): number {
  return Math.ceil(size / CHUNK);
}

/** How long the sealed file of a map of `size` bytes is. */
export function sealedSize(size: number): number {
  return HEADER + size + chunks(size) * TAG;
}

/** Where piece `index` starts in the sealed file. */
export function chunkAt(index: number): number {
  return HEADER + index * (CHUNK + TAG);
}

function nonceOf(index: number, last: boolean): Uint8Array {
  const nonce = new Uint8Array(12);
  new DataView(nonce.buffer).setBigUint64(0, BigInt(index));
  nonce[11] = last ? 1 : 0;
  return nonce;
}

/** Seals piece `index` of a map of `size` bytes. */
export function sealChunk(key: Uint8Array, index: number, size: number, plain: Uint8Array): Uint8Array {
  return aesGcmSeal(key, nonceOf(index, index === chunks(size) - 1), plain);
}

/** Opens piece `index`; throws MapSealError when it was changed, moved, or is not this map's. */
export function openChunk(key: Uint8Array, index: number, size: number, sealed: Uint8Array): Uint8Array {
  try {
    const plain = aesGcmOpen(key, nonceOf(index, index === chunks(size) - 1), sealed);
    const want = index === chunks(size) - 1 ? size - index * CHUNK : CHUNK;
    if (plain.length !== want) throw new MapSealError('a piece of the wrong length');
    return plain;
  } catch (error) {
    throw error instanceof MapSealError ? error : new MapSealError('a piece does not open');
  }
}

/**
 * Seals what came of a map, from where the pieces sealed so far end (`from`, a whole number of
 * pieces), as it goes on the file: the bytes to write at `at`. `plain` holds whole pieces, but at
 * the map's end.
 */
export function sealFrom(key: Uint8Array, size: number, from: number, plain: Uint8Array): { at: number; bytes: Uint8Array } {
  if (from % CHUNK !== 0) throw new MapSealError('not at a piece');
  const first = from / CHUNK;
  const count = Math.ceil(plain.length / CHUNK);
  const out = new Uint8Array(plain.length + count * TAG);
  for (let i = 0; i < count; i++) {
    const piece = plain.subarray(i * CHUNK, Math.min(plain.length, (i + 1) * CHUNK));
    if (piece.length !== CHUNK && from + i * CHUNK + piece.length !== size) throw new MapSealError('a piece cut short');
    out.set(sealChunk(key, first + i, size, piece), i * (CHUNK + TAG));
  }
  return { at: chunkAt(first), bytes: out };
}

/** How much of a map a sealed file cut short holds, in whole pieces: where to go on from. */
export function plainHeld(fileSize: number, size: number): number {
  if (fileSize <= HEADER) return 0;
  // All came, its last piece shorter than the others (#127): not fetched again.
  if (fileSize >= sealedSize(size)) return size;
  const whole = Math.floor((fileSize - HEADER) / (CHUNK + TAG));
  return Math.min(size, whole * CHUNK);
}

/** Reads a sealed map's bytes as they were: the pieces that hold [at, at + length), opened, the last few kept. */
export class SealedReader {
  private readonly kept = new Map<number, Uint8Array>();
  private readonly read: (at: number, length: number) => Uint8Array | Promise<Uint8Array>;
  private readonly key: Uint8Array;
  readonly size: number;
  private readonly most: number;

  constructor(read: (at: number, length: number) => Uint8Array | Promise<Uint8Array>, key: Uint8Array, size: number, most = 64) {
    this.read = read;
    this.key = key;
    this.size = size;
    this.most = most;
  }

  private async chunk(index: number): Promise<Uint8Array> {
    const held = this.kept.get(index);
    if (held) {
      this.kept.delete(index);
      this.kept.set(index, held);
      return held;
    }
    const length = (index === chunks(this.size) - 1 ? this.size - index * CHUNK : CHUNK) + TAG;
    const plain = openChunk(this.key, index, this.size, await this.read(chunkAt(index), length));
    this.kept.set(index, plain);
    if (this.kept.size > this.most) this.kept.delete(this.kept.keys().next().value!);
    return plain;
  }

  async bytes(at: number, length: number): Promise<Uint8Array> {
    const end = Math.min(this.size, at + length);
    if (at < 0 || at >= end) return new Uint8Array(0);
    const out = new Uint8Array(end - at);
    for (let index = Math.floor(at / CHUNK); index * CHUNK < end; index++) {
      const plain = await this.chunk(index);
      const start = index * CHUNK;
      const from = Math.max(at, start) - start;
      const to = Math.min(end, start + plain.length) - start;
      out.set(plain.subarray(from, to), start + from - at);
    }
    return out;
  }
}
