// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { View } from 'react-native';

import { t } from '../lib/i18n';
import { COUNTED, countedSince, forgetCounts, useCounts, type CountedWay } from '../lib/net-count';
import { formatSize } from '../lib/updates';
import { HUES } from '../lib/ways-read';
import { space, withAlpha } from '../theme/colors';
import { useColors, useTheme } from '../theme/context';

import { Card, Text, TextButton } from './ui';

const named = (way: CountedWay): string => (way === 'server' ? t('Server') : way === 'tor' ? t('Server, through Tor') : way === 'nostr' ? 'Nostr' : way === 'nearby' ? t('Phones nearby') : t('LoRa radio'));

/** What went and came by each way since this space opened (lib/net-count.ts), under the Ways. */
export function NetCount() {
  const colors = useColors();
  const { scheme } = useTheme();
  const counts = useCounts();
  const used = COUNTED.filter((way) => counts[way].up + counts[way].down > 0);
  const most = Math.max(1, ...used.map((way) => counts[way].up + counts[way].down));
  const minutes = Math.floor((Date.now() - countedSince()) / 60_000);
  return (
    <Card style={{ gap: space.sm }}>
      <Text variant="bodyStrong">{t('Your network')}</Text>
      {used.length === 0 ? <Text tone="muted">{t('Nothing went or came yet.')}</Text> : null}
      {used.map((way) => {
        const { up, down } = counts[way];
        const hue = HUES[way === 'server' ? 'relay' : way][scheme === 'dark' ? 1 : 0];
        return (
          <View key={way} style={{ gap: 4 }} accessible accessibilityLabel={`${named(way)}. ${t('Sent {up}, received {down}', { up: formatSize(up), down: formatSize(down) })}`}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
              <Text style={{ flex: 1 }} numberOfLines={1}>
                {named(way)}
              </Text>
              <Text variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
                {`↑ ${formatSize(up)}  ↓ ${formatSize(down)}`}
              </Text>
            </View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: withAlpha(hue, 0.14), overflow: 'hidden', flexDirection: 'row' }}>
              <View style={{ width: `${(up / most) * 100}%`, backgroundColor: hue }} />
              <View style={{ width: `${(down / most) * 100}%`, backgroundColor: withAlpha(hue, 0.5) }} />
            </View>
          </View>
        );
      })}
      <Text variant="caption" tone="muted">
        {minutes < 1 ? t('Counted since this space opened.') : t('Counted for {n} min, since this space opened.', { n: minutes })} {t('Only here on the phone, and gone when the space closes. Calls, and the chats of other networks, are not counted.')}
      </Text>
      {used.length > 0 ? <TextButton title={t('Count from zero')} onPress={forgetCounts} /> : null}
    </Card>
  );
}
