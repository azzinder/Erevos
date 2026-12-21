// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Layer, Shape, Value } from './mvt';

// How a tile of a vector map (lib/mvt.ts) is drawn (components/offline-map.tsx): what of its layers
// shows at a zoom, in which colours, in order from the ground up: the land, woods and parks, water,
// buildings, roads and paths, borders, then the names of places and of peaks. The layers and their
// kinds are those of the OpenStreetMap maps built by Protomaps (basemap layers 4); the colours are
// close to their own light and dark ones. Shapes of a kind are joined in one path, so a tile is a few
// dozen drawings, not thousands.

/** One drawing: a path in the tile's units; filled, or a line `width` screen points wide. */
export type Paint = { d: string; fill?: string; stroke?: string; width?: number; dash?: string; opacity?: number };
/**
 * A name: where (tile units), its words, size in screen points, colour and the halo around it;
 * a street's turned along it, `angle` degrees (clockwise, never upside down).
 */
export type Label = { x: number; y: number; text: string; size: number; color: string; halo: string; bold?: boolean; rank: number; angle?: number };

/**
 * How the map looks, as the owner chose (#259): as it is, for walking (paths and peaks stand out,
 * paths from further out), or plain grey, the colours left out but water's.
 */
export type MapLook = 'standard' | 'hiking' | 'grey';
export const MAP_LOOKS: readonly MapLook[] = ['standard', 'hiking', 'grey'];
export type Drawing = { ground: string; paints: Paint[]; labels: Label[] };

type Palette = {
  ground: string;
  water: string;
  park: string;
  wood: string;
  scrub: string;
  glacier: string;
  sand: string;
  urban: string;
  farmland: string;
  barren: string;
  hospital: string;
  industrial: string;
  school: string;
  aerodrome: string;
  pedestrian: string;
  buildings: string;
  casing: string;
  highway: string;
  major: string;
  minor: string;
  path: string;
  railway: string;
  boundaries: string;
  city: string;
  cityHalo: string;
  subplace: string;
  state: string;
  country: string;
  peak: string;
  contour: string;
  contourText: string;
};

const LIGHT: Palette = {
  ground: '#e2dfda',
  water: '#80deea',
  park: '#9cd3b4',
  wood: '#a0d9a0',
  scrub: '#99d2bb',
  glacier: '#f4f4f4',
  sand: '#e2e0d7',
  urban: '#e6e6e6',
  farmland: '#d8efd2',
  barren: '#fff3d7',
  hospital: '#e4dad9',
  industrial: '#d1dde1',
  school: '#e4ded7',
  aerodrome: '#dadbdf',
  pedestrian: '#e3e0d4',
  buildings: '#cccccc',
  casing: '#c8c8c8',
  highway: '#ffffff',
  major: '#ffffff',
  minor: '#ffffff',
  path: '#8c7a6b',
  railway: '#a7b1b3',
  boundaries: '#9a9a9a',
  city: '#4a4a4a',
  cityHalo: '#f2f2f2',
  subplace: '#7f7f7f',
  state: '#9f9f9f',
  country: '#8a8a8a',
  peak: '#6b4f3a',
  contour: '#b8916c',
  contourText: '#8a6646',
};

const DARK: Palette = {
  ground: '#1f1f1f',
  water: '#31353f',
  park: '#192a24',
  wood: '#1c2a22',
  scrub: '#222323',
  glacier: '#2b2b2b',
  sand: '#212123',
  urban: '#1c1c1c',
  farmland: '#1f2420',
  barren: '#262624',
  hospital: '#252424',
  industrial: '#222222',
  school: '#262323',
  aerodrome: '#1e1e1e',
  pedestrian: '#1e1e1e',
  buildings: '#111111',
  casing: '#141414',
  highway: '#4f4f4f',
  major: '#444444',
  minor: '#383838',
  path: '#8a7a6c',
  railway: '#555555',
  boundaries: '#5b6374',
  city: '#a0a0a0',
  cityHalo: '#1a1a1a',
  subplace: '#6a6a6a',
  state: '#5a5a5a',
  country: '#7a7a7a',
  peak: '#b49a86',
  contour: '#6e5a48',
  contourText: '#a08670',
};

