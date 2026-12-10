// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { useScreenInFront } from '../lib/screen-front';
import { mixHex, withAlpha } from '../theme/colors';
import { gradientStyle } from './glass';

// The «Silk» wallpaper (#139): three soft ribbons in the edition's colours, the accent, a lighter
// accent and a blue, lying over the ground. With the motion effects on they drift slowly, each on
// its own time (11, 13 and 9 seconds, there and back); off, they stay where they start. Soft edges
// come from a wide faint stroke of the same colours rather than a blur filter, which phones draw slowly.
// Behind them lie the northern lights (#145 Η): soft clouds of the same colours; over all, a fine
// film grain, a small picture of specks repeated (FABLE! lightness A1: it was an SVG of 240 squares
// built anew on every screen). Each ribbon is moved by the native driver, without an Android layer of its own (A2, #156), and only on the
// screen in front: one left open under another rests (A3).

const BLUE = '#6E9EE6';

// Each ribbon's path, on a 412 × 892 screen stretched to the real one, and where it drifts to.
const RIBBONS = [
  {
    d: 'M-60 520 C 60 300, 200 640, 300 330 S 470 120, 520 260 L 520 420 C 420 300, 330 560, 220 700 S 0 760, -60 700 Z',
    to: { x: 18, y: -26, turn: 7, grow: 1.06 },
    ms: 11000,
  },
  {
    d: 'M-40 260 C 80 120, 160 420, 280 220 S 440 60, 500 140 L 500 250 C 400 180, 340 420, 220 470 S 20 420, -40 380 Z',
    to: { x: -22, y: 30, turn: -8, grow: 1.1 },
    ms: 13000,
  },
  {
    d: 'M-30 700 C 100 600, 200 800, 320 640 S 460 560, 480 600 L 480 700 C 380 650, 320 860, 200 880 S 0 840, -30 800 Z',
    to: { x: 26, y: -18, turn: 6, grow: 1.08 },
    ms: 9000,
  },
];

/** The ribbons' colours from the accent: [from, to] of each gradient, as in the mock-ups. */
export function silkColors(accent: string, dark: boolean): [string, string][] {
  const hi = mixHex(accent, '#FFFFFF', 0.45);
  const deep = mixHex(accent, '#000000', 0.25);
  return [
    [hi, deep],
    [accent, BLUE],
    [dark ? mixHex(hi, '#FFFFFF', 0.4) : '#FFFFFF', hi],
  ];
}

/** The northern lights behind the ribbons: four soft clouds of the edition's colours (#145 Η). */
export function auroraLayers(accent: string, dark: boolean): string[] {
  const [a1, a2, a3] = [accent, BLUE, mixHex(accent, '#FFFFFF', 0.45)];
  const k = dark ? 1 : 0.65;
  const cloud = (w: number, h: number, x: number, y: number, c: string, a: number) =>
    `radial-gradient(ellipse ${w}% ${h}% at ${x}% ${y}%, ${withAlpha(c, Math.round(a * k * 100) / 100)} 0%, ${withAlpha(c, 0)} 70%)`;
  return [cloud(48, 34, 78, 8, a1, 0.42), cloud(50, 36, 12, 38, a2, 0.34), cloud(56, 40, 85, 70, a3, 0.3), cloud(50, 34, 20, 95, a1, 0.3)];
}

/** Film grain: a tile of 160 by 160 with specks at random, the same each time, light and dark. */
// A small tile, repeated: 240 specks in 80 points square draw as fine a grain as 900 in 160 did,
// at a quarter of the work, and each kind is made only once it is first shown (#145 Η, γ3).
export const GRAIN_TILE = 80;
export const GRAIN_SPECKS = 240;

export function grainXml(dark: boolean): string {
  let seed = 7;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const specks: string[] = [];
  for (let i = 0; i < GRAIN_SPECKS; i++) {
    const light = next() < 0.5;
    const o = (0.05 + next() * (dark ? 0.1 : 0.08)).toFixed(3);
    specks.push(`<rect x="${Math.floor(next() * GRAIN_TILE)}" y="${Math.floor(next() * GRAIN_TILE)}" width="1" height="1" fill="${light ? '#FFFFFF' : '#000000'}" fill-opacity="${o}"/>`);
  }
  return `<svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="g" width="${GRAIN_TILE}" height="${GRAIN_TILE}" patternUnits="userSpaceOnUse">${specks.join('')}</pattern></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`;
}

