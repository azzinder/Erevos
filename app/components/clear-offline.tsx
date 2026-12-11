// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { t } from '../lib/i18n';
import { waysNow } from '../lib/ways';
import { useWays } from '../lib/ways-read';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';
import { Text } from './ui';

// How often a chat in Clear view looks at the ways, as home does.
const CLEAR_WAYS_EVERY = 10_000;
// How long nothing must take messages before the line shows, so a short reconnect paints and says
// nothing (FABLE! ν1).
export const CLEAR_OFFLINE_AFTER = 8_000;

/**
 * Clear view (Κ4), over the field of a chat: while nothing takes messages, one plain line says so
 * and that writing goes on as always. Drawn only in Clear view, so other chats read no ways.
 */
export function ClearOffline() {
  const colors = useColors();
  const read = useWays(CLEAR_WAYS_EVERY);
  const off = !!read && ['waits', 'none'].includes(waysNow(read.input, read.waiting).state);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!off) {
      setShown(false);
      return;
    }
    const later = setTimeout(() => setShown(true), CLEAR_OFFLINE_AFTER);
    return () => clearTimeout(later);
  }, [off]);
  if (!off || !shown) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ marginHorizontal: space.md, marginBottom: space.sm, padding: space.md, borderRadius: radius.md, borderWidth: 2, borderColor: colors.warning, backgroundColor: colors.surface }}
    >
      <Text variant="bodyStrong">{t('No connection.')}</Text>
      <Text>{t('Write as always: your messages wait here and go as soon as there is a connection.')}</Text>
    </View>
  );
}
