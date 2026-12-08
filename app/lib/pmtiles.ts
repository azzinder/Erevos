// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { gunzipSync } from 'fflate';

import type { Source } from './attachments';

// A map kept on the phone (lib/maps.ts), in one PMTiles file (version 3): its tiles, each a picture
// of a square of the map at a zoom, found by their number along a Hilbert curve through the
// directories at its start, read a piece at a time from where the file is, never whole. Maps of
// pictures (PNG, JPEG, WebP), or of shapes (vector tiles, lib/mvt.ts, drawn by lib/vector-draw.ts),
// with their directories and tiles packed with gzip or not at all.

/** A tile: its bytes and their kind, a picture or shapes (mvt). */
export type Tile = { bytes: Uint8Array; type: 'mvt' | 'png' | 'jpeg' | 'webp' };

/** What the start of the file says of the map. */
export type MapHeader = {
  rootOffset: number;
  rootLength: number;
  leafOffset: number;
  tileOffset: number;
  dirGzip: boolean;
  tileGzip: boolean;
  type: Tile['type'];
  minZoom: number;
  maxZoom: number;
  /** West, south, east, north, in degrees. */
  bounds: [number, number, number, number];
  center: { lat: number; lon: number; zoom: number };
};

type Entry = { id: number; offset: number; length: number; run: number };

export class MapFileError extends Error {}

const u32 = (b: Uint8Array, at: number) => (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16)) + b[at + 3] * 0x1000000;
const u64 = (b: Uint8Array, at: number) => u32(b, at) + u32(b, at + 4) * 0x100000000;
const i32 = (b: Uint8Array, at: number) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] << 24);
const TYPES: Record<number, Tile['type']> = { 1: 'mvt', 2: 'png', 3: 'jpeg', 4: 'webp' };
const HEADER = 127;

/** The number of tile (z, x, y), as PMTiles counts them: all of the lower zooms first, then along a Hilbert curve. */
export function tileId(z: number, x: number, y: number): number {
  const n = 2 ** z;
  let d = (n * n - 1) / 3;
  let tx = x;
  let ty = y;
  for (let s = n / 2; s >= 1; s /= 2) {
    const rx = (tx & s) > 0 ? 1 : 0;
    const ry = (ty & s) > 0 ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    if (ry === 0) {
      if (rx === 1) {
        tx = n - 1 - tx;
        ty = n - 1 - ty;
      }
      [tx, ty] = [ty, tx];
    }
  }
  return d;
}

/** The start of a map file, read. Throws MapFileError when it is not a map Erevos reads. */
export function readHeader(b: Uint8Array): MapHeader {
  if (b.length < HEADER || String.fromCharCode(...b.subarray(0, 7)) !== 'PMTiles' || b[7] !== 3) throw new MapFileError('not a map');
  const dirPacking = b[97];
  const type = TYPES[b[99]];
  if ((dirPacking !== 1 && dirPacking !== 2) || !type || (b[98] !== 1 && b[98] !== 2)) throw new MapFileError('packed in a way Erevos cannot read');
  return {
    rootOffset: u64(b, 8),
    rootLength: u64(b, 16),
    leafOffset: u64(b, 40),
    tileOffset: u64(b, 56),
    dirGzip: dirPacking === 2,
    tileGzip: b[98] === 2,
    type,
    minZoom: b[100],
    maxZoom: b[101],
    bounds: [i32(b, 102) / 1e7, i32(b, 106) / 1e7, i32(b, 110) / 1e7, i32(b, 114) / 1e7],
    center: { zoom: b[118], lon: i32(b, 119) / 1e7, lat: i32(b, 123) / 1e7 },
  };
}

