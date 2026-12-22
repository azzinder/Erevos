// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { CAN_BACK_UP } from '../lib/backup-folder';
import { backupReminder, onBackupRemind, remindLater } from '../lib/backup-remind';
import { plural, t } from '../lib/i18n';
import { damagedFiles, onDamagedFiles, startDamagedAnew } from '../lock/damaged-files';
import { restoreCutOff } from '../lock/restored';
import { radius, space, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { fontStyle, Text } from './ui';

// On the home screen, when no backup was made for two weeks (#132, lib/backup-remind.ts): tapped,
// Backups opens; **Not now** says it again in three days. Before it, a restore that was cut off
// (lock/restored.ts restoreCutOff: the app killed or the phone off while it put a backup back): the
// phone may be part backup, part before, so it says to restore the same backup again, until a
// restore ends or a backup is made by hand (what the phone holds then is kept); **Not now** says it
// again at the next start. And before both, a file of Erevos that is there and cannot be read
// (lock/damaged-files.ts): nothing is saved over it and no automatic backup runs until a backup is
// restored, or **Start it empty** is tapped twice, which sets the damaged file aside.

export function BackupBanner() {
  const { colors } = useTheme();
  const [days, setDays] = useState<number | null>(null);
  const [cutOff, setCutOff] = useState(false);
  const [later, setLater] = useState(false);
  useEffect(() => {
    let live = true;
    const cut = () =>
      void restoreCutOff()
        .then((at) => {
          if (live) setCutOff(at > 0);
        })
        .catch(() => undefined);
    cut();
    if (!CAN_BACK_UP) return () => {
      live = false;
    };
    const look = () => {
      cut();
      void backupReminder()
        .then((d) => {
          if (live) setDays(d);
        })
        .catch(() => undefined);
    };
    look();
    const stop = onBackupRemind(look);
    const timer = setInterval(look, 3600_000);
    return () => {
      live = false;
      stop();
      clearInterval(timer);
    };
  }, []);
  if (cutOff && !later) {
    const cutTitle = t('The restore did not finish');
    const cutLine = t('A restore of a backup did not reach its end, so some of what is here may be from the backup and some from before. Restore the same backup again: one tap opens Backups.');
    return (
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: withAlpha(colors.danger, 0.5), backgroundColor: withAlpha(colors.danger, 0.12) }}>
        <Pressable onPress={() => router.push('/backup')} accessibilityRole="button" accessibilityLabel={`${cutTitle}. ${cutLine}`} style={({ pressed }) => [{ flex: 1, gap: 2 }, pressed && { opacity: 0.7 }]}>
          <Text variant="caption" color={colors.danger} style={fontStyle('600')}>
            {cutTitle}
          </Text>
          <Text variant="caption" tone="muted">
            {cutLine}
          </Text>
        </Pressable>
        <Pressable onPress={() => setLater(true)} accessibilityRole="button" accessibilityLabel={t('Not now')} hitSlop={10}>
          <Text variant="caption" tone="muted">
            {t('Not now')}
          </Text>
        </Pressable>
      </View>
    );
  }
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

/** Above everything on the home screen while a file of Erevos is there and cannot be read (lock/damaged-files.ts). */
export function DamagedBanner() {
  const { colors } = useTheme();
  const [damaged, setDamaged] = useState(() => damagedFiles().length);
  const [sure, setSure] = useState(false);
  useEffect(() => onDamagedFiles(() => setDamaged(damagedFiles().length)), []);
  if (damaged === 0) return null;
  const damagedTitle = t('Some of what Erevos keeps cannot be read');
  const damagedLine = CAN_BACK_UP
    ? t('A file of Erevos is damaged, so that part shows empty and nothing new is kept in it. Restore a backup: one tap opens Backups. Or start that part empty; the damaged file is set aside, not deleted.')
    : t('A file of Erevos is damaged, so that part shows empty and nothing new is kept in it. You can start that part empty; the damaged file is set aside, not deleted.');
  const anew = sure ? t('Tap again to start it empty') : t('Start it empty');
  return (
    <View style={{ gap: space.xs, padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: withAlpha(colors.danger, 0.5), backgroundColor: withAlpha(colors.danger, 0.12) }}>
      <Pressable disabled={!CAN_BACK_UP} onPress={() => router.push('/backup')} accessibilityRole={CAN_BACK_UP ? 'button' : 'text'} accessibilityLabel={`${damagedTitle}. ${damagedLine}`} style={({ pressed }) => [{ gap: 2 }, pressed && { opacity: 0.7 }]}>
        <Text variant="caption" color={colors.danger} style={fontStyle('600')}>
          {damagedTitle}
        </Text>
        <Text variant="caption" tone="muted">
          {damagedLine}
        </Text>
      </Pressable>
      <Pressable
        onPress={() => {
          if (!sure) return setSure(true);
          setSure(false);
          void startDamagedAnew().catch(() => undefined);
        }}
        accessibilityRole="button"
        accessibilityLabel={anew}
        hitSlop={10}
        style={{ alignSelf: 'flex-end' }}>
        <Text variant="caption" color={colors.danger} style={fontStyle('600')}>
          {anew}
        </Text>
      </Pressable>
    </View>
  );
}
