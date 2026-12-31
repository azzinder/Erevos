// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { createContext, useContext } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';

import { NO, YES, type Appointment, type Draft } from '../lib/appointment';
import { clockOf, whenWords } from '../lib/appointment-words';
import { locale, t } from '../lib/i18n';
import { laterLabel } from '../lib/later';
import { inkOn, radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';
import type { Voter } from './poll';
import { Text } from './ui';

// An appointment in its bubble, in a contact's chat and in a group: its day as a leaf of a calendar,
// what, when and where, how it stands, and Yes, No or another time. It travels as a poll with those
// two answers (lib/appointment.ts), which is what an Erevos from before shows.

/** How the appointments of the chat shown stand, by the tag of their messages, and how another time of one is proposed. */
export const AppointmentsHere = createContext<{ standing: ReadonlyMap<string, 'now' | 'old' | 'open'>; propose?: (draft: Draft) => void }>({ standing: new Map() });

const part = (at: number, options: Intl.DateTimeFormatOptions) => {
  try {
    return new Date(at).toLocaleDateString(locale(), options);
  } catch {
    return '';
  }
};

export function AppointmentCard({ w, tag, mine, voters, chose, closed, onChoose, onEnd, ink }: {
  w: Appointment;
  tag: string;
  mine: boolean;
  /** Those who answered, but for this side. */
  voters: Voter[];
  /** What this side answered. */
  chose: number[];
  closed: boolean;
  onChoose?: (option: number) => void;
  /** Ends it, one of ours. */
  onEnd?: () => void;
  ink?: StyleProp<TextStyle>;
}) {
  const colors = useColors();
  // In the bubble's own ink, which ours and theirs have each their own.
  const tint = (StyleSheet.flatten(ink)?.color as string | undefined) ?? colors.text;
  const here = useContext(AppointmentsHere);
  const stands = closed ? 'over' : (here.standing.get(tag) ?? 'open');
  const past = w.at + Math.max(1, w.l) * 60_000 <= Date.now();
  const said = (option: number) => voters.filter((voter) => voter.chose.includes(option)).map((voter) => voter.name).join(', ');
  const [yes, no] = [said(YES), said(NO)];
  const line =
    stands === 'over'
      ? t('Cancelled')
      : stands === 'old'
        ? t('No longer holds')
        : stands === 'now'
          ? t('Agreed · it is in your Agenda')
          : mine
            ? no
              ? t('{name} said No', { name: no })
              : t('Waiting for a Yes')
            : chose.includes(NO)
              ? t('You said No')
              : t('Does it suit you?');
  const off = stands === 'over' || stands === 'old';
  const live = !off && !past;
  return (
    <View style={{ gap: space.sm, minWidth: 236, opacity: off ? 0.65 : 1 }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
        <View importantForAccessibility="no-hide-descendants" aria-hidden style={{ width: 52, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
          <View style={{ backgroundColor: off ? colors.textMuted : colors.danger, paddingVertical: 2 }}>
            <Text style={{ fontSize: 11, lineHeight: 14, fontWeight: '700', textAlign: 'center' }} color="#ffffff" numberOfLines={1}>
              {part(w.at, { month: 'short' })}
            </Text>
          </View>
          <Text style={{ fontSize: 22, lineHeight: 27, fontWeight: '700', textAlign: 'center' }}>{new Date(w.at).getDate()}</Text>
          <Text style={{ fontSize: 11, lineHeight: 14, textAlign: 'center', paddingBottom: 3 }} tone="muted" numberOfLines={1}>
            {part(w.at, { weekday: 'short' })}
          </Text>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={[ink, { fontWeight: '700' }, stands === 'over' && { textDecorationLine: 'line-through' }]}>{w.t}</Text>
          <Text style={[ink, { fontSize: 14, lineHeight: 19 }]} accessibilityLabel={whenWords(w.at, w.l, !!w.a)}>
            {w.a ? (w.l > 1440 ? whenWords(w.at, w.l, true) : t('Whole day')) : `${clockOf(w.at)} – ${clockOf(w.at + w.l * 60_000)}`}
          </Text>
          {w.o !== undefined && w.o !== w.at ? <Text style={[ink, { fontSize: 13, opacity: 0.8 }]}>{t('It was {when}', { when: laterLabel(w.o) })}</Text> : null}
          {w.p ? (
            <Text style={[ink, { fontSize: 13, opacity: 0.8 }]} numberOfLines={3}>
              {w.p}
            </Text>
          ) : null}
        </View>
      </View>
      <Text style={[ink, { fontSize: 13, fontWeight: '600' }]}>{line}</Text>
      {yes && (voters.length > 1 || !mine) ? <Text style={[ink, { fontSize: 13, opacity: 0.85 }]}>{t('Yes: {names}', { names: yes })}</Text> : null}
      {no && stands !== 'over' && (voters.length > 1 || !mine || stands !== 'open') ? <Text style={[ink, { fontSize: 13, opacity: 0.85 }]}>{t('No: {names}', { names: no })}</Text> : null}
      {live && !mine && onChoose ? (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Answer tint={tint} wide label={t('Yes')} on={chose.includes(YES)} onPress={() => (chose.includes(YES) ? undefined : onChoose(YES))} />
          <Answer tint={tint} wide label={t('No')} on={chose.includes(NO)} onPress={() => (chose.includes(NO) ? undefined : onChoose(NO))} />
        </View>
      ) : null}
      {live && (here.propose && (onChoose || onEnd)) ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          <Answer tint={tint} label={t('Another time')} onPress={() => here.propose!({ t: w.t, at: w.at, l: w.l, ...(w.a ? { a: true as const } : {}), ...(w.p ? { p: w.p } : {}), i: w.i, o: w.at })} />
          {mine && onEnd ? <Answer tint={tint} label={t('Cancel it')} onPress={onEnd} /> : null}
        </View>
      ) : null}
    </View>
  );
}

function Answer({ label, on, wide, tint, onPress }: { label: string; on?: boolean; wide?: boolean; tint: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={on === undefined ? undefined : { selected: on }}
      style={({ pressed }) => ({ minHeight: 42, paddingHorizontal: space.lg, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center', ...(wide ? { flex: 1 } : {}), backgroundColor: on ? colors.primary : withAlpha(tint, pressed ? 0.24 : 0.12) })}
    >
      <Text variant="label" color={on ? inkOn(colors.primary) : tint}>
        {on ? `✓ ${label}` : label}
      </Text>
    </Pressable>
  );
}
