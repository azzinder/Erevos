// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Pressable, View } from 'react-native';

import { tap } from '../lib/haptics';
import { plural } from '../lib/i18n';
import { radius, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { useGlassPane } from './glass-blur';
import { font, Text } from './ui';

// Parts of one screen side by side in one pane of glass, the part shown lit in the accent (#174,
// his card on the mock-up of Calls and Contacts): the Calls' Recents, Keypad and Favourites.

export function Segments<K extends string>({ items, current, onPick }: {
  /** `dot`: a small dot after the label, and what it says to a screen reader; `count`: how many wait there, as a number. */
  items: readonly { key: K; label: string; dot?: string | null; count?: number }[];
  current: K;
  onPick: (key: K) => void;
}) {
  const { colors } = useTheme();
  const glass = useGlassPane();
  return (
    <View
      accessibilityRole="tablist"
      style={[
        { flexDirection: 'row', padding: 4, gap: 4, borderRadius: radius.lg + 4, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
        glass,
      ]}
    >
      {items.map((item) => {
        const on = item.key === current;
        return (
          <Pressable
            key={item.key}
            onPress={() => {
              if (on) return;
              tap();
              onPick(item.key);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={item.dot ? `${item.label}, ${item.dot}` : item.count ? `${item.label}, ${plural(item.count, '{n} new post', '{n} new posts')}` : item.label}
            style={({ pressed }) => ({
              flex: 1,
              flexDirection: 'row',
              gap: 6,
              minHeight: 40,
              paddingHorizontal: 6,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.lg,
              backgroundColor: on ? colors.primary : pressed ? colors.surfacePressed : 'transparent',
              boxShadow: on ? `0px 4px 14px ${withAlpha(colors.primary, 0.35)}` : undefined,
            })}
          >
            <Text variant="label" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ flexShrink: 1 }} color={on ? colors.onPrimary : colors.textMuted}>
              {item.label}
            </Text>
            {item.count ? (
              <View style={{ minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.onPrimary : colors.primary }}>
                <Text variant="caption" color={on ? colors.primary : colors.onPrimary} style={{ fontSize: 12, ...font('700') }}>
                  {item.count > 99 ? '99+' : item.count}
                </Text>
              </View>
            ) : null}
            {item.dot ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: on ? colors.onPrimary : colors.primary }} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
