// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, PanResponder, Pressable, StyleSheet, View } from 'react-native';

import { toBase64 } from '../lib/crypto';
import { t } from '../lib/i18n';
import { keptMaps, mapFor, onMapsChange, openMap, openMaps, type KeptMap } from '../lib/maps';
import { placeOf, tileOf } from '../lib/pmtiles';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';
import { Text } from './ui';

// A map with no internet (lib/maps.ts): the kept map's pictures around the places shown, moved by
// a finger and brought nearer or further with + and −; each place a dot with its letter, and the
// way a contact went as smaller dots. With no map kept for there, the places alone, on a plain
// ground with north up, so how far and which way still shows.

/** A place on the map: where, its letter or two, its colour; `faint` for the way it went. */
export type MapPoint = { lat: number; lon: number; label?: string; color: string; faint?: boolean };

const TILE = 256;
const MIN_ZOOM = 3;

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
        if (live && tile) setUri(`data:image/${tile.type};base64,${toBase64(tile.bytes)}`);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [map.id, z, x, y]);
  if (!uri) return null;
  return <Image source={{ uri }} style={{ position: 'absolute', left, top, width: TILE, height: TILE }} fadeDuration={0} />;
}

export function OfflineMap({ points, height = 260 }: { points: MapPoint[]; height?: number }) {
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const main = points.filter((p) => !p.faint);
  const middle = main.length > 0 ? { lat: main.reduce((s, p) => s + p.lat, 0) / main.length, lon: main.reduce((s, p) => s + p.lon, 0) / main.length } : points[0];
  // The maps open with the space (lib/maps.ts): drawn again as they open or change.
  const [mapsTick, setMapsTick] = useState(0);
  useEffect(() => {
    void openMaps().catch(() => undefined);
    return onMapsChange(() => setMapsTick((n) => n + 1));
  }, []);
  const map = useMemo(() => (middle ? mapFor(middle.lat, middle.lon, keptMaps()) : null), [middle?.lat, middle?.lon, mapsTick]);
  const most = map?.maxZoom ?? 16;
  const [zoom, setZoom] = useState<number | null>(null);
  const [center, setCenter] = useState<{ lat: number; lon: number } | null>(null);
  const z = zoom ?? (width > 0 ? fitZoom(main.length > 0 ? main : points, width, height, most) : 12);
  const at = center ?? middle ?? { lat: 0, lon: 0 };
  const mid = tileOf(at.lat, at.lon, z);
  // Where the finger started moving the map: the middle then, in tiles.
  const moving = useRef<{ x: number; y: number } | null>(null);
  const state = useRef({ mid, z });
  state.current = { mid, z };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 6,
        onPanResponderGrant: () => {
          moving.current = { ...state.current.mid };
        },
        onPanResponderMove: (_, g) => {
          const from = moving.current;
          if (!from) return;
          setCenter(placeOf(from.x - g.dx / TILE, from.y - g.dy / TILE, state.current.z));
        },
        onPanResponderRelease: () => {
          moving.current = null;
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
      {map && tiles.map((tile) => <TileImage key={`${z}/${tile.x}/${tile.y}`} map={map} z={z} {...tile} />)}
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
          {map ? '© OpenStreetMap' : t('No map kept for here: places only, north up.')}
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
  credit: { position: 'absolute', left: 0, bottom: 0, paddingHorizontal: space.xs, opacity: 0.85 },
});
