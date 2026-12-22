// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { t } from '../lib/i18n';
import { roadWeigh, setRoadAuto, vpnAgain } from '../lib/vpn';
import { onRoadAsks, onVpnNow, roadAsks, vpnNow, type VpnNow } from '../lib/vpn-now';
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
  const [asks, setAsks] = useState(roadAsks);
  useEffect(() => {
    setAsks(roadAsks());
    return onRoadAsks(() => setAsks(roadAsks()));
  }, []);
  // The DNS road, opened by itself as nothing else got out (lib/road-auto.ts): said for as long as it is open.
  if (now.road) return <RoadBanner up={now.state === 'up'} />;
  if (asks) return <RoadAsk />;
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

// While the DNS road is open by itself: that it is, that it is slow, and the way to turn it off.
// It goes by itself once the server or Nostr is reached the usual way again.
function RoadBanner({ up }: { up: boolean }) {
  const { colors } = useTheme();
  const tint = colors.primary;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ gap: space.xs, padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: withAlpha(tint, 0.5), backgroundColor: withAlpha(tint, 0.12) }}
    >
      <Text variant="caption" color={tint} style={fontStyle('600')}>
        {up ? t('Through the DNS road') : t('Opening the DNS road…')}
      </Text>
      <Text variant="caption" tone="muted">
        {t('Neither your server nor Nostr could be reached the usual way, so Erevos goes inside DNS questions. It is slow, for messages rather than files, and calls may not connect. It closes by itself once the usual way is open again.')}
      </Text>
      <Row wrap>
        <Button title={t('Try the usual way')} kind="secondary" compact onPress={() => vpnAgain()} />
        <Button title={t('VPN settings')} kind="secondary" compact onPress={() => router.push('/vpn')} />
      </Row>
    </View>
  );
}

// Nothing gets out, and the person never said whether the DNS road may open by itself: asked here.
// Either answer is kept (the switch in the VPN settings changes it), and the question goes.
function RoadAsk() {
  const { colors } = useTheme();
  const tint = colors.primary;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ gap: space.xs, padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: withAlpha(tint, 0.5), backgroundColor: withAlpha(tint, 0.12) }}
    >
      <Text variant="caption" color={tint} style={fontStyle('600')}>
        {t('Nothing gets out. Open the DNS road?')}
      </Text>
      <Text variant="caption" tone="muted">
        {t('Neither your server nor Nostr can be reached. Erevos can go inside DNS questions instead: slow, for messages. What you send stays end-to-end encrypted, but this network can see that this phone asks names of the Erevos zone, so that it has Erevos. Your answer is kept: you can change it in the VPN settings.')}
      </Text>
      <Row wrap>
        <Button title={t('Open it')} kind="secondary" compact onPress={() => void setRoadAuto(true).then(() => roadWeigh()).catch(() => undefined)} />
        <Button title={t('No, wait')} kind="secondary" compact onPress={() => void setRoadAuto(false).catch(() => undefined)} />
      </Row>
    </View>
  );
}