// Plain: greys only, but the water, and the roads white over them.
const GREY_LIGHT: Palette = {
  ...LIGHT,
  ground: '#ececec',
  water: '#c4d7e0',
  park: '#dcdcdc',
  wood: '#d6d6d6',
  scrub: '#e0e0e0',
  glacier: '#f6f6f6',
  sand: '#e8e8e8',
  urban: '#e4e4e4',
  farmland: '#e6e6e6',
  barren: '#ededed',
  hospital: '#e2e2e2',
  industrial: '#dedede',
  school: '#e2e2e2',
  aerodrome: '#e0e0e0',
  pedestrian: '#e6e6e6',
  buildings: '#d2d2d2',
  path: '#9a9a9a',
  peak: '#6a6a6a',
  contour: '#b4b4b4',
  contourText: '#7a7a7a',
};
const GREY_DARK: Palette = {
  ...DARK,
  sand: '#222222',
  barren: '#252525',
  school: '#252525',
  hospital: '#242424',
  boundaries: '#5e5e5e',
  water: '#2c3238',
  park: '#222222',
  wood: '#232323',
  scrub: '#222222',
  farmland: '#212121',
  path: '#7a7a7a',
  peak: '#9a9a9a',
  contour: '#4a4a4a',
  contourText: '#8a8a8a',
};
// For walking: paths red and plain to see, peaks darker.
const HIKING_LIGHT: Palette = { ...LIGHT, path: '#c0392b', peak: '#5a3a22', contour: '#a87a52' };
const HIKING_DARK: Palette = { ...DARK, path: '#e5735f', peak: '#d0b49c', contour: '#8a6e56' };

function paletteOf(look: MapLook, dark: boolean): Palette {
  if (look === 'grey') return dark ? GREY_DARK : GREY_LIGHT;
  if (look === 'hiking') return dark ? HIKING_DARK : HIKING_LIGHT;
  return dark ? DARK : LIGHT;
}

/** The layers drawn: the others in a tile are passed over as it is read. */
export const DRAWN = new Set(['earth', 'landcover', 'landuse', 'water', 'buildings', 'roads', 'boundaries', 'places', 'pois']);
/** The layers of a map of the lie of the land (#259; deploy/maps/terrain.py). */
export const TERRAIN = new Set(['shade', 'contour']);

const PARK = new Set(['national_park', 'park', 'cemetery', 'protected_area', 'nature_reserve', 'forest', 'golf_course']);
const LANDUSE: Record<string, keyof Palette> = {
  wood: 'wood',
  scrub: 'scrub',
  grassland: 'scrub',
  grass: 'scrub',
  glacier: 'glacier',
  sand: 'sand',
  beach: 'sand',
  hospital: 'hospital',
  industrial: 'industrial',
  school: 'school',
  university: 'school',
  college: 'school',
  aerodrome: 'aerodrome',
  pedestrian: 'pedestrian',
  residential: 'urban',
};
const LANDCOVER: Record<string, keyof Palette> = { grassland: 'scrub', barren: 'barren', urban_area: 'urban', farmland: 'farmland', glacier: 'glacier', scrub: 'scrub', forest: 'wood' };

/** A shape's lines as a path; areas closed. */
function pathOf(shape: Shape): string {
  let d = '';
  for (const line of shape.lines) {
    if (line.length < 4) continue;
    d += `M${line[0]} ${line[1]}`;
    for (let n = 2; n < line.length; n += 2) d += `L${line[n]} ${line[n + 1]}`;
    if (shape.type === 3) d += 'Z';
  }
  return d;
}

const str = (v: Value | undefined) => (typeof v === 'string' ? v : undefined);
const num = (v: Value | undefined) => (typeof v === 'number' ? v : undefined);

/** A shape's name in a language, or its own; none longer than 40 letters. */
export function nameOf(props: Record<string, Value>, lang: string): string | undefined {
  const name = str(props[`name:${lang}`]) ?? str(props.name);
  return name && name.length <= 40 ? name : undefined;
}

/** How wide a road is drawn at a zoom, in screen points (0: not drawn). */
function roadWidth(kind: string, z: number, look: MapLook = 'standard'): number {
  // For walking, paths from a step further out, and wider.
  if (look === 'hiking' && (kind === 'path' || kind === 'other')) return z < 11 ? 0 : z < 14 ? 1.6 : 2.2;
  if (kind === 'highway') return z < 6 ? 0 : z < 9 ? 1 : z < 12 ? 1.8 : z < 15 ? 3 : 5;
  if (kind === 'major_road') return z < 8 ? 0 : z < 11 ? 0.8 : z < 14 ? 1.8 : 3.5;
  if (kind === 'minor_road') return z < 12 ? 0 : z < 14 ? 1 : z < 16 ? 2 : 3;
  if (kind === 'path' || kind === 'other') return z < 12 ? 0 : z < 15 ? 1 : 1.5;
  return 0;
}

