// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';

import { press } from '../lib/haptics';
import { shownReminder, unreadSummary } from '../lib/home-summary';
import { t, plural } from '../lib/i18n';
import { rowTime, shownName, type InboxRow } from '../lib/inbox';
import type { Note } from '../lib/myself';
import { radius, space, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { RowFace, rowHref } from './chat-row';
import { BellIcon, SmsIcon } from './icons';
import { MyselfFace } from './myself-face';
import { Text } from './ui';

// The top of the home screen (#139, lib/home-summary.ts): two cards, what is not read and the
// reminder, and the pinned chats as a row of faces, Chat with myself first.

export function SummaryCards({ rows, notes, now, unreadOnly, onUnread, onRemind }: {
  rows: readonly InboxRow[];
  notes: readonly Note[] | null;
  now: number;
  unreadOnly: boolean;
  /** Shows only the chats with messages not read, or all again. */
  onUnread: () => void;
  /** With no reminder: write one (Remind me). */
  onRemind: () => void;
}) {
  const { colors } = useTheme();
  const unread = unreadSummary(rows);
  const reminder = notes ? shownReminder(notes, now) : null;
  const card = (on: boolean) => ({
    flex: 1,
    minWidth: 0,
    gap: 2,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: on ? withAlpha(colors.primary, 0.14) : colors.surface,
    borderWidth: 1,
    borderColor: on ? withAlpha(colors.primary, 0.5) : colors.border,
  });
  const line = (note: Note) => note.text.split('\n')[0] || (note.voice ? t('Voice message') : (note.file?.name ?? ''));
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      <Pressable
        onPress={onUnread}
        accessibilityRole="button"
        accessibilityState={{ selected: unreadOnly }}
        accessibilityHint={unreadOnly ? t('Shows every chat again') : t('Shows only the chats with messages not read')}
        style={({ pressed }) => [card(unreadOnly), pressed && { opacity: 0.75 }]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <SmsIcon color={colors.primary} size={15} />
          <Text variant="caption" tone="muted" style={{ fontWeight: '600' }}>
            {t('Unread')}
          </Text>
        </View>
        <Text variant="title">{String(unread.messages)}</Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {unread.chats === 0 ? t('All read') : plural(unread.chats, 'in {n} chat', 'in {n} chats')}
        </Text>
      </Pressable>
      <Pressable
        onPress={() => (reminder ? router.push('/myself' as Href) : onRemind())}
        accessibilityRole="button"
        style={({ pressed }) => [card(!!reminder?.due), pressed && { opacity: 0.75 }]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <BellIcon color={reminder?.due ? colors.warning : colors.primary} size={15} />
          <Text variant="caption" tone="muted" style={{ fontWeight: '600' }}>
            {t('Reminder')}
          </Text>
        </View>
        <Text variant="title" numberOfLines={1}>
          {reminder ? rowTime(reminder.note.due!, now) : '—'}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {reminder ? line(reminder.note) : t('Tap to add one')}
        </Text>
      </Pressable>
    </View>
  );
}

export function PinnedFaces({ rows, online, myself, onLong }: {
  rows: readonly InboxRow[];
  online: ReadonlySet<string>;
  /** Chat with myself first (Erevos on). */
  myself: boolean;
  onLong: (row: InboxRow) => void;
}) {
  const { colors } = useTheme();
  if (rows.length === 0 && !myself) return null;
  const face = (key: string, label: string, unread: number, picture: React.ReactNode, onPress: () => void, onLongPress?: () => void) => (
    <Pressable
      key={key}
      onPress={onPress}
      onLongPress={
        onLongPress
          ? () => {
              press();
              onLongPress();
            }
          : undefined
      }
      accessibilityRole="button"
      accessibilityLabel={unread ? `${label}${t(', {n} not read', { n: unread })}` : label}
      style={({ pressed }) => ({ width: 64, alignItems: 'center', gap: 4, opacity: pressed ? 0.7 : 1 })}
    >
      <View style={{ padding: 2, borderRadius: 32, borderWidth: 2, borderColor: unread ? colors.primary : withAlpha(colors.primary, 0.35) }}>{picture}</View>
      <Text variant="caption" numberOfLines={1} style={{ fontSize: 12 }}>
        {label}
      </Text>
    </Pressable>
  );
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingVertical: 2 }}>
      {myself ? face('myself', t('Me'), 0, <MyselfFace size={50} />, () => router.push('/myself' as Href)) : null}
      {rows.map((row) => face(row.identity, shownName(row), row.muted ? 0 : row.unread, <RowFace row={row} size={50} online={online.has(row.identity)} />, () => router.push(rowHref(row) as Href), () => onLong(row)))}
    </ScrollView>
  );
}
