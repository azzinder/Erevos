// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { gzipSync } from 'fflate';

import { readOffers } from '../lib/map-list';
import { readGeometry, readTile, TileError } from '../lib/mvt';
import { MapFile, readHeader } from '../lib/pmtiles';
import { drawTile, DRAWN, nameOf, streetNames, TERRAIN, zoomedIn } from '../lib/vector-draw';

// Maps of shapes (vector tiles, lib/mvt.ts, lib/vector-draw.ts): read as the format says, drawn
// with what Protomaps's OpenStreetMap layers say, and listed apart from the maps of pictures, so
// Erevos 3.0.0-rc.10, which reads only those, never fetches one it cannot open.

// A small writer of protocol buffers, enough for a tile.
const varint = (out: number[], v: number) => {
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v = Math.floor(v / 128);
  }
  out.push(v);
};
const field = (out: number[], n: number, bytes: number[]) => {
  varint(out, (n << 3) | 2);
  varint(out, bytes.length);
  out.push(...bytes);
};
const text = (s: string) => [...new TextEncoder().encode(s)];
const zz = (n: number) => (n < 0 ? -2 * n - 1 : 2 * n);

type Raw = { type: 1 | 2 | 3; props: Record<string, string | number>; lines: [number, number][][] };

function geometry(type: number, lines: [number, number][][]): number[] {
  const out: number[] = [];
  let x = 0;
  let y = 0;
  for (const line of lines) {
    const points = type === 3 ? line.slice(0, -1) : line;
    out.push((1 & 7) | (1 << 3), zz(points[0][0] - x), zz(points[0][1] - y));
    [x, y] = points[0];
    if (points.length > 1) {
      out.push(2 | ((points.length - 1) << 3));
      for (const [px, py] of points.slice(1)) {
        out.push(zz(px - x), zz(py - y));
        [x, y] = [px, py];
      }
    }
    if (type === 3) out.push(7 | (1 << 3));
  }
  return out;
}

function layer(name: string, shapes: Raw[], extent = 4096): number[] {
  const out: number[] = [];
  field(out, 1, text(name));
  const keys: string[] = [];
  const values: (string | number)[] = [];
  for (const s of shapes) {
    const f: number[] = [];
    const tags: number[] = [];
    for (const [k, v] of Object.entries(s.props)) {
      if (!keys.includes(k)) keys.push(k);
      if (!values.includes(v)) values.push(v);
      varint(tags, keys.indexOf(k));
      varint(tags, values.indexOf(v));
    }
    field(f, 2, tags);
    varint(f, (3 << 3) | 0);
    varint(f, s.type);
    const g: number[] = [];
    for (const v of geometry(s.type, s.lines)) varint(g, v);
    field(f, 4, g);
    field(out, 2, f);
  }
  for (const k of keys) field(out, 3, text(k));
  for (const v of values) {
    const val: number[] = [];
    if (typeof v === 'string') field(val, 1, text(v));
    else if (v < 0) {
      varint(val, (4 << 3) | 0);
      // int64 as ten bytes, two's complement.
      let big = BigInt.asUintN(64, BigInt(v));
      for (let n = 0; n < 10; n++) {
        const byte = Number(big & 0x7fn);
        big >>= 7n;
        val.push(big > 0n ? byte | 0x80 : byte);
        if (big === 0n) break;
      }
    } else {
      varint(val, (5 << 3) | 0);
      varint(val, v);
    }
    field(out, 4, val);
  }
  varint(out, (5 << 3) | 0);
  varint(out, extent);
  varint(out, (15 << 3) | 0);
  varint(out, 2);
  return out;
}

function tile(layers: [string, Raw[]][]): Uint8Array {
  const out: number[] = [];
  for (const [name, shapes] of layers) field(out, 3, layer(name, shapes));
  return Uint8Array.from(out);
}

const square = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
  [x0, y0],
];

