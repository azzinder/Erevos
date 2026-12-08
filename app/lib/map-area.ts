// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Source } from './attachments';
import { MapFile, tileId, tileOf } from './pmtiles';

// A piece of a country's map, around a place (#128): of the map on the server (one PMTiles file,
// read a piece at a time), only the tiles of a square around the place, so a trip to Litochoro
// needs a few hundred MB, not the whole of Greece. The phone reads the server's directories for
// those tiles alone, then makes a map file of its own: its start and one directory, then the
// tiles as they are kept on the server, fetched in few long pieces. The server sees which tiles
// were read, so which area: through Tor, not who.

/** The distances around a place the owner may choose, in km. */
export const AREA_KM = [25, 50, 100, 150] as const;
/** The most tiles a piece may take: a square of 150 km each way down to zoom 15 is within. */
export const AREA_TILES_MOST = 250_000;
/** Tiles closer than this on the server are fetched together, the bytes between them dropped. */
const GAP = 64 * 1024;
/** The most fetched at a time. */
export const AREA_PIECE = 4 * 1024 * 1024;
const HEADER = 127;

/** A square around a place, `km` each way: west, south, east, north, in degrees. */
export function squareAround(lat: number, lon: number, km: number): [number, number, number, number] {
  const dLat = km / 111.32;
  const dLon = km / (111.32 * Math.max(0.05, Math.cos((lat * Math.PI) / 180)));
  return [Math.max(-180, lon - dLon), Math.max(-85, lat - dLat), Math.min(180, lon + dLon), Math.min(85, lat + dLat)];
}

/** The tile numbers of a square at each zoom from `minZoom` to `maxZoom`, in order. */
export function tilesOf(bounds: [number, number, number, number], minZoom: number, maxZoom: number): number[] {
  const [west, south, east, north] = bounds;
  const ids: number[] = [];
  for (let z = minZoom; z <= maxZoom; z++) {
    const n = 2 ** z;
    const a = tileOf(north, west, z);
    const b = tileOf(south, east, z);
    const x0 = Math.max(0, Math.floor(a.x));
    const x1 = Math.min(n - 1, Math.floor(b.x));
    const y0 = Math.max(0, Math.floor(a.y));
    const y1 = Math.min(n - 1, Math.floor(b.y));
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) ids.push(tileId(z, x, y));
    if (ids.length > AREA_TILES_MOST) throw new AreaError('too large');
  }
  return ids.sort((p, q) => p - q);
}

export class AreaError extends Error {}

/** What a piece of a map will be: its size, its start and directory, and the server's bytes to fetch, in order. */
export type AreaPlan = {
  size: number;
  head: Uint8Array;
  /** The bytes of the server's file that follow the head, in order: [offset, length]. */
  parts: [number, number][];
  /** Each tile's bytes on the server, in the order they go in the piece: [offset, length]. */
  keep: [number, number][];
  bounds: [number, number, number, number];
  maxZoom: number;
  tiles: number;
};

const varint = (out: number[], value: number) => {
  let v = value;
  while (v >= 0x80) {
    out.push((v % 0x80) | 0x80);
    v = Math.floor(v / 0x80);
  }
  out.push(v);
};

function u64(b: Uint8Array, at: number, value: number) {
  new DataView(b.buffer, b.byteOffset).setBigUint64(at, BigInt(value), true);
}
function i32(b: Uint8Array, at: number, value: number) {
  new DataView(b.buffer, b.byteOffset).setInt32(at, Math.round(value * 1e7), true);
}

/**
 * Plans the piece of the map at `source` (the server's file) around a place: which tiles it has
 * there, read from its directories alone, and the file this phone makes of them. Throws AreaError
 * when the place is not in that map, or the piece would be too large.
 */
