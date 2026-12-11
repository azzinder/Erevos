// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { EDITION, editionName } from '../lib/edition';
import { plural, t } from '../lib/i18n';
import { CLEAR_EDITION, CLEAR_TARGET, newsLine } from '../theme/clear';
import { radius, space } from '../theme/colors';
import { PencilIcon, SearchIcon } from './icons';
import { Text } from './ui';

const WHITE = '#FFFFFF';

/**
 * The top of the home screen in Clear view (Κ3): a plate in the edition's colour with the app's
 * name, «Messages», what is new and from whom, and two buttons with words, Write and Search. The
 * lock and the menu stay beside it, as `tools`.
 */
export function ClearHomeTop({ news, from, onWrite, onSearch, searching, tools }: {
  /** Messages not read. */
  news: number;
  /** Who they came from, newest first. */
  from: readonly string[];
  onWrite: (() => void) | null;
  onSearch: (() => void) | null;
  searching: boolean;
  tools: ReactNode;
}) {
  const ground = EDITION === 'plus' ? CLEAR_EDITION.plus : CLEAR_EDITION.erevos;
  const line = newsLine(news, from, {
    none: t('Nothing new'),
    count: (n) => plural(n, '{n} new message', '{n} new messages'),
    joined: (count, names) => t('{count}, from {names}', { count, names }),
    and: t(' and '),
    more: (n) => plural(n, '{n} more person', '{n} more people'),
  });
  const button = (label: string, sign: ReactNode, onPress: () => void, filled: boolean, state?: { expanded: boolean }) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={state}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
        minHeight: CLEAR_TARGET,
        paddingHorizontal: space.lg,
        borderRadius: radius.pill,
        borderWidth: 2,
        borderColor: WHITE,
        backgroundColor: filled ? (pressed ? '#E8ECF2' : WHITE) : pressed ? 'rgba(255,255,255,0.16)' : 'transparent',
        flexGrow: 1,
      })}
    >
      {sign}
      <Text variant="bodyStrong" color={filled ? ground : WHITE}>
        {label}
      </Text>
    </Pressable>
  );
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: space.xs }}>{tools}</View>
      <View accessibilityRole="header" style={{ backgroundColor: ground, borderRadius: radius.lg, padding: space.lg, gap: space.sm }}>
        <Text variant="label" color={WHITE}>
          {editionName()}
        </Text>
        <Text variant="title" color={WHITE}>
          {t('Messages')}
        </Text>
        <Text color={WHITE}>{line}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs }}>
          {onWrite ? button(t('Write'), <PencilIcon color={ground} size={20} />, onWrite, true) : null}
          {onSearch ? button(searching ? t('Close the search') : t('Search'), <SearchIcon color={WHITE} size={20} />, onSearch, false, { expanded: searching }) : null}
        </View>
      </View>
    </View>
  );
}
