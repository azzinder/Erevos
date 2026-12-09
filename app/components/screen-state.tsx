// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { ActivityIndicator, View } from 'react-native';

import { t } from '../lib/i18n';
import { screenErrorLine, screenErrorTitle, type ScreenStateKind } from '../lib/screen-state';
import { useColors } from '../theme/context';
import { Button, Card, Text } from './ui';

// One look for reading, not read and nothing there (#144, lib/screen-state.ts), in place of a
// blank screen: a small spinner with what is read, the error with Try again, or what to do first.

export function ScreenState({
  state,
  what,
  error,
  sensitive = false,
  onRetry,
  emptyTitle,
  emptyText,
  emptyAction,
}: {
  state: Exclude<ScreenStateKind, 'ready'>;
  /** What is being read, as a short line: «Reading the linked devices…». */
  what?: string;
  error?: unknown;
  /** A screen about keys, passwords or backups: the error's own words are not shown. */
  sensitive?: boolean;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyText?: string;
  emptyAction?: { title: string; onPress: () => void };
}) {
  const colors = useColors();
  if (state === 'loading') {
    return (
      <View accessibilityLiveRegion="polite" accessibilityRole="progressbar" accessibilityLabel={what ?? t('Reading…')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 16, justifyContent: 'center' }}>
        <ActivityIndicator color={colors.textMuted} />
        <Text tone="muted">{what ?? t('Reading…')}</Text>
      </View>
    );
  }
  if (state === 'error') {
    const line = screenErrorLine(error, sensitive);
    return (
      <Card>
        <Text variant="bodyStrong" accessibilityRole="alert">
          {screenErrorTitle()}
        </Text>
        <Text tone="muted">{line || t('Nothing was changed. Try again; if it goes on, restart Erevos.')}</Text>
        {onRetry ? <Button title={t('Try again')} onPress={onRetry} /> : null}
      </Card>
    );
  }
  return (
    <Card>
      {emptyTitle ? <Text variant="bodyStrong">{emptyTitle}</Text> : null}
      {emptyText ? <Text tone="muted">{emptyText}</Text> : null}
      {emptyAction ? <Button title={emptyAction.title} kind="secondary" onPress={emptyAction.onPress} /> : null}
    </Card>
  );
}
