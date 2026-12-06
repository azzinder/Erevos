// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { whereLine } from '../components/live-card';
import { OfflineMap, type MapPoint } from '../components/offline-map';
import { Button, Card, Page, Row, Text } from '../components/ui';
import { locale, t } from '../lib/i18n';
import { hiddenLive, live, liveGroupOf } from '../lib/live-place';
import { outings } from '../lib/outing';
import { groupMemberSaid, spaceGroupsNow } from '../lib/space-groups';
import { spaceChatsNow } from '../lib/space-chats';
import { useColors } from '../theme/context';

// Who sees where I am (Settings → Privacy and security; lib/live-place.ts): every contact and group
// this phone shares its place with, until when, each with Stop, and Stop all; and where those who share
// theirs are, on the map kept on the phone. The hidden chats' shares show only in their chats.
// The space's outings that see where this phone is show too (lib/live-run.ts follows the phone for
// them): Stop all does not end those, leaving the outing does. Outings are the space's only, so
// they say nothing of hidden chats.

const until = (at: number) => new Date(at).toLocaleString(locale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' });

export default function LiveScreen() {
  const colors = useColors();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const stop = live.onChange(() => setNow(Date.now()));
    const stopOutings = outings.onChange(() => setNow(Date.now()));
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      stop();
      stopOutings();
      clearInterval(tick);
    };
  }, []);
  const contacts = spaceChatsNow()?.e2e.contacts() ?? [];
  const contactName = (identity: string) => contacts.find((c) => c.identity === identity)?.name || groupMemberSaid(identity) || identity.slice(0, 8);
  // A share with a group (the group map) says the group's name; a member's place there, theirs and the group's.
  const nameOf = (key: string) => {
    const of = liveGroupOf(key);
    if (!of) return contactName(key);
    const group = spaceGroupsNow()?.list().find((g) => g.id === of.group)?.name || t('a group');
    return of.member ? `${contactName(of.member)} · ${group}` : group;
  };
  const mine = live.sharing();
  // As lib/live-run.ts follows the phone for them: going on, or its own SOS still going after.
  const seeing = outings.open(now).filter((o) => o.until > now || outings.mySosOf(o.id) !== null);
  const theirs = live.everyone(now);
  const here = live.herePlace();
  const points: MapPoint[] = theirs.map(([identity, place]) => ({ lat: place.lat, lon: place.lon, color: colors.primary, label: nameOf(identity).slice(0, 1).toUpperCase() }));
  if (here) points.push({ lat: here.lat, lon: here.lon, color: colors.success, label: t('Me').slice(0, 2) });
  return (
    <Page>
      <Text variant="title">{t('Who sees where I am')}</Text>
      <Card>
        {mine.length === 0 && seeing.length === 0 ? <Text tone="muted">{t('You share where you are with no one.')}</Text> : null}
        {mine.length === 0 && seeing.length > 0 ? <Text tone="muted">{t('You share where you are with no chat or group.')}</Text> : null}
        {mine.map(([identity, share]) => (
          <Row key={identity}>
            <Text style={{ flex: 1 }}>
              {nameOf(identity)} · {share.until === 0 ? t('until you stop') : t('until {time}', { time: until(share.until) })}
            </Text>
            <Button compact kind="secondary" title={t('Stop')} onPress={() => void live.stop(identity)} />
          </Row>
        ))}
        {/* Only with shares shown: shown with none, it would hint at hidden chats' (stopped too). */}
        {mine.length > 0 ? (
          <Button
            kind="danger"
            title={t('Stop all')}
            onPress={() => {
              void live.stopAll();
              void hiddenLive.stopAll();
            }}
          />
        ) : null}
      </Card>
      {seeing.length > 0 ? (
        <Card>
          <Text variant="bodyStrong">{t('Outings that see where you are')}</Text>
          {seeing.map((o) => (
            <Text key={o.id}>
              {o.name} · {o.until > now ? t('until {time}', { time: until(o.until) }) : t('your SOS still goes')}
            </Text>
          ))}
          <Text variant="caption" tone="muted">
            {t('Everyone on the outing sees where you are. Stop all does not stop this: leave the outing, or end it if you lead it, in Outings.')}
          </Text>
          <Button kind="secondary" title={t('Open Outings')} onPress={() => router.push('/outing')} />
        </Card>
      ) : null}
      {theirs.length > 0 ? (
        <Card>
          <Text variant="bodyStrong">{t('Who shares where they are with you')}</Text>
          {theirs.map(([identity, place]) => (
            <Text key={identity}>
              {nameOf(identity)}: {whereLine(place, here, now)}
            </Text>
          ))}
          <OfflineMap points={points} />
        </Card>
      ) : null}
    </Page>
  );
}
