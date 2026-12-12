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