/**
 * How tile (z) is drawn: its ground, its paints in order, and its names (only those whose place is
 * inside it, so one at an edge is not drawn twice, in two tiles). `dark` for the dark look, `look`
 * as the owner chose.
 */
export function drawTile(layers: Layer[], z: number, lang: string, dark: boolean, look: MapLook = 'standard'): Drawing {
  const p = paletteOf(look, dark);
  const byName = new Map(layers.map((l) => [l.name, l]));
  const groups = new Map<string, Paint>();
  const order: string[] = [];
  const add = (key: string, style: Omit<Paint, 'd'>, d: string) => {
    if (!d) return;
    const held = groups.get(key);
    if (held) held.d += d;
    else {
      groups.set(key, { ...style, d });
      order.push(key);
    }
  };
  const fill = (key: keyof Palette, d: string) => add(`fill:${key}`, { fill: p[key] }, d);
  const shapes = (name: string) => byName.get(name)?.shapes ?? [];

  // The land, and what covers it far out.
  for (const s of shapes('earth')) if (s.type === 3) fill('ground', pathOf(s));
  if (z <= 7)
    for (const s of shapes('landcover')) {
      const key = LANDCOVER[str(s.props.kind) ?? ''];
      if (s.type === 3 && key) fill(key, pathOf(s));
    }
  for (const s of shapes('landuse')) {
    if (s.type !== 3) continue;
    const kind = str(s.props.kind) ?? '';
    const key: keyof Palette | undefined = PARK.has(kind) ? (kind === 'forest' ? 'wood' : 'park') : LANDUSE[kind];
    if (key) fill(key, pathOf(s));
  }
  // Water: lakes and the sea, then rivers and streams as lines.
  for (const s of shapes('water')) {
    if (s.type === 3) fill('water', pathOf(s));
    else if (s.type === 2) {
      const kind = str(s.props.kind);
      const width = kind === 'river' ? (z < 10 ? 0.8 : z < 14 ? 1.5 : 3) : z >= 12 ? (z < 15 ? 0.7 : 1.2) : 0;
      if (width > 0) add(`water:${width}`, { stroke: p.water, width }, pathOf(s));
    }
  }
  // The lie of the land, when a map of it is kept (#259): slopes shaded, then lines of one height.
  const SHADE: Record<string, { fill: string; opacity: number }> = dark
    ? { darker: { fill: '#000000', opacity: 0.28 }, dark: { fill: '#000000', opacity: 0.13 }, light: { fill: '#ffffff', opacity: 0.04 } }
    : { darker: { fill: '#000000', opacity: 0.13 }, dark: { fill: '#000000', opacity: 0.06 }, light: { fill: '#ffffff', opacity: 0.16 } };
  for (const s of shapes('shade')) {
    const kind = str(s.props.kind) ?? '';
    if (s.type === 3 && SHADE[kind]) add(`shade:${kind}`, SHADE[kind], pathOf(s));
  }
  // From zoom 14 every line (20 m apart); at 12 and 13 every 100 m; further out the tile's own.
  const every = z >= 14 ? 20 : z >= 12 ? 100 : 0;
  const contours = shapes('contour').filter((s) => s.type === 2 && (every === 0 || (num(s.props.ele) ?? 1) % every === 0));
  const indexed = (s: Shape) => (num(s.props.ele) ?? 1) % (every === 0 ? 1000 : every * 5) === 0;
  for (const s of contours) {
    const index = indexed(s);
    const strong = look === 'hiking' ? 1.3 : 1;
    add(`contour:${index ? 1 : 0}`, { stroke: p.contour, width: (index ? 0.9 : 0.45) * strong, opacity: index ? 0.9 : 0.7 }, pathOf(s));
  }
  if (z >= 14) for (const s of shapes('buildings')) if (s.type === 3) fill('buildings', pathOf(s));

  // Roads: the outlines of the larger ones first, then all of them, the larger over the smaller.
  const roads: { kind: string; width: number; d: string; rail: boolean }[] = [];
  for (const s of shapes('roads')) {
    if (s.type !== 2) continue;
    const kind = str(s.props.kind) ?? '';
    const rail = kind === 'rail';
    const width = rail ? (z >= 10 ? 1 : 0) : roadWidth(kind, z, look);
    if (width > 0) roads.push({ kind, width, d: pathOf(s), rail });
  }
  const RANK = ['path', 'other', 'minor_road', 'major_road', 'highway'];
  roads.sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind));
  for (const r of roads) if (!r.rail && r.kind !== 'path' && r.kind !== 'other' && r.width >= 1.5) add(`casing:${r.kind}:${r.width}`, { stroke: p.casing, width: r.width + 1.2 }, r.d);
  for (const r of roads) {
    if (r.rail) add('rail', { stroke: p.railway, width: r.width, dash: '4 3' }, r.d);
    else if (r.kind === 'path' || r.kind === 'other') add(`path:${r.width}`, { stroke: p.path, width: r.width, dash: look === 'hiking' ? '5 2' : '3 2' }, r.d);
    else add(`road:${r.kind}:${r.width}`, { stroke: r.kind === 'highway' ? p.highway : r.kind === 'major_road' ? p.major : p.minor, width: r.width }, r.d);
  }
  for (const s of shapes('boundaries')) {
    if (s.type !== 2) continue;
    const country = (num(s.props.kind_detail) ?? 4) <= 2 || str(s.props.kind) === 'country';
    if (country) add('border:country', { stroke: p.boundaries, width: 1.2, dash: '6 3' }, pathOf(s));
    else if (z >= 6) add('border:region', { stroke: p.boundaries, width: 0.6, dash: '3 3' }, pathOf(s));
  }

  // Names: of places, then of peaks, each only where its point is inside this tile.
  const labels: Label[] = [];
  const extentOf = (name: string) => byName.get(name)?.extent ?? 4096;
  const inside = (x: number, y: number, extent: number) => x >= 0 && y >= 0 && x < extent && y < extent;
  const placesExtent = extentOf('places');
  for (const s of shapes('places')) {
    if (s.type !== 1 || !s.lines[0]) continue;
    const [x, y] = s.lines[0];
    if (!inside(x, y, placesExtent)) continue;
    const text = nameOf(s.props, lang);
    if (!text) continue;
    const kind = str(s.props.kind);
    const rank = num(s.props.population_rank) ?? 0;
    const minZoom = num(s.props.min_zoom) ?? 0;
    if (minZoom > z + 1) continue;
    if (kind === 'country' && z <= 7) labels.push({ x, y, text, size: 12, color: p.country, halo: p.cityHalo, bold: true, rank: 100 + rank });
    else if (kind === 'region' && z >= 5 && z <= 9) labels.push({ x, y, text, size: 11, color: p.state, halo: p.cityHalo, rank: 80 + rank });
    else if (kind === 'locality') labels.push({ x, y, text, size: rank >= 10 ? 14 : rank >= 7 ? 12.5 : 11, color: p.city, halo: p.cityHalo, bold: rank >= 9, rank: 50 + rank });
    else if ((kind === 'neighbourhood' || kind === 'macrohood') && z >= 13) labels.push({ x, y, text, size: 10, color: p.subplace, halo: p.cityHalo, rank: 20 + rank });
  }
  if (z >= (look === 'hiking' ? 10 : 11)) {
    const poisExtent = extentOf('pois');
    for (const s of shapes('pois')) {
      if (s.type !== 1 || !s.lines[0] || str(s.props.kind) !== 'peak') continue;
      const [x, y] = s.lines[0];
      if (!inside(x, y, poisExtent)) continue;
      const name = nameOf(s.props, lang);
      const ele = num(s.props.elevation);
      const text = [name, ele !== undefined && ele > 0 ? `${Math.round(ele)} m` : undefined].filter(Boolean).join(' ');
      if (text) labels.push({ x, y, text: `▲ ${text}`, size: look === 'hiking' ? 11 : 10, color: p.peak, halo: p.cityHalo, bold: look === 'hiking', rank: (look === 'hiking' ? 40 : 10) + (ele ?? 0) / 1000 });
    }
  }
  labels.push(...streetNames(shapes('roads'), extentOf('roads'), z, lang, p, look));
  if (z >= 12) labels.push(...heightNames(contours.filter(indexed), extentOf('contour'), p));
  // The larger names first, and none over another one: what is left over stays unnamed here.
  labels.sort((a, b) => b.rank - a.rank);
  const kept: Label[] = [];
  const scale = 256 / placesExtent;
  // Half the room a name takes each way, in tile units; a turned one, the box around it.
  const half = (l: Label) => {
    const w = (l.text.length * l.size * 0.6) / scale / 2;
    const h = (l.size * 0.8) / scale;
    if (!l.angle) return { w, h };
    const a = (l.angle * Math.PI) / 180;
    const c = Math.abs(Math.cos(a));
    const s = Math.abs(Math.sin(a));
    return { w: w * c + h * s, h: w * s + h * c };
  };
  const room: { w: number; h: number }[] = [];
  for (const label of labels) {
    const own = half(label);
    if (kept.some((k, i) => Math.abs(k.x - label.x) < own.w + room[i].w && Math.abs(k.y - label.y) < own.h + room[i].h)) continue;
    kept.push(label);
    room.push(own);
    if (kept.length >= 32) break;
  }
  return { ground: p.ground, paints: order.map((key) => groups.get(key)!), labels: kept };
}

