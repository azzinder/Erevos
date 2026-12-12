// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/** The numbers a picture is drawn from: the key's first bytes, from its hex. */
export function faceOf(identity: string): { hue: number; turn: number; x: number; y: number; size: number } {
  const byte = (i: number) => parseInt(identity.slice(i * 2, i * 2 + 2), 16) || 0;
  return {
    hue: Math.round(((byte(0) << 8) | byte(1)) / 65535 * 360),
    // The second colour is turned at least a little round the wheel, so the two always differ.
    turn: 40 + Math.round(byte(2) / 255 * 140),
    x: byte(3) / 255,
    y: byte(4) / 255,
    size: 0.55 + byte(5) / 255 * 0.35,
  };
}
