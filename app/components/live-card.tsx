// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { locale, mark, plural, t } from '../lib/i18n';
import { compassPoint, distanceTo, type LiveShares, type Theirs } from '../lib/live-place';
import { useColors } from '../theme/context';
import { MapOfferLine } from './map-offer';
import { openPlace } from './message-parts';
import { OfflineMap, type MapPoint } from './offline-map';
import { Button, Card, Row, Text, TextButton } from './ui';

// The live card at the top of a chat (lib/live-place.ts): that this phone shares where it is with
// the contact, until when, with Stop; where they are, as they share it: how far and which way from
// here, how much higher or lower, how long ago and how it came; and both on the map kept on the
// phone (components/offline-map.tsx), with the way they went.

/** A time today as the clock says it; with the day when it is not today. */
function formatTime(at: number): string {
  const day = new Date(at).toDateString() === new Date().toDateString();
  return new Date(at).toLocaleString(locale(), day ? { hour: '2-digit', minute: '2-digit' } : { weekday: 'short', hour: '2-digit', minute: '2-digit' });
}

// The compass points, as each language says them short.
const POINTS: Record<string, string> = {
  N: mark('N'),
  NE: mark('NE'),
  E: mark('E'),
  SE: mark('SE'),
  S: mark('S'),
  SW: mark('SW'),
  W: mark('W'),
  NW: mark('NW'),
};

/** How far: metres up to a kilometre, then kilometres with one decimal up to ten. */
export function distanceText(metres: number): string {
  if (metres < 1000) return t('{m} m', { m: Math.round(metres / 10) * 10 });
  const km = metres / 1000;
  return t('{km} km', { km: km < 10 ? km.toLocaleString(locale(), { maximumFractionDigits: 1 }) : String(Math.round(km)) });
}

/** "2.3 km NE, 120 m higher, 4 minutes ago", of their place from this phone's. */
export function whereLine(theirs: Theirs, here: { lat: number; lon: number; alt?: number } | null, now: number): string {
  const parts: string[] = [];
  if (here) {
    const { metres, bearing } = distanceTo(here, theirs);
    parts.push(metres < 15 ? t('here with you') : `${distanceText(metres)} ${t(POINTS[compassPoint(bearing)])}`);
    if (theirs.alt !== undefined && here.alt !== undefined) {
      const up = theirs.alt - here.alt;
      if (Math.abs(up) >= 10) parts.push(up > 0 ? t('{m} m higher', { m: up }) : t('{m} m lower', { m: -up }));
    }
  }
  const minutes = Math.floor((now - theirs.at) / 60_000);
  parts.push(minutes < 1 ? t('just now') : plural(minutes, '{n} minute ago', '{n} minutes ago'));
  return parts.join(', ');
}

/** How their place came: through the internet, a phone nearby, or LoRa with how clearly. */
function wayLine(theirs: Theirs): string {
  if (theirs.way === 'lora') {
    const parts = [t('over LoRa')];
    if (theirs.snr !== undefined) parts.push(t('signal {snr} dB', { snr: Math.round(theirs.snr) }));
    if (theirs.battery !== undefined) parts.push(t('their radio {n}%', { n: theirs.battery }));
    return parts.join(' · ');
  }
  return theirs.way === 'nearby' ? t('from a phone nearby') : t('through the internet');
}

export function LiveCard({ shares, identity, name, letter }: { shares: LiveShares; identity: string; name: string; letter: string }) {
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
  const mine = shares.isSharing(identity);
  const theirs = shares.theirPlace(identity, now);
  if (!mine && !theirs) return null;
  const here = shares.herePlace();
  const points: MapPoint[] = [];
  if (theirs) {
    for (const p of shares.trail(identity).slice(0, -1)) points.push({ lat: p.lat, lon: p.lon, color: colors.primary, faint: true });
    points.push({ lat: theirs.lat, lon: theirs.lon, color: colors.primary, label: letter });
  }
  if (here) points.push({ lat: here.lat, lon: here.lon, color: colors.success, label: t('Me').slice(0, 2) });
  return (
    <Card>
      {mine ? (
        <Row>
          <Text style={{ flex: 1 }}>
            {mine.until === 0 ? t('You share where you are with {name}, until you stop.', { name }) : t('You share where you are with {name} until {time}.', { name, time: formatTime(mine.until) })}
          </Text>
          <Button compact kind="secondary" title={t('Stop')} onPress={() => void shares.stop(identity)} />
        </Row>
      ) : null}
      {theirs ? (
        <View>
          <Text variant="bodyStrong">{t('{name} shares where they are', { name })}</Text>
          <Text>{whereLine(theirs, here, now)}</Text>
          <Text variant="caption" tone="muted">
            {wayLine(theirs)}
            {theirs.until > 0 ? ` · ${t('until {time}', { time: formatTime(theirs.until) })}` : ''}
          </Text>
          <Row wrap>
            <TextButton title={open ? t('Hide the map') : t('Show on the map')} onPress={() => setOpen((o) => !o)} />
            <TextButton title={t('Open in maps')} onPress={() => openPlace(theirs)} />
          </Row>
        </View>
      ) : null}
      {open && points.length > 0 ? <OfflineMap points={points} /> : null}
      {open && (here ?? theirs) ? <MapOfferLine lat={(here ?? theirs)!.lat} lon={(here ?? theirs)!.lon} /> : null}
    </Card>
  );
}
