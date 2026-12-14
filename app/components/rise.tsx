// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, View, type LayoutChangeEvent } from 'react-native';

import { FIRST_LINES, SETTLE_MOST_MS } from '../lib/first-paint';
import { riseDelay, THREAD_RISE_MS, threadRiseWindow } from '../lib/motion';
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

/** A thread's staircase as a chat opens (useThreadRise): whether it is opening, and its one clock. */
export type ThreadRise = { opening: boolean; clock: Animated.Value };

/**
 * The staircase of a chat's thread as it opens (#222, APK 146): `opening` for 1.5 s from when `which`
 * changes (at once, in the same frame, so the messages drawn first know it), and one clock, 0 to 1 over
 * THREAD_RISE_MS, that all its rising messages follow (Arrive), started once the thread shows (`held`
 * false). One clock and not a timer of each message's own: in APK 145 a message drawn anew while the
 * others rose (an SMS come late, say) put them all back to not shown for a frame on Android, the
 * native animations' value being older than what the screen showed. The clock's value is followed in
 * the app too (a listener), so a message drawn anew takes it as it is.
 */
export function useThreadRise(which: string | null | undefined, held = false): ThreadRise {
  const moving = useMotion();
  const key = which ?? '';
  const [state, setState] = useState({ key, done: false });
  // Another chat: opening from this very frame, not after an effect has run (#222 ν).
  if (state.key !== key) setState({ key, done: false });
  const opening = state.key !== key || !state.done;
  useEffect(() => {
    const done = setTimeout(() => setState((now) => (now.key === key ? { key, done: true } : now)), 1500);
    return () => clearTimeout(done);
  }, [key]);
  const clock = useMemo(() => new Animated.Value(0), [key]);
  useEffect(() => {
    if (held) return;
    if (!moving) {
      clock.setValue(1);
      return;
    }
    const follow = clock.addListener(() => undefined);
    const run = Animated.timing(clock, { toValue: 1, duration: THREAD_RISE_MS, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' });
    run.start();
    return () => {
      run.stop();
      clock.removeListener(follow);
    };
  }, [clock, held, moving]);
  return useMemo(() => ({ opening, clock }), [opening, clock]);
}

// Inside an Arrive that says where it is (`placed`): the line in it does not, its own place being
// that in the Arrive (0), not in the thread.
const Lifted = createContext(false);

/** Whether a message line is inside an Arrive that tells its place for it. */
export function useLifted(): boolean {
  return useContext(Lifted);
}

/** Lines of a list that finds its messages by itself (components/message-list.tsx): none says where it is. */
export function Unplaced({ children }: { children: ReactNode }) {
  return <Lifted.Provider value>{children}</Lifted.Provider>;
}

/**
 * A message of a chat as it comes into the thread (#139 Ε6): as the chat opens, all those first drawn
 * (FIRST_LINES, more than a screen) rise one after another from the newest up (`order`: how many come
 * after it), none shown before its turn (#222), each at its place on the thread's one clock (`rise`,
 * useThreadRise); one of ours just sent comes up from the message bar, a little smaller, to its place.
 * Any other simply shows. `onLayout`: where it is in the thread, for what goes to a message (a quote
 * tapped, one found): with it, it is always in a view of its own that says so, and the line in it does
 * not (useLifted), its place there being 0 (#222: the thread went to its top).
 */
export function Arrive({ order, rise, fresh = false, onLayout, children }: { order: number; rise: ThreadRise; fresh?: boolean; onLayout?: (event: LayoutChangeEvent) => void; children: ReactNode }) {
  const moving = useMotion();
  // Fixed as it is put up: were it to change when the opening's 1.5 s end (or a sent one's 2.5 s), the
  // wrapper would go and all in it be drawn anew, a flash at the end of the opening, pictures blank
  // and the thread jumping (#195, APK 134). Its place on the staircase is fixed then too. Worked out
  // again only as the thread opens anew (a new clock: another chat, a thread of answers shown alone,
  // or the chat again after it), when a line kept from before takes its place on the new staircase
  // (#222 φ1: it rose at its old step, the thread blank till then).
  const fixed = useRef<{ clock: Animated.Value; kind: 'sent' | 'open' | null; step: number } | null>(null);
  if (!fixed.current || fixed.current.clock !== rise.clock) {
    fixed.current = { clock: rise.clock, kind: !moving ? null : fresh ? 'sent' : rise.opening && order < FIRST_LINES ? 'open' : null, step: order };
  }
  const { kind, step } = fixed.current;
  const own = useRef<Animated.Value | null>(null);
  if (kind === 'sent' && !own.current) own.current = new Animated.Value(0);
  useEffect(() => {
    const shown = own.current;
    if (kind !== 'sent' || !shown) return;
    const follow = shown.addListener(() => undefined);
    const spring = Animated.spring(shown, { toValue: 1, useNativeDriver: Platform.OS !== 'web', bounciness: 6, speed: 14 });
    spring.start();
    return () => {
      spring.stop();
      shown.removeListener(follow);
    };
    // As it is put up, or as the thread opens anew.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rise.clock]);
  const style = useMemo(() => {
    if (kind === 'sent' && own.current) {
      const shown = own.current;
      return {
        opacity: shown,
        transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }, { scale: shown.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
      };
    }
    const { at, shown } = threadRiseWindow(step);
    const opacity = rise.clock.interpolate({ inputRange: at, outputRange: shown, extrapolate: 'clamp' });
    return { opacity, transform: [{ translateY: rise.clock.interpolate({ inputRange: at, outputRange: shown.map((s) => (1 - s) * 14), extrapolate: 'clamp' }) }] };
  }, [kind, step, rise.clock]);
  if (!kind && !onLayout) return <>{children}</>;
  return (
    <Lifted.Provider value={!!onLayout}>
      {kind ? (
        <Animated.View style={style} onLayout={onLayout}>
          {children}
        </Animated.View>
      ) : (
        <View onLayout={onLayout}>{children}</View>
      )}
    </Lifted.Provider>
  );
}

/**
 * useThreadRise for a chat whose thread shows as it is drawn (groups, Matrix, XMPP, Nostr, SMS, notes):
 * its staircase waits for its first messages (`has`), SETTLE_MOST_MS at most, so those read a moment
 * after it opens rise too, and do not simply show.
 */
export function useListRise(which: string | null | undefined, has: boolean): ThreadRise {
  const key = which ?? '';
  const [late, setLate] = useState<string | null>(null);
  useEffect(() => {
    const wait = setTimeout(() => setLate(key), SETTLE_MOST_MS);
    return () => clearTimeout(wait);
  }, [key]);
  return useThreadRise(which, !has && late !== key);
}