const sample = tile([
  ['earth', [{ type: 3, props: { kind: 'earth' }, lines: [square(0, 0, 4096, 2048)] }]],
  ['water', [{ type: 3, props: { kind: 'ocean' }, lines: [square(0, 2048, 4096, 4096)] }, { type: 2, props: { kind: 'river' }, lines: [[[10, 10], [500, 600]]] }]],
  [
    'roads',
    [
      { type: 2, props: { kind: 'highway' }, lines: [[[0, 100], [4096, 100]]] },
      { type: 2, props: { kind: 'path' }, lines: [[[100, 0], [100, 2000], [300, 1900]]] },
      { type: 2, props: { kind: 'rail' }, lines: [[[0, 300], [4096, 300]]] },
    ],
  ],
  [
    'places',
    [
      { type: 1, props: { kind: 'locality', name: 'Thessaloniki', 'name:el': 'Θεσσαλονίκη', population_rank: 11, min_zoom: 4 }, lines: [[[1000, 1000]]] },
      { type: 1, props: { kind: 'locality', name: 'Elsewhere', population_rank: 11 }, lines: [[[-50, 1000]]] },
      { type: 1, props: { kind: 'locality', name: 'Small', population_rank: 2, min_zoom: 15 }, lines: [[[3000, 3000]]] },
    ],
  ],
  ['pois', [{ type: 1, props: { kind: 'peak', name: 'Olympus', elevation: 2918 }, lines: [[[2000, 500]]] }]],
  ['transit', [{ type: 2, props: { kind: 'x' }, lines: [[[0, 0], [1, 1]]] }]],
]);

test('a vector tile is read as the format says: layers, kinds, names, lines, areas closed', () => {
  const layers = readTile(sample);
  assert.deepEqual(layers.map((l) => l.name), ['earth', 'water', 'roads', 'places', 'pois', 'transit']);
  assert.deepEqual(readTile(sample, DRAWN).map((l) => l.name), ['earth', 'water', 'roads', 'places', 'pois'], 'a layer not drawn is passed over');
  const earth = layers[0].shapes[0];
  assert.equal(earth.type, 3);
  assert.deepEqual(earth.lines[0], [0, 0, 4096, 0, 4096, 2048, 0, 2048, 0, 0], 'an area ring is closed');
  const path = layers[2].shapes[1];
  assert.deepEqual(path.lines, [[100, 0, 100, 2000, 300, 1900]]);
  assert.equal(layers[3].shapes[0].props['name:el'], 'Θεσσαλονίκη');
  assert.equal(layers[3].shapes[0].props.population_rank, 11);
  assert.deepEqual(layers[3].shapes[1].lines, [[-50, 1000]], 'a point a little outside the tile');
  // A negative whole number (as below the sea) is read exactly.
  const deep = readTile(tile([['pois', [{ type: 1, props: { elevation: -50 }, lines: [[[1, 1]]] }]]]));
  assert.equal(deep[0].shapes[0].props.elevation, -50);
  // Bytes cut short, or drawings the format does not have, are refused, not guessed.
  assert.throws(() => readTile(sample.subarray(0, sample.length - 3)), TileError);
  assert.throws(() => readGeometry([(3 & 7) | (1 << 3), 0, 0], 2), TileError);
  assert.throws(() => readGeometry([(2 & 7) | (5 << 3), 0, 0], 2), TileError);
});

