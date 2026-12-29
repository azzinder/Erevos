// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Whether chats of this phone show on a computer now (lib/pc-session.ts), for what must know it
// without knowing more: the receiving in the background goes on meanwhile, and keeps the phone
// awake, whatever the battery mode and even where receiving in the background is off
// (lib/background.ts), as the connection to the computer ends when the phone sleeps.

let on = false;
const listeners = new Set<() => void>();

export const pcOn = (): boolean => on;

export function setPcOn(now: boolean): void {
  if (on === now) return;
  on = now;
  listeners.forEach((listener) => listener());
}

/** Calls `listener` each time chats start to show on a computer, or stop. Returns how to stop. */
export function onPcOn(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