/** A directory's entries, from its bytes (unpacked). */
export function readDirectory(b: Uint8Array): Entry[] {
  let at = 0;
  const varint = () => {
    let value = 0;
    let scale = 1;
    for (;;) {
      if (at >= b.length) throw new MapFileError('directory cut short');
      const byte = b[at++];
      value += (byte & 0x7f) * scale;
      if (byte < 0x80) return value;
      scale *= 128;
    }
  };
  const count = varint();
  const entries: Entry[] = Array.from({ length: count }, () => ({ id: 0, offset: 0, length: 0, run: 0 }));
  let id = 0;
  for (const entry of entries) entry.id = id += varint();
  for (const entry of entries) entry.run = varint();
  for (const entry of entries) entry.length = varint();
  entries.forEach((entry, n) => {
    const value = varint();
    entry.offset = value === 0 && n > 0 ? entries[n - 1].offset + entries[n - 1].length : value - 1;
  });
  return entries;
}

/** The entry that has tile `id`: a tile (run > 0) or a deeper directory (run 0); null if none. */
export function findEntry(entries: Entry[], id: number): Entry | null {
  let low = 0;
  let high = entries.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (entries[middle].id < id) low = middle + 1;
    else if (entries[middle].id > id) high = middle - 1;
    else return entries[middle];
  }
  // The one before may be a run of the same tile, or a deeper directory that covers it.
  if (high >= 0) {
    const entry = entries[high];
    if (entry.run === 0) return entry;
    if (id - entry.id < entry.run) return entry;
  }
  return null;
}

/** A map file, opened. */
export class MapFile {
  private readonly directories = new Map<number, Entry[]>();
  private readonly source: Source;
  readonly header: MapHeader;

  private constructor(source: Source, header: MapHeader) {
    this.source = source;
    this.header = header;
  }

  static async open(source: Source): Promise<MapFile> {
    if (source.size < HEADER) throw new MapFileError('not a map');
    return new MapFile(source, readHeader(await source.read(0, HEADER)));
  }

  private async directory(offset: number, length: number): Promise<Entry[]> {
    const held = this.directories.get(offset);
    if (held) return held;
    const packed = await this.source.read(offset, length);
    const entries = readDirectory(this.header.dirGzip ? gunzipSync(packed) : packed);
    // A few directories held, the newest: a map of a country has some hundreds.
    if (this.directories.size > 64) this.directories.delete(this.directories.keys().next().value!);
    this.directories.set(offset, entries);
    return entries;
  }

  /** Tile (z, x, y), or null where the map has none. */
  async tile(z: number, x: number, y: number): Promise<Tile | null> {
    if (z < this.header.minZoom || z > this.header.maxZoom) return null;
    const at = await this.where(tileId(z, x, y));
    if (!at) return null;
    const packed = await this.source.read(at.offset, at.length);
    return { bytes: this.header.tileGzip ? gunzipSync(packed) : packed, type: this.header.type };
  }

  /** Where tile number `id`'s bytes are in the file, as they are kept (packed), or null where the map has none. */
  async where(id: number): Promise<{ offset: number; length: number } | null> {
    let offset = this.header.rootOffset;
    let length = this.header.rootLength;
    // Four levels of directories at most, as the format has.
    for (let depth = 0; depth < 4; depth++) {
      const entry = findEntry(await this.directory(offset, length), id);
      if (!entry) return null;
      if (entry.run > 0) return { offset: this.header.tileOffset + entry.offset, length: entry.length };
      offset = this.header.leafOffset + entry.offset;
      length = entry.length;
    }
    return null;
  }
}

/** The tile that has a place at a zoom, and where in it (0 to 1 across, and down). */
export function tileOf(lat: number, lon: number, z: number): { x: number; y: number } {
  const n = 2 ** z;
  const rad = (Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI) / 180;
  return { x: ((lon + 180) / 360) * n, y: ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n };
}

/** The place at a point of the tiles at a zoom (the reverse of tileOf). */
export function placeOf(x: number, y: number, z: number): { lat: number; lon: number } {
  const n = 2 ** z;
  const lon = (x / n) * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
  return { lat, lon };
}
