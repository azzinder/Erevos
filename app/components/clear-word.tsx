// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { ReactNode } from 'react';
import { View } from 'react-native';

import { wordLines } from '../lib/clear-word';
import { CLEAR_WORD } from '../theme/clear';
import { useTheme } from '../theme/context';
import { Text } from './ui';

// Easy-read view (#201): the word under a button, never cut in the middle of a word, and the
// buttons of a chat's bar on a row of their own under the name, so the name, how the chat is
// protected and the words each have the width of the screen.

/** A button's word on one or two lines, each made smaller until it fits (lib/clear-word.ts). */
export function ClearWord({ word, color }: { word: string; color?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignSelf: 'stretch', alignItems: 'center' }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {wordLines(word).map((line, at) => (
        <Text
          key={at}
          variant="caption"
          numberOfLines={1}
          adjustsFontSizeToFit
          // Never under about 9.5 sp in a view for weak eyes; past that the line ends in «…».
          minimumFontScale={0.7}
          color={color ?? colors.text}
          style={{ textAlign: 'center', fontSize: CLEAR_WORD }}
        >
          {line}
        </Text>
      ))}
    </View>
  );
}

/** A chat bar's buttons: as they are, or in Easy-read view on a row of their own the screen's width. */
export function ClearActions({ children }: { children: ReactNode }) {
  const { look } = useTheme();
  if (!look.clear) return <>{children}</>;
  return <View style={{ flexBasis: '100%', flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-start', paddingTop: 2, paddingBottom: 4 }}>{children}</View>;
}

/** What a chat bar's row takes in Easy-read view: its buttons go under the name (ClearActions). */
export const CLEAR_BAR_WRAP = { flexWrap: 'wrap' as const, rowGap: 2 };
