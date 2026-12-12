// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The small sign of a network at the corner of a chat's face (#200, components/net-face.tsx).

/**
 * How large the sign is on a face of `size`: its height, its letters, its padding at the sides, the
 * ring in the ground's colour around it, and how far it stands out past the face's corner. A longer
 * sign («nostr») takes smaller letters, so it never covers more than about half the face.
 */
export function netSignSize(size: number, sign: string): { height: number; letters: number; pad: number; ring: number; out: number } {
  const height = Math.max(14, Math.round(size * 0.36));
  const long = [...sign].length > 3;
  return { height, letters: Math.max(7, Math.round(height * (long ? 0.44 : 0.52))), pad: Math.max(2, Math.round(height * 0.18)), ring: size >= 40 ? 2 : 1, out: Math.round(size * 0.06) };
}

/** The letter a face shows for a name: its first letter or digit; nothing for a name that begins with a sign («+30…» shows the face alone). */
export function faceName(name: string | undefined): string | undefined {
  const first = [...(name ?? '').trim()][0] ?? '';
  return /[\p{L}\p{N}]/u.test(first) ? name : undefined;
}

/** The smallest face that carries a sign: under it the letters could not be read, and the row says the network in words. */
export const SIGN_FROM = 40;

/**
 * What a face on another network is drawn from. A face is drawn from the first bytes of a key's hex
 * (components/key-face.tsx faceOf); «sms:+30…», «matrix:!room:host» or «xmpp:user@host» are no hex,
 * so each would read as zeros and all would come out alike. Such a name is hashed whole (FNV-1a,
 * twice with different starts) into six bytes of hex: the same on every device, and spread over
 * the colours. An Erevos identity, already hex, is left exactly as it is.
 */
export function faceKey(identity: string): string {
  if (/^[0-9a-f]{12,}$/i.test(identity)) return identity;
  const fnv = (start: number): number => {
    let h = start >>> 0;
    for (const ch of identity) {
      h ^= ch.codePointAt(0)!;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    // A last stir, so names that differ only at the end spread over the high bytes too.
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d) >>> 0;
    h ^= h >>> 12;
    return h >>> 0;
  };
  return fnv(0x811c9dc5).toString(16).padStart(8, '0') + fnv(0x9747b28c).toString(16).padStart(8, '0').slice(0, 4);
}
