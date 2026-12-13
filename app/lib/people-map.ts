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

/** What a face takes on the map: its face, and its name under it, as wide as a short name. */
export const NAME_ROOM = { width: 58, height: 16 };
/** What a ring's word takes at its top. */
const WORD_ROOM = { width: 128, height: 24 };
/** How far a name may reach past the map's side, into the screen's margin. */
const EDGE = 10;
/** How tall the map is: its side, and room for the names under the lowest faces. */
/** How much wider the map's room must grow before the map grows with it, dp: more than a scroll bar takes. */
export const GROW_AFTER = 24;
/**
 * The map's side for the width its room has now (#214). Narrower: at once. Wider by only a little:
 * not, as on a computer a scroll bar coming and going is that much, and the map growing makes the
 * list taller, which brings the bar, which narrows the room, which shrinks the map, which takes the
 * bar away: the map flickered for ever, its faces drawn anew each time.
 */
export function mapSide(was: number, width: number): number {
  const now = Math.round(width);
  if (was <= 0 || now < was || now - was > GROW_AFTER) return now;
  return was;
}
export function mapHeight(side: number): number {
  return side + NAME_ROOM.height;
}
/** The places a face may take on a ring: every 5°, the same on every map; and how far in or out of
 *  its ring's line a face may stand, dp, nearest the line first, so a busy ring holds more. */
const PLACES = 72;
const OFF_LINE = [0, 10, -10, 20, -20, 30, -30];
/** «You» in the middle, which no face covers. */
const YOU_ROOM = { width: 44, top: 14, bottom: 34 };

export type MapFace = { key: string; band: TimeBand; x: number; y: number; size: number };

export type MapRow = { identity: string; at: number };

/** The rows the map may show: the MAP_MOST latest, and how many more there are. */
export function mapRows<R extends MapRow>(rows: readonly R[]): { shown: R[]; more: number } {
  const latest = [...rows].sort((a, b) => b.at - a.at);
  return { shown: latest.slice(0, MAP_MOST), more: Math.max(0, latest.length - MAP_MOST) };
}

type Box = { left: number; top: number; right: number; bottom: number };

/** The room a face and its name take, its middle at (x, y). */
export function faceBox(x: number, y: number, size: number): Box {
  const width = Math.max(size, NAME_ROOM.width);
  return { left: x - width / 2, right: x + width / 2, top: y - size / 2, bottom: y + size / 2 + NAME_ROOM.height };
}

export function boxesMeet(a: Box, b: Box, gap = 2): boolean {
  return a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap;
}

/**
 * Where each face is on a map `side` dp wide, its middle (x, y) from the map's corner, and which
 * rows found no room (`left`, for «+N more»). The latest are placed first, each on its own ring: at
 * the place nearest its own angle (from its key) where its face and name meet no other's, no ring's
 * word and no edge (a name may reach EDGE into the screen's margin). A ring that has no such place left sends it to the next ring out; past the last
 * ring it is left out. So a face keeps its place while those round it keep theirs, and only moves
 * when another already stands where it would be.
 */
export function placeFaces(rows: readonly MapRow[], now: number, side: number): { faces: MapFace[]; left: string[] } {
  const narrow = side < 400 - 24;
  const middle = side / 2;
  const words = MAP_RINGS.map((ring) => {
    const y = middle - ring.radius * side;
    return { left: middle - WORD_ROOM.width / 2, right: middle + WORD_ROOM.width / 2, top: y - WORD_ROOM.height / 2, bottom: y + WORD_ROOM.height / 2 };
  });
  const you = { left: middle - YOU_ROOM.width / 2, right: middle + YOU_ROOM.width / 2, top: middle - YOU_ROOM.top, bottom: middle + YOU_ROOM.bottom };
  // Each ring's band: from halfway to the ring inside it to halfway to the ring outside it.
  const bands = MAP_RINGS.map((ring, r) => ({
    inner: r === 0 ? 0 : ((MAP_RINGS[r - 1].radius + ring.radius) / 2) * side,
    outer: r === MAP_RINGS.length - 1 ? side : ((ring.radius + MAP_RINGS[r + 1].radius) / 2) * side,
  }));
  const placed: MapFace[] = [];
  const boxes: Box[] = [you];
  const left: string[] = [];
  for (const row of [...rows].sort((a, b) => b.at - a.at || (a.identity < b.identity ? -1 : 1))) {
    const own = keyAngle(row.identity);
    const first = MAP_RINGS.findIndex((ring) => ring.band === timeBand(row.at, now));
    let found: MapFace | null = null;
    for (let r = first; r < MAP_RINGS.length && !found; r++) {
      const ring = MAP_RINGS[r];
      const size = faceSize(ring.band, narrow);
      const radius = ring.radius * side;
      // The places of this ring nearest its own angle first.
      const start = Math.round((own / (Math.PI * 2)) * PLACES);
      for (const off of OFF_LINE) {
        const at = radius + off;
        if (at <= bands[r].inner || at >= bands[r].outer) continue;
        for (let i = 0; i < PLACES && !found; i++) {
          const step = i === 0 ? 0 : Math.ceil(i / 2) * (i % 2 ? 1 : -1);
          const angle = ((((start + step) % PLACES) + PLACES) % PLACES) * ((Math.PI * 2) / PLACES);
          const x = middle + at * Math.cos(angle);
          const y = middle + at * Math.sin(angle);
          const box = faceBox(x, y, size);
          if (box.left < -EDGE || box.right > side + EDGE || box.top < 0 || box.bottom > mapHeight(side)) continue;
          if (words.some((word) => boxesMeet(box, word)) || boxes.some((other) => boxesMeet(box, other))) continue;
          found = { key: row.identity, band: ring.band, x, y, size };
          boxes.push(box);
        }
        if (found) break;
      }
    }
    if (found) placed.push(found);
    else left.push(row.identity);
  }
  return { faces: placed, left };
}

/** The map's faces ring by ring, for a screen reader: each ring that has any, with its faces in order. */
export function byRing<R extends MapRow>(rows: readonly R[], now: number): { band: TimeBand; rows: R[] }[] {
  return MAP_RINGS.map(({ band }) => ({ band, rows: rows.filter((row) => timeBand(row.at, now) === band).sort((a, b) => b.at - a.at) })).filter((ring) => ring.rows.length > 0);
}
