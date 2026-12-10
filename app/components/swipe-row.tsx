// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, View } from 'react-native';

import { READ_SWIPE, readOffset, readSwiped, SWIPE_ACTIONS, SWIPE_START, swipeOffset, swipeOpens, tabsSwipe } from '../lib/motion';
import { t } from '../lib/i18n';
import { useMotion, useTheme } from '../theme/context';
import { mixHex } from '../theme/colors';
import { Text } from './ui';

// A chat's row on home that a swipe to the left opens on two actions, Mute and Archive (#139): the
// same as holding it down offers, a step shorter. A swipe to the right on a row with messages not
// read marks it read, let go past READ_SWIPE (#145 Θ1), once its Undo has gone (app/index.tsx); on
// one with nothing to read, it marks it not read, here only (#145). A swipe to the right from the screen's
// left edge (lib/motion.ts tabsSwipe), on a row with nothing to read, or one that starts more up
// than to the side, is left to the tabs (components/swipe-tabs.tsx) and the list. With the
// motion effects on, the row springs open and shut; off, it is open or shut at once. One open row
// at a time: opening another, or scrolling, shuts it. Archived from here, with the motion effects
// on, the row dissolves (fades, shrinks a little and drifts away) before it leaves the list
// (#145 Θ1); if it is still there a while after that (the archive failed), it comes back.

let shutOpen: (() => void) | null = null;

/** Shuts the row left open, if any (the list scrolled, or another row was swiped). */
export function shutSwipedRow(): void {
  shutOpen?.();
}

export function SwipeRow({ muted, onMute, onArchive, onRead, onUnread, archived = false, children }: {
  muted: boolean;
  /** Marks the chat read: null when it has nothing to read. */
  onRead?: (() => void) | null;
  /** With nothing to read, marks it not read, here only (lib/chat-list.ts markUnread): null where it cannot be. */
  onUnread?: (() => void) | null;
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
  // 1 while the row is there, down to 0 as it dissolves on leaving.
  const here = useRef(new Animated.Value(1)).current;
  const alive = useRef(true);
  const open = useRef(false);
  // To the right: Read with something to read, else Not read where it can be.
  const onRight = onRead ?? onUnread ?? null;
  const now = useRef({ moving, onRight });
  now.current = { moving, onRight };
  // Whether this swipe goes to the right, for Read.
  const reading = useRef(false);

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
      alive.current = false;
      if (shutOpen === shutThis) shutOpen = null;
    },
    [shutThis],
  );

  const pan = useMemo(
    () =>
      PanResponder.create({
        // Only to the side: to the left, or to the right on an open row, or on a shut one with
        // something to read when it starts away from the edge (from the edge it is the tabs'). Where
        // it started is where the finger is less how far it went: `x0` is set only once a row has
        // the swipe, 0 until then, which left every swipe to the right to the tabs (#148).
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > SWIPE_START &&
          Math.abs(g.dx) > Math.abs(g.dy) * 2 &&
          (g.dx < 0 || open.current || (!!now.current.onRight && !tabsSwipe(g.moveX - g.dx))),
        onPanResponderGrant: (_, g) => {
          if (shutOpen && shutOpen !== shutThis) shutOpen();
          reading.current = !open.current && g.dx > 0;
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => x.setValue(reading.current ? readOffset(g.dx) : swipeOffset(g.dx, open.current)),
        onPanResponderRelease: (_, g) => {
          if (reading.current) {
            reading.current = false;
            const read = now.current.onRight;
            to(0);
            if (read && readSwiped(g.dx, g.vx)) read();
            return;
          }
          if (swipeOpens(g.dx, g.vx, open.current)) {
            shutOpen = shutThis;
            to(-SWIPE_ACTIONS);
          } else shut();
        },
        onPanResponderTerminate: () => {
          reading.current = false;
          shut();
        },
      }),
    [x, shutThis],
  );

  const run = (action: () => void) => {
    shut();
    action();
  };
  const leave = (action: () => void) => {
    if (!now.current.moving) return run(action);
    if (shutOpen === shutThis) shutOpen = null;
    open.current = false;
    Animated.timing(here, { toValue: 0, duration: 320, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => {
      action();
      setTimeout(() => {
        if (!alive.current) return;
        x.setValue(0);
        here.setValue(1);
      }, 2500);
    });
  };
  const dissolve = here.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] });
  const drift = here.interpolate({ inputRange: [0, 1], outputRange: [-48, 0] });
  const reveal = x.interpolate({ inputRange: [-SWIPE_ACTIONS, -SWIPE_START, 0], outputRange: [1, 0, 0], extrapolate: 'clamp' });
  const readShows = x.interpolate({ inputRange: [0, SWIPE_START, READ_SWIPE], outputRange: [0, 0, 1], extrapolate: 'clamp' });
  return (
    <View style={styles.box}>
      {onRight ? (
        <Animated.View style={[styles.readSide, { backgroundColor: onRead ? colors.success : colors.primary, opacity: readShows }]} pointerEvents="none">
          <Text variant="label" color={onRead ? '#FFFFFF' : colors.onPrimary}>
            {onRead ? t('Mark as read') : t('Mark as not read')}
          </Text>
        </Animated.View>
      ) : null}
      <Animated.View style={[styles.actions, { opacity: Animated.multiply(reveal, here) }]} pointerEvents="box-none">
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
          onPress={() => leave(onArchive)}
          style={({ pressed }) => [styles.action, { backgroundColor: pressed ? mixHex(colors.primary, '#000000', 0.2) : colors.primary }]}
        >
          <Text variant="label" color={colors.onPrimary}>
            {archived ? t('Unarchive') : t('Archive')}
          </Text>
        </Pressable>
      </Animated.View>
      <Animated.View style={{ opacity: here, transform: [{ translateX: Animated.add(x, drift) }, { scale: dissolve }] }} {...pan.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'relative' },
  actions: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'flex-end', borderRadius: 18, overflow: 'hidden' },
  action: { width: SWIPE_ACTIONS / 2, alignItems: 'center', justifyContent: 'center' },
  readSide: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, justifyContent: 'center', paddingLeft: 22, borderRadius: 18 },
});
