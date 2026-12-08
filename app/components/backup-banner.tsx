// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { CAN_BACK_UP } from '../lib/backup-folder';
import { backupReminder, onBackupRemind, remindLater } from '../lib/backup-remind';
import { plural, t } from '../lib/i18n';
import { radius, space, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { fontStyle, Text } from './ui';

// On the home screen, when no backup was made for two weeks (#132, lib/backup-remind.ts): tapped,
// Backups opens; **Not now** says it again in three days.

export function BackupBanner() {
  const { colors } = useTheme();
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => {
    if (!CAN_BACK_UP) return;
    let live = true;
    const look = () =>
      void backupReminder()
        .then((d) => {
          if (live) setDays(d);
        })
        .catch(() => undefined);
    look();
    const stop = onBackupRemind(look);
    const timer = setInterval(look, 3600_000);
    return () => {
      live = false;
      stop();
      clearInterval(timer);
    };
  }, []);
  if (days === null) return null;
  const title = t('Make a backup');
  const line = plural(days, 'No backup for {n} day: one tap opens Backups.', 'No backup for {n} days: one tap opens Backups.');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: withAlpha(colors.warning, 0.5), backgroundColor: withAlpha(colors.warning, 0.12) }}>
      <Pressable onPress={() => router.push('/backup')} accessibilityRole="button" accessibilityLabel={`${title}. ${line}`} style={({ pressed }) => [{ flex: 1, gap: 2 }, pressed && { opacity: 0.7 }]}>
        <Text variant="caption" color={colors.warning} style={fontStyle('600')}>
          {title}
        </Text>
        <Text variant="caption" tone="muted">
          {line}
        </Text>
      </Pressable>
      <Pressable onPress={() => void remindLater()} accessibilityRole="button" accessibilityLabel={t('Not now')} hitSlop={10}>
        <Text variant="caption" tone="muted">
          {t('Not now')}
        </Text>
      </Pressable>
    </View>
  );
}
