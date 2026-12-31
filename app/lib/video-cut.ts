// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { collectionNative } from '../modules/erevos-collection';

// A video cut to a part of it, or made smaller, before it goes (components/video-sheet.tsx,
// modules/erevos-collection VideoCut.kt): on the phone alone, and only when asked. As filmed is
// what it is until then.

export type VideoLook = { ms: number; w: number; h: number; size: number; shots: string[] };
/** The part to keep, ms, and the picture's shorter side at most (0: as it is). */
export type VideoCutTo = { from: number; to: number; side: number };

export const CAN_CUT_VIDEO = typeof collectionNative?.videoCut === 'function' && typeof collectionNative?.videoLook === 'function';

/** The least a cut keeps, ms. */
export const LEAST_MS = 1000;
export const SHOTS = 8;

/** The smaller sizes there are for a picture `w` by `h`: only those under its own. */
export const sidesFor = (w: number, h: number): number[] => [1080, 720, 480].filter((side) => side < Math.min(w, h));

/** The two ends moved to where a finger took one: at least LEAST_MS apart (or the whole, if shorter), inside the video. */
export function moveEnd(cut: { from: number; to: number }, end: 'from' | 'to', at: number, ms: number): { from: number; to: number } {
  const least = Math.min(LEAST_MS, ms);
  const held = Number.isFinite(at) ? Math.min(ms, Math.max(0, at)) : cut[end];
  return end === 'from' ? { from: Math.round(Math.min(held, cut.to - least)), to: cut.to } : { from: cut.from, to: Math.round(Math.max(held, cut.from + least)) };
}

/** Whether anything is to be done to it. */
export const cuts = (cut: VideoCutTo, ms: number): boolean => cut.side > 0 || cut.from > 0 || cut.to < ms;

// Bits a second a phone writes for H.264 of that size, and its sound: a guess, to say about how large it gets.
const BITS: Record<number, number> = { 1080: 9_000_000, 720: 4_500_000, 480: 2_000_000 };

/** About how large it will be, bytes: never said larger than the part of the file itself. */
export function guessSize(look: VideoLook, cut: VideoCutTo): number {
  const kept = Math.max(0, cut.to - cut.from);
  const part = look.ms > 0 ? (look.size * kept) / look.ms : look.size;
  return Math.round(cut.side && BITS[cut.side] ? Math.min(part, ((BITS[cut.side] + 128_000) * kept) / 8000) : part);
}

export const clock = (ms: number): string => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const lookAtVideo = (uri: string): Promise<VideoLook> => collectionNative!.videoLook!(uri, SHOTS);
export const cutVideo = (uri: string, { from, to, side }: VideoCutTo): Promise<string | null> => collectionNative!.videoCut!(uri, from, to, side);
export const cutProgress = (): number => collectionNative?.videoCutProgress?.() ?? -1;
export const cutCancel = (): void => void collectionNative?.videoCutCancel?.();

/** The video at `uri` in the cache, `size` bytes, asked about before it goes to where at most `most` go: its uri again, another's, or null to send none. */
export type VideoAsk = (uri: string, size: number, most: number) => Promise<string | null>;

let host: VideoAsk | null = null;
/** The sheet that asks (components/video-sheet.tsx), while a space's screens show. */
export function setVideoHost(next: VideoAsk | null): void {
  host = next;
}
/** Asks, where the phone can cut and a sheet is there; else the video goes as it is. */
export const askVideo: VideoAsk = (uri, size, most) => (CAN_CUT_VIDEO && host ? host(uri, size, most) : Promise.resolve(uri));
/** Whether a video too large may still be picked, to be made smaller. */
export const mayCut = (): boolean => CAN_CUT_VIDEO && !!host;
/** The largest video that is copied to be cut, bytes. */
export const MOST_TO_CUT = 2_000_000_000;
