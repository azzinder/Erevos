// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { mixHex, withAlpha } from '../theme/colors';
import { useMotion, useTheme } from '../theme/context';

// A halo around a face (#145 Η): a ring in the edition's colours and a soft glow, around a
// contact's picture in its details, and, breathing slowly while it goes on, around the face in a
// call. With the motion effects off (or the phone's Reduce motion), it stays still.

const BLUE = '#6E9EE6';

export function Halo({ size, breathing = false, children }: { size: number; breathing?: boolean; children: ReactNode }) {
  const { colors } = useTheme();
  const moving = useMotion() && breathing;
  const breath = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!moving) {
      breath.stopAnimation();
      breath.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(breath, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [moving, breath]);
  const ring = size + 16;
  const stroke = 3;
  const hi = mixHex(colors.primary, '#FFFFFF', 0.45);
  return (
    <View style={{ width: ring, height: ring, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: ring,
          height: ring,
          borderRadius: ring / 2,
          boxShadow: `0px 0px 28px ${withAlpha(colors.primary, 0.55)}`,
          opacity: breath.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] }),
          transform: [{ scale: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }],
        }}
      >
        <Svg width={ring} height={ring}>
          <Defs>
            <LinearGradient id="halo" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={hi} />
              <Stop offset="0.5" stopColor={colors.primary} />
              <Stop offset="1" stopColor={BLUE} />
            </LinearGradient>
          </Defs>
          <Circle cx={ring / 2} cy={ring / 2} r={(ring - stroke) / 2} stroke="url(#halo)" strokeWidth={stroke} fill="none" />
        </Svg>
      </Animated.View>
      {children}
    </View>
  );
}
