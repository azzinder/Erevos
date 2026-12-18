// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { sha256 } from '@noble/hashes/sha2.js';

// Checking a contact by QR codes, in person (app/chat.tsx, Chat Details → Safety number): each
// phone shows a code and takes a photo of the other's, and each marks the contact checked on its
// own once theirs matches. Nothing goes over the network, and neither phone takes the other's word
// for it: a phone marks only what it saw itself.
//
// The code is
//   EREVOSV1:<43 base64url characters>
// the SHA-256 of a label, the identity key of the phone that shows it (as the other knows it) and
// the identity key it holds for the other, in that order. The phone that takes the photo works out
// the same from its side (the contact's identity key it holds, then its own) and compares. When
// someone in between gave either phone a key of their own, the two sides hold different keys and
// the codes differ, as the safety numbers do. In that order, a phone's own code never passes as
// the contact's, so a photo of one's own screen, or a mirror, checks nothing.
//
// The keys themselves are not in the code, only their hash: a photo of it says nothing of who the
// two are to someone who does not have both keys already. It is not a link (erevos://): the
// phone's own camera app shows it as text and opens nothing. A later version would start with
// another label; a phone refuses one later than it knows and says so, rather than reading it as a
// mismatch.
//
// Version 2 also checks the two accounts' ML-DSA keys (#228), when the phone that shows the code
// holds them:
//   EREVOSV2:<the 43 above>.<22: its own ML-DSA key>.<22: the key it holds for the other>
// each 22 the first 16 bytes of the SHA-256 of a label, the account's identity key and its ML-DSA
// key, or «-» where the showing phone holds none (a linked device, an older contact). The phone
// that takes the photo compares each half it can, the key it holds for them with the first and its
// own with the second; a half that either phone lacks is left unchecked, as version 1 left both.
// The 60-digit safety number does not change. A phone that holds no ML-DSA key at all shows
// version 1, which an Erevos before this one reads; one that shows version 2 is read only by an
// Erevos from this one on, which says so. Both versions are taken.
// Self-contained on purpose, so it can run under plain Node for checks.

const PREFIX = 'EREVOSV1:';
const PREFIX_2 = 'EREVOSV2:';
const LABEL = 'erevos contact check v1';
const PQ_LABEL = 'erevos contact check v2 ml-dsa';
const ANY_VERSION = /^EREVOSV(\d+):/i;
const NEWEST = 2;
const NO_KEY = '-';

function hexBytes(hex: string): Uint8Array {
  if (!/^[0-9a-f]{64}$/.test(hex)) throw new Error('not an identity key');
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function base64Url(bytes: Uint8Array): string {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const chars = i + 2 < bytes.length ? 4 : i + 1 < bytes.length ? 3 : 2;
    for (let j = 0; j < chars; j++) out += abc[(n >> (18 - 6 * j)) & 63];
  }
  return out;
}

function digest(shower: string, other: string): string {
  const label = new TextEncoder().encode(LABEL);
  const data = new Uint8Array(label.length + 64);
  data.set(label, 0);
  data.set(hexBytes(shower), label.length);
  data.set(hexBytes(other), label.length + 32);
  return base64Url(sha256(data));
}

// An account's ML-DSA key, said short: for `identity` (hex), so one key under two identities differs.
function pqTag(identity: string, key: Uint8Array | null | undefined): string {
  if (!key || key.length === 0) return NO_KEY;
  const label = new TextEncoder().encode(PQ_LABEL);
  const data = new Uint8Array(label.length + 32 + key.length);
  data.set(label, 0);
  data.set(hexBytes(identity), label.length);
  data.set(key, label.length + 32);
  return base64Url(sha256(data).slice(0, 16));
}

/**
 * The code this phone shows a contact: `own`, its identity key as they know it, and `theirs`, the
 * one it holds for them (hex); with `ownPq`, its account's ML-DSA key under `own`, and `theirPq`, the
 * one it holds for them, when it has either (version 2).
 */
export function verifyCode(own: string, theirs: string, ownPq?: Uint8Array | null, theirPq?: Uint8Array | null): string {
  if (!ownPq?.length && !theirPq?.length) return PREFIX + digest(own, theirs);
  return `${PREFIX_2}${digest(own, theirs)}.${pqTag(own, ownPq)}.${pqTag(theirs, theirPq)}`;
}

/**
 * What a photographed code says, for the contact `theirs` as held here and this phone's `own`:
 * - 'match': it is theirs, and both phones hold the same keys;
 * - 'own': it is this phone's own code (a photo of its own screen);
 * - 'other': a code of this kind that does not match: someone in between, or another contact's;
 * - 'newer': from a later Erevos, which this one cannot check;
 * - 'none': not a code of this kind at all.
 */
export type VerifyResult = 'match' | 'own' | 'other' | 'newer' | 'none';

export function checkVerifyCode(text: string, own: string, theirs: string, ownPq?: Uint8Array | null, theirPq?: Uint8Array | null): VerifyResult {
  const clean = text.trim();
  const version = ANY_VERSION.exec(clean);
  if (!version) return 'none';
  const number = Number(version[1]);
  if (number > NEWEST) return 'newer';
  if (number === 1) {
    const said = clean.slice(PREFIX.length);
    if (!/^[A-Za-z0-9_-]{43}$/.test(said)) return 'none';
    if (same(said, digest(theirs, own))) return 'match';
    if (same(said, digest(own, theirs))) return 'own';
    return 'other';
  }
  if (number !== 2 || version[0] !== PREFIX_2) return 'none';
  const parts = /^([A-Za-z0-9_-]{43})\.([A-Za-z0-9_-]{22}|-)\.([A-Za-z0-9_-]{22}|-)$/.exec(clean.slice(PREFIX_2.length));
  if (!parts) return 'none';
  const [, said, theirsSaid, oursSaid] = parts;
  if (same(said, digest(own, theirs))) return 'own';
  if (!same(said, digest(theirs, own))) return 'other';
  // Their phone's own key, as it said it, against the one held here for them; and the one their
  // phone holds for this account against this account's own. Where either side has none, unchecked.
  if (theirsSaid !== NO_KEY && theirPq?.length && !same(theirsSaid, pqTag(theirs, theirPq))) return 'other';
  if (oursSaid !== NO_KEY && ownPq?.length && !same(oursSaid, pqTag(own, ownPq))) return 'other';
  return 'match';
}

/** Whether a code that matched (checkVerifyCode) compared both ML-DSA halves: version 2, with both
 *  keys said in it and both held here. Not whether they matched: checkVerifyCode says that. */
export function pqCompared(text: string, ownPq?: Uint8Array | null, theirPq?: Uint8Array | null): boolean {
  const clean = text.trim();
  if (!clean.startsWith(PREFIX_2) || !ownPq?.length || !theirPq?.length) return false;
  const parts = clean.slice(PREFIX_2.length).split('.');
  return parts.length === 3 && parts[1] !== NO_KEY && parts[2] !== NO_KEY;
}

// Compares the whole of both, whatever differs first.
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
