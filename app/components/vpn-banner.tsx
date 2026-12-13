// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { t } from '../lib/i18n';
import { vpnAgain } from '../lib/vpn';
import { onVpnNow, vpnNow, type VpnNow } from '../lib/vpn-now';
import { radius, space, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { Button, fontStyle, Row, Text } from './ui';

/** How the VPN of the app is now (lib/vpn-now.ts), kept as it changes. */
export function useVpnNow(): VpnNow {
  const [now, setNow] = useState(vpnNow);
  useEffect(() => {
    setNow(vpnNow());
    return onVpnNow(() => setNow(vpnNow()));
  }, []);
  return now;
}

// The banner on home while the VPN of the app is down (#218): with "Never without the VPN" nothing
// goes out, and what is sent waits; without it Erevos goes straight, which the person should know
// just as well. Nothing shows while it is off, starting or up. It cannot be hidden: it goes when
// the VPN is back, or when the person turns it off.
export function VpnBanner() {
  const { colors } = useTheme();
  const now = useVpnNow();
  if (now.state !== 'down') return null;
  const tint = colors.warning;
  const title = now.never ? t('The VPN is down. Erevos waits.') : t('The VPN is down. Erevos goes straight.');
  const line = now.never
    ? t('Nothing goes out without the VPN. What you send waits here, encrypted, and goes by itself once it is back.')
    : t('Until it is back, servers see your internet address.');
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ gap: space.xs, padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: withAlpha(tint, 0.5), backgroundColor: withAlpha(tint, 0.12) }}
    >
      <Text variant="caption" color={tint} style={fontStyle('600')}>
        {title}
      </Text>
      <Text variant="caption" tone="muted">
        {line}
      </Text>
      <Row wrap>
        <Button title={t('Connect again')} kind="secondary" compact onPress={() => vpnAgain()} />
        <Button title={t('VPN settings')} kind="secondary" compact onPress={() => router.push('/vpn')} />
      </Row>
    </View>
  );
}
