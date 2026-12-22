// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { sealedFile } from '../lock/sealed-file';
import { distanceTo } from './live-place';
import type { Place } from './chat-parts';
import type { StoreKey } from './store-key';

// The route of an outing (#131): where this phone went while it lasted, its own only, kept in the
// space, sealed with the space's key (lock/sealed-file.ts), never sent anywhere. When the outing
// ends, or this phone leaves it, the owner is asked whether to keep it or delete it; not answered
// within ASK_DAYS, it is deleted. Those kept stay until deleted, and go with the space's backups.

/** A point of a route: where, when (ms), and how high, when known. */
export type Point = [lat: number, lon: number, at: number, alt?: number];

/** A route: of which outing, its name, from and until when, its points; going on, waiting for the owner's word, or kept. */
export type Track = { id: string; name: string; from: number; to: number; points: Point[]; state: 'going' | 'ask' | 'kept' };

export const FILE = 'erevos-tracks';
const BLOCK = 16 * 1024;
/** A point is kept once the phone moved this far from the last, or this long went by. */
export const TRACK_METRES = 25;
export const TRACK_EVERY = 5 * 60_000;
/** A place known only this roughly is not taken. */
const TRACK_ROUGH = 100;
/** Points kept of one route at most: the oldest are thinned out beyond. */
export const TRACK_MOST = 20_000;
/** Days a route waits for the owner's word after its outing ended; then it is deleted. */
export const ASK_DAYS = 7;
const ASK_FOR = ASK_DAYS * 24 * 3600_000;
const ROUTES_MOST = 100;

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function checkedTrack(value: unknown): Track | null {
  const v = value as Record<string, unknown> | null;
  if (!v || typeof v !== 'object' || typeof v.id !== 'string' || !/^[0-9a-f]{16}$/.test(v.id) || typeof v.name !== 'string') return null;
  if (!isNumber(v.from) || !isNumber(v.to) || !Array.isArray(v.points) || !['going', 'ask', 'kept'].includes(v.state as string)) return null;
  const points = (v.points as unknown[]).filter(
    (p): p is Point => Array.isArray(p) && (p.length === 3 || p.length === 4) && p.every(isNumber) && Math.abs(p[0] as number) <= 90 && Math.abs(p[1] as number) <= 180,
  );
  return { id: v.id, name: v.name.slice(0, 64), from: v.from, to: v.to, points: points.slice(-TRACK_MOST), state: v.state as Track['state'] };
}

function checked(value: unknown): { tracks: Track[] } {
  const list = (value as { tracks?: unknown } | null)?.tracks;
  return { tracks: Array.isArray(list) ? list.map(checkedTrack).filter((t): t is Track => t !== null).slice(-ROUTES_MOST) : [] };
}

const store = sealedFile({ name: FILE, empty: { tracks: [] as Track[] }, checked, block: BLOCK });

/** The routes of a space, as kept. */
export async function loadTracks(space: number, key: StoreKey): Promise<Track[]> {
  return (await store.load('space', space, key)).tracks;
}

/** Keeps the routes of a space. */
export function saveTracks(space: number, key: StoreKey, all: Track[]): Promise<void> {
  return store.save('space', space, key, { tracks: all });
}

/** The routes of the space open. One for the app (`tracks`), more in the checks. */
export class Tracks {
  private all: Track[] = [];
  private loaded = false;
  private readonly listeners = new Set<() => void>();
  /** Keeps the routes when they change: given while a space is open (lib/live-run.ts). */
  keep: ((all: Track[]) => void) | null = null;
  /** Says a route waits for the owner's word (a notice). */
  asks: ((track: Track) => void) | null = null;

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private changed(save = true) {
    if (save) this.keep?.(this.all.map((t) => ({ ...t, points: t.points })));
    this.listeners.forEach((listener) => listener());
  }

  /** The routes as kept, once the space opened; those waiting too long for a word are deleted. */
  load(saved: Track[], now = Date.now()): void {
    // What came meanwhile, before they were read, is kept after what was.
    const meanwhile = this.all;
    this.all = saved.filter((t) => !(t.state === 'ask' && now - t.to > ASK_FOR));
    for (const track of meanwhile) {
      const was = this.all.find((t) => t.id === track.id);
      if (was) {
        was.points = [...was.points, ...track.points.filter((p) => p[2] > (was.points[was.points.length - 1]?.[2] ?? 0))].slice(-TRACK_MOST);
        was.to = Math.max(was.to, track.to);
        if (was.state === 'ask') was.state = 'going';
      } else this.all.push(track);
    }
    this.loaded = true;
    this.changed(meanwhile.length > 0 || this.all.length !== saved.length);
  }

