// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What goes on while a space is open, whatever screen shows (app/_layout.tsx): its messages taken,
// its calls rung, Erevos receiving in the background. It starts with the space's screens and stops
// when the space closes (another space opened, a backup restored), not with the screens: on Android,
// Erevos swiped away from the recent apps loses its screens and goes on without them, ready for
// messages and calls as when it is left with Home, until the space closes or Android stops it.
// With the password lock, the password screen comes in front of the space when it locks, and the
// space goes on behind it (`gated`) until the password opens it again: meanwhile Erevos counts as
// not shown (lib/receiver.ts, setAppShown), so messages and calls say they came with a notice, and
// the call screen has none of its names (lib/known-names.ts).

// With a pattern drawn on the password screen, hidden chats of that space show with nothing else of
// it (`alone`, lock/hidden-way.ts): the space stays gated all the while, so to everything of its
// own it is as if the password screen still showed.

let running: { space: number; stop: () => void; start: () => (() => void)[] } | null = null;
let gated = false;
const gateListeners = new Set<() => void>();
let alone = false;
const aloneListeners = new Set<() => void>();

/** Starts what `start` starts for `space`, once: nothing while it goes on for that space already; what goes on for another stops first. */
export function keepSpaceRunning(space: number, start: () => (() => void)[]): void {
  if (running?.space === space) return;
  stopSpaceRunning();
  const stops = start();
  running = { space, stop: () => stops.forEach((stop) => stop()), start };
}

/** Stops what goes on for the open space and starts it again, as its servers stop or start again (lib/forget-me.ts). */
export function restartSpaceRunning(): void {
  const was = running;
  if (!was) return;
  running = null;
  was.stop();
  keepSpaceRunning(was.space, was.start);
}

/**
 * Stops what goes on for the open space while a backup is restored over it: its networks, its
 * receivers and what they keep in memory would else save, with the key from before, over what the
 * restore just wrote (12-21 AI-assisted security review). The function it returns starts it again,
 * as when the restore changed nothing; after a restore that went through the space closes instead.
 */
export function pauseSpaceRunning(): () => void {
  const was = running;
  if (!was) return () => undefined;
  const wasGated = gated;
  running = null;
  was.stop();
  return () => {
    if (running) return;
    keepSpaceRunning(was.space, was.start);
    setSpaceGated(wasGated);
  };
}

/** Stops what goes on for the open space, as it closes. */
export function stopSpaceRunning(): void {
  const was = running;
  running = null;
  was?.stop();
  setHiddenAlone(false);
  setSpaceGated(false);
}

/** The password screen shows in front of the open space (`on`), or the space shows again. */
export function setSpaceGated(on: boolean): void {
  if (gated === on) return;
  gated = on;
  const began = Date.now();
  let most = 0;
  gateListeners.forEach((listener) => {
    const at = Date.now();
    listener();
    most = Math.max(most, Date.now() - at);
  });
  told = { ms: Date.now() - began, most, n: gateListeners.size };
}

// How long telling the listeners took the last time, all and the longest one, for the log for
// testing (app/_layout.tsx, #220).
let told = { ms: 0, most: 0, n: 0 };

/** How long the last setSpaceGated took to tell its listeners: in all, the longest one, and how many. */
export function lastGateTold(): { ms: number; most: number; n: number } {
  return told;
}

/** Whether the password screen shows in front of the open space. */
export function spaceGated(): boolean {
  return gated;
}

/** The space's hidden chats show, opened from the password screen, with the space still behind it (`on`), or no longer. */
export function setHiddenAlone(on: boolean): void {
  if (alone === on) return;
  alone = on;
  aloneListeners.forEach((listener) => listener());
}

/** Whether hidden chats show with their space still locked behind the password screen. */
export function hiddenAlone(): boolean {
  return alone && gated;
}

/** Calls `listener` each time hidden chats show so, or no longer. Returns how to stop. */
export function onHiddenAloneChange(listener: () => void): () => void {
  aloneListeners.add(listener);
  return () => {
    aloneListeners.delete(listener);
  };
}

/** Calls `listener` each time the password screen comes in front of the space or goes. Returns how to stop. */
export function onSpaceGatedChange(listener: () => void): () => void {
  gateListeners.add(listener);
  return () => {
    gateListeners.delete(listener);
  };
}

/** How long apart what keepSpaceRunning starts later (startLater) starts, one after another. */
export const LATER_STEP_MS = 400;

/**
 * What `start` starts, started `step` LATER_STEP_MS steps after now instead of at once, so that
 * what the home screen needs first (the space's own servers, calls) is not kept waiting by every
 * network starting in the same moment. Stopped before it started, it never starts.
 */
export function startLater(step: number, start: () => () => void): () => void {
  let stop: (() => void) | null = null;
  let stopped = false;
  const timer = setTimeout(() => {
    if (!stopped) stop = start();
  }, step * LATER_STEP_MS);
  return () => {
    stopped = true;
    clearTimeout(timer);
    stop?.();
  };
}
