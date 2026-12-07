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
export type Paint = { d: string; fill?: string; stroke?: string; width?: number; dash?: string };
/** A name: where (tile units), its words, size in screen points, colour and the halo around it. */
export type Label = { x: number; y: number; text: string; size: number; color: string; halo: string; bold?: boolean; rank: number };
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
};

/** The layers drawn: the others in a tile are passed over as it is read. */
export const DRAWN = new Set(['earth', 'landcover', 'landuse', 'water', 'buildings', 'roads', 'boundaries', 'places', 'pois']);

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
function roadWidth(kind: string, z: number): number {
  if (kind === 'highway') return z < 6 ? 0 : z < 9 ? 1 : z < 12 ? 1.8 : z < 15 ? 3 : 5;
  if (kind === 'major_road') return z < 8 ? 0 : z < 11 ? 0.8 : z < 14 ? 1.8 : 3.5;
  if (kind === 'minor_road') return z < 12 ? 0 : z < 14 ? 1 : z < 16 ? 2 : 3;
  if (kind === 'path' || kind === 'other') return z < 12 ? 0 : z < 15 ? 1 : 1.5;
  return 0;
}

/**
 * How tile (z) is drawn: its ground, its paints in order, and its names (only those whose place is
 * inside it, so one at an edge is not drawn twice, in two tiles). `dark` for the dark look.
 */
export function drawTile(layers: Layer[], z: number, lang: string, dark: boolean): Drawing {
  const p = dark ? DARK : LIGHT;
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
  if (z >= 14) for (const s of shapes('buildings')) if (s.type === 3) fill('buildings', pathOf(s));

  // Roads: the outlines of the larger ones first, then all of them, the larger over the smaller.
  const roads: { kind: string; width: number; d: string; rail: boolean }[] = [];
  for (const s of shapes('roads')) {
    if (s.type !== 2) continue;
    const kind = str(s.props.kind) ?? '';
    const rail = kind === 'rail';
    const width = rail ? (z >= 10 ? 1 : 0) : roadWidth(kind, z);
    if (width > 0) roads.push({ kind, width, d: pathOf(s), rail });
  }
  const RANK = ['path', 'other', 'minor_road', 'major_road', 'highway'];
  roads.sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind));
  for (const r of roads) if (!r.rail && r.kind !== 'path' && r.kind !== 'other' && r.width >= 1.5) add(`casing:${r.kind}:${r.width}`, { stroke: p.casing, width: r.width + 1.2 }, r.d);
  for (const r of roads) {
    if (r.rail) add('rail', { stroke: p.railway, width: r.width, dash: '4 3' }, r.d);
    else if (r.kind === 'path' || r.kind === 'other') add(`path:${r.width}`, { stroke: p.path, width: r.width, dash: '3 2' }, r.d);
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
  if (z >= 11) {
    const poisExtent = extentOf('pois');
    for (const s of shapes('pois')) {
      if (s.type !== 1 || !s.lines[0] || str(s.props.kind) !== 'peak') continue;
      const [x, y] = s.lines[0];
      if (!inside(x, y, poisExtent)) continue;
      const name = nameOf(s.props, lang);
      const ele = num(s.props.elevation);
      const text = [name, ele !== undefined && ele > 0 ? `${Math.round(ele)} m` : undefined].filter(Boolean).join(' ');
      if (text) labels.push({ x, y, text: `▲ ${text}`, size: 10, color: p.peak, halo: p.cityHalo, rank: 10 + (ele ?? 0) / 1000 });
    }
  }
  // The larger names first, and none over another one: what is left over stays unnamed here.
  labels.sort((a, b) => b.rank - a.rank);
  const kept: Label[] = [];
  const scale = 256 / placesExtent;
  for (const label of labels) {
    const w = (label.text.length * label.size * 0.6) / scale / 2;
    const h = (label.size * 0.8) / scale;
    if (kept.some((k) => Math.abs(k.x - label.x) < w + (k.text.length * k.size * 0.6) / scale / 2 && Math.abs(k.y - label.y) < h + (k.size * 0.8) / scale)) continue;
    kept.push(label);
    if (kept.length >= 24) break;
  }
  return { ground: p.ground, paints: order.map((key) => groups.get(key)!), labels: kept };
}
