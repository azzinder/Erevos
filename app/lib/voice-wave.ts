// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What a voice message's wave is drawn from (components/voice-wave.tsx, #145 Ν).

/** How many bars, and the speeds in turn. */
export const WAVE_BARS = 28;
export const VOICE_RATES = [1, 1.5, 2] as const;

/** The next speed after `rate`. */
export function nextRate(rate: number): number {
  const at = VOICE_RATES.findIndex((r) => r === rate);
  return VOICE_RATES[(at + 1) % VOICE_RATES.length];
}

/** A bar's height, 0.25 to 1, the same for the same `seed` each time. */
export function waveOf(seed: string, bars = WAVE_BARS): number[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const out: number[] = [];
  for (let i = 0; i < bars; i++) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ i;
    const r = ((h >>> 0) % 1000) / 1000;
    // Softer at both ends, as speech starts and stops.
    const edge = Math.min(1, Math.min(i + 1, bars - i) / 4);
    out.push(0.25 + 0.75 * r * (0.5 + 0.5 * edge));
  }
  return out;
}

/** Where along the wave a touch is, 0 to 1. */
export function waveAt(x: number, width: number): number {
  return width > 0 ? Math.max(0, Math.min(1, x / width)) : 0;
}