test('a vector tile is drawn: land, sea, roads, the path dashed, names in the language, peaks only near', () => {
  const near = drawTile(readTile(sample, DRAWN), 13, 'el', false);
  const fills = near.paints.filter((p) => p.fill).map((p) => p.fill);
  assert.ok(fills.includes('#e2dfda') && fills.includes('#80deea'), 'land and sea');
  const path = near.paints.find((p) => p.dash === '3 2');
  assert.equal(path?.d, 'M100 0L100 2000L300 1900', 'the path, dashed');
  assert.ok(near.paints.some((p) => p.stroke === '#ffffff' && p.d.startsWith('M0 100')), 'the highway');
  assert.ok(near.paints.findIndex((p) => p.stroke === '#c8c8c8') < near.paints.findIndex((p) => p.stroke === '#ffffff'), 'its outline under it');
  assert.ok(near.paints.some((p) => p.dash === '4 3'), 'the railway');
  // Names: in Greek, one outside the tile left to its own tile, one for nearer left out.
  assert.deepEqual(near.labels.map((l) => l.text).sort(), ['Θεσσαλονίκη', '▲ Olympus 2918 m']);
  assert.deepEqual(drawTile(readTile(sample, DRAWN), 13, 'de', false).labels.map((l) => l.text).sort(), ['Thessaloniki', '▲ Olympus 2918 m'], 'no German name: its own');
  // Further out: no path, no peak, no railway.
  const far = drawTile(readTile(sample, DRAWN), 9, 'el', false);
  assert.equal(far.paints.some((p) => p.dash === '3 2' || p.dash === '4 3'), false);
  assert.deepEqual(far.labels.map((l) => l.text), ['Θεσσαλονίκη']);
  // The dark look has its own colours.
  const dark = drawTile(readTile(sample, DRAWN), 13, 'el', true);
  assert.notEqual(dark.ground, near.ground);
  assert.equal(dark.paints.some((p) => p.fill === '#80deea'), false);
  assert.equal(nameOf({ name: 'x'.repeat(41) }, 'el'), undefined, 'no name longer than 40 letters');
});

test('streets are named along them, once, never upside down, only close in and where the name fits (#259)', () => {
  const streets = tile([
    [
      'roads',
      [
        // Egnatia, in two pieces: named once, on the longer, level.
        { type: 2, props: { kind: 'major_road', name: 'Egnatia', 'name:el': 'Εγνατία' }, lines: [[[100, 1400], [3900, 1400]]] },
        { type: 2, props: { kind: 'major_road', name: 'Egnatia', 'name:el': 'Εγνατία' }, lines: [[[100, 3000], [600, 3000]]] },
        // Drawn right to left and down: turned, but read left to right.
        { type: 2, props: { kind: 'minor_road', name: 'Tsimiski' }, lines: [[[3000, 1000], [1000, 3000]]] },
        // Too short for its name.
        { type: 2, props: { kind: 'minor_road', name: 'A long street name here' }, lines: [[[10, 10], [60, 10]]] },
        // A highway with only its number.
        { type: 2, props: { kind: 'highway', ref: 'A1' }, lines: [[[0, 500], [4096, 500]]] },
      ],
    ],
  ]);
  const roads = readTile(streets, DRAWN)[0].shapes;
  const palette = { city: '#111111', cityHalo: '#eeeeee', path: '#c0392b' };
  const near = streetNames(roads, 4096, 15, 'el', palette);
  const egnatia = near.filter((l) => l.text === 'Εγνατία');
  assert.equal(egnatia.length, 1, 'one name for the street');
  assert.equal(egnatia[0].y, 1400, 'on its longer piece');
  assert.equal(egnatia[0].angle, 0);
  const tsimiski = near.find((l) => l.text === 'Tsimiski');
  assert.equal(tsimiski?.angle, -45, 'turned with the street, never upside down');
  assert.equal(near.some((l) => l.text === 'A long street name here'), false, 'not where it does not fit');
  assert.ok(near.some((l) => l.text === 'A1'), 'a highway by its number');
  // Further out: the small streets are not named, then none.
  assert.deepEqual(streetNames(roads, 4096, 13, 'el', palette).map((l) => l.text).sort(), ['A1', 'Εγνατία']);
  assert.deepEqual(streetNames(roads, 4096, 11, 'el', palette), []);
  // Drawn with the tile, among its other names.
  assert.ok(drawTile(readTile(streets, DRAWN), 15, 'el', false).labels.some((l) => l.text === 'Tsimiski' && l.angle === -45));
});

