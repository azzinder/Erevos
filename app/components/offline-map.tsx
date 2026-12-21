// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, PanResponder, Pressable, Text as Words, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { toBase64 } from '../lib/crypto';
import { lang, t } from '../lib/i18n';
import { keptMaps, mapFor, mapLook, onMapsChange, openMap, openMaps, terrainFor, type KeptMap } from '../lib/maps';
import { readTile } from '../lib/mvt';
import { placeOf, tileOf, type MapFile } from '../lib/pmtiles';
import { DRAWN, drawTile, TERRAIN, zoomedIn, type Drawing, type MapLook } from '../lib/vector-draw';
import { radius, space } from '../theme/colors';
import { useColors, useTheme } from '../theme/context';
import { Text } from './ui';

// A map with no internet (lib/maps.ts): the kept map's pictures around the places shown, moved by
// a finger and brought nearer or further with + and −; each place a dot with its letter, and the
// way a contact went as smaller dots. With no map kept for there, the places alone, on a plain
// ground with north up, so how far and which way still shows. A map of shapes (vector tiles) is
// drawn here from them (lib/vector-draw.ts), nearer than its tiles go by drawing a part of one larger.

/** A place on the map: where, its letter or two, its colour; `faint` for the way it went. */
export type MapPoint = { lat: number; lon: number; label?: string; color: string; faint?: boolean };

const TILE = 256;
const MIN_ZOOM = 3;
/** How much nearer than its tiles a map of shapes is drawn. */
const BEYOND = 3;

/** The zoom at which every point fits a width and height, at most `most`. */
export function fitZoom(points: { lat: number; lon: number }[], width: number, height: number, most: number): number {
  if (points.length < 2) return Math.min(most, 15);
  for (let z = most; z > MIN_ZOOM; z--) {
    const at = points.map((p) => tileOf(p.lat, p.lon, z));
    const wide = (Math.max(...at.map((p) => p.x)) - Math.min(...at.map((p) => p.x))) * TILE;
    const high = (Math.max(...at.map((p) => p.y)) - Math.min(...at.map((p) => p.y))) * TILE;
    if (wide <= width * 0.8 && high <= height * 0.8) return z;
  }
  return MIN_ZOOM;
}

