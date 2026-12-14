// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform } from 'react-native';

import { FIRST_LINES } from '../lib/first-paint';
import { riseDelay, threadRiseDelay } from '../lib/motion';
import { useMotion } from '../theme/context';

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

/**
 * A message of a chat as it comes into the thread (#139 Ε6): as the chat opens, all those first drawn
 * (FIRST_LINES, more than a screen) rise one after another from the newest up (`order`: how many come
 * after it), none shown before its turn (#222: only the last eight did, those above them were there at
 * once, and the screen looked to flash); one of ours just sent
 * comes up from the message bar, a little smaller, to its place. Any other simply shows.
 */
export function Arrive({ order, opening, fresh, held = false, children }: { order: number; opening: boolean; fresh: boolean; held?: boolean; children: ReactNode }) {
  const moving = useMotion();
  // Fixed as it is put up: were it to change when the opening's 1.5 s end (or a sent one's 2.5 s), the
  // wrapper would go and all in it be drawn anew, a flash at the end of the opening, pictures blank
  // and the thread jumping (#195, APK 134).
  const kind = useRef(!moving ? null : fresh ? 'sent' : opening && order < FIRST_LINES ? 'open' : null).current;
  const shown = useRef(new Animated.Value(kind ? 0 : 1)).current;
  // `held`: the thread is not shown yet, while it finds its end (#222): it rises once it shows.
  useEffect(() => {
    if (!kind || held) return;
    const step =
      kind === 'sent'
        ? Animated.spring(shown, { toValue: 1, useNativeDriver: Platform.OS !== 'web', bounciness: 6, speed: 14 })
        : Animated.timing(shown, { toValue: 1, duration: 420, delay: threadRiseDelay(order), easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' });
    step.start();
    return () => step.stop();
    // Only as it is put up, or as the thread shows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [held]);
  if (!kind) return <>{children}</>;
  const lift = shown.interpolate({ inputRange: [0, 1], outputRange: [kind === 'sent' ? 60 : 14, 0] });
  const scale = shown.interpolate({ inputRange: [0, 1], outputRange: [kind === 'sent' ? 0.9 : 1, 1] });
  return <Animated.View style={{ opacity: shown, transform: [{ translateY: lift }, { scale }] }}>{children}</Animated.View>;
}

/** Whether a chat has just opened (`which` changed in the last 1.5 s), for its messages to rise in. */
export function useOpening(which: string | null | undefined): boolean {
  const [opening, setOpening] = useState(true);
  useEffect(() => {
    setOpening(true);
    const done = setTimeout(() => setOpening(false), 1500);
    return () => clearTimeout(done);
  }, [which]);
  return opening;
}
