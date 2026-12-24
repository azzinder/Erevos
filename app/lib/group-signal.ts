// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { cleanName } from '../lock/e2e-data';

import { fromBase64, sha256Bytes, toBase64, toHex } from './crypto';

// What a group's admin and a contact it adds say to each other, inside their own end-to-end
// encrypted chat (lib/e2e.ts), to bring the contact into the group (lib/groups.ts): the admin
// asks for a key package, the contact's phone answers with one, and the admin sends the welcome
// that joins the group. Everything after goes as group messages (MLS).

// `pq`: the group is post-quantum (#228, crates/erevos-group), and so is the key package that
// answers: an Erevos from before neither says it nor heeds it, and answers with a classic one.
// `big`, beside it: this Erevos puts a welcome together from pieces, so it can be in a post-quantum
// group of more than 15.
export type GroupSignal =
  | { group: string; kind: 'ask'; pq?: true }
  | { group: string; kind: 'keys'; data: Uint8Array; pq?: true; big?: true }
  // `name`: the group's name, as the admin gave it.
  // `grown`: it was post-quantum, and grew past what such a group holds.
  | { group: string; kind: 'welcome'; data: Uint8Array; name: string; grown?: true }
  // A welcome too large for one message, in pieces: the `n`th of `of`, of the one named `id`.
  | { group: string; kind: 'piece'; id: string; n: number; of: number; data: Uint8Array; name: string; grown?: true };

/** The longest a group's name is. */
export const MAX_GROUP_NAME = 40;
// A key package or welcome sent, at most: it must fit in one message with room to spare.
const MAX_DATA = 48_000;
/** The most bytes of a welcome in one message. */
export const MOST_SIGNAL = MAX_DATA / 4 * 3;
/** The most pieces of one welcome. */
export const MOST_PIECES = 8;

export const isGroupId = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);

/** Whether `v` says which piece of what it is. */
export function isPiece(v: { id?: unknown; n?: unknown; of?: unknown }): v is { id: string; n: number; of: number } {
  return isGroupId(v.id) && Number.isInteger(v.of) && (v.of as number) >= 2 && (v.of as number) <= MOST_PIECES && Number.isInteger(v.n) && (v.n as number) >= 0 && (v.n as number) < (v.of as number);
}

/** `data` in pieces of `most` bytes, named by its hash (whole, below). */
export function piecesOf(data: Uint8Array, most: number): { id: string; n: number; of: number; data: Uint8Array }[] {
  const of = Math.ceil(data.length / most);
  const id = nameOf(data);
  return Array.from({ length: of }, (_, n) => ({ id, n, of, data: data.slice(n * most, (n + 1) * most) }));
}

/** The whole its pieces make, in order, or null when it is not the one named `id`. */
export function whole(id: string, pieces: Uint8Array[]): Uint8Array | null {
  const out = new Uint8Array(pieces.reduce((sum, piece) => sum + piece.length, 0));
  let at = 0;
  for (const piece of pieces) {
    out.set(piece, at);
    at += piece.length;
  }
  return nameOf(out) === id ? out : null;
}

const nameOf = (data: Uint8Array) => toHex(sha256Bytes(data).slice(0, 16));

/** A group's name as kept: one line, as contact names are. */
export function cleanGroupName(text: string): string {
  return cleanName(text).slice(0, MAX_GROUP_NAME);
}

/** As it travels inside a message. */
export function encodeGroup(signal: GroupSignal): Record<string, unknown> {
  if (signal.kind === 'ask') return { group: signal.group, kind: 'ask', ...(signal.pq ? { pq: true } : {}) };
  if (signal.kind === 'keys') return { group: signal.group, kind: 'keys', data: toBase64(signal.data), ...(signal.pq ? { pq: true } : {}), ...(signal.big ? { big: true } : {}) };
  if (signal.kind === 'piece') return { group: signal.group, kind: 'piece', id: signal.id, n: signal.n, of: signal.of, data: toBase64(signal.data), name: signal.name, ...(signal.grown ? { grown: true } : {}) };
  return { group: signal.group, kind: 'welcome', data: toBase64(signal.data), name: signal.name, ...(signal.grown ? { grown: true } : {}) };
}

/** A group signal from an opened message, or null when it is not one. */
export function decodeGroup(value: unknown): GroupSignal | null {
  const v = value as Record<string, unknown> | null;
  if (!v || !isGroupId(v.group)) return null;
  const group = v.group;
  const pq = v.pq === true ? { pq: true as const } : {};
  if (v.kind === 'ask') return { group, kind: 'ask', ...pq };
  if (typeof v.data !== 'string' || v.data.length > MAX_DATA) return null;
  let data: Uint8Array;
  try {
    data = fromBase64(v.data);
  } catch {
    return null;
  }
  if (data.length === 0) return null;
  if (v.kind === 'keys') return { group, kind: 'keys', data, ...pq, ...(v.big === true ? { big: true as const } : {}) };
  const name = typeof v.name === 'string' ? cleanGroupName(v.name) : '';
  const grown = v.grown === true ? { grown: true as const } : {};
  if (v.kind === 'welcome') return { group, kind: 'welcome', data, name, ...grown };
  if (v.kind === 'piece' && isPiece(v)) return { group, kind: 'piece', id: v.id, n: v.n, of: v.of, data, name, ...grown };
  return null;
}