function TileImage({ map, z, x, y, left, top }: { map: KeptMap; z: number; x: number; y: number; left: number; top: number }) {
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const n = 2 ** z;
    const wrapped = ((x % n) + n) % n;
    if (y < 0 || y >= n) return;
    openMap(map.id)
      .then((file) => file.tile(z, wrapped, y))
      .then((tile) => {
        if (live && tile && tile.type !== 'mvt') setUri(`data:image/${tile.type};base64,${toBase64(tile.bytes)}`);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [map.id, z, x, y]);
  if (!uri) return null;
  return <Image source={{ uri }} style={{ position: 'absolute', left, top, width: TILE, height: TILE }} fadeDuration={0} />;
}

// Tiles of shapes drawn, the newest few held: a tile drawn nearer is a part of one, drawn again.
const drawings = new Map<string, Promise<Drawing | null>>();
function drawingOf(map: KeptMap, file: MapFile, z: number, x: number, y: number, dark: boolean, look: MapLook, land: Land | null): Promise<Drawing | null> {
  const key = `${map.id}/${land?.id ?? ''}/${z}/${x}/${y}/${dark ? 'd' : 'l'}/${look}/${lang()}`;
  const held = drawings.get(key);
  if (held) return held;
  const made = Promise.all([file.tile(z, x, y), landOf(land, z, x, y)]).then(([tile, more]) => (tile && tile.type === 'mvt' ? drawTile([...readTile(tile.bytes, DRAWN), ...more], z, lang(), dark, look) : null));
  made.catch(() => drawings.delete(key));
  if (drawings.size >= 48) drawings.delete(drawings.keys().next().value!);
  drawings.set(key, made);
  return made;
}

/** A kept lie of the land (#259), opened: its id, and its file. */
type Land = { id: string; file: MapFile };

/**
 * The lie of the land under a tile of the map: its own tile at that zoom, or, nearer in than it
 * goes (zoom 12), the part of its nearest tile, made the tile's size. None further out than zoom 8,
 * or when it cannot be read: the map is drawn without it.
 */
async function landOf(land: Land | null, z: number, x: number, y: number) {
  if (!land) return [];
  const top = land.file.header.maxZoom;
  if (z < land.file.header.minZoom) return [];
  const from = Math.min(z, top);
  const k = z - from;
  try {
    const tile = await land.file.tile(from, x >> k, y >> k);
    if (!tile || tile.type !== 'mvt') return [];
    return zoomedIn(readTile(tile.bytes, TERRAIN), k, x - ((x >> k) << k), y - ((y >> k) << k));
  } catch {
    return [];
  }
}

function VectorTile({ map, file, z, x, y, left, top, dark, look, land }: { map: KeptMap; file: MapFile; z: number; x: number; y: number; left: number; top: number; dark: boolean; look: MapLook; land: Land | null }) {
  const [drawing, setDrawing] = useState<Drawing | null>(null);
  const n = 2 ** z;
  const wrapped = ((x % n) + n) % n;
  // The map's own tile that has this one, and which part of it this is.
  const from = Math.min(z, file.header.maxZoom);
  const parts = 2 ** (z - from);
  const sx = Math.floor(wrapped / parts);
  const sy = Math.floor(y / parts);
  useEffect(() => {
    let live = true;
    setDrawing(null);
    if (y < 0 || y >= n || from < file.header.minZoom) return;
    drawingOf(map, file, from, sx, sy, dark, look, land)
      .then((made) => {
        if (live) setDrawing(made);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [map.id, file, from, sx, sy, dark, look, land]);
  // Drawn once for its tile: moving the map moves it, never draws it again.
  const drawn = useMemo(() => {
    if (!drawing) return null;
    const extent = 4096;
    const size = extent / parts;
    const vx = (wrapped - sx * parts) * size;
    const vy = (y - sy * parts) * size;
    // Widths are in screen points, the drawing in the tile's units.
    const unit = size / TILE;
    return (
      <>
        <Svg width={TILE} height={TILE} viewBox={`${vx} ${vy} ${size} ${size}`} style={{ backgroundColor: drawing.ground }}>
          {drawing.paints.map((paint, i) =>
            paint.fill ? (
              <Path key={i} d={paint.d} fill={paint.fill} fillRule="evenodd" />
            ) : (
              <Path
                key={i}
                d={paint.d}
                fill="none"
                stroke={paint.stroke}
                strokeWidth={(paint.width ?? 1) * unit}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={paint.dash ? paint.dash.split(' ').map((v) => Number(v) * unit) : undefined}
              />
            ),
          )}
        </Svg>
        {drawing.labels
          .filter((l) => l.x >= vx && l.x < vx + size && l.y >= vy && l.y < vy + size)
          .map((l, i) => (
            <View key={i} style={[styles.label, { left: (l.x - vx) / unit - 120, top: (l.y - vy) / unit - l.size * 0.7 }, l.angle ? { transform: [{ rotate: `${l.angle}deg` }] } : null]}>
              <Words numberOfLines={1} style={{ fontSize: l.size, fontWeight: l.bold ? '700' : '400', color: l.color, textShadowColor: l.halo, textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 } }}>
                {l.text}
              </Words>
            </View>
          ))}
      </>
    );
  }, [drawing, parts, wrapped, sx, sy, y]);
  if (!drawn) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left, top, width: TILE, height: TILE }}>
      {drawn}
    </View>
  );
}

/**
 * `given`: a map to draw instead of the one kept for there, as a map on the server read a piece at a
 * time to choose an area of it (app/map-area.tsx), from `start`; `onCenter` is told where the middle
 * is as the map moves, marked with a cross; `square` is drawn, as west, south, east, north.
 * `onPress`: a tap on the map, not a move of it, as a place's map in a chat opens whole (#258).
 * Moved by one finger, nearer or further by two (pinched or spread) or by its + and −.
 */