test('the map looks as the owner chose: for walking, paths stand out and peaks show further out; plain grey leaves the colours out (#259)', () => {
  const usual = drawTile(readTile(sample, DRAWN), 13, 'el', false);
  const walking = drawTile(readTile(sample, DRAWN), 13, 'el', false, 'hiking');
  const path = (d: typeof usual) => d.paints.find((p) => p.d === 'M100 0L100 2000L300 1900');
  assert.notEqual(path(walking)?.stroke, path(usual)?.stroke, 'paths in their own colour');
  assert.ok((path(walking)?.width ?? 0) > (path(usual)?.width ?? 0), 'and wider');
  assert.equal(drawTile(readTile(sample, DRAWN), 11, 'el', false).paints.some((p) => p.d === 'M100 0L100 2000L300 1900'), false, 'no path at 11 usually');
  assert.ok(drawTile(readTile(sample, DRAWN), 11, 'el', false, 'hiking').paints.some((p) => p.d === 'M100 0L100 2000L300 1900'), 'for walking, already at 11');
  assert.ok(drawTile(readTile(sample, DRAWN), 10, 'el', false, 'hiking').labels.some((l) => l.text.startsWith('▲')), 'peaks from 10 for walking');
  const grey = drawTile(readTile(sample, DRAWN), 13, 'el', false, 'grey');
  const isGrey = (c: string) => c.slice(1, 3) === c.slice(3, 5) && c.slice(3, 5) === c.slice(5, 7);
  assert.ok(isGrey(grey.ground), 'grey ground');
  assert.ok(grey.paints.filter((p) => p.fill && p.fill !== '#c4d7e0').every((p) => isGrey(p.fill!)), 'grey fills but the water');
  const greyDark = drawTile(readTile(sample, DRAWN), 13, 'el', true, 'grey');
  assert.ok(isGrey(greyDark.ground) && greyDark.paints.filter((p) => p.fill && p.fill !== '#2c3238').every((p) => isGrey(p.fill!)), 'and in the dark look');
});

test('the lie of the land is drawn into the map: shaded slopes, lines by zoom, heights on every fifth (#259)', () => {
  const across = (y: number): [number, number][] => [[0, y], [1000, y + 40], [2000, y], [3000, y + 40], [4096, y]];
  const land = tile([
    ['shade', [{ type: 3, props: { kind: 'darker' }, lines: [square(0, 0, 2048, 2048)] }, { type: 3, props: { kind: 'light' }, lines: [square(2048, 2048, 4096, 4096)] }]],
    [
      'contour',
      [
        { type: 2, props: { ele: 1480, index: 0 }, lines: [across(800)] },
        { type: 2, props: { ele: 1500, index: 1 }, lines: [across(1600)] },
        { type: 2, props: { ele: 1600, index: 0 }, lines: [across(2400)] },
      ],
    ],
  ]);
  const layers = [...readTile(sample, DRAWN), ...readTile(land, TERRAIN)];
  const near = drawTile(layers, 14, 'el', false);
  assert.ok(near.paints.some((p) => p.fill === '#000000' && p.opacity! > 0), 'the dark slope shaded');
  assert.ok(near.paints.some((p) => p.fill === '#ffffff' && p.opacity! > 0), 'the lit one lighter');
  const contourPaths = near.paints.filter((p) => p.stroke === '#b8916c');
  assert.equal(contourPaths.map((p) => p.d.split('M').length - 1).reduce((a, b) => a + b, 0), 3, 'from 14, every line');
  assert.ok(near.labels.some((l) => l.text === '1500 m') && near.labels.some((l) => l.text === '1600 m'), 'the heights on every fifth, each 100 m');
  assert.equal(near.labels.some((l) => l.text === '1480 m'), false);
  const mid = drawTile(layers, 12, 'el', false);
  assert.equal(mid.paints.filter((p) => p.stroke === '#b8916c').map((p) => p.d.split('M').length - 1).reduce((a, b) => a + b, 0), 2, 'at 12, every 100 m');
  // The shade under the roads: drawn before them.
  assert.ok(near.paints.findIndex((p) => p.fill === '#000000') < near.paints.findIndex((p) => p.stroke === '#ffffff'));
});

