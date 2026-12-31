// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A voice message being recorded as its chat was left, by mistake or for a moment: kept to listen
// to or send once the chat opens again, one for each chat, in memory only. Never a hidden chat's,
// and all let go of as the space locks (components/voice-bar.tsx VoiceHost).

export type Heard = { audio: Uint8Array; ms: number };

const kept = new Map<string, Heard>();
let turn = 0;

/** Taken as a recording stops, for keepHeard: the space may lock before its sound is read. */
export const heardTurn = (): number => turn;

/** Keeps it for the chat, unless all were let go of since `since` (heardTurn). */
export function keepHeard(chat: string, heard: Heard, since: number): void {
  if (since === turn) kept.set(chat, heard);
}

/** What was kept for the chat, which then holds it itself. */
export function takeHeard(chat: string): Heard | null {
  const heard = kept.get(chat) ?? null;
  kept.delete(chat);
  return heard;
}

export function forgetHeard(): void {
  turn++;
  kept.clear();
}
