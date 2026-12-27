// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { View } from 'react-native';

import type { BackupHealth } from '../lib/backup-health';
import { t } from '../lib/i18n';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';

import { Button, Card, Text } from './ui';

// The card at the top of Backups (app/backup.tsx), before every choice: the last automatic backup
// known to be there, when and where (lib/backup-health.ts), what a backup holds, what went wrong
// last, and Restore test. The test asks for automatic backups' password, as a restore would, then
// reads the newest backup back from each place and opens it; nothing Erevos keeps changes. What it
// found (`tested`) is kept. A backup that is there is not yet one known to open: whether it was
// read back since it was made, and whether the password was tried on it, are said apart (#143),
// with one button that makes a backup and reads it back.

const hint = { fontSize: 14, lineHeight: 20 };

export function BackupHealthCard({ health, when, place, holds, tested, readBack, testing, busy, onBackUpAndCheck, onTest }: {
  health: BackupHealth;
  /** When the confirmed backup was made, as the screen writes times. */
  when: string;
  /** The place it is in, by the name the screen gives it. */
  place: string;
  holds: string;
  /** What the last Restore test here found, and when: null before one. */
  tested: { when: string; whole: boolean } | null;
  /** Whether that backup was read back whole since it was made (#143); null when there is none. */
  readBack: boolean | null;
  testing: boolean;
  busy: boolean;
  /** A backup now, then read back: null with automatic backups off. */
  onBackUpAndCheck: (() => void) | null;
  /** Null where there is nothing to test: no automatic backups, or none made yet. */
  onTest: (() => void) | null;
}) {
  const colors = useColors();
  const dot = health.kind === 'ok' ? colors.success : health.kind === 'off' || health.kind === 'none' ? colors.textFaint : colors.warning;
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />
        <Text variant="bodyStrong" style={{ flex: 1 }}>
          {t('The last confirmed backup')}
        </Text>
      </View>
      {health.kind === 'off' ? (
        <Text variant="caption" tone="muted" style={hint}>
          {t('Automatic backups are off, so Erevos has none to confirm. Turn them on under Automatic backups, below.')}
        </Text>
      ) : (
        <>
          <Text style={hint}>{health.at ? t('{when}, in {place}.', { when, place }) : health.kind === 'late' ? t('There is one, but this device’s clock was ahead when it was made, so when is not known.') : t('None yet: the first is made while Erevos is open.')}</Text>
          {health.kind === 'late' ? (
            <Text variant="caption" color={colors.warning} style={hint}>
              {health.at ? t('It is older than automatic backups should leave it. Keep Erevos open for a moment, or press Back up now.') : t('Erevos makes a new one by itself. Keep it open for a moment, or press Back up now.')}
            </Text>
          ) : null}
          {health.problem ? (
            <Text variant="caption" color={colors.danger} style={hint}>
              {health.problem}
            </Text>
          ) : null}
        </>
      )}
      {health.kind !== 'off' && health.at && readBack !== null ? (
        <Text variant="caption" color={readBack ? undefined : colors.warning} tone={readBack ? 'muted' : undefined} style={hint}>
          {readBack ? t('Read back since it was made: it opens, and its parts are there.') : t('Not read back since it was made, so not yet known to open. Back up and check now reads it back.')}
        </Text>
      ) : null}
      <Text variant="caption" tone="muted" style={hint}>
        {holds}
      </Text>
      {!tested && onTest ? (
        <Text variant="caption" tone="muted" style={hint}>
          {t('Its password has not been tried on it here yet: Restore test does that, as a restore would.')}
        </Text>
      ) : null}
      {tested ? (
        <Text variant="caption" color={tested.whole ? undefined : colors.danger} tone={tested.whole ? 'muted' : undefined} style={hint}>
          {tested.whole
            ? t('Restore test, {when}: the password is right, and the newest backup opens in every place it goes to.', { when: tested.when })
            : t('Restore test, {when}: the password is right, but a backup has a problem. See Check the backups, below.', { when: tested.when })}
        </Text>
      ) : null}
      {onBackUpAndCheck ? (
        <Button title={busy || testing ? t('One moment…') : t('Back up and check now')} loading={busy || testing} disabled={busy || testing} onPress={onBackUpAndCheck} />
      ) : null}
      {onTest ? (
        <Button title={testing ? t('Checking…') : t('Restore test')} kind="secondary" compact loading={testing} disabled={testing || busy} onPress={onTest} style={{ alignSelf: 'flex-start' }} />
      ) : null}
    </Card>
  );
}
