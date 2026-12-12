// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { PING_STICKER } from './chat-parts';
import { stickerOf } from './stickers';

// What a nudge is and how often one goes (#192, lib/nudge.ts), apart from the phone, for the checks.

/** How long after a nudge a chat sends, or vibrates for, the next. */
export const NUDGE_EVERY = 10_000;

/** How the phone vibrates for a nudge: twice, short. */
export const NUDGE_PATTERN = [0, 220, 140, 220];

/** What a nudge goes as: the bell, its emoji as the words an Erevos from before shows. */
export function nudgeContent(): { text: string; sticker: string; ping: true } {
  return { text: stickerOf(PING_STICKER)?.emoji ?? '🔔', sticker: PING_STICKER, ping: true };
}

/** Whether a nudge may go, or vibrate, now in a chat whose last was at `last` (0 for none). */
export const nudgeFree = (last: number, now: number): boolean => !last || now - last >= NUDGE_EVERY || now < last;

/** How long after it was sent a nudge still vibrates as it comes. */
export const NUDGE_FRESH = 2 * 60_000;

/** Whether a nudge sent at `sent` (the sender's clock, ms; 0 when it said none) is fresh `now`: one that waited on the server only shows. */
export const nudgeFresh = (sent: number, now: number): boolean => sent > 0 && Math.abs(now - sent) <= NUDGE_FRESH;