export async function planArea(source: Source, lat: number, lon: number, km: number): Promise<AreaPlan> {
  const file = await MapFile.open(source);
  const h = file.header;
  const [w0, s0, e0, n0] = h.bounds;
  if (lat < s0 || lat > n0 || lon < w0 || lon > e0) throw new AreaError('not in this map');
  const [w, s, e, n] = squareAround(lat, lon, km);
  const bounds: [number, number, number, number] = [Math.max(w, w0), Math.max(s, s0), Math.min(e, e0), Math.min(n, n0)];
  // Each tile there that the map has, by where its bytes are: one kept once, however many tiles share it (the sea).
  const found: { id: number; at: number; length: number }[] = [];
  for (const id of tilesOf(bounds, h.minZoom, h.maxZoom)) {
    const where = await file.where(id);
    if (where && where.length > 0) found.push({ id, at: where.offset, length: where.length });
  }
  if (found.length === 0) throw new AreaError('nothing there');
  const byPlace = [...new Map(found.map((f) => [f.at, f.length])).entries()].sort((p, q) => p[0] - q[0]);
  const placed = new Map<number, number>();
  let data = 0;
  for (const [at, length] of byPlace) {
    placed.set(at, data);
    data += length;
  }
  // The directory: by tile number, tiles one after another with the same bytes in one run.
  const entries: { id: number; run: number; offset: number; length: number }[] = [];
  for (const f of found) {
    const offset = placed.get(f.at)!;
    const last = entries[entries.length - 1];
    if (last && last.offset === offset && last.id + last.run === f.id) last.run += 1;
    else entries.push({ id: f.id, run: 1, offset, length: f.length });
  }
  const dir: number[] = [];
  varint(dir, entries.length);
  let id = 0;
  for (const entry of entries) {
    varint(dir, entry.id - id);
    id = entry.id;
  }
  for (const entry of entries) varint(dir, entry.run);
  for (const entry of entries) varint(dir, entry.length);
  entries.forEach((entry, i) => {
    const prev = entries[i - 1];
    varint(dir, i > 0 && entry.offset === prev.offset + prev.length ? 0 : entry.offset + 1);
  });
  const head = new Uint8Array(HEADER + dir.length);
  head.set([...'PMTiles'].map((c) => c.charCodeAt(0)), 0);
  head[7] = 3;
  const tiles = HEADER + dir.length;
  u64(head, 8, HEADER);
  u64(head, 16, dir.length);
  u64(head, 24, tiles);
  u64(head, 32, 0);
  u64(head, 40, tiles);
  u64(head, 48, 0);
  u64(head, 56, tiles);
  u64(head, 64, data);
  u64(head, 72, found.length);
  u64(head, 80, entries.length);
  u64(head, 88, byPlace.length);
  head[96] = 0;
  head[97] = 1;
  head[98] = h.tileGzip ? 2 : 1;
  head[99] = { mvt: 1, png: 2, jpeg: 3, webp: 4 }[h.type];
  head[100] = h.minZoom;
  head[101] = h.maxZoom;
  i32(head, 102, bounds[0]);
  i32(head, 106, bounds[1]);
  i32(head, 110, bounds[2]);
  i32(head, 114, bounds[3]);
  head[118] = Math.min(h.maxZoom, 10);
  i32(head, 119, lon);
  i32(head, 123, lat);
  head.set(dir, HEADER);
  // The server's bytes, in few long pieces: those close together at once.
  const parts: [number, number][] = [];
  for (const [at, length] of byPlace) {
    const last = parts[parts.length - 1];
    if (last && at - (last[0] + last[1]) <= GAP && at + length - last[0] <= AREA_PIECE && at >= last[0] + last[1]) last[1] = at + length - last[0];
    else parts.push([at, length]);
  }
  return { size: tiles + data, head, parts, keep: byPlace, bounds, maxZoom: h.maxZoom, tiles: found.length };
}

/**
 * The bytes of the piece, in order, as the server's parts come: the head, then each tile's bytes,
 * the bytes between them dropped. `read` fetches a part of the server's file.
 */
export async function* areaBytes(plan: AreaPlan, read: (at: number, length: number) => Promise<Uint8Array>, stopped?: () => boolean): AsyncGenerator<Uint8Array> {
  yield plan.head;
  const keep = plan.keep;
  let k = 0;
  for (const [at, length] of plan.parts) {
    if (stopped?.()) return;
    const bytes = await read(at, length);
    if (bytes.length !== length) throw new AreaError('a part cut short');
    while (k < keep.length && keep[k][0] + keep[k][1] <= at + length) {
      const [from, size] = keep[k];
      yield bytes.subarray(from - at, from - at + size);
      k++;
    }
  }
  if (k !== keep.length) throw new AreaError('a tile missing');
}
