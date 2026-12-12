// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The sums behind the buttons of Erevos's own camera (components/erevos-camera.tsx): its zoom and
// which of the phone maker's effects it asks for. Self-contained, so the checks run it under Node.

/** A photo Extension of the phone's maker, as the camera names it (modules/erevos-collection CameraEffect). */
export type Effect = 'night' | 'hdr' | 'bokeh' | 'auto';

/** What the shutter does: a photo (night and portrait where the phone has them) or a video. */
export type CameraMode = 'night' | 'portrait' | 'photo' | 'video';

/** The zoom after two fingers went from `start` apart to `now` apart, from `from`, kept within the camera's. */
export const pinchedZoom = (from: number, start: number, now: number, least: number, most: number) =>
  Math.min(most, Math.max(least, from * (now / Math.max(1, start))));

/** The zoom buttons for a camera that zooms from `least` to `most`: its wide lens, 1×, and 2× and 5× where it reaches them. */
export function zoomStops(least: number, most: number): number[] {
  const stops: number[] = [];
  if (least < 0.95) stops.push(Math.round(least * 10) / 10);
  stops.push(1);
  if (most >= 2) stops.push(2);
  if (most >= 5) stops.push(5);
  return stops;
}

/** How a zoom shows: 0.5×, 1×, 2.4×. */
export const zoomName = (ratio: number) => `${Number.isInteger(ratio) ? ratio : ratio.toFixed(1)}×`;

/** The effect the camera is asked for, by the mode, whether HDR is on, and what this camera has. */
export function effectFor(mode: CameraMode, hdr: boolean, effects: Effect[]): Effect | 'none' {
  if (mode === 'night' && effects.includes('night')) return 'night';
  if (mode === 'portrait' && effects.includes('bokeh')) return 'bokeh';
  if (mode === 'photo' && hdr && effects.includes('hdr')) return 'hdr';
  return 'none';
}

/** What went wrong with the camera, for the words the owner sees in their language. */
export type CameraTrouble = 'open' | 'stopped' | 'not-ready' | 'photo' | 'video' | 'keep-photo' | 'keep-video';

/**
 * The trouble a camera call failed with, by the code the camera gave (CameraPreview.kt rejects with
 * ERR_CAMERA, ERR_PHOTO or ERR_VIDEO); anything else failed while keeping it in the Collection.
 */
export function troubleOf(error: unknown, taking: 'photo' | 'video'): CameraTrouble {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
  if (code === 'ERR_CAMERA') return 'not-ready';
  if (code === 'ERR_PHOTO') return 'photo';
  if (code === 'ERR_VIDEO') return 'video';
  return taking === 'photo' ? 'keep-photo' : 'keep-video';
}

/**
 * The mode a sideways swipe over the picture goes to: a swipe to the left goes to the mode on the
 * right, as the row of modes moves with the finger; a short or mostly upright one, nowhere.
 */
export function swipedMode<M extends string>(modes: readonly M[], mode: M, dx: number, dy: number): M {
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return mode;
  const at = modes.indexOf(mode);
  const next = at + (dx < 0 ? 1 : -1);
  return at < 0 || next < 0 || next >= modes.length ? mode : modes[next];
}

/** The exposure step at `fraction` (0 to 1) along the Brightness slider of a camera that goes from `least` to `most`. */
export const exposureAt = (fraction: number, least: number, most: number) =>
  Math.round(least + Math.min(1, Math.max(0, fraction)) * (most - least));

/** Where exposure step `step` sits along the Brightness slider, 0 to 1 (the middle for a camera without a range). */
export const exposureFraction = (step: number, least: number, most: number) => (most > least ? (step - least) / (most - least) : 0.5);

/** How a brightness shows: +0.3, 0, −0.7 (EV). */
export function evName(ev: number): string {
  const rounded = Math.round(ev * 10) / 10;
  if (rounded === 0) return '0';
  return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded).toFixed(1)}`;
}

/** How long a video has been recording: 00:12, 01:05, 1:02:03. */
export function clockOf(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const two = (n: number) => String(n).padStart(2, '0');
  const hours = Math.floor(s / 3600);
  return hours > 0 ? `${hours}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${two(Math.floor(s / 60))}:${two(s % 60)}`;
}

/** The next flash: off → auto → on → off. */
export const nextFlash = (flash: 'off' | 'auto' | 'on'): 'off' | 'auto' | 'on' => (flash === 'off' ? 'auto' : flash === 'auto' ? 'on' : 'off');

/** The next timer: off → 3 s → 10 s → off. */
export const nextTimer = (timer: 0 | 3 | 10): 0 | 3 | 10 => (timer === 0 ? 3 : timer === 3 ? 10 : 0);

/**
 * The camera's glass and inks: dark glass with white signs under a dark look, light glass
 * with dark signs under a light one; the edition's accent for the dot under the mode, the night
 * ring and the lock, and its deeper shade, under white words, for what is on in More.
 */
export function cameraInks(scheme: 'light' | 'dark', plus: boolean) {
  const dark = scheme === 'dark';
  return {
    glass: dark ? 'rgba(12,14,20,0.46)' : 'rgba(255,255,255,0.62)',
    sheet: dark ? 'rgba(12,14,20,0.72)' : 'rgba(255,255,255,0.86)',
    edge: dark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.7)',
    sign: dark ? '#FFFFFF' : '#0E1726',
    /** What a filled button's sign is drawn in. */
    onSign: dark ? '#0E1726' : '#FFFFFF',
    tile: dark ? 'rgba(127,127,127,0.18)' : 'rgba(14,23,38,0.07)',
    track: dark ? 'rgba(255,255,255,0.28)' : 'rgba(14,23,38,0.2)',
    accent: plus ? (dark ? '#A78BFA' : '#6D28D9') : dark ? '#38BDF8' : '#0369A1',
    accentDeep: plus ? '#7C3AED' : '#0369A1',
  };
}
