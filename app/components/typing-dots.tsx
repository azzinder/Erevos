// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';

import { useMotion } from '../theme/context';

// Three dots that hop one after another beside «typing…» (#139 Ε8), with the motion effects on;
// off, they stay in a row.

export function TypingDots({ color, size = 4 }: { color: string; size?: number }) {
  const moving = useMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!moving) {
      t.setValue(0);
      return;
    }
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    loop.start();
    return () => loop.stop();
  }, [moving, t]);
  return (
    <View accessible={false} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: size * 0.75, height: size * 3, paddingBottom: 1 }}>
      {[0, 1, 2].map((i) => {
        const start = i * 0.18;
        const hop = t.interpolate({
          inputRange: [0, start, start + 0.15, start + 0.3, 1],
          outputRange: [0, 0, -size * 1.2, 0, 0],
          extrapolate: 'clamp',
        });
        return <Animated.View key={i} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, transform: [{ translateY: hop }] }} />;
      })}
    </View>
  );
}
