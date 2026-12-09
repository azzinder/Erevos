// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';

import { useMotion } from '../theme/context';

// A voice message's bars, moving while it plays (#139 Ε7), with the motion effects on; still, at
// rest heights, while it does not play or with them off.

const REST = [0.45, 0.8, 0.6, 1, 0.55, 0.75, 0.4];

export function VoiceBars({ color, playing }: { color: unknown; playing: boolean }) {
  const moving = useMotion();
  const t = useRef(new Animated.Value(0)).current;
  const on = moving && playing;
  useEffect(() => {
    if (!on) {
      t.setValue(0);
      return;
    }
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    loop.start();
    return () => loop.stop();
  }, [on, t]);
  const ink = typeof color === 'string' ? color : '#888888';
  return (
    <View accessible={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 3, height: 18 }}>
      {REST.map((rest, i) => {
        const phase = (i * 0.37) % 1;
        const scaleY = on
          ? t.interpolate({ inputRange: [0, phase, Math.min(phase + 0.25, 0.99), 1], outputRange: [rest, 1, 0.3, rest], extrapolate: 'clamp' })
          : rest;
        return <Animated.View key={i} style={{ width: 3, height: 18, borderRadius: 1.5, backgroundColor: ink, opacity: 0.75, transform: [{ scaleY }] }} />;
      })}
    </View>
  );
}
