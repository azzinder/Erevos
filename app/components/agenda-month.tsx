// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { inDay, isWhole, monthDays, monthOf, type AgendaItem } from '../lib/agenda';
import { clockOf } from '../lib/appointment-words';
import { locale, plural, t } from '../lib/i18n';
import { laterDay } from '../lib/later';
import { radius, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';
import { Text } from './ui';

// The Agenda's month (his word of 01-01): its weeks one under the other, each day with what it
// holds, as dots on a phone and by name where there is room. A day tapped shows its events under
// the month (components/agenda.tsx); the days around the month are there too, fainter.

/** From this wide on, a day says its events by name. */
const NAMED_FROM = 92;
const MOST_DOTS = 4;
const MOST_NAMES = 3;

export function AgendaMonth({ day, items, today, onDay }: {
  /** The day chosen, by its first moment: the month shown is its own. */
  day: number;
  items: readonly AgendaItem[];
  today: number;
  onDay: (day: number) => void;
}) {
  const colors = useColors();
  const [wide, setWide] = useState(0);
  const named = wide / 7 >= NAMED_FROM;
  const month = monthOf(day);
  const weeks = useMemo(() => {
    const days = monthDays(month).map((one) => ({ day: one, items: inDay(items, one) }));
    return Array.from({ length: days.length / 7 }, (_, n) => days.slice(n * 7, n * 7 + 7));
  }, [month, items]);
  const weekday = (at: number) => {
    try {
      return new Date(at).toLocaleDateString(locale(), { weekday: 'short' });
    } catch {
      return '';
    }
  };
  const colorOf = (item: AgendaItem) => item.from?.color ?? (item.missed ? colors.warning : colors.primary);
  return (
    <View onLayout={(e) => setWide(e.nativeEvent.layout.width)}>
      <View style={{ flexDirection: 'row', paddingBottom: 4 }} importantForAccessibility="no-hide-descendants" aria-hidden>
        {weeks[0].map((one) => (
          <Text key={one.day} variant="caption" tone="muted" numberOfLines={1} style={{ flex: 1, textAlign: 'center' }}>
            {weekday(one.day)}
          </Text>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0].day} style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: withAlpha(colors.border, 0.6) }}>
          {week.map((one) => {
            const on = one.day === today;
            const chosen = one.day === day;
            const count = one.items.length;
            return (
              <Pressable
                key={one.day}
                onPress={() => onDay(one.day)}
                accessibilityRole="button"
                accessibilityState={{ selected: chosen }}
                accessibilityLabel={[laterDay(one.day), on ? t('Today') : '', count > 0 ? plural(count, '{n} event', '{n} events') : ''].filter(Boolean).join(', ')}
                style={({ pressed }) => ({
                  flex: 1,
                  minWidth: 0,
                  minHeight: named ? 96 : 52,
                  paddingVertical: 4,
                  paddingHorizontal: named ? 3 : 0,
                  gap: named ? 2 : 4,
                  borderRadius: radius.md,
                  opacity: monthOf(one.day) === month ? 1 : 0.45,
                  backgroundColor: chosen ? withAlpha(colors.primary, 0.16) : pressed ? colors.surfacePressed : undefined,
                })}
              >
                <View style={{ alignSelf: 'center', minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.primary : 'transparent' }}>
                  <Text variant={on || chosen ? 'bodyStrong' : 'body'} color={on ? colors.onPrimary : undefined}>
                    {new Date(one.day).getDate()}
                  </Text>
                </View>
                {named ? (
                  <>
                    {one.items.slice(0, MOST_NAMES).map((item) => (
                      <View key={item.key} style={{ borderRadius: 5, borderLeftWidth: 3, borderColor: colorOf(item), paddingHorizontal: 4, paddingVertical: 1, ...(item.asked ? { borderWidth: 1, borderLeftWidth: 1, borderStyle: 'dashed' as const } : { backgroundColor: withAlpha(colorOf(item), 0.2) }) }}>
                        <Text style={{ fontSize: 11, lineHeight: 15 }} numberOfLines={1}>
                          {isWhole(item) || item.start < one.day ? item.title : `${clockOf(item.start)} ${item.title}`}
                        </Text>
                      </View>
                    ))}
                    {count > MOST_NAMES ? (
                      <Text style={{ fontSize: 11, lineHeight: 14, textAlign: 'center' }} tone="muted">
                        +{count - MOST_NAMES}
                      </Text>
                    ) : null}
                  </>
                ) : (
                  <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 3, height: 6 }}>
                    {one.items.slice(0, count > MOST_DOTS ? MOST_DOTS - 1 : MOST_DOTS).map((item) => (
                      <View key={item.key} style={{ width: 6, height: 6, borderRadius: 3, ...(item.asked ? { borderWidth: 1, borderColor: colorOf(item) } : { backgroundColor: colorOf(item) }) }} />
                    ))}
                    {count > MOST_DOTS ? (
                      <Text style={{ fontSize: 10, lineHeight: 10 }} tone="muted">
                        +
                      </Text>
                    ) : null}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
