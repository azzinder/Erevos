// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Where our own small picture lies over a video call (components/own-picture.tsx, #279): it starts
// in the top right corner, and a finger takes it anywhere on the screen above the buttons.

/** The small picture's size, and how far from the edges it stays. */
export const OWN_PICTURE = { width: 108, height: 160, edge: 16 };

/** How far from the top right corner it was taken: `x` to the left is below 0, `y` down above it. */
export type Spot = { x: number; y: number };

export const CORNER: Spot = { x: 0, y: 0 };

/** The call's screen, and what of it is kept clear: `top` of the phone's own bar, `bottom` of the buttons. */
export type Room = { width: number; height: number; top: number; bottom: number };

/**
 * The spot nearest to `spot` that shows the picture whole. Where the buttons leave no room for it
 * above them (a phone on its side), it goes over the whole screen: it lies over them, so it can
 * always be taken away again. A screen not measured yet keeps it in the corner.
 */
export function keptSpot(spot: Spot, room: Room): Spot {
  const { width, height, edge } = OWN_PICTURE;
  if (!(room.width > 0 && room.height > 0)) return CORNER;
  const left = Math.min(0, width + 2 * edge - room.width);
  const above = room.height - room.top - room.bottom - height - 2 * edge;
  const down = above >= 0 ? above : Math.max(0, room.height - room.top - height - 2 * edge);
  // Adding 0 makes a -0 a 0.
  return { x: Math.min(0, Math.max(left, spot.x)) + 0, y: Math.max(0, Math.min(down, spot.y)) + 0 };
}
