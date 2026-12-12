// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The People map (Χάρτης προσώπων, his card 12-12 «Ναι, και τα δύο»): the home's chats as faces round
// «You», nearer the middle the more lately you spoke. Three rings: Today, This week, Older. Each
// face keeps its own angle, drawn from its chat's key, so nobody jumps about when a message comes;
// only its ring changes with time. At most MAP_MOST faces, the latest; the rest are «+N more».

import { timeBand, type TimeBand } from './clear-home';

/** How many faces the map holds at most; the rest open the List. */
export const MAP_MOST = 15;

/** The rings, from the middle out, each as a part of the map's side (its radius). */
export const MAP_RINGS: { band: TimeBand; radius: number }[] = [
  { band: 'today', radius: 0.2 },
  { band: 'week', radius: 0.32 },
  { band: 'older', radius: 0.43 },
];

/** How large a face is on each ring, dp: 52/46/42, and 46/42/38 on a narrow screen (under 400 dp). */
export function faceSize(band: TimeBand, narrow: boolean): number {
  const sizes = narrow ? { today: 46, week: 42, older: 38 } : { today: 52, week: 46, older: 42 };
  return sizes[band];
}

/** A whole number from a chat's key (FNV-1a), the same on every phone and every start. */
export function keyHash(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** The angle a chat keeps on the map, in radians from the right, going round clockwise as a screen does. */
export function keyAngle(key: string): number {
  return ((keyHash(key) % 3600) / 3600) * Math.PI * 2;
}

/** The ring's word sits at its top: faces keep this far (radians) either side of it. */
const LABEL_GAP = 0.34;
const TOP = -Math.PI / 2;
/** How far a face is moved round each try when it would sit on another, and how many tries. */
const STEP = 0.29;
const TRIES = 21;

export type MapFace = { key: string; band: TimeBand; x: number; y: number; size: number };

export type MapRow = { identity: string; at: number };

/** The rows the map shows: the MAP_MOST latest, and how many more there are. */
export function mapRows<R extends MapRow>(rows: readonly R[]): { shown: R[]; more: number } {
  const latest = [...rows].sort((a, b) => b.at - a.at);
  return { shown: latest.slice(0, MAP_MOST), more: Math.max(0, latest.length - MAP_MOST) };
}

function nearTop(angle: number): boolean {
  const d = Math.atan2(Math.sin(angle - TOP), Math.cos(angle - TOP));
  return Math.abs(d) < LABEL_GAP;
}

/**
 * Where each face is on a map `side` dp wide, its middle (x, y) from the map's corner. The latest
 * are placed first, each at its own angle on its ring; one that would sit on a face already there,
 * or on a ring's word, is moved round a little, the least that frees it (or the freest place found).
 */
export function placeFaces(rows: readonly MapRow[], now: number, side: number): MapFace[] {
  const narrow = side < 400 - 24;
  const middle = side / 2;
  const placed: MapFace[] = [];
  for (const row of [...rows].sort((a, b) => b.at - a.at)) {
    const band = timeBand(row.at, now);
    const size = faceSize(band, narrow);
    const r = MAP_RINGS.find((ring) => ring.band === band)!.radius * side;
    const own = keyAngle(row.identity);
    let best: { x: number; y: number; room: number } | null = null;
    for (let i = 0; i < TRIES; i++) {
      // 0, +1, −1, +2, −2 … steps from its own angle.
      const step = i === 0 ? 0 : Math.ceil(i / 2) * (i % 2 ? 1 : -1);
      const angle = own + step * STEP;
      const x = middle + r * Math.cos(angle);
      const y = middle + r * Math.sin(angle);
      // The room left to the nearest face, less what the two need (their halves and a name under).
      let room = Infinity;
      for (const other of placed) {
        const need = (size + other.size) / 2 + 22;
        room = Math.min(room, Math.hypot(other.x - x, other.y - y) - need);
      }
      if (nearTop(angle)) room = Math.min(room, -1);
      if (!best || room > best.room) best = { x, y, room };
      if (room >= 0) break;
    }
    placed.push({ key: row.identity, band, x: best!.x, y: best!.y, size });
  }
  return placed;
}

/** The map's faces ring by ring, for a screen reader: each ring that has any, with its faces in order. */
export function byRing<R extends MapRow>(rows: readonly R[], now: number): { band: TimeBand; rows: R[] }[] {
  return MAP_RINGS.map(({ band }) => ({ band, rows: rows.filter((row) => timeBand(row.at, now) === band).sort((a, b) => b.at - a.at) })).filter((ring) => ring.rows.length > 0);
}
