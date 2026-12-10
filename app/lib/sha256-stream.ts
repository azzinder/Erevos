// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { sha256 } from '@noble/hashes/sha2.js';

/** A SHA-256 taken piece by piece, of a large file: an update's package, a map. */
export interface Sha256Stream {
  update(bytes: Uint8Array): void;
  /** The hash, in hex. */
  digest(): string;
}

/** A native SHA-256 taken piece by piece: a number to add pieces to, then the hash. */
export interface Sha256Pieces {
  start(): number;
  add(id: number, data: Uint8Array): void;
  end(id: number): Uint8Array;
}

let pieces: Sha256Pieces | null = null;

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/** Plugs in the phone's own (lib/crypto-setup.native.ts), kept only if it hashes as the JavaScript
 *  one does, in one piece and in several. */
export function setSha256Pieces(next: Sha256Pieces | null): boolean {
  if (!next) {
    pieces = null;
    return true;
  }
  try {
    const big = Uint8Array.from({ length: 70_003 }, (_, i) => (i * 31 + 7) & 255);
    for (const cuts of [[0], [0, 1], [0, 64, 4097, 65_536]]) {
      const id = next.start();
      cuts.forEach((at, i) => next.add(id, big.subarray(at, cuts[i + 1] ?? big.length)));
      if (hex(new Uint8Array(next.end(id))) !== hex(sha256(big))) return false;
    }
    const empty = next.start();
    if (hex(new Uint8Array(next.end(empty))) !== hex(sha256(new Uint8Array(0)))) return false;
  } catch {
    return false;
  }
  pieces = next;
  return true;
}

// The phone's SHA-256 (Android's own), else the one in JavaScript, which on a phone takes minutes
// for a map of a gigabyte (#127), and in the checks.
export function sha256Stream(): Sha256Stream {
  const native = pieces;
  if (native) {
    const id = native.start();
    return { update: (bytes) => native.add(id, bytes), digest: () => hex(new Uint8Array(native.end(id))) };
  }
  const hash = sha256.create();
  return { update: (bytes) => void hash.update(bytes), digest: () => hex(hash.digest()) };
}
