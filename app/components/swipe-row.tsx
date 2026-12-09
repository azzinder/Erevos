// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native';

import { SWIPE_ACTIONS, SWIPE_START, swipeOffset, swipeOpens } from '../lib/motion';
import { t } from '../lib/i18n';
import { useMotion, useTheme } from '../theme/context';
import { mixHex } from '../theme/colors';
import { Text } from './ui';

// A chat's row on home that a swipe to the left opens on two actions, Mute and Archive (#139): the
// same as holding it down offers, a step shorter. A swipe to the right, or one that starts more
// up than to the side, is left to the tabs (components/swipe-tabs.tsx) and the list. With the
// motion effects on, the row springs open and shut; off, it is open or shut at once. One open row
// at a time: opening another, or scrolling, shuts it.

let shutOpen: (() => void) | null = null;

/** Shuts the row left open, if any (the list scrolled, or another row was swiped). */
export function shutSwipedRow(): void {
  shutOpen?.();
}

export function SwipeRow({ muted, onMute, onArchive, archived = false, children }: {
  muted: boolean;
  /** Null where the chat cannot be muted from here. */
  onMute: (() => void) | null;
  onArchive: () => void;
  /** Whether it is in the Archive, where its action brings it back instead. */
  archived?: boolean;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const moving = useMotion();
  const x = useRef(new Animated.Value(0)).current;
  const open = useRef(false);
  const now = useRef({ moving });
  now.current = { moving };

  const to = (value: number) => {
    open.current = value !== 0;
    if (now.current.moving) Animated.spring(x, { toValue: value, useNativeDriver: true, bounciness: 6, speed: 16 }).start();
    else x.setValue(value);
  };
  const shut = () => {
    if (shutOpen === shutThis) shutOpen = null;
    to(0);
  };
  const shutThis = useRef(() => shut()).current;

  useEffect(
    () => () => {
      if (shutOpen === shutThis) shutOpen = null;
    },
    [shutThis],
  );

  const pan = useMemo(
    () =>
      PanResponder.create({
        // Only to the side, and to the left unless already open: a swipe to the right on a shut row is the tabs'.
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > SWIPE_START && Math.abs(g.dx) > Math.abs(g.dy) * 2 && (g.dx < 0 || open.current),
        onPanResponderGrant: () => {
          if (shutOpen && shutOpen !== shutThis) shutOpen();
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => x.setValue(swipeOffset(g.dx, open.current)),
        onPanResponderRelease: (_, g) => {
          if (swipeOpens(g.dx, g.vx, open.current)) {
            shutOpen = shutThis;
            to(-SWIPE_ACTIONS);
          } else shut();
        },
        onPanResponderTerminate: () => shut(),
      }),
    [x, shutThis],
  );

  const run = (action: () => void) => {
    shut();
    action();
  };
  const reveal = x.interpolate({ inputRange: [-SWIPE_ACTIONS, -SWIPE_START, 0], outputRange: [1, 0, 0], extrapolate: 'clamp' });
  return (
    <View style={styles.box}>
      <Animated.View style={[styles.actions, { opacity: reveal }]} pointerEvents="box-none">
        {onMute ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => run(onMute)}
            style={({ pressed }) => [styles.action, { backgroundColor: pressed ? mixHex(colors.textMuted, '#000000', 0.2) : colors.textMuted }]}
          >
            <Text variant="label" color="#FFFFFF">
              {muted ? t('Unmute chat') : t('Mute chat')}
            </Text>
          </Pressable>
        ) : (
          <View style={styles.action} />
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => run(onArchive)}
          style={({ pressed }) => [styles.action, { backgroundColor: pressed ? mixHex(colors.primary, '#000000', 0.2) : colors.primary }]}
        >
          <Text variant="label" color={colors.onPrimary}>
            {archived ? t('Unarchive') : t('Archive')}
          </Text>
        </Pressable>
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: x }] }} {...pan.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'relative' },
  actions: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'flex-end', borderRadius: 18, overflow: 'hidden' },
  action: { width: SWIPE_ACTIONS / 2, alignItems: 'center', justifyContent: 'center' },
});
