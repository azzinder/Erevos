// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform } from 'react-native';

import { riseDelay } from '../lib/motion';

// Cards and rows that rise one after another as a screen first shows (#139 Ε2): each from a little
// lower and faint to where it stays, 70 ms after the one before it. Only those there as it first
// shows (`on` when it is put up), and only with the motion effects on; else they are simply there.

export function Rise({ index, on, children }: { index: number; on: boolean; children: ReactNode }) {
  const shown = useRef(new Animated.Value(on ? 0 : 1)).current;
  useEffect(() => {
    if (!on) return;
    const step = Animated.timing(shown, {
      toValue: 1,
      duration: 520,
      delay: riseDelay(index),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    step.start();
    return () => step.stop();
    // Only as it is put up: a later change of `on` does not make it rise again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const lift = shown.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });
  return <Animated.View style={{ opacity: shown, transform: [{ translateY: lift }] }}>{children}</Animated.View>;
}
