// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { mixHex, withAlpha } from '../theme/colors';

// The «Silk» wallpaper (#139): three soft ribbons in the edition's colours, the accent, a lighter
// accent and a blue, lying over the ground. With the motion effects on they drift slowly, each on
// its own time (11, 13 and 9 seconds, there and back); off, they stay where they start. Soft edges
// come from a wide faint stroke of the same colours rather than a blur filter, which phones draw slowly.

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

function ribbonXml(d: string, [from, to]: [string, string], i: number, strength: number): string {
  const id = `s${i}`;
  return `<svg viewBox="0 0 412 892" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}" stop-opacity="${(0.85 * strength).toFixed(2)}"/><stop offset="1" stop-color="${to}" stop-opacity="${(0.18 * strength).toFixed(2)}"/></linearGradient></defs>
<path d="${d}" fill="none" stroke="url(#${id})" stroke-width="56" stroke-opacity="0.22" stroke-linejoin="round"/>
<path d="${d}" fill="none" stroke="url(#${id})" stroke-width="26" stroke-opacity="0.32" stroke-linejoin="round"/>
<path d="${d}" fill="url(#${id})"/>
</svg>`;
}

function Ribbon({ xml, to, ms, moving }: { xml: string; to: (typeof RIBBONS)[number]['to']; ms: number; moving: boolean }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!moving) {
      t.stopAnimation();
      t.setValue(0);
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
  }, [moving, ms, t]);
  const transform = [
    { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, to.x] }) },
    { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, to.y] }) },
    { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${to.turn}deg`] }) },
    { scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, to.grow] }) },
  ];
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transform }]}>
      <SvgXml xml={xml} width="100%" height="100%" />
    </Animated.View>
  );
}

export function Silk({ ground, accent, dark, moving }: { ground: string; accent: string; dark: boolean; moving: boolean }) {
  const colors = useMemo(() => silkColors(accent, dark), [accent, dark]);
  const strength = dark ? 0.9 : 0.75;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: ground, overflow: 'hidden' }]}>
      {/* A little larger than the screen, so a drift never shows an edge. */}
      <View style={{ position: 'absolute', top: -40, left: -40, right: -40, bottom: -40 }}>
        {RIBBONS.map((r, i) => (
          <Ribbon key={i} xml={ribbonXml(r.d, colors[i], i, strength)} to={r.to} ms={r.ms} moving={moving} />
        ))}
      </View>
      {/* A veil of the ground, so the screens' text reads over the ribbons. */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: withAlpha(ground, dark ? 0.28 : 0.22) }]} />
    </View>
  );
}