test('a tile of the lie of the land, further in, is the part of it that falls in the tile, cut to it (#259)', () => {
  const land = readTile(
    tile([
      ['shade', [{ type: 3, props: { kind: 'dark' }, lines: [square(0, 0, 4096, 4096)] }, { type: 3, props: { kind: 'dark' }, lines: [square(3000, 3000, 3500, 3500)] }]],
      ['contour', [{ type: 2, props: { ele: 100 }, lines: [[[0, 1000], [4096, 1000]]] }, { type: 2, props: { ele: 200 }, lines: [[[0, 3000], [4096, 3000]]] }]],
    ]),
    TERRAIN,
  );
  // Two zooms in, the second across and first down of the four by four.
  const part = zoomedIn(land, 2, 1, 0);
  const shade = part.find((l) => l.name === 'shade')!;
  assert.equal(shade.shapes.length, 1, 'the area far off is left out');
  const ring = shade.shapes[0].lines[0];
  assert.ok(Math.min(...ring) >= -256 && Math.max(...ring) <= 4096 + 256, 'cut to the tile, a little beyond');
  const contour = part.find((l) => l.name === 'contour')!;
  assert.equal(contour.shapes.length, 1, 'only the line that crosses the tile');
  assert.equal(contour.shapes[0].lines[0][1], 1000 * 4, 'scaled four times');
  assert.deepEqual(zoomedIn(land, 0, 0, 0), land, 'at its own zoom, as it is');
});

test('a PMTiles file of vector tiles opens, and gives its tiles unpacked', async () => {
  const packed = gzipSync(sample);
  const dir: number[] = [];
  for (const v of [1, 0, 1, packed.length, 1]) varint(dir, v);
  const header = new Uint8Array(127);
  header.set([...'PMTiles'].map((c) => c.charCodeAt(0)));
  header[7] = 3;
  const view = new DataView(header.buffer);
  view.setUint32(8, 127, true);
  view.setUint32(16, dir.length, true);
  view.setUint32(56, 127 + dir.length, true);
  header[97] = 1;
  header[98] = 2;
  header[99] = 1;
  header[100] = 0;
  header[101] = 0;
  view.setInt32(102, -1800000000, true);
  view.setInt32(106, -850000000, true);
  view.setInt32(110, 1800000000, true);
  view.setInt32(114, 850000000, true);
  const file = new Uint8Array(127 + dir.length + packed.length);
  file.set(header);
  file.set(dir, 127);
  file.set(packed, 127 + dir.length);
  assert.equal(readHeader(header).type, 'mvt');
  const map = await MapFile.open({ size: file.length, read: async (at, length) => file.slice(at, at + length) });
  const got = await map.tile(0, 0, 0);
  assert.equal(got?.type, 'mvt');
  assert.deepEqual(got?.bytes, sample);
  assert.equal(readTile(got!.bytes).length, 6);
});

test('vector maps are listed apart, where Erevos 3.0.0-rc.10 never looks', () => {
  const good = { id: 'greece', names: { en: 'Greece', el: 'Ελλάδα' }, url: '/maps/greece-20261207.pmtiles', size: 10, sha256: 'a'.repeat(64), bounds: [19, 34, 30, 42], minZoom: 0, maxZoom: 15, format: 'mvt', schema: 'protomaps-4', built: '2026-12-07' };
  const list = JSON.stringify({ vector: [good, { ...good, id: 'other', format: 'raster' }, { ...good, id: 'away', url: 'https://elsewhere.example/x.pmtiles' }] });
  assert.deepEqual(readOffers(list).map((o) => o.id), ['greece'], 'only of shapes, only from Erevos\'s server');
  // The same id under both is taken once, the first.
  const both = readOffers(JSON.stringify({ maps: [{ ...good, url: '/maps/old.pmtiles' }], vector: [good] }));
  assert.equal(both.length, 1);
  assert.ok(both[0].url.endsWith('/maps/old.pmtiles'));
  // What rc.10 reads of the same list: its "maps", here none.
  const rc10 = (JSON.parse(list) as { maps?: unknown[] }).maps ?? [];
  assert.equal(rc10.length, 0);
});