// The same specks as grainXml, made once into a picture of GRAIN_TILE points (checks/silk-light),
// at 1x to 4x: Android repeats a picture at its own pixels, never scaled, so each phone takes the
// one for its density, and a speck is a point on each, as in the SVG.
const GRAIN_DARK = require('../assets/silk/grain-dark.png');
const GRAIN_LIGHT = require('../assets/silk/grain-light.png');

function ribbonXml(d: string, [from, to]: [string, string], i: number, strength: number): string {
  const id = `s${i}`;
  return `<svg viewBox="0 0 412 892" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}" stop-opacity="${(0.85 * strength).toFixed(2)}"/><stop offset="1" stop-color="${to}" stop-opacity="${(0.18 * strength).toFixed(2)}"/></linearGradient></defs>
<path d="${d}" fill="none" stroke="url(#${id})" stroke-width="56" stroke-opacity="0.22" stroke-linejoin="round"/>
<path d="${d}" fill="none" stroke="url(#${id})" stroke-width="26" stroke-opacity="0.32" stroke-linejoin="round"/>
<path d="${d}" fill="url(#${id})"/>
</svg>`;
}

function Ribbon({ xml, to, ms, moving, front }: { xml: string; to: (typeof RIBBONS)[number]['to']; ms: number; moving: boolean; front: boolean }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    // Motion off: at rest where they start.
    if (!moving) {
      t.stopAnimation();
      t.setValue(0);
      return;
    }
    // Another screen in front: they stop where they are, still seen under the screen coming in,
    // and go on from there as this one is in front again.
    if (!front) {
      t.stopAnimation();
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(t, { toValue: 1, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(t, { toValue: 0, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [moving, front, ms, t]);
  const transform = [
    { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, to.x] }) },
    { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, to.y] }) },
    { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${to.turn}deg`] }) },
    { scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, to.grow] }) },
  ];
  return (
    // Moved, turned and grown by the native driver, which changes only how its drawing is placed:
    // its paths are not drawn again on each frame. No layer of its own on Android (#156): three
    // textures larger than the screen, made anew on every screen as it slid in, made the slides stutter.
    <Animated.View style={[StyleSheet.absoluteFill, { transform }]} shouldRasterizeIOS>
      <SvgXml xml={xml} width="100%" height="100%" />
    </Animated.View>
  );
}

export function Silk({ ground, accent, dark, moving }: { ground: string; accent: string; dark: boolean; moving: boolean }) {
  const colors = useMemo(() => silkColors(accent, dark), [accent, dark]);
  const strength = dark ? 0.9 : 0.75;
  const aurora = useMemo(() => auroraLayers(accent, dark), [accent, dark]);
  const xmls = useMemo(() => RIBBONS.map((r, i) => ribbonXml(r.d, colors[i], i, strength)), [colors, strength]);
  const front = useScreenInFront();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: ground, overflow: 'hidden' }]}>
      {aurora.map((layer, i) => (
        <View key={`a${i}`} style={[StyleSheet.absoluteFill, gradientStyle(layer)]} />
      ))}
      {/* A little larger than the screen, so a drift never shows an edge. */}
      <View style={{ position: 'absolute', top: -40, left: -40, right: -40, bottom: -40 }}>
        {RIBBONS.map((r, i) => (
          <Ribbon key={i} xml={xmls[i]} to={r.to} ms={r.ms} moving={moving} front={front} />
        ))}
      </View>
      {/* A veil of the ground, so the screens' text reads over the ribbons. */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: withAlpha(ground, dark ? 0.28 : 0.22) }]} />
      {/* Not on Android (#156): its «repeat» draws a picture of the whole screen in software for each
          screen, kept for none, and sent to the GPU as the screen slides in. */}
      {Platform.OS === 'android' ? null : <Image source={dark ? GRAIN_DARK : GRAIN_LIGHT} resizeMode="repeat" fadeDuration={0} style={StyleSheet.absoluteFill} />}
    </View>
  );
}
