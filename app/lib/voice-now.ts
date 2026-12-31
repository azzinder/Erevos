// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useSyncExternalStore } from 'react';

import { playVoice, type VoicePlay } from './audio';
import { nextRate } from './voice-wave';

// The voice message playing, for the whole app: its chat shows it on its wave, and once the chat is
// left it plays on, with a small bar over the home screen and the other chats to pause it, change
// its speed or stop it (components/voice-bar.tsx). One at a time, with its sound in memory only
// while it plays. A hidden chat's stops with its chat, and all of them as the space locks or a
// call starts (VoiceHost), so nothing speaks from behind the password screen.

export type VoiceNow = {
  /** Its chat (as the chat's own screen names it) and the message in it. */
  chat: string;
  tag: string;
  /** The chat's name, for the bar. */
  name: string;
  /** How long it is, ms, and how far it played, in whole seconds. */
  ms: number;
  played: number;
  paused: boolean;
  rate: number;
  /** A hidden chat's: never shown outside it. */
  hidden: boolean;
};

let now: VoiceNow | null = null;
let play: VoicePlay | null = null;
let rate = 1;
const waiting = new Set<() => void>();

function set(next: VoiceNow | null) {
  now = next;
  for (const changed of waiting) changed();
}

export const voiceNow = (): VoiceNow | null => now;

export function onVoiceNow(changed: () => void): () => void {
  waiting.add(changed);
  return () => void waiting.delete(changed);
}

export const useVoiceNow = (): VoiceNow | null => useSyncExternalStore(onVoiceNow, voiceNow, voiceNow);

const whole = (ms: number) => Math.floor(ms / 1000) * 1000;

/** One of a run: its tag in the chat, how long it is, and how its sound is read, null when it is gone. */
export type VoiceOne = { tag: string; ms: number; load: () => Promise<Uint8Array | null> };

// Counts the runs, so one stopped or replaced while a sound was being read does not go on.
let run = 0;

/**
 * Plays the first of `list` from `from`, then the others one after the other, stopping any other
 * sound first. True once the first plays; false when its sound is gone. Throws where it cannot be
 * played. One after it that is gone, or that the phone cannot play, ends the run in silence.
 */
export async function playRun(chat: Pick<VoiceNow, 'chat' | 'name' | 'hidden'>, list: readonly VoiceOne[], from = 0): Promise<boolean> {
  stopVoice();
  const mine = ++run;
  const [first, ...rest] = list;
  if (!first) return false;
  const audio = await first.load();
  if (!audio) return false;
  // Stopped, or another tapped, while it was read.
  if (mine !== run) return true;
  let ended = false;
  let here: VoicePlay | null = null;
  here = playVoice(
    audio,
    (failed, finished) => {
      ended = true;
      // Another sound took its place: what shows is that one's.
      if (mine !== run) return;
      play = null;
      set(null);
      if (finished && !failed && rest.length > 0) void playRun(chat, rest).catch(() => undefined);
      else run++;
    },
    // In whole seconds, as it shows: the chat draws again once a second, not four times.
    (ms) => {
      if (mine === run && now && now.played !== whole(ms)) set({ ...now, played: whole(ms) });
    },
    undefined,
    { from, rate },
  );
  if (ended) return true;
  play = here;
  set({ ...chat, tag: first.tag, ms: first.ms, played: whole(from), paused: false, rate });
  return true;
}

/** Stops it, and what would have followed. */
export function stopVoice(): void {
  const was = play;
  run++;
  play = null;
  if (now) set(null);
  was?.();
}

export function pauseVoice(paused: boolean): void {
  if (!play || !now || now.paused === paused) return;
  play.pause(paused);
  set({ ...now, paused });
}

export function seekVoice(ms: number): void {
  if (!play || !now) return;
  play.seek(ms);
  set({ ...now, played: whole(ms) });
}

/** The next speed, for this one and those after it. */
export function speedVoice(): void {
  rate = nextRate(rate);
  play?.speed(rate);
  if (now) set({ ...now, rate });
}

/**
 * What a tap on `at` plays: it, and the voice messages right after it from the same person, oldest
 * first. Anything else between ends the run, so nothing speaks that did not stand under the first.
 */
export function voiceRun<T>(list: readonly T[], at: number, isVoice: (one: T) => boolean, sameWriter: (a: T, b: T) => boolean): T[] {
  const out: T[] = [];
  for (let i = at; i >= 0 && i < list.length && isVoice(list[i]) && sameWriter(list[at], list[i]); i++) out.push(list[i]);
  return out;
}
