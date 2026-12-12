// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import type { ClearProblem } from '../lib/clear-home';
import { missingLine } from '../lib/receive-ready';
import { useColors } from '../theme/context';
import { checkTitle } from './check-card';
import type { CheckId } from '../lib/permission-checks';

import { EDITION, editionName } from '../lib/edition';
import { plural, t } from '../lib/i18n';
import { CLEAR_EDITION, CLEAR_TARGET, newsLine } from '../theme/clear';
import { radius, space } from '../theme/colors';
import { LockIcon, PencilIcon, SearchIcon, TrashIcon } from './icons';
import { Button, Text } from './ui';

const WHITE = '#FFFFFF';

/** How high the lock's button in the plate is at least (Κ6). */
export const CLEAR_LOCK = 52;

/**
 * The top of the home screen in Clear view (Κ3): a plate in the edition's colour with the app's
 * name, «Messages», what is new and from whom, and two buttons with words, Write and Search. The
 * lock is in the plate, on the name's line (Κ6): a framed button with its word, so no row stands
 * empty above the plate; what the menu held is in «Others» (app/more.tsx).
 */
export function ClearHomeTop({ news, from, onWrite, onWriteLong, writeHold, onSearch, searching, lock }: {
  /** Messages not read. */
  news: number;
  /** Who they came from, newest first. */
  from: readonly string[];
  onWrite: (() => void) | null;
  /** Held down, Write does what holding New chat did: the PIN of hidden chats, felt only. */
  onWriteLong?: () => void;
  writeHold?: number;
  onSearch: (() => void) | null;
  searching: boolean;
  /** The lock: what it says to a screen reader, what a tap and a hold do, and whether other spaces hold unread. */
  lock: { label: string; hint?: string; onPress: () => void; onLongPress?: () => void; dot?: string | null };
}) {
  const ground = EDITION === 'plus' ? CLEAR_EDITION.plus : CLEAR_EDITION.erevos;
  const line = newsLine(news, from, {
    none: t('Nothing new'),
    count: (n) => plural(n, '{n} new message', '{n} new messages'),
    joined: (count, names) => t('{count}, from {names}', { count, names }),
    and: t(' and '),
    more: (n) => plural(n, '{n} more person', '{n} more people'),
  });
  const button = (label: string, sign: ReactNode, onPress: () => void, filled: boolean, state?: { expanded: boolean }, onLongPress?: () => void) => (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={onLongPress ? writeHold : undefined}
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
      <View accessibilityRole="header" style={{ backgroundColor: ground, borderRadius: radius.lg, padding: space.lg, gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
          <Text variant="label" color={WHITE} style={{ flexShrink: 1 }}>
            {editionName()}
          </Text>
          <Pressable
            onPress={lock.onPress}
            onLongPress={lock.onLongPress}
            accessibilityRole="button"
            accessibilityLabel={lock.dot ? `${lock.label}. ${lock.dot}` : lock.label}
            accessibilityHint={lock.hint}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              minHeight: CLEAR_LOCK,
              paddingHorizontal: space.md,
              borderRadius: radius.pill,
              borderWidth: 2,
              borderColor: WHITE,
              backgroundColor: pressed ? 'rgba(255,255,255,0.16)' : 'transparent',
            })}
          >
            <LockIcon color={WHITE} size={20} />
            <Text variant="bodyStrong" color={WHITE} numberOfLines={1}>
              {t('Lock')}
            </Text>
            {lock.dot ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: WHITE }} /> : null}
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
          <Text variant="title" color={WHITE} style={{ flexShrink: 1 }}>
            {t('Messages')}
          </Text>
          {/* A small orbit, for the eye only (Κ7 3): faint, and nothing a screen reader stops at. */}
          <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: 36, height: 36, opacity: 0.45, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ position: 'absolute', width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: WHITE }} />
            <View style={{ position: 'absolute', width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: WHITE }} />
            <View style={{ position: 'absolute', top: 1, right: 5, width: 8, height: 8, borderRadius: 4, backgroundColor: WHITE }} />
          </View>
        </View>
        <Text color={WHITE}>{line}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs }}>
          {onWrite ? button(t('Write'), <PencilIcon color={ground} size={20} />, onWrite, true, undefined, onWriteLong) : null}
          {onSearch ? button(searching ? t('Close the search') : t('Search'), <SearchIcon color={WHITE} size={20} />, onSearch, false, { expanded: searching }) : null}
        </View>
      </View>
    </View>
  );
}

/** Where the card's button goes, by what is wrong. */
export function problemHref(problem: ClearProblem): Href {
  return problem.kind === 'no-server' ? '/chat?setup=1' : problem.kind === 'no-way' ? '/ways' : '/permissions';
}

/**
 * The one card that says what is wrong (Κ6 4), above the row of Services and Trash: a red bar and a
 * sign, a title, one sentence on what it means, and «Fix it», which opens the screen the Ways' line
 * or the line about receiving opened. Nothing shows when all is well.
 */
export function ClearProblemCard({ problem }: { problem: ClearProblem }) {
  const colors = useColors();
  const title = problem.kind === 'no-server' ? t('No server yet') : problem.kind === 'no-way' ? t('Messages are not going out') : t('Notifications do not arrive');
  const line =
    problem.kind === 'no-server'
      ? t('Until a server is set, your messages cannot go out or come in.')
      : problem.kind === 'no-way'
        ? problem.waiting > 0
          ? plural(problem.waiting, 'No way out works now. {n} message waits to go.', 'No way out works now. {n} messages wait to go.')
          : t('No way out works now. What you write waits until one does.')
        : t('With {app} closed you will not learn of new messages. Missing: {what}.', { app: editionName(), what: missingLine(problem.missing.map((id) => checkTitle(id as CheckId))) });
  return (
    <View
      accessibilityRole="alert"
      style={{ flexDirection: 'row', borderRadius: radius.lg, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' }}
    >
      <View style={{ width: 8, backgroundColor: colors.danger }} />
      <View style={{ flex: 1, padding: space.md, gap: space.sm }}>
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
          <Text variant="bodyStrong" color={colors.danger} accessibilityElementsHidden importantForAccessibility="no">
            ⚠
          </Text>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="bodyStrong">{title}</Text>
            <Text tone="muted">{line}</Text>
          </View>
        </View>
        <Button title={t('Fix it')} onPress={() => router.push(problemHref(problem))} style={{ alignSelf: 'flex-start' }} />
      </View>
    </View>
  );
}

/** A framed button of Clear view's row under the plate (Κ6 3), 56 dp high: Trash, Spam, Archived. */
export function ClearRowButton({ label, onPress, selected, bin }: { label: string; onPress: () => void; selected?: boolean; bin?: boolean }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
        minHeight: CLEAR_TARGET,
        paddingHorizontal: space.lg,
        borderRadius: radius.pill,
        borderWidth: 2,
        borderColor: colors.text,
        backgroundColor: selected ? colors.text : pressed ? 'rgba(127,127,127,0.16)' : 'transparent',
      })}
    >
      {bin ? <TrashIcon color={selected ? colors.background : colors.text} size={20} /> : null}
      <Text variant="bodyStrong" color={selected ? colors.background : colors.text} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
