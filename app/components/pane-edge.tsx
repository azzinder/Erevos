// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useMemo, useRef } from 'react';
import { PanResponder, Platform, View } from 'react-native';

import { t } from '../lib/i18n';
import { EDGE_STEP } from '../lib/pane-widths';
import { useTheme } from '../theme/context';

// The edge between two panes on a computer (his word 12-13): dragged with the mouse, or moved by the
// arrow keys once it has the focus, it makes the pane at its `side` wider or narrower; a double
// click gives the pane back its own width. It lies over the border the pane already draws.

export function PaneEdge({ side, width, onWidth, onReset }: { side: 'left' | 'right'; width: number; onWidth: (width: number) => void; onReset: () => void }) {
  const { colors } = useTheme();
  const from = useRef(width);
  const now = useRef(width);
  now.current = width;
  // Dragged to the right, a pane at the left grows and one at the right shrinks.
  const sign = side === 'left' ? 1 : -1;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          from.current = now.current;
        },
        onPanResponderMove: (_event, gesture) => onWidth(from.current + sign * gesture.dx),
        onPanResponderTerminationRequest: () => false,
      }),
    [onWidth, sign],
  );
  if (Platform.OS !== 'web') return null;
  const web = {
    onDoubleClick: onReset,
    onKeyDown: (event: { key: string; preventDefault: () => void }) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      onWidth(now.current + (event.key === 'ArrowRight' ? sign : -sign) * EDGE_STEP);
    },
    tabIndex: 0,
  } as object;
  return (
    <View
      {...pan.panHandlers}
      {...web}
      accessibilityRole="adjustable"
      accessibilityLabel={side === 'left' ? t('Width of the list') : t('Width of the details')}
      accessibilityHint={t('Drag it, or use the arrow keys. A double click puts it back.')}
      style={[
        { position: 'absolute', top: 0, bottom: 0, width: 9, zIndex: 5 },
        side === 'left' ? { right: -5 } : { left: -5 },
        { cursor: 'col-resize' } as object,
      ]}
    >
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 4, width: 1, backgroundColor: colors.border }} />
    </View>
  );
}
