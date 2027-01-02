// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The posts that came in a channel whose notices are on (its page, «With sound»): told as
// messages are (lib/background.ts), by a notice that says only how many. A channel says nothing
// unless it was asked to, and what one's own people write never does: the wall is read when one
// goes there. Several that come in one look make one sound.

/** Where the wall's posts show (lib/background.ts). */
export const SCREEN_OF_WALL = 'wall';

const TOGETHER = 600;
const listeners = new Set<(times: number) => void>();
let waits: ReturnType<typeof setTimeout> | null = null;
let came = 0;

/** Calls `listener` with how many posts came to be told of. Returns how to stop. */
export function onWallPosts(listener: (times: number) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** A post came in a channel: told if its notices are on. */
export function wallPostCame(channel: { notify: boolean } | null | undefined): void {
  if (!channel?.notify) return;
  came += 1;
  waits ??= setTimeout(() => {
    const times = came;
    forgetWallPosts();
    listeners.forEach((listener) => listener(times));
  }, TOGETHER);
}

/** The space closed: what was not told yet is not. */
export function forgetWallPosts(): void {
  if (waits) clearTimeout(waits);
  waits = null;
  came = 0;
}
