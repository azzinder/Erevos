// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Platform, type ViewStyle } from 'react-native';

import { useTheme } from '../theme/context';
import { CAN_BLUR, GLASS_BLUR, glassEdge, glassLift, glassSide } from '../theme/glass';

// What the glass look (theme/glass.ts) adds to a view, as in LPHL FASOULI (src/components/glass.ts).

/**
 * A CSS gradient as a background: browsers take it as backgroundImage (React Native Web passes it
 * through), phones as experimental_backgroundImage (React Native's own parser: explicit units only).
 */
export function gradientStyle(css: string): ViewStyle {
  return Platform.OS === 'web' ? ({ backgroundImage: css } as unknown as ViewStyle) : { experimental_backgroundImage: css };
}

const BLUR = { backdropFilter: GLASS_BLUR } as unknown as ViewStyle;

/**
 * Under glass, what bars and sheets show through is blurred where the engine can (browsers; not
 * SailfishOS's, nor the phones): elsewhere bars keep their dense glass and sheets turn nearly
 * opaque (colors.popover).
 */
export function useGlassBlur(): ViewStyle | null {
  return useTheme().look.look === 'glass' && CAN_BLUR ? BLUR : null;
}

/**
 * Under glass in panes, a card's lift (#145 Η, deep glass): an inner highlight on its top edge, a
 * soft deep shadow, an edge lit from the top left, and where the engine can, what lies behind it
 * blurred and made more vivid.
 */
export function useGlassLift(): ViewStyle | null {
  const { look, scheme } = useTheme();
  if (look.look !== 'glass' || look.glassKind !== 'cards') return null;
  const side = glassSide(scheme);
  const edge = glassEdge(side);
  return {
    boxShadow: glassLift(side),
    borderTopColor: edge.lit,
    borderLeftColor: edge.half,
    borderRightColor: edge.plain,
    borderBottomColor: edge.plain,
    ...(CAN_BLUR ? BLUR : null),
  };
}
