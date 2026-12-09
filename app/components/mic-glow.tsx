// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet } from 'react-native';

import { withAlpha } from '../theme/colors';
import { useMotion } from '../theme/context';

// A soft light that goes slowly round the message bar's microphone while nothing is written (#139
// Ε9), with the motion effects on; none with them off. It lies behind the button, a little wider.

export function MicGlow({ color, shown }: { color: string; shown: boolean }) {
  const moving = useMotion();
  const turn = useRef(new Animated.Value(0)).current;
  const on = moving && shown;
  useEffect(() => {
    if (!on) return;
    turn.setValue(0);
    const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 4200, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    loop.start();
    return () => loop.stop();
  }, [on, turn]);
  if (!on) return null;
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ring,
        {
          borderTopColor: withAlpha(color, 0.85),
          borderRightColor: withAlpha(color, 0.35),
          borderBottomColor: withAlpha(color, 0),
          borderLeftColor: withAlpha(color, 0.12),
          transform: [{ rotate }],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', top: -3, left: -3, right: -3, bottom: -3, borderRadius: 999, borderWidth: 2 },
});
