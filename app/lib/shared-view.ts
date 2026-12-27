// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A shared screen as it is seen here (components/call-share.tsx): where its picture lies in the
// room there is, larger when looked at closely, and which part of it a finger is on.

export type Size = { width: number; height: number };
export type Place = { x: number; y: number };
export type Frame = Place & Size;

/** How much larger the picture is looked at closely. */
export const CLOSER = 2.2;

/**
 * Where the whole `picture` lies in `room`, `zoom` times larger than fits, moved by `by` but never so
 * far that room is left empty which it could fill.
 */
export function pictureFrame(room: Size, picture: Size, zoom = 1, by: Place = { x: 0, y: 0 }): Frame {
  if (!(room.width > 0 && room.height > 0 && picture.width > 0 && picture.height > 0)) return { x: 0, y: 0, width: 0, height: 0 };
  const fit = Math.min(room.width / picture.width, room.height / picture.height) * zoom;
  const width = picture.width * fit;
  const height = picture.height * fit;
  const kept = (over: number, moved: number) => Math.min(over, Math.max(-over, moved));
  return {
    width,
    height,
    x: (room.width - width) / 2 + kept(Math.max(0, (width - room.width) / 2), by.x),
    y: (room.height - height) / 2 + kept(Math.max(0, (height - room.height) / 2), by.y),
  };
}

/** Which part of the picture `at` is on, 0 to 1 across and down; null outside it. */
export function partOf(at: Place, frame: Frame): Place | null {
  if (!(frame.width > 0 && frame.height > 0)) return null;
  const x = (at.x - frame.x) / frame.width;
  const y = (at.y - frame.y) / frame.height;
  return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x, y } : null;
}
