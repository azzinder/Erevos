// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Animated, PanResponder, Platform, StyleSheet, View, type ViewStyle } from 'react-native';

import { keptSpot, OWN_PICTURE, type Room, type Spot } from '../lib/own-picture';

// Our own small picture over a video call, taken anywhere above the buttons with a finger (#279,
// lib/own-picture.ts); it stays where it is let go. It is moved, never resized: Android's view of a
// call's picture may draw at no size once resized (components/call-screen.tsx). `spot` is the
// call's, so the picture comes back where it was after the camera was off, or was flipped.

export function OwnPicture({ spot, top, bottom, children }: {
  spot: RefObject<Spot>;
  /** What is kept clear at the top (the phone's own bar) and at the bottom (the buttons). */
  top: number;
  bottom: number;
  children: ReactNode;
}) {
  const [screen, setScreen] = useState({ width: 0, height: 0 });
  const room = useRef<Room>({ ...screen, top, bottom });
  room.current = { ...screen, top, bottom };
  const at = useRef(new Animated.ValueXY(spot.current)).current;
  const from = useRef<Spot>(spot.current);

  // The phone turned, or the buttons took more or less room: whole on the screen again, and back to
  // where it was left once there is room there.
  useEffect(() => {
    if (screen.width > 0) at.setValue(keptSpot(spot.current, room.current));
  }, [screen, top, bottom]);

  const drag = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        from.current = keptSpot(spot.current, room.current);
      },
      onPanResponderMove: (_, g) => {
        spot.current = keptSpot({ x: from.current.x + g.dx, y: from.current.y + g.dy }, room.current);
        at.setValue(spot.current);
      },
    }),
  ).current;

  return (
    <View
      style={styles.over}
      pointerEvents="box-none"
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setScreen((was) => (was.width === width && was.height === height ? was : { width, height }));
      }}
    >
      <Animated.View {...drag.panHandlers} style={[styles.picture, HELD, { top: top + OWN_PICTURE.edge, transform: at.getTranslateTransform() }]}>
        {children}
      </Animated.View>
    </View>
  );
}

// In a browser the finger moves the picture, not the page.
const HELD = Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none', cursor: 'grab' } as unknown as ViewStyle) : null;

const styles = StyleSheet.create({
  over: { ...StyleSheet.absoluteFill, zIndex: 2 },
  picture: { position: 'absolute', right: OWN_PICTURE.edge, width: OWN_PICTURE.width, height: OWN_PICTURE.height, borderRadius: 14, overflow: 'hidden' },
});
