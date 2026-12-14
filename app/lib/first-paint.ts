// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';

// A chat opens drawing only its latest FIRST_LINES messages, which fill the screen and more, and
// the rest of what it would draw two frames later, once those show: opening a chat does not wait
// for a hundred messages to be laid out. The thread is read at its end as it opens, so what comes
// above is out of sight.

/** How many of a thread's latest messages show in its first frame. */
export const FIRST_LINES = 30;

/** How many of the latest messages to draw now: FIRST_LINES as the chat with `key` opens, all of them (Infinity) two frames later. */
export function useFirstPaint(key: string): number {
  const [whole, setWhole] = useState<string | null>(null);
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setWhole(key));
    });
    return () => cancelAnimationFrame(frame);
  }, [key]);
  return whole === key ? Infinity : FIRST_LINES;
}

/** The latest `drawn` of `list` (all of it when there are no more). */
export function latestOf<T>(list: readonly T[], drawn: number): readonly T[] {
  return drawn >= list.length ? list : list.slice(list.length - drawn);
}

/** How long a chat's thread, as it opens, keeps the same size before it shows (#222). */
export const SETTLE_QUIET_MS = 150;

/** The longest a chat's thread waits, as it opens, before it shows anyway (#222). */
export const SETTLE_MOST_MS = 700;
