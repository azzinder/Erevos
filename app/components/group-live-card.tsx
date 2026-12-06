// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { locale, t } from '../lib/i18n';
import { groupLiveKey, type LiveShares } from '../lib/live-place';
import { useColors } from '../theme/context';
import { whereLine } from './live-card';
import { MapOfferLine } from './map-offer';
import { OfflineMap, type MapPoint } from './offline-map';
import { Button, Card, Row, Text, TextButton } from './ui';

// The group map at the top of a group's chat (lib/live-place.ts): that this phone shares where it
// is with the group, until when, with Stop; and each member who shares theirs in the group, how far
// and which way from here and how long ago, all on the map kept on the phone. Only those who chose
// to share show; the card shows only while someone does.

const until = (at: number) => new Date(at).toLocaleString(locale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' });

export function GroupLiveCard({ shares, group, groupName, name }: { shares: LiveShares; group: string; groupName: string; name: (identity: string) => string }) {
  const colors = useColors();
  const [now, setNow] = useState(Date.now());
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const stop = shares.onChange(() => setNow(Date.now()));
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      stop();
      clearInterval(tick);
    };
  }, [shares]);
  const key = groupLiveKey(group);
  const mine = shares.isSharing(key);
  const theirs = shares.groupEveryone(group, now);
  if (!mine && theirs.length === 0) return null;
  const here = shares.herePlace();
  const points: MapPoint[] = theirs.map(([identity, place]) => ({ lat: place.lat, lon: place.lon, color: colors.primary, label: (name(identity) || '?').slice(0, 1).toUpperCase() }));
  if (here && mine) points.push({ lat: here.lat, lon: here.lon, color: colors.success, label: t('Me').slice(0, 2) });
  return (
    <Card>
      <Text variant="bodyStrong">{t('Group map')}</Text>
      {mine ? (
        <Row>
          <Text style={{ flex: 1 }}>
            {mine.until === 0 ? t('You share where you are with {name}, until you stop.', { name: groupName }) : t('You share where you are with {name} until {time}.', { name: groupName, time: until(mine.until) })}
          </Text>
          <Button compact kind="secondary" title={t('Stop')} onPress={() => void shares.stop(key)} />
        </Row>
      ) : null}
      {theirs.length === 0 ? (
        <Text tone="muted">{t('No one else shares where they are in this group now.')}</Text>
      ) : (
        <View>
          {theirs.map(([identity, place]) => (
            <Text key={identity}>
              {name(identity) || identity.slice(0, 8)}: {whereLine(place, here, now)}
            </Text>
          ))}
        </View>
      )}
      {points.length > 0 ? <TextButton title={open ? t('Hide the map') : t('Show on the map')} onPress={() => setOpen((o) => !o)} /> : null}
      {open && points.length > 0 ? <OfflineMap points={points} /> : null}
      {open && points.length > 0 ? <MapOfferLine lat={points[points.length - 1].lat} lon={points[points.length - 1].lon} /> : null}
    </Card>
  );
}
