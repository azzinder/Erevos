// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Who shows «typing…» in a chat now, kept aside from the screen (app/chat.tsx): each word that they
// are still typing only moves on when it stops showing; `flipped` is told only when someone starts
// or stops showing it, so a chat being typed to is not drawn again, nor its rows, for each word.

/** Who shows typing, until when, a few seconds (`shows`) after the last word that said so. */
export type TypingShown = {
  /** They type (`on`), or wrote, so no longer do. */
  set(peer: string, on: boolean): void;
  /** Whether they show typing now. */
  now(peer: string): boolean;
  /** Forgets all, its timers too: the screen is gone. */
  stop(): void;
};

export function typingShown(flipped: () => void, shows: number): TypingShown {
  const until = new Map<string, number>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const now = (peer: string) => (until.get(peer) ?? 0) > Date.now();
  return {
    set(peer, on) {
      const was = now(peer);
      clearTimeout(timers.get(peer));
      timers.delete(peer);
      if (on) {
        until.set(peer, Date.now() + shows);
        timers.set(
          peer,
          setTimeout(() => {
            timers.delete(peer);
            until.delete(peer);
            flipped();
          }, shows + 50),
        );
      } else until.delete(peer);
      if (was !== on) flipped();
    },
    now,
    stop() {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
      until.clear();
    },
  };
}