/** The kinds of road named, and from which zoom: the larger from further out. */
const NAMED: Record<string, { from: number; size: number; rank: number }> = {
  highway: { from: 12, size: 10, rank: 36 },
  major_road: { from: 13, size: 10, rank: 34 },
  minor_road: { from: 15, size: 9.5, rank: 30 },
  path: { from: 15, size: 9, rank: 26 },
  other: { from: 16, size: 9, rank: 24 },
  // Heights on the lines of the lie of the land (heightNames).
  contour: { from: 0, size: 8.5, rank: 15 },
};

/**
 * The names of streets and roads in a tile (#259): each written once, along the longest stretch of
 * it that goes on the same way (within 20°) and that its name fits on, at that piece's middle and turned with it, never upside down.
 * A road whose pieces are all too short for its name stays unnamed. A highway with no name has its
 * number (`ref`, as A1).
 */
export function streetNames(roads: Shape[], extent: number, z: number, lang: string, p: { city: string; cityHalo: string; path: string }, look: MapLook = 'standard', turnMost = 20): Label[] {
  const scale = 256 / extent;
  const best = new Map<string, { label: Label; room: number }>();
  for (const s of roads) {
    if (s.type !== 2) continue;
    const kind = str(s.props.kind) ?? '';
    const named = NAMED[kind];
    if (!named || z < named.from - (look === 'hiking' && (kind === 'path' || kind === 'other') ? 1 : 0)) continue;
    const text = nameOf(s.props, lang) ?? (kind === 'highway' ? str(s.props.ref) : undefined);
    if (!text) continue;
    const wide = (text.length * named.size * 0.6) / scale;
    for (const line of s.lines) {
      // Runs of pieces that go on the same way, within 20°, each as one straight stretch: a
      // street is drawn as many short pieces.
      let start = 0;
      while (start + 3 < line.length) {
        const way = Math.atan2(line[start + 3] - line[start + 1], line[start + 2] - line[start]);
        let end = start + 2;
        while (end + 3 < line.length) {
          const next = Math.atan2(line[end + 3] - line[end + 1], line[end + 2] - line[end]);
          let turn = Math.abs(next - way);
          if (turn > Math.PI) turn = 2 * Math.PI - turn;
          if (turn > (turnMost * Math.PI) / 180) break;
          end += 2;
        }
        const [x0, y0, x1, y1] = [line[start], line[start + 1], line[end], line[end + 1]];
        start = end;
        const room = Math.hypot(x1 - x0, y1 - y0);
        if (room < wide * 1.1) continue;
        const x = (x0 + x1) / 2;
        const y = (y0 + y1) / 2;
        if (x < 0 || y < 0 || x >= extent || y >= extent) continue;
        const held = best.get(text);
        if (held && held.room >= room) continue;
        let angle = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
        if (angle > 90) angle -= 180;
        else if (angle < -90) angle += 180;
        const path = kind === 'path' || kind === 'other';
        best.set(text, { room, label: { x, y, text, size: named.size, color: path ? p.path : p.city, halo: p.cityHalo, rank: named.rank, angle: Math.round(angle * 10) / 10 } });
      }
    }
  }
  return [...best.values()].map((b) => b.label);
}

