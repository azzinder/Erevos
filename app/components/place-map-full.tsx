// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { placeText, type Place } from '../lib/chat-parts';
import { t } from '../lib/i18n';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { ScreenModal } from './behind-lock';
import { MapLookChips } from './map-look';
import { MapOfferLine } from './map-offer';
import { OfflineMap } from './offline-map';
import { Button, Text } from './ui';

// A place sent in a chat, on Erevos's own map filling the screen (#258): the map in its bubble,
// tapped, opens here. One finger moves it, two bring it nearer or further, as + and − do; «Back to
// the place» puts the place in the middle again. Shown over the chat, not as a screen of its own, so
// where the place is goes into no screen's address (a web app's history keeps those), and it goes
// behind the password screen as the space's screens do.

export function PlaceMapFull({ place, onClose }: { place: Place | null; onClose: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [high, setHigh] = useState(0);
  // Drawn anew from the place, as it first opened.
  const [round, setRound] = useState(0);
  return (
    <ScreenModal visible={place !== null} animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent supportedOrientations={['portrait', 'landscape-left', 'landscape-right']}>
      {place ? (
        <View
          style={[
            styles.page,
            {
              backgroundColor: colors.background,
              paddingTop: Math.max(space.md, insets.top),
              paddingBottom: Math.max(space.md, insets.bottom),
              paddingLeft: Math.max(space.md, insets.left),
              paddingRight: Math.max(space.md, insets.right),
            },
          ]}
        >
          <View style={styles.top}>
            <View style={styles.title}>
              <Text style={{ fontWeight: '700' }}>{`📍 ${t('Location')}`}</Text>
              <Text variant="caption" tone="muted" numberOfLines={1} selectable>
                {placeText(place)}
              </Text>
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('Close')} hitSlop={10} style={[styles.close, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={styles.cross}>✕</Text>
            </Pressable>
          </View>
          <View style={styles.map} onLayout={(e) => setHigh(Math.floor(e.nativeEvent.layout.height))}>
            {high > 0 ? <OfflineMap key={round} points={[{ lat: place.lat, lon: place.lon, color: colors.primary }]} height={high} /> : null}
          </View>
          <MapLookChips />
          <Button compact kind="secondary" title={t('Back to the place')} onPress={() => setRound((n) => n + 1)} />
          <MapOfferLine lat={place.lat} lon={place.lon} />
        </View>
      ) : null}
    </ScreenModal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, gap: space.sm },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { flex: 1, gap: 2 },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  cross: { fontSize: 18, lineHeight: 22 },
  map: { flex: 1 },
});
