// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Pressable, View } from 'react-native';

import { rowTime } from '../lib/inbox';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';

import { LitLine } from './search-filters';
import { Text } from './ui';

/**
 * A message found again, starred (app/starred.tsx) or by the home screen's search: whose chat, its
 * line, and when. A tap opens the chat at it.
 */
export function FoundRow({ name, line, at, now, starred = false, query = '', onPress }: { name: string; line: string; at: number; now: number; starred?: boolean; /** The search's words, lit in the line (#145 Κ). */ query?: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        gap: 2,
        padding: space.md,
        borderRadius: radius.md,
        backgroundColor: pressed ? colors.surfacePressed : colors.surface,
      })}
    >
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Text variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
          {name}
        </Text>
        <Text variant="caption" tone="muted">
          {rowTime(at, now)}
        </Text>
      </View>
      <LitLine line={line} query={query} starred={starred} />
    </Pressable>
  );
}