  clear(): void {
    this.all = [];
    this.loaded = false;
    this.changed(false);
  }

  /** Where this phone is, during the outings going on (`going`, by id and name). */
  moved(going: { id: string; name: string }[], place: Place & { alt?: number; at: number }, now = Date.now()): void {
    if (going.length === 0 || (place.acc !== undefined && place.acc > TRACK_ROUGH)) return;
    let any = false;
    for (const outing of going) {
      let track = this.all.find((t) => t.id === outing.id);
      if (!track) {
        track = { id: outing.id, name: outing.name.slice(0, 64), from: now, to: now, points: [], state: 'going' };
        this.all.push(track);
        if (this.all.length > ROUTES_MOST) this.all.splice(0, this.all.length - ROUTES_MOST);
      }
      // An outing given more time after its end goes on with its route.
      if (track.state === 'ask') track.state = 'going';
      const last = track.points[track.points.length - 1];
      if (last && place.at <= last[2]) continue;
      if (last && place.at - last[2] < TRACK_EVERY && distanceTo({ lat: last[0], lon: last[1] }, place).metres < TRACK_METRES) continue;
      const point: Point = [Math.round(place.lat * 1e6) / 1e6, Math.round(place.lon * 1e6) / 1e6, place.at];
      if (place.alt !== undefined) point.push(Math.round(place.alt));
      track.points.push(point);
      // Too many: every other one of the older half goes, so the whole route still shows.
      if (track.points.length > TRACK_MOST) {
        const half = Math.floor(track.points.length / 2);
        track.points = [...track.points.slice(0, half).filter((_, n) => n % 2 === 0), ...track.points.slice(half)];
      }
      track.to = place.at;
      any = true;
    }
    if (any && this.loaded) this.changed();
    else if (any) this.changed(false);
  }

  /** The outings going on now (by id): the routes of those that ended wait for the owner's word. */
  watch(going: Set<string>, now = Date.now()): void {
    let any = false;
    for (const track of [...this.all]) {
      if (track.state === 'going' && !going.has(track.id)) {
        any = true;
        // A route of one point is no route.
        if (track.points.length < 2) {
          this.all = this.all.filter((t) => t !== track);
          continue;
        }
        track.state = 'ask';
        track.to = Math.max(track.to, Math.min(now, track.points[track.points.length - 1][2]));
        this.asks?.(track);
      } else if (track.state === 'ask' && now - track.to > ASK_FOR) {
        any = true;
        this.all = this.all.filter((t) => t !== track);
      }
    }
    if (any && this.loaded) this.changed();
  }

  /** The owner's word on a route: kept, or deleted. */
  choose(id: string, keep: boolean): void {
    const track = this.all.find((t) => t.id === id);
    if (!track) return;
    if (keep) track.state = 'kept';
    else this.all = this.all.filter((t) => t !== track);
    this.changed();
  }

  /** Deletes a kept route. */
  remove(id: string): void {
    this.all = this.all.filter((t) => t.id !== id);
    this.changed();
  }

  /** The routes waiting for the owner's word, and those kept, newest first. */
  asking(): Track[] {
    return this.all.filter((t) => t.state === 'ask').sort((a, b) => b.to - a.to);
  }

  kept(): Track[] {
    return this.all.filter((t) => t.state === 'kept').sort((a, b) => b.to - a.to);
  }

  get(id: string): Track | null {
    return this.all.find((t) => t.id === id) ?? null;
  }
}

/** How long a route is, in metres. */
export function trackLength(points: Point[]): number {
  let metres = 0;
  for (let n = 1; n < points.length; n++) metres += distanceTo({ lat: points[n - 1][0], lon: points[n - 1][1] }, { lat: points[n][0], lon: points[n][1] }).metres;
  return metres;
}

/** At most `most` points of a route, evenly, its first and last among them: to draw it. */
export function thinned(points: Point[], most: number): Point[] {
  if (points.length <= most) return points;
  const step = (points.length - 1) / (most - 1);
  return Array.from({ length: most }, (_, n) => points[Math.round(n * step)]);
}

/** The app's routes. */
export const tracks = new Tracks();
