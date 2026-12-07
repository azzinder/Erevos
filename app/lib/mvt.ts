// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { utf8Decode } from './crypto';

// A tile of a vector map (lib/pmtiles.ts, Mapbox Vector Tile 2): its layers, each of shapes with
// their kind of geometry, the points of their lines in the tile's own units (0 to `extent`, a little
// beyond at the edges), and what OpenStreetMap says of them (kind, name). Read from its protocol
// buffer bytes, no more of it than a tile needs; anything it does not understand is passed over.

export type Value = string | number | boolean;
/** A shape: 1 a point or points, 2 a line or lines, 3 an area (outer rings, and holes). */
export type Shape = { type: 1 | 2 | 3; props: Record<string, Value>; lines: number[][] };
export type Layer = { name: string; extent: number; shapes: Shape[] };

export class TileError extends Error {}

/** A reader of protocol buffer bytes. */
class Reader {
  at = 0;
  readonly b: Uint8Array;
  readonly end: number;
  constructor(b: Uint8Array, end = b.length) {
    this.b = b;
    this.end = end;
  }

  varint(): number {
    let value = 0;
    let scale = 1;
    for (let n = 0; n < 10; n++) {
      if (this.at >= this.end) throw new TileError('cut short');
      const byte = this.b[this.at++];
      value += (byte & 0x7f) * scale;
      if (byte < 0x80) return value;
      scale *= 128;
    }
    throw new TileError('varint too long');
  }

  /** A signed 64-bit varint (int64): negative ones are ten bytes long, read exactly. */
  int64(): number {
    let value = 0n;
    for (let n = 0; n < 10; n++) {
      if (this.at >= this.end) throw new TileError('cut short');
      const byte = this.b[this.at++];
      value |= BigInt(byte & 0x7f) << BigInt(7 * n);
      if (byte < 0x80) return Number(BigInt.asIntN(64, value));
    }
    throw new TileError('varint too long');
  }

  /** A field's bytes (wire type 2), as a reader of their own. */
  part(): Reader {
    const length = this.varint();
    const end = this.at + length;
    if (end > this.end) throw new TileError('cut short');
    const part = new Reader(this.b, end);
    part.at = this.at;
    this.at = end;
    return part;
  }

  text(): string {
    const part = this.part();
    return utf8Decode(this.b.subarray(part.at, part.end));
  }

  skip(wire: number) {
    if (wire === 0) this.varint();
    else if (wire === 1) this.at += 8;
    else if (wire === 2) this.part();
    else if (wire === 5) this.at += 4;
    else throw new TileError('unknown field kind');
    if (this.at > this.end) throw new TileError('cut short');
  }

  packed(): number[] {
    const part = this.part();
    const values: number[] = [];
    while (part.at < part.end) values.push(part.varint());
    return values;
  }

  float(bytes: 4 | 8): number {
    if (this.at + bytes > this.end) throw new TileError('cut short');
    const view = new DataView(this.b.buffer, this.b.byteOffset + this.at, bytes);
    this.at += bytes;
    return bytes === 4 ? view.getFloat32(0, true) : view.getFloat64(0, true);
  }
}

const zigzag = (n: number) => (n % 2 === 1 ? -(n + 1) / 2 : n / 2);

function readValue(r: Reader): Value | undefined {
  let value: Value | undefined;
  while (r.at < r.end) {
    const key = r.varint();
    const field = Math.floor(key / 8);
    const wire = key & 7;
    if (field === 1 && wire === 2) value = r.text();
    else if (field === 2 && wire === 5) value = r.float(4);
    else if (field === 3 && wire === 1) value = r.float(8);
    else if (field === 4 && wire === 0) value = r.int64();
    else if (field === 5 && wire === 0) value = r.varint();
    else if (field === 6 && wire === 0) value = zigzag(r.varint());
    else if (field === 7 && wire === 0) value = r.varint() !== 0;
    else r.skip(wire);
  }
  return value;
}

/** A shape's lines from its drawing commands: move to, line to, close. */
export function readGeometry(commands: number[], type: number): number[][] {
  const lines: number[][] = [];
  let line: number[] | null = null;
  let x = 0;
  let y = 0;
  let at = 0;
  while (at < commands.length) {
    const command = commands[at] & 7;
    const count = Math.floor(commands[at++] / 8);
    if (command === 7) {
      if (line && line.length >= 2) line.push(line[0], line[1]);
      continue;
    }
    if (command !== 1 && command !== 2) throw new TileError('unknown drawing');
    if (at + count * 2 > commands.length) throw new TileError('cut short');
    for (let n = 0; n < count; n++) {
      x += zigzag(commands[at++]);
      y += zigzag(commands[at++]);
      if (command === 1 && (type !== 1 || !line)) {
        line = [];
        lines.push(line);
      }
      line!.push(x, y);
    }
  }
  return lines;
}

/** The layers of a tile, or those of them named in `only`. */
export function readTile(b: Uint8Array, only?: ReadonlySet<string>): Layer[] {
  const r = new Reader(b);
  const layers: Layer[] = [];
  while (r.at < r.end) {
    const key = r.varint();
    if (key === (3 << 3) + 2) {
      const layer = readLayer(r.part(), only);
      if (layer) layers.push(layer);
    } else r.skip(key & 7);
  }
  return layers;
}

function readLayer(r: Reader, only?: ReadonlySet<string>): Layer | null {
  let name = '';
  let extent = 4096;
  const keys: string[] = [];
  const values: (Value | undefined)[] = [];
  const raw: Reader[] = [];
  while (r.at < r.end) {
    const key = r.varint();
    const field = Math.floor(key / 8);
    const wire = key & 7;
    if (field === 1 && wire === 2) name = r.text();
    else if (field === 2 && wire === 2) raw.push(r.part());
    else if (field === 3 && wire === 2) keys.push(r.text());
    else if (field === 4 && wire === 2) values.push(readValue(r.part()));
    else if (field === 5 && wire === 0) extent = r.varint() || 4096;
    else r.skip(wire);
  }
  if (only && !only.has(name)) return null;
  const shapes: Shape[] = [];
  for (const f of raw) {
    let type = 0;
    let tags: number[] = [];
    let geometry: number[] = [];
    while (f.at < f.end) {
      const key = f.varint();
      const field = Math.floor(key / 8);
      const wire = key & 7;
      if (field === 2 && wire === 2) tags = f.packed();
      else if (field === 3 && wire === 0) type = f.varint();
      else if (field === 4 && wire === 2) geometry = f.packed();
      else f.skip(wire);
    }
    if (type !== 1 && type !== 2 && type !== 3) continue;
    const props: Record<string, Value> = {};
    for (let n = 0; n + 1 < tags.length; n += 2) {
      const k = keys[tags[n]];
      const v = values[tags[n + 1]];
      if (k !== undefined && v !== undefined) props[k] = v;
    }
    shapes.push({ type, props, lines: readGeometry(geometry, type) });
  }
  return { name, extent, shapes };
}
