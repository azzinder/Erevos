// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { airId, airShown, type AirShown } from './air';
import type { Air } from './chat-parts';

// What a tap on a station's or channel's card does (components/air-card.tsx), step by step: the
// place's choices are read, the warning is asked, Tor starts if it goes through it, and it plays.
// Each step can take long, and meanwhile the chat may close, the hidden chats may close, or another
// card may be tapped: then nothing plays that no one sees, and nothing of the hidden chats goes on.

export type SentAir = { text: string; tag: string; air?: Air };
export type AirChoices = { showTitle: boolean; stopOnLock: boolean; playTor: boolean };

/** What it is played with: the app's own (components/air-card.tsx), or a check's. */
export type AirDeps = {
  /** Whether the chat it is of still shows. */
  here: () => boolean;
  /** Whether its place is open: the space, or the hidden chats. */
  open: () => boolean;
  hidden: boolean;
  choices: () => Promise<AirChoices>;
  /** The warning, and whether it goes through Tor (components/collection-radio.tsx liveTor): null for not at all. */
  ask: (air: AirShown, tor: boolean) => Promise<boolean | null>;
  start: (air: AirShown, id: string, options: { showTitle: boolean; stopOnLock: boolean; tor: boolean }) => Promise<void>;
  /** The id of the one the player has now, and how it is stopped. */
  playing: () => string | null;
  stop: () => Promise<void>;
  /** A channel plays: its screen shows. */
  watch: () => void;
  fail: (error: unknown) => void;
};

// The one tapped and not playing yet: its card says so.
let starting: string | null = null;
let turn = 0;
const listeners = new Set<() => void>();
function setStarting(id: string | null): void {
  starting = id;
  listeners.forEach((listener) => listener());
}

/** The id of the one that starts now, or null. */
export const airStarting = (): string | null => starting;

/** Calls `listener` as that changes. Returns how to stop. */
export function onAirStarting(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Plays the station or channel `message` is; `tor`, its chat goes only through Tor. A second tap on one that starts already does nothing; one on another takes its place. */
export async function playAir(message: SentAir, tor: boolean, deps: AirDeps): Promise<void> {
  const air = airShown(message.text, message.air);
  const id = airId(message.tag);
  if (!air || starting === id || !deps.open()) return;
  const mine = ++turn;
  const still = () => turn === mine && deps.here() && deps.open();
  setStarting(id);
  try {
    const { showTitle, stopOnLock, playTor } = await deps.choices();
    if (!still()) return;
    const through = await deps.ask(air, tor || playTor);
    if (through === null || !still()) return;
    // Of the hidden chats: it stops as they lock, whatever the choice, and its name shows in no notice unless chosen there.
    await deps.start(air, id, { showTitle, stopOnLock: deps.hidden || stopOnLock, tor: through });
    if (deps.playing() !== id) return;
    // A station goes on once its chat is left; a channel then has no screen, and what is hidden stops with its place.
    if ((air.kind === 'tv' && !still()) || !deps.open()) await deps.stop();
    else if (air.kind === 'tv') deps.watch();
  } catch (error) {
    if (still()) deps.fail(error);
  } finally {
    if (turn === mine) setStarting(null);
  }
}
