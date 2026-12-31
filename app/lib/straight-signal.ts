// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { MAX_SDP } from './call-signal';
import { localHost } from './outing-give';
import { checkedOffer, type ChunkOffer } from './sync/lan-chunks';

// The signals that take a file straight from phone to phone (lib/straight-files.ts), as they are
// carried in an encrypted message (lib/chat-parts.ts Carried.df).

/** The file a phone offers to give straight: the name and key of its chunks, their size and number, and what is said of it before it is taken. */
export type StraightFile = { id: string; key: string; size: number; chunk: number; count: number; name: string };

/**
 * One step, of the transfer `i`. From the phone giving: `o`, the offer, with where it listens on the
 * same Wi-Fi (`at`) and its description for a way over the internet (`s`), and when, by its clock (`u`, milliseconds). From the one taking: `w`,
 * its owner is asked first; `t`, it takes on the same Wi-Fi, `n` chunks so far; `a`, its description
 * for the way over the internet; `d`, all of it came; `m`, the message with the tag `t` told of a
 * file that is not here, so it is to go through the server. `b`, the file's own bytes come right
 * behind this one, over the link that carries the chat's messages (lib/straight-road.ts). From either: `x`, no, or no more.
 */
export type StraightSignal =
  | { i: string; k: 'o'; u: number; f: StraightFile; at?: ChunkOffer; s?: string }
  | { i: string; k: 'b'; f: StraightFile }
  | { i: string; k: 'a'; s: string }
  | { i: string; k: 't'; n: number }
  | { i: string; k: 'm'; t: string }
  | { i: string; k: 'w' | 'd' | 'x' };

const isHex = (v: unknown, length: number): v is string => typeof v === 'string' && v.length === length && /^[0-9a-f]+$/.test(v);
const isCount = (v: unknown, most: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= most;
const isSdp = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= MAX_SDP;
/** The most chunks a file has here: MAX_FILE in chunks of the largest size, with room to spare. */
const MOST_CHUNKS = 1000;

/** A transfer's id, as it is said. */
export const isStraightId = (v: unknown): v is string => isHex(v, 16);

function checkedFile(value: unknown): StraightFile | null {
  if (!value || typeof value !== 'object') return null;
  const { id, key, size, chunk, count, name } = value as Record<string, unknown>;
  if (!isHex(id, 32) || !isHex(key, 64) || !isCount(size, Number.MAX_SAFE_INTEGER) || !isCount(chunk, 1024 * 1024) || !isCount(count, MOST_CHUNKS) || count < 1) return null;
  return { id, key, size, chunk, count, name: typeof name === 'string' ? name.slice(0, 200) : '' };
}

/** A step as it came: checked, or null. Only addresses of a local network are taken for the same Wi-Fi. */
export function checkedStraight(value: unknown): StraightSignal | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const i = v.i;
  if (!isStraightId(i)) return null;
  switch (v.k) {
    case 'w':
    case 'd':
    case 'x':
      return { i, k: v.k };
    case 'b': {
      const f = checkedFile(v.f);
      return f ? { i, k: 'b', f } : null;
    }
    case 'a':
      return isSdp(v.s) ? { i, k: 'a', s: v.s } : null;
    case 't':
      return isCount(v.n, MOST_CHUNKS) ? { i, k: 't', n: v.n } : null;
    case 'm':
      return isHex(v.t, 12) ? { i, k: 'm', t: v.t } : null;
    case 'o': {
      const f = checkedFile(v.f);
      const offer = checkedOffer(v.at);
      const hosts = offer?.hosts.filter(localHost) ?? [];
      const at = offer && hosts.length > 0 ? { ...offer, hosts } : null;
      const s = isSdp(v.s) ? v.s : null;
      return f && (at || s) && isCount(v.u, Number.MAX_SAFE_INTEGER) ? { i, k: 'o', u: v.u, f, ...(at ? { at } : {}), ...(s ? { s } : {}) } : null;
    }
    default:
      return null;
  }
}
