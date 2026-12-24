// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, useWindowDimensions, View, type GestureResponderEvent, type ViewStyle } from 'react-native';

import { t } from '../lib/i18n';
import { drawnTo, PATTERN_SIDE, type Spot } from '../lib/pattern';
import { radius, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';

// The field a pattern is drawn on (lib/pattern.ts): on the lock screen (lock/gate.tsx), and where
// one is set (components/hidden-way-sheet.tsx). On the lock screen nothing of the way shows: no
// line, no dot that changes, only the field's edge lit while a finger is on it, so who looks over a
// shoulder sees no more than the finger. `line`: the line shows, for the first drawing of a new one.
// A second finger lets go of what was drawn.

const MOST = 300;

export function PatternPad({ line = false, off = false, onStart, onDots, onDone }: {
  line?: boolean;
  /** Takes no finger: while it waits, or a pattern is being checked. */
  off?: boolean;
  onStart?: () => void;
  /** Told how many dots are taken as it is drawn. */
  onDots?: (count: number) => void;
  onDone: (path: readonly number[]) => void;
}) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const side = Math.floor(Math.min(MOST, width - 64, Math.max(200, height * 0.45)));
  const cell = side / PATTERN_SIDE;
  const [touched, setTouched] = useState(false);
  const [shown, setShown] = useState<readonly number[]>([]);
  // What the finger's events use, as it is now: the responder is made once.
  const now = useRef({ line, off, cell, onStart, onDots, onDone });
  now.current = { line, off, cell, onStart, onDots, onDone };
  const drawing = useRef<{ path: readonly number[]; from: Spot; at: Spot } | null>(null);

  const pan = useMemo(() => {
    const end = () => {
      const drawn = drawing.current;
      drawing.current = null;
      setTouched(false);
      setShown([]);
      return drawn;
    };
    const go = (to: Spot) => {
      const drawn = drawing.current;
      if (!drawn) return;
      const path = drawnTo(drawn.path, drawn.at, to);
      drawn.at = to;
      if (path === drawn.path) return;
      drawn.path = path;
      if (now.current.line) setShown(path);
      now.current.onDots?.(path.length);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !now.current.off,
      onMoveShouldSetPanResponder: () => false,
      // Nothing around it (a sheet that scrolls, a swipe back) takes the finger away.
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (event: GestureResponderEvent) => {
        // The dots take no touch, so the place is the field's own.
        const { locationX, locationY } = event.nativeEvent;
        const at = { x: locationX / now.current.cell, y: locationY / now.current.cell };
        drawing.current = { path: [], from: at, at };
        setTouched(true);
        now.current.onStart?.();
        now.current.onDots?.(0);
        go(at);
      },
      onPanResponderMove: (event, { dx, dy, numberActiveTouches }) => {
        const drawn = drawing.current;
        if (!drawn) return;
        if (numberActiveTouches > 1) {
          end();
          now.current.onDots?.(0);
          return;
        }
        go({ x: drawn.from.x + dx / now.current.cell, y: drawn.from.y + dy / now.current.cell });
      },
      onPanResponderRelease: () => {
        const drawn = end();
        if (drawn && drawn.path.length > 0) now.current.onDone(drawn.path);
      },
      onPanResponderTerminate: () => {
        end();
        now.current.onDots?.(0);
      },
    });
  }, []);

  const path = line ? shown : [];
  const middle = (dot: number) => ({ x: ((dot % PATTERN_SIDE) + 0.5) * cell, y: (Math.floor(dot / PATTERN_SIDE) + 0.5) * cell });
  return (
    <View
      {...pan.panHandlers}
      accessible
      accessibilityLabel={t('Pattern')}
      style={[
        {
          width: side,
          height: side,
          borderRadius: radius.xl,
          borderWidth: 2,
          borderColor: touched ? colors.primary : colors.border,
          boxShadow: touched ? `0px 0px 18px ${withAlpha(colors.primary, 0.45)}` : undefined,
          opacity: off ? 0.45 : 1,
        },
        // In a browser a finger on it neither scrolls the page nor selects its text.
        Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none', cursor: 'pointer' } as unknown as ViewStyle) : null,
      ]}
    >
      <View pointerEvents="none" style={{ position: 'absolute', left: -2, top: -2, width: side, height: side }}>
        {path.slice(1).map((dot, i) => {
          const a = middle(path[i]);
          const b = middle(dot);
          const long = Math.hypot(b.x - a.x, b.y - a.y);
          return (
            <View
              key={`l${dot}`}
              style={{
                position: 'absolute',
                left: (a.x + b.x) / 2 - long / 2,
                top: (a.y + b.y) / 2 - 3,
                width: long,
                height: 6,
                borderRadius: 3,
                backgroundColor: withAlpha(colors.primary, 0.6),
                transform: [{ rotate: `${Math.atan2(b.y - a.y, b.x - a.x)}rad` }],
              }}
            />
          );
        })}
        {Array.from({ length: PATTERN_SIDE * PATTERN_SIDE }, (_, dot) => {
          const { x, y } = middle(dot);
          const on = path.includes(dot);
          const size = on ? 20 : 14;
          return <View key={dot} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2, backgroundColor: on ? colors.primary : colors.textMuted }} />;
        })}
      </View>
    </View>
  );
}
