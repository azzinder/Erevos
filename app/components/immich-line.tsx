// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { immichStatus, watchImmichStatus, type ImmichStatus } from '../lib/collection-immich';
import { plural, t } from '../lib/i18n';
import type { CollectionPlace } from '../lock/collection-data';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { Text } from './ui';

/** How sending to the Immich server goes, in words: how many wait, whether for Wi-Fi, and why the last did not go. */
export function immichText(count: number, status: ImmichStatus | null): string {
  const parts: string[] = [];
  if (status?.running) parts.push(plural(count, 'Sending to Immich: {n} file left…', 'Sending to Immich: {n} files left…'));
  else parts.push(count > 0 ? plural(count, '{n} file waits to go to Immich.', '{n} files wait to go to Immich.') : t('Nothing waits to go to Immich.'));
  if (!status?.running && status?.wifi && count > 0) parts.push(plural(count, 'It goes once the phone is on Wi-Fi.', 'They go once the phone is on Wi-Fi.'));
  if (status?.error) parts.push(t('It did not go: {error}', { error: status.error }));
  return parts.join(' ');
}

/**
 * The Collection's own line for what did not go to the place's Immich server, or waits for Wi-Fi
 * (lib/collection-immich.ts), so it is seen without opening the settings; a tap opens them. Nothing
 * while all goes well.
 */
export function ImmichLine({ place, onPress }: { place: CollectionPlace; onPress: () => void }) {
  const colors = useColors();
  const [status, setStatus] = useState<ImmichStatus | null>(() => immichStatus(place));
  useEffect(() => {
    setStatus(immichStatus(place));
    return watchImmichStatus(place, setStatus);
  }, [place]);
  if (!status || !(status.error || (status.wifi && !status.running && status.left > 0))) return null;
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <Text variant="caption" color={status.error ? colors.warning : colors.textMuted} style={styles.line}>
        {immichText(status.left, status)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { paddingHorizontal: space.lg, paddingBottom: space.sm },
});
