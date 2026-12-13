// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Home's top lines (Unread and Ways, the pinned faces) move up out of sight a moment after they
// show, as a scroll of the list (his word 12-13, app/index.tsx).

/** How long home shows Unread, the Ways and the pinned faces before they move up out of sight. */
export const TOP_HIDES_AFTER = 1500;

/**
 * The least height of the list's content for a list `high` tall to go up `ends`: a list can scroll
 * only as far as its content is taller than itself, so with few chats, or the map on a tall phone,
 * it would stop short with the faces cut in half.
 */
export function topHidesRoom(high: number, ends: number): { minHeight: number } {
  return { minHeight: high + ends };
}

/** Whether a list `high` tall, with content `content` tall, can go up as far as `ends`. */
export function reachesTop(content: number, high: number, ends: number): boolean {
  return Math.max(0, content - high) >= ends;
}
