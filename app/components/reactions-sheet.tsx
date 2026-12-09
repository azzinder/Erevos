// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { t } from '../lib/i18n';
import { rowTime } from '../lib/inbox';
import { reactedIn, reactionTabs, type Reacted, type ReactionSort } from '../lib/reactions-list';
import { space } from '../theme/colors';
import { Chip, Sheet, Text } from './ui';

// Who reacted to a message, and when (#145 Ν): tabs All and one per emoji with how many, and the
// order, newest first or the most used emoji first. Tapping the reactions under a group's message
// opens it; its menu is still a hold away.
export function ReactionsSheet({ visible, list, nameOf, onClose }: {
  visible: boolean;
  list: Reacted[];
  /** A member's name, '' being this phone's owner. */
  nameOf: (who: string) => string;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<string | null>(null);
  const [sort, setSort] = useState<ReactionSort>('time');
  useEffect(() => {
    if (visible) setTab(null);
  }, [visible]);
  const tabs = reactionTabs(list);
  const rows = reactedIn(list, tab, sort);
  const now = Date.now();
  return (
    <Sheet visible={visible} onClose={onClose} title={t('Reactions')}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingBottom: space.sm }}>
        <Chip label={`${t('All')} ${list.length}`} selected={tab === null} onPress={() => setTab(null)} />
        {tabs.map(({ emoji, n }) => (
          <Chip key={emoji} label={`${emoji} ${n}`} selected={tab === emoji} onPress={() => setTab(emoji)} />
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: space.sm, paddingBottom: space.sm }}>
        <Chip label={t('Newest first')} selected={sort === 'time'} onPress={() => setSort('time')} />
        <Chip label={t('Most used first')} selected={sort === 'count'} onPress={() => setSort('count')} />
      </View>
      {rows.map((r) => (
        <View key={`${r.who}|${r.emoji}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm }}>
          <Text style={{ fontSize: 22, lineHeight: 28 }}>{r.emoji}</Text>
          <Text variant="body" numberOfLines={1} style={{ flex: 1 }}>
            {nameOf(r.who)}
          </Text>
          <Text variant="caption" tone="muted">
            {r.at ? rowTime(r.at, now) : ''}
          </Text>
        </View>
      ))}
    </Sheet>
  );
}
