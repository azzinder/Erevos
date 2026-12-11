// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, View, type LayoutChangeEvent } from 'react-native';

import { useColors } from '../theme/context';
import { withAlpha } from '../theme/colors';
import { sliderValue } from '../lib/slider';

const THUMB = 28;

/**
 * A bar to drag a value along, 0 to 100 in steps (the photo wallpaper's blur, #180): the value shows
 * as it moves, and is given to `onDone` when the finger lets go, so what it sets is drawn once. A
 * screen reader steps it up and down.
 */
export function Slider({ value, step, label, words, onDone }: {
  value: number;
  step: number;
  label: string;
  /** The value in words, for the screen reader and beside the bar. */
  words: (value: number) => string;
  onDone: (value: number) => void;
}) {
  const colors = useColors();
  const [shown, setShown] = useState(value);
  const width = useRef(0);
  const start = useRef(value);
  const now = useRef(value);
  // The latest onDone, so the bar's gesture handlers are made once and survive the drag's re-renders.
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    setShown(value);
    now.current = value;
  }, [value]);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          const v = sliderValue(e.nativeEvent.locationX, width.current, THUMB, step);
          start.current = v;
          now.current = v;
          setShown(v);
        },
        onPanResponderMove: (_e, g) => {
          const room = Math.max(1, width.current - THUMB);
          const v = sliderValue(((start.current / 100) * room) + THUMB / 2 + g.dx, width.current, THUMB, step);
          now.current = v;
          setShown(v);
        },
        onPanResponderRelease: () => done.current(now.current),
        onPanResponderTerminate: () => done.current(now.current),
      }),
    [step],
  );
  const onLayout = (e: LayoutChangeEvent) => {
    width.current = e.nativeEvent.layout.width;
  };
  const move = (by: number) => onDone(Math.min(100, Math.max(0, shown + by)));
  return (
    <View
      {...pan.panHandlers}
      onLayout={onLayout}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: shown, text: words(shown) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => move(e.nativeEvent.actionName === 'increment' ? step : -step)}
      style={{ height: 44, justifyContent: 'center' }}
    >
      <View style={{ height: 6, borderRadius: 3, backgroundColor: withAlpha(colors.text, 0.15), marginHorizontal: THUMB / 2 }}>
        <View style={{ width: `${shown}%`, height: 6, borderRadius: 3, backgroundColor: colors.primary }} />
      </View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: `${shown}%`,
          marginLeft: -(THUMB * shown) / 100,
          width: THUMB,
          height: THUMB,
          borderRadius: THUMB / 2,
          backgroundColor: colors.primary,
          borderWidth: 3,
          borderColor: colors.background,
          boxShadow: '0px 2px 6px rgba(0, 0, 0, 0.3)',
        }}
      />
    </View>
  );
}
