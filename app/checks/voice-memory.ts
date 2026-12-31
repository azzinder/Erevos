// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The player (lib/audio.ts) for checks under Node: one sound at a time, as the real one, which the
// check moves along and ends by hand.
type OnEnd = (failed?: boolean, finished?: boolean) => void;

type Sound = { audio: Uint8Array; from: number; rate: number; paused: boolean; onTime?: (ms: number) => void; end: OnEnd };

export const player: { now: Sound | null; refuse: boolean } = { now: null, refuse: false };

let playing: (() => void) | null = null;

export function playVoice(audio: Uint8Array, onEnd: OnEnd, onTime?: (ms: number) => void, _ending?: string, way: { from?: number; rate?: number } = {}) {
  playing?.();
  let done = false;
  const stop = (failed = false, finished = false) => {
    if (done) return;
    done = true;
    if (playing === stop) playing = null;
    player.now = null;
    onEnd(failed, finished);
  };
  const sound: Sound = { audio, from: way.from ?? 0, rate: way.rate ?? 1, paused: false, onTime, end: stop };
  player.now = sound;
  playing = stop;
  // A sound the browser cannot play fails before the call returns (lib/audio.web.ts).
  if (player.refuse) stop(true);
  return Object.assign(() => stop(), {
    seek: (ms: number) => void (sound.from = ms),
    speed: (rate: number) => void (sound.rate = rate),
    pause: (on: boolean) => void (sound.paused = on),
  });
}