/**
 * The heights written on the lines given (those that carry them, every fifth), once per height in a
 * tile, along the longest stretch of the line that goes on one way, within 35° (#259).
 */
export function heightNames(lines: Shape[], extent: number, p: { contourText: string; cityHalo: string }): Label[] {
  const named = lines
    .filter((s) => s.type === 2 && typeof num(s.props.ele) === 'number')
    .map((s) => ({ ...s, props: { ...s.props, kind: 'contour', name: `${Math.round(num(s.props.ele)!)} m` } }));
  return streetNames(named, extent, 99, 'xx', { city: p.contourText, cityHalo: p.cityHalo, path: p.contourText }, 'standard', 35);
}

/**
 * A tile of another map (the lie of the land, kept to zoom 12) put in the place of a tile `k` zooms
 * further in, the `ox`-th across and `oy`-th down inside it: every place scaled by 2^k and moved,
 * and only what reaches into that tile kept, lines cut where they leave it and areas cut to it.
 */
export function zoomedIn(layers: Layer[], k: number, ox: number, oy: number): Layer[] {
  if (k === 0) return layers;
  const f = 2 ** k;
  return layers.map((layer) => {
    const e = layer.extent;
    const m = e / 16;
    const lo = -m;
    const hi = e + m;
    const move = (line: number[]) => line.map((v, i) => v * f - (i % 2 === 0 ? ox : oy) * e);
    const shapes: Shape[] = [];
    for (const shape of layer.shapes) {
      const lines: number[][] = [];
      for (const raw of shape.lines) {
        const line = move(raw);
        if (shape.type === 3) {
          const cut = clipRing(line, lo, hi);
          if (cut.length >= 6) lines.push(cut);
        } else if (shape.type === 2) lines.push(...clipLine(line, lo, hi));
        else if (line[0] >= lo && line[0] <= hi && line[1] >= lo && line[1] <= hi) lines.push(line);
      }
      if (lines.length > 0) shapes.push({ ...shape, lines });
    }
    return { ...layer, shapes };
  });
}

