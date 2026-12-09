// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Pressable, View } from 'react-native';

import { plural } from '../lib/i18n';
import { radius, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';

import { KeyFace } from './key-face';
import { Text } from './ui';

// Small faces laid over one another (#145 Ι): who answered in a thread, who is typing in a group.
// Four at most; each has a ring of the ground around it, so they stay apart.

export function FaceStack({ people, size = 18, ring }: { people: { identity: string; name?: string }[]; size?: number; ring?: string }) {
  const colors = useColors();
  const shown = people.slice(0, 4);
  if (shown.length === 0) return null;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row' }}>
      {shown.map((p, i) => (
        <View key={p.identity} style={{ marginLeft: i === 0 ? 0 : -size * 0.35, borderRadius: (size + 4) / 2, borderWidth: 2, borderColor: ring ?? colors.background }}>
          <KeyFace identity={p.identity} name={p.name} size={size} />
        </View>
      ))}
    </View>
  );
}

/** Under a message answered: how many answers its thread has, with the faces of who wrote them; a tap opens it. */
export function AnswersPill({ count, people, mine, onPress }: { count: number; people: { identity: string; name?: string }[]; mine: boolean; onPress: () => void }) {
  const colors = useColors();
  const words = plural(count, '{n} answer in the thread', '{n} answers in the thread');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={words}
      style={({ pressed }) => ({
        alignSelf: mine ? 'flex-end' : 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginHorizontal: 8,
        marginTop: 2,
        paddingVertical: 4,
        paddingLeft: people.length > 0 ? 4 : 10,
        paddingRight: 10,
        minHeight: 32,
        borderRadius: radius.pill,
        backgroundColor: pressed ? withAlpha(colors.primary, 0.22) : withAlpha(colors.primary, 0.12),
      })}
    >
      <FaceStack people={people} size={18} ring={colors.surface} />
      <Text variant="label" color={colors.accentText} style={{ fontSize: 13 }}>
        {words} ›
      </Text>
    </Pressable>
  );
}