export function OfflineMap({ points, height = 260, given, start, onCenter, square, onPress }: { points: MapPoint[]; height?: number; given?: { map: KeptMap; file: MapFile }; start?: { lat: number; lon: number; zoom: number }; onCenter?: (at: { lat: number; lon: number }) => void; square?: [number, number, number, number]; onPress?: () => void }) {
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const main = points.filter((p) => !p.faint);
  const middle = main.length > 0 ? { lat: main.reduce((s, p) => s + p.lat, 0) / main.length, lon: main.reduce((s, p) => s + p.lon, 0) / main.length } : (points[0] ?? start);
  // The maps open with the space (lib/maps.ts): drawn again as they open or change.
  const [mapsTick, setMapsTick] = useState(0);
  useEffect(() => {
    void openMaps().catch(() => undefined);
    return onMapsChange(() => setMapsTick((n) => n + 1));
  }, []);
  const kept = useMemo(() => (middle && !given ? mapFor(middle.lat, middle.lon, keptMaps()) : null), [middle?.lat, middle?.lon, mapsTick, given]);
  const map = given?.map ?? kept;
  // A map of shapes is drawn here; one of pictures is shown as its pictures.
  const [shapes, setShapes] = useState<MapFile | null>(null);
  useEffect(() => {
    let live = true;
    setShapes(null);
    if (given) {
      if (given.file.header.type === 'mvt') setShapes(given.file);
    } else if (map)
      openMap(map.id)
        .then((file) => {
          if (live && file.header.type === 'mvt') setShapes(file);
        })
        .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [map?.id, mapsTick, given]);
  // The lie of the land kept for here (#259), opened, drawn into the map's tiles when there is one.
  const landMap = useMemo(() => (middle && !given ? terrainFor(middle.lat, middle.lon, keptMaps()) : null), [middle?.lat, middle?.lon, mapsTick, given]);
  const [land, setLand] = useState<Land | null>(null);
  useEffect(() => {
    let live = true;
    setLand(null);
    if (landMap)
      openMap(landMap.id)
        .then((file) => {
          if (live && file.header.type === 'mvt') setLand({ id: landMap.id, file });
        })
        .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [landMap?.id, mapsTick]);
  const dark = useTheme().scheme === 'dark';
  // As the owner chose (#259): drawn again when it changes, as the maps do.
  const look = mapLook();
  const most = map ? map.maxZoom + (shapes ? BEYOND : 0) : 16;
  const [zoom, setZoom] = useState<number | null>(null);
  const [center, setCenter] = useState<{ lat: number; lon: number } | null>(null);
  const z = zoom ?? (start && points.length === 0 ? start.zoom : width > 0 ? fitZoom(main.length > 0 ? main : points, width, height, most) : 12);
  const at = center ?? middle ?? { lat: 0, lon: 0 };
  useEffect(() => {
    onCenter?.(at);
  }, [at.lat, at.lon]);
  const mid = tileOf(at.lat, at.lon, z);
  // Where the finger started moving the map: the middle then, in tiles. Two fingers: how far apart
  // they were when the zoom last changed, each doubling or halving of it one step nearer or further.
  const moving = useRef<{ x: number; y: number } | null>(null);
  const pinch = useRef<{ apart: number } | null>(null);
  // Whether two fingers were on it since this touch began: then letting go is no tap.
  const two = useRef(false);
  const state = useRef({ mid, z, most, onPress });
  state.current = { mid, z, most, onPress };
  const pan = useMemo(
    () =>
      PanResponder.create({
        // Taken as the finger comes down, so a tap reaches a map that opens on one, and a map
        // filling a screen over the rest (components/place-map-full.tsx) moves at all: there, on a
        // Pixel, a map that waited for the finger to move neither moved nor pinched (#258).
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (e, g) => e.nativeEvent.touches.length >= 2 || Math.abs(g.dx) + Math.abs(g.dy) > 6,
        // Held while the finger is on it: a swipe across the map moves the map, not the screen back.
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          moving.current = { ...state.current.mid };
          pinch.current = null;
          two.current = false;
        },
        onPanResponderMove: (e, g) => {
          const touches = e.nativeEvent.touches;
          if (touches.length >= 2) {
            two.current = true;
            const apart = Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
            if (!pinch.current || pinch.current.apart <= 0) {
              pinch.current = { apart };
              return;
            }
            const ratio = apart / pinch.current.apart;
            const step = ratio >= 1.6 ? 1 : ratio <= 0.62 ? -1 : 0;
            const { z: now, most: top } = state.current;
            const next = Math.max(MIN_ZOOM, Math.min(top, now + step));
            if (step !== 0 && next !== now) {
              setCenter(placeOf(state.current.mid.x, state.current.mid.y, now));
              setZoom(next);
            }
            if (step !== 0) pinch.current = { apart };
            return;
          }
          // Back to one finger after two: it moves the map from where it is now.
          if (pinch.current) {
            pinch.current = null;
            moving.current = { x: state.current.mid.x + g.dx / TILE, y: state.current.mid.y + g.dy / TILE };
          }
          const from = moving.current;
          if (!from) return;
          setCenter(placeOf(from.x - g.dx / TILE, from.y - g.dy / TILE, state.current.z));
        },
        onPanResponderRelease: (_, g) => {
          const tapped = !two.current && Math.abs(g.dx) + Math.abs(g.dy) <= 6;
          moving.current = null;
          pinch.current = null;
          if (tapped) state.current.onPress?.();
        },
        onPanResponderTerminate: () => {
          moving.current = null;
          pinch.current = null;
        },
      }),
    [],
  );
  if (!middle) return null;
  const toScreen = (lat: number, lon: number) => {
    const p = tileOf(lat, lon, z);
    return { left: width / 2 + (p.x - mid.x) * TILE, top: height / 2 + (p.y - mid.y) * TILE };
  };
  const tiles: { x: number; y: number; left: number; top: number }[] = [];
  if (map && width > 0) {
    const x0 = Math.floor(mid.x - width / 2 / TILE);
    const x1 = Math.floor(mid.x + width / 2 / TILE);
    const y0 = Math.floor(mid.y - height / 2 / TILE);
    const y1 = Math.floor(mid.y + height / 2 / TILE);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) tiles.push({ x, y, left: width / 2 + (x - mid.x) * TILE, top: height / 2 + (y - mid.y) * TILE });
  }
  const zoomTo = (next: number) => {
    setCenter(at);
    setZoom(Math.max(MIN_ZOOM, Math.min(most, next)));
  };
  return (
    <View
      style={[styles.frame, { height, backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      {...pan.panHandlers}
    >
      {map && shapes && tiles.map((tile) => <VectorTile key={`${z}/${tile.x}/${tile.y}`} map={map} file={shapes} z={z} dark={dark} look={look} land={land} {...tile} />)}
      {map && !shapes && tiles.map((tile) => <TileImage key={`${z}/${tile.x}/${tile.y}`} map={map} z={z} {...tile} />)}
      {width > 0 &&
        points.map((p, n) => {
          const { left, top } = toScreen(p.lat, p.lon);
          const size = p.faint ? 6 : 22;
          return (
            <View
              key={n}
              pointerEvents="none"
              style={[styles.dot, { left: left - size / 2, top: top - size / 2, width: size, height: size, borderRadius: size / 2, backgroundColor: p.color, opacity: p.faint ? 0.6 : 1, borderWidth: p.faint ? 0 : 2 }]}
            >
              {!p.faint && p.label ? (
                <Text variant="caption" style={styles.letter}>
                  {p.label}
                </Text>
              ) : null}
            </View>
          );
        })}
      {width > 0 && square
        ? (() => {
            const a = toScreen(square[3], square[0]);
            const b = toScreen(square[1], square[2]);
            return <View pointerEvents="none" style={{ position: 'absolute', left: a.left, top: a.top, width: b.left - a.left, height: b.top - a.top, borderWidth: 2, borderColor: colors.primary }} />;
          })()
        : null}
      {width > 0 && onCenter ? (
        <View pointerEvents="none" style={[styles.cross, { left: width / 2 - 12, top: height / 2 - 12 }]}>
          <View style={{ position: 'absolute', left: 11, top: 0, width: 2, height: 24, backgroundColor: colors.danger }} />
          <View style={{ position: 'absolute', left: 0, top: 11, width: 24, height: 2, backgroundColor: colors.danger }} />
        </View>
      ) : null}
      <View style={styles.buttons}>
        {[
          ['+', z + 1],
          ['−', z - 1],
        ].map(([label, next]) => (
          <Pressable key={label} accessibilityRole="button" accessibilityLabel={label === '+' ? t('Nearer') : t('Further')} onPress={() => zoomTo(next as number)} style={[styles.button, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text>{label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={[styles.credit, { backgroundColor: colors.surface }]} pointerEvents="none">
        <Text variant="caption" tone="muted">
          {map ? (shapes ? `© OpenStreetMap, Protomaps${land ? ', Mapterhorn' : ''}` : '© OpenStreetMap') : t('No map kept for here: places only, north up.')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth },
  dot: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderColor: '#FFFFFF' },
  letter: { color: '#FFFFFF', fontSize: 10, lineHeight: 12 },
  buttons: { position: 'absolute', right: space.sm, top: space.sm, gap: space.xs },
  button: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  label: { position: 'absolute', width: 240, alignItems: 'center' },
  cross: { position: 'absolute', width: 24, height: 24 },
  credit: { position: 'absolute', left: 0, bottom: 0, paddingHorizontal: space.xs, opacity: 0.85 },
});