/** The pieces of a line that reach into the square lo..hi, each kept whole (the drawing cuts them). */
function clipLine(line: number[], lo: number, hi: number): number[][] {
  const reaches = (i: number) =>
    Math.max(line[i], line[i + 2]) >= lo && Math.min(line[i], line[i + 2]) <= hi && Math.max(line[i + 1], line[i + 3]) >= lo && Math.min(line[i + 1], line[i + 3]) <= hi;
  const out: number[][] = [];
  let run: number[] = [];
  for (let i = 0; i + 3 < line.length; i += 2) {
    if (reaches(i)) {
      if (run.length === 0) run.push(line[i], line[i + 1]);
      run.push(line[i + 2], line[i + 3]);
    } else if (run.length > 0) {
      out.push(run);
      run = [];
    }
  }
  if (run.length >= 4) out.push(run);
  return out.filter((r) => r.length >= 4);
}

/** An area's ring cut to the square lo..hi (Sutherland-Hodgman, one side at a time). */
function clipRing(ring: number[], lo: number, hi: number): number[] {
  let pts: [number, number][] = [];
  for (let i = 0; i + 1 < ring.length; i += 2) pts.push([ring[i], ring[i + 1]]);
  const sides: [(p: [number, number]) => boolean, (a: [number, number], b: [number, number]) => [number, number]][] = [
    [(p) => p[0] >= lo, (a, b) => [lo, a[1] + ((b[1] - a[1]) * (lo - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= hi, (a, b) => [hi, a[1] + ((b[1] - a[1]) * (hi - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= lo, (a, b) => [a[0] + ((b[0] - a[0]) * (lo - a[1])) / (b[1] - a[1]), lo]],
    [(p) => p[1] <= hi, (a, b) => [a[0] + ((b[0] - a[0]) * (hi - a[1])) / (b[1] - a[1]), hi]],
  ];
  for (const [isIn, cross] of sides) {
    if (pts.length === 0) break;
    const next: [number, number][] = [];
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i];
      const prev = pts[(i + pts.length - 1) % pts.length];
      if (isIn(cur)) {
        if (!isIn(prev)) next.push(cross(prev, cur));
        next.push(cur);
      } else if (isIn(prev)) next.push(cross(prev, cur));
    }
    pts = next;
  }
  return pts.flatMap(([x, y]) => [Math.round(x), Math.round(y)]);
}
