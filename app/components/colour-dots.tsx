// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Pressable, StyleSheet, View } from 'react-native';

import { mineOf } from '../theme/bubbles';
import { radius, SWATCHES } from '../theme/colors';
import { useColors } from '../theme/context';

import { Text } from './ui';

// The colours offered for messages (theme/colors.ts SWATCHES), as dots to tap: for ours and theirs in
// Appearance (#178), and for one person's in a group (components/person-colour-sheet.tsx).

export function ColourDots({ chosen, choose, signs }: {
  chosen: string;
  choose: (hex: string) => void;
  /** What stands in a dot that someone else has already, by its colour: the first letter of their name. */
  signs?: Readonly<Record<string, string>>;
}) {
  const colors = useColors();
  return (
    <View style={styles.dots}>
      {SWATCHES.map((raw) => {
        const hex = raw.toUpperCase();
        const selected = chosen.toUpperCase() === hex;
        const sign = signs?.[hex];
        return (
          <Pressable
            key={hex}
            onPress={() => choose(hex)}
            accessibilityRole="radio"
            accessibilityLabel={sign ? `${hex}, ${sign}` : hex}
            accessibilityState={{ selected, checked: selected }} aria-checked={selected}
            style={[styles.dot, { backgroundColor: hex, borderWidth: selected ? 3 : 0, borderColor: colors.text }]}
          >
            {sign ? (
              <Text variant="bodyStrong" color={mineOf({ primary: hex, onPrimary: '#FFFFFF', bubbleMine: hex }).ink}>
                {sign}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  dot: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
