// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { PublicChannels } from './public-channels';
import { appShown } from './receiver';
import { canOpenChannels, canWall, spaceWall } from './space-channels';

// The queues of the open space's channels (lib/space-channels.ts), looked at beside the receiver
// while the space is open (app/_layout.tsx): often while the wall shows, seldom while Erevos is
// away, and only when there is a channel. Nothing goes to the relay for it otherwise.

const WALL_EVERY = 8_000;
const SHOWN_EVERY = 45_000;
const AWAY_EVERY = 5 * 60_000;
const STEP = 4_000;
let wallShows = 0;
let lookSoon = false;

/** The wall, or a channel, is on the screen: its queues are looked at more often. Returns how to say it is not. */
export function wallShown(): () => void {
  wallShows += 1;
  lookSoon = true;
  return () => {
    wallShows -= 1;
  };
}

/** Looks at the channels' queues once, and sends what waits. `asked`: someone asked for it, rather than its time came. */
export async function lookAtChannels(asked = true): Promise<void> {
  const { channels, open, people, wall } = await spaceWall();
  if (people.due()) void people.flush().catch(() => undefined);
  const looks = [...(channels.busy() ? [channels.look()] : []), ...(canOpenChannels() && open.busy() ? [lookAtOpen(open, asked)] : [])];
  if (looks.length === 0) await wall.sweep();
  const failed = (await Promise.allSettled(looks)).find((l) => l.status === 'rejected');
  if (failed) throw failed.reason;
}

// Public channels are asked for with one request for all of them, and seldom: what is written there is for many, and no one waits for it.
const OPEN_EVERY = 60_000;
let openAt = 0;
async function lookAtOpen(open: PublicChannels, asked: boolean): Promise<void> {
  if (!asked && Date.now() - openAt < OPEN_EVERY) return open.due() ? open.flush() : undefined;
  openAt = Date.now();
  await open.look();
}

/** Looks at the channels' queues until the function it gives is called. */
export function startChannels(): () => void {
  if (!canWall()) return () => undefined;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let last = 0;
  const tick = () => {
    timer = null;
    if (stopped) return;
    const every = !appShown() ? AWAY_EVERY : wallShows > 0 ? WALL_EVERY : SHOWN_EVERY;
    if (!lookSoon && Date.now() - last < every) return next(STEP);
    last = Date.now();
    lookSoon = false;
    lookAtChannels(false)
      .catch(() => {
        // The relay could not be reached: tried again with the next look.
      })
      .finally(() => next(STEP));
  };
  const next = (wait: number) => {
    if (!stopped) timer = setTimeout(tick, wait);
  };
  next(STEP);
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
}
