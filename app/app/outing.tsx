// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { distanceText } from '../components/live-card';
import { MapOfferLine } from '../components/map-offer';
import { OfflineMap, type MapPoint } from '../components/offline-map';
import { Button, Card, Chip, Input, Page, Row, Text } from '../components/ui';
import { ask } from '../lib/alert';
import { locale, mark, plural, t } from '../lib/i18n';
import { compassPoint, distanceTo } from '../lib/live-place';
import { CHAT_AIR } from '../lib/lora';
import { fileSize } from '../lib/attachments';
import { isAreaId, keptMaps, mapName } from '../lib/maps';
import { fetchOutingMaps, onOutingMapsChange, outingMapsOf, prepareOutingMaps } from '../lib/outing-maps-run';
import { outingReadiness } from '../lib/outing-ready';
import { MAX_SMALL_TEXT } from '../lib/small-packet';
import { outingShare } from '../lib/outing-share';
import { thinned, trackLength, tracks, type Track } from '../lib/outing-tracks';
import { CHECK_MINUTES, fitBytes, outings, QUICK, READY_ASK, READY_SAID, type Outing } from '../lib/outing';
import { utf8Encode } from '../lib/crypto';
import { lora } from '../lib/radio';
import { spaceChatsNow } from '../lib/space-chats';
import { inkOn, radius, space } from '../theme/colors';
import { useColors } from '../theme/context';

// Outings (the chats' menu, New outing; each going on pinned at the top of the chats,
// components/outing-row.tsx; Settings → Server and networks; lib/outing.ts): those going on and the invites; a new
// one, its leader choosing who, for how long, the maps and how far is too far; and one open: where
// each is, on the map and in words, who is lost or far, SOS (held down), its texts and quick
// replies, Ready?, more time, the base's phone, how much of the radio's air is used, and I'm fine
// on a timer (#129); and, once one ended, its route on this phone, kept or deleted (#131).

const LENGTHS = [2 * 60, 4 * 60, 8 * 60, 24 * 60, 3 * 24 * 60];
const FARS = [0, 500, 1000, 3000];
const QUICK_SHOWN: Record<string, string> = {
  "I'm fine": mark("I'm fine"),
  'Wait for me': mark('Wait for me'),
  'Going back': mark('Going back'),
  'I need help': mark('I need help'),
  Here: mark('Here'),
};
const POINT: Record<string, string> = { N: mark('N'), NE: mark('NE'), E: mark('E'), SE: mark('SE'), S: mark('S'), SW: mark('SW'), W: mark('W'), NW: mark('NW') };

const lengthText = (minutes: number) => (minutes < 24 * 60 ? plural(minutes / 60, '{n} hour', '{n} hours') : plural(minutes / (24 * 60), '{n} day', '{n} days'));
const timeText = (at: number) => new Date(at).toLocaleString(locale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' });

function useTick() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const stop = outings.onChange(() => setNow(Date.now()));
    const stopTracks = tracks.onChange(() => setNow(Date.now()));
    const stopShare = outingShare.onChange(() => setNow(Date.now()));
    const stopRadio = lora.onChange(() => setNow(Date.now()));
    const tick = setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      stop();
      stopTracks();
      stopShare();
      stopRadio();
      clearInterval(tick);
    };
  }, []);
  return now;
}

function contactsNow() {
  return (spaceChatsNow()?.e2e.contacts() ?? []).filter((c) => !c.request);
}

function NewOuting({ onMade }: { onMade: (id: string) => void }) {
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState(8 * 60);
  const [who, setWho] = useState<string[]>([]);
  // Every map kept, but not an area: its name says where its middle is (home, say), so it goes to the invited only when chosen.
  // The lie of the land is not a map of its own (#259): not offered.
  const [maps, setMaps] = useState<string[]>(() => keptMaps().filter((m) => !isAreaId(m.id) && !m.terrain).map((m) => m.id));
  const [far, setFar] = useState(1000);
  const [busy, setBusy] = useState(false);
  const contacts = contactsNow();
  const kept = keptMaps().filter((m) => !m.terrain);
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  return (
    <Card>
      <Text variant="bodyStrong">{t('New outing')}</Text>
      <Input value={name} onChangeText={setName} placeholder={t('Its name, such as Olympus, Saturday')} maxLength={64} />
      <Text tone="muted">{t('For how long')}</Text>
      <Row wrap>
        {LENGTHS.map((m) => (
          <Chip key={m} label={lengthText(m)} selected={minutes === m} onPress={() => setMinutes(m)} />
        ))}
      </Row>
      <Text tone="muted">{t('Who comes')}</Text>
      <Row wrap>
        {contacts.map((c) => (
          <Chip key={c.identity} label={c.name || c.identity.slice(0, 8)} selected={who.includes(c.identity)} onPress={() => setWho((w) => toggle(w, c.identity))} />
        ))}
      </Row>
      {contacts.length === 0 ? <Text tone="muted">{t('Only your contacts can be invited.')}</Text> : null}
      <Text tone="muted">{t('Maps for it')}</Text>
      {kept.length === 0 ? <Text tone="muted">{t('No map kept yet: get one in Maps without internet.')}</Text> : null}
      <Row wrap>
        {kept.map((m) => (
          <Chip key={m.id} label={mapName(m)} selected={maps.includes(m.id)} onPress={() => setMaps((list) => toggle(list, m.id))} />
        ))}
      </Row>
      <Text tone="muted">{t('Say when someone is further than')}</Text>
      <Row wrap>
        {FARS.map((f) => (
          <Chip key={f} label={f === 0 ? t('Never') : distanceText(f)} selected={far === f} onPress={() => setFar(f)} />
        ))}
      </Row>
      <Text variant="caption" tone="muted">
        {t('Each gets the invite now, while there is internet, with the outing’s own key: start it before you leave.')}
      </Text>
      <Button
        title={t('Invite')}
        disabled={busy || who.length === 0 || !name.trim()}
        loading={busy}
        onPress={() => {
          setBusy(true);
          const members = who.map((i) => {
            const c = contacts.find((x) => x.identity === i);
            // The name they gave themselves, never the one the owner gave them, which the others would see.
            return { i, n: (c?.said || '').slice(0, 64) };
          });
          void outings
            .create(name.trim(), minutes, members, maps, far)
            .then((o) => onMade(o.id))
            .finally(() => setBusy(false));
        }}
      />
    </Card>
  );
}

function SosButton({ outing }: { outing: Outing }) {
  const colors = useColors();
  const mine = outings.mySosOf(outing.id);
  if (mine) {
    return (
      <Card style={{ borderColor: colors.danger, borderWidth: 2 }}>
        <Text variant="bodyStrong">{mine.seen ? t('Your SOS was seen.') : t('Your SOS goes every half a minute until someone sees it.')}</Text>
        <Row wrap>
          <Button kind="danger" title={t('Call 112')} onPress={() => void Linking.openURL('tel:112').catch(() => undefined)} />
          <Button kind="secondary" title={t('Stop SOS')} onPress={() => outings.stopSos(outing.id)} />
        </Row>
        <PublicSos outing={outing} />
      </Card>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('SOS: hold for 3 seconds')}
      delayLongPress={2500}
      onLongPress={() => {
        if (outings.sendSos(outing.id) === 'nowhere') ask(t('SOS'), t('Your SOS went without where you are: the phone has not found it yet. The others see the last place they had of you. Call 112 if you can.'), [{ text: t('OK') }]);
      }}
      style={({ pressed }) => [styles.sos, { backgroundColor: pressed ? colors.text : colors.danger }]}
    >
      {({ pressed }) => (
        <Text variant="bodyStrong" style={{ color: inkOn(pressed ? colors.text : colors.danger) }}>
          {t('SOS: hold for 3 seconds')}
        </Text>
      )}
    </Pressable>
  );
}

// The SOS to all, on the radios' open channel: never by itself, only asked for twice, and what comes
// back shown as from anyone, unencrypted, as anyone may say anything there.
// Whole minutes since `at`, never below 0.
const minutesSince = (at: number, now: number) => Math.max(0, Math.floor((now - at) / 60_000));
// That a member's phone said it heard this one, so many minutes ago.
const heardYou = (minutes: number) => plural(minutes, 'heard you {n} minute ago', 'heard you {n} minutes ago');

function PublicSos({ outing }: { outing: Outing }) {
  const colors = useColors();
  if (!outings.publicSosOf(outing.id)) {
    if (lora.state().status !== 'up') return null;
    return (
      <Button
        kind="secondary"
        title={t('SOS to all with a Meshtastic radio')}
        onPress={() =>
          ask(
            t('SOS to all?'),
            t('It goes unencrypted on the open channel to every Meshtastic radio in reach, with where you are and the time, never your name, every 5 minutes until you stop it. Anyone may read it, and it cannot be taken back. It is not a rescue service: no one has to listen, and few may. Call 112 if you can.'),
            [
              { text: t('Cancel'), style: 'cancel' },
              { text: t('Send to all'), style: 'destructive', onPress: () => void outings.startPublicSos(outing.id) },
            ],
          )
        }
      />
    );
  }
  const replies = outings.publicReplies();
  return (
    <View style={{ gap: 6 }}>
      <Text>{t('Your SOS goes to all with a Meshtastic radio every 5 minutes.')}</Text>
      <Button kind="secondary" title={t('Stop the SOS to all')} onPress={() => outings.stopPublicSos()} />
      {replies.length === 0 ? <Text tone="muted">{t('Nothing came back on the open channel yet.')}</Text> : null}
      {replies.map((r, n) => (
        <Text key={n} style={{ color: colors.warning }}>
          {t('From an unknown radio, unencrypted, may not be true: {text}', { text: r.text })}
        </Text>
      ))}
    </View>
  );
}

function AirMeter() {
  const colors = useColors();
  const state = lora.state();
  if (state.status !== 'up') {
    return (
      <Text tone="muted">
        {t('No radio linked: you see the others through the internet, or through the phones nearby.')}
      </Text>
    );
  }
  const share = lora.airShare();
  const percent = Math.min(100, Math.round(share * 100));
  return (
    <View>
      <Text tone="muted">{t('Radio air used this hour: {n}%', { n: percent })}</Text>
      <View style={[styles.bar, { backgroundColor: colors.surfaceAlt }]}>
        <View style={{ width: `${percent}%`, height: '100%', borderRadius: radius.sm, backgroundColor: share >= CHAT_AIR ? colors.danger : share >= 0.5 ? colors.warning : colors.success }} />
      </View>
      {share >= CHAT_AIR ? <Text variant="caption" tone="muted">{t('Only places and SOS go now; texts wait until the air frees.')}</Text> : null}
    </View>
  );
}

// Where the outing's maps are on this phone (lib/outing-maps.ts): ready, coming, or missing, with Get now and the size.
function OutingMaps({ outing }: { outing: Outing }) {
  const [, setTick] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => onOutingMapsChange(() => setTick((n) => n + 1)), []);
  const state = outingMapsOf(outing);
  if (!state) return null;
  if (state.kind === 'ready') return <Text variant="caption" tone="muted">{t('Map: ready on the phone')}</Text>;
  if (state.kind === 'fetching') return <Text variant="caption" tone="muted">{t('Map: coming, {got} of {size}', { got: fileSize(state.got), size: fileSize(state.of) })}</Text>;
  const areaMissing = outing.maps.some((id) => isAreaId(id) && !keptMaps().some((m) => m.id === id));
  const said =
    state.why === 'hidden'
      ? t('Map: missing. Hidden chats do not fetch maps: get it in the space.')
      : state.why === 'room'
        ? t('Map: missing, {size}, and the phone has not that much room free.', { size: fileSize(state.size) })
        : state.why === 'none'
          ? areaMissing
            ? t('Map: missing. An area of a map is not on the server: a member who has it gives it with Give the maps, on the same Wi-Fi or hotspot.')
            : t('Map: missing. The server did not give it now.')
          : state.why === 'large'
            ? t('Map: missing, {size}: more than is fetched by itself.', { size: fileSize(state.size) })
            : t('Map: missing, {size}. It comes by itself on Wi-Fi.', { size: fileSize(state.size) });
  const can = state.why === 'data' || state.why === 'large' || (state.why === 'none' && !areaMissing);
  // Some of its maps here, not all: how many, so a partial map is never taken for the whole.
  const part = state.have !== undefined && state.need !== undefined ? t('{have} of {need} maps on the phone.', { have: state.have, need: state.need }) + ' ' : '';
  return (
    <Row wrap>
      <Text variant="caption" style={{ flex: 1 }}>
        {part}
        {said}
      </Text>
      {can ? (
        <Button
          compact
          kind="secondary"
          disabled={busy}
          title={state.why === 'none' ? t('Try again') : t('Get now')}
          onPress={() => {
            setBusy(true);
            void fetchOutingMaps(outing, true).finally(() => setBusy(false));
          }}
        />
      ) : null}
    </Row>
  );
}

// Maps from phone to phone (#130): this phone gives the outing's maps it has to the others on the
// same Wi-Fi or hotspot; those coming here from a member say how far they are.
function MapsNearby({ outing, nameOf }: { outing: Outing; nameOf: (m: number) => string }) {
  const colors = useColors();
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const mine = keptMaps().filter((m) => outing.maps.includes(m.id));
  const others = outing.roster.some((m) => m.i && m.m !== outing.me);
  const coming = outing.maps.map((id) => ({ id, coming: outingShare.comingOf(id) })).filter((c) => c.coming !== null);
  const giving = outingShare.givesFor(outing.id);
  return (
    <>
      {coming.map(({ id, coming: c }) => (
        <Text key={id} variant="caption" style={c!.failed ? { color: colors.danger } : undefined}>
          {c!.failed
            ? c!.room
              ? t('The map from {name} needs {size} free on this phone: make room, and try again.', { name: nameOf(c!.from), size: fileSize(2 * c!.of) })
              : t('The map from {name} did not come: are you both on the same Wi-Fi or hotspot?', { name: nameOf(c!.from) })
            : t('Map: coming from {name}, nearby, {got} of {size}', { name: nameOf(c!.from), got: fileSize(c!.got), size: fileSize(c!.of) })}
        </Text>
      ))}
      {coming.some(({ coming: c }) => c!.failed) && outingShare.canAgain(outing.id) ? (
        <Button compact kind="secondary" title={t('Try again')} onPress={() => void outingShare.again(outing.id).catch(() => undefined)} />
      ) : null}
      {mine.length > 0 && others ? (
        <Row wrap>
          <Text variant="caption" tone="muted" style={{ flex: 1 }}>
            {said ?? (giving ? t('The others on the same Wi-Fi or hotspot take the maps they lack by themselves.') : t('No internet? Give your maps to the others on the same Wi-Fi, or on your hotspot.'))}
          </Text>
          <Button
            compact
            kind="secondary"
            disabled={busy}
            title={busy ? t('Making them ready…') : giving ? t('Stop giving') : t('Give the maps')}
            onPress={() => {
              if (giving) {
                setSaid(null);
                void outingShare.stopGiving(outing.id);
                return;
              }
              setBusy(true);
              setSaid(null);
              void outingShare
                .give(outing, mine)
                .then(async (given) => {
                  if (given === 'wifi') setSaid(t('Not on a Wi-Fi or hotspot: turn on your hotspot, have the others join it, and try again.'));
                  else if (given === 'room') setSaid(t('No room on this phone to make the maps ready: each takes its size again while you give it.'));
                  else if (given === 'channel') setSaid(t('This device cannot give maps.'));
                  else if (given !== 'none') await outings.tellGive(outing.id, given);
                })
                .catch(() => setSaid(t('The maps could not be made ready.')))
                .finally(() => setBusy(false));
            }}
          />
        </Row>
      ) : null}
    </>
  );
}

// Ready to go? (#142, lib/outing-ready.ts): what the outing needs on this phone, in one list,
// ticked, missing or only said; ready only when nothing it must have is missing, and never with a
// map missing. Read again as the screen's clock goes, and as the maps change.
function ReadyCheck({ outing, now }: { outing: Outing; now: number }) {
  const colors = useColors();
  const [, setTick] = useState(0);
  useEffect(() => onOutingMapsChange(() => setTick((n) => n + 1)), []);
  const radio = lora.state();
  const members = outings.members(outing.id, now);
  const heardAt = members.reduce<number | null>((last, m) => {
    const at = Math.max(m.heard?.came ?? 0, m.nowhere ?? 0);
    return at > 0 && (last === null || at > last) ? at : last;
  }, null);
  // Both say the others: on a member's phone `invited` holds this phone but not the leader, and the
  // roster holds the leader; on the leader's, `invited` holds the others only.
  const inNow = outing.roster.filter((m) => m.m !== outing.me).length;
  const { items, ready } = outingReadiness({
    maps: outing.maps.length > 0 ? outingMapsOf(outing) : null,
    here: outings.herePlace(),
    radio: { address: radio.address, status: radio.status, region: radio.region },
    members: { in: inNow, invited: outing.invited.length },
    lastHeard: heardAt,
    timer: !!outing.check,
    now,
  });
  const mark = { ok: '✓', missing: '✗', note: '•' } as const;
  return (
    <Card style={ready ? undefined : { borderColor: colors.warning, borderWidth: 1 }}>
      <Text variant="bodyStrong" accessibilityRole="header">
        {ready ? t('Ready to go') : t('Not ready yet')}
      </Text>
      {items.map((item) => (
        <Text key={item.key} variant="caption" tone={item.state === 'missing' ? undefined : 'muted'} style={item.state === 'missing' ? { color: colors.warning } : undefined}>
          {`${mark[item.state]} ${item.line}`}
        </Text>
      ))}
    </Card>
  );
}

// I'm fine on a timer (#129): this phone's own; not said in time, the others are told by themselves.
function CheckCard({ outing, now }: { outing: Outing; now: number }) {
  const colors = useColors();
  const check = outings.checkOf(outing.id);
  const minutesText = (m: number) => (m < 60 ? plural(m, '{n} minute', '{n} minutes') : plural(m / 60, '{n} hour', '{n} hours'));
  return (
    <Card style={check?.late ? { borderColor: colors.danger, borderWidth: 2 } : undefined}>
      <Text variant="bodyStrong">{t("I'm fine on a timer")}</Text>
      {check ? (
        <>
          {check.late ? (
            <Text style={{ color: colors.danger }}>{t("The others were told you did not say I'm fine, with where you are.")}</Text>
          ) : (
            <Text tone="muted">{t('Next by {time}', { time: timeText(Math.max(check.due, now)) })}</Text>
          )}
          <Button title={t("I'm fine")} onPress={() => outings.imFine(outing.id)} />
        </>
      ) : (
        <Text variant="caption" tone="muted">
          {t("Say I'm fine before the time runs out; if you do not, the others are told by themselves, with where you are, over LoRa too.")}
        </Text>
      )}
      <Row wrap>
        <Chip label={t('Off')} selected={!check} onPress={() => outings.setCheck(outing.id, 0)} />
        {CHECK_MINUTES.map((m) => (
          <Chip key={m} label={minutesText(m)} selected={check?.minutes === m} onPress={() => outings.setCheck(outing.id, m)} />
        ))}
      </Row>
      <Text variant="caption" tone="muted">
        {t('It counts on this phone while Erevos runs with this space open, in the background too. With Erevos closed, no one is told.')}
      </Text>
    </Card>
  );
}

function OpenOuting({ outing, now, onClose }: { outing: Outing; now: number; onClose: () => void }) {
  const colors = useColors();
  const [text, setText] = useState('');
  // The member whose radio is asked where they are, now.
  const [asking, setAsking] = useState<number | null>(null);
  const contacts = contactsNow();
  const nameOfContact = (i: string) => contacts.find((c) => c.identity === i)?.name ?? '';
  const nameOf = (m: number) => outings.nameOf(outing, m, nameOfContact);
  const leader = outing.leader === '';
  const here = outings.herePlace();
  const members = outings.members(outing.id, now);
  const sos = outings.sosHeard(outing.id);
  const texts = outings.textsOf(outing.id);
  const ready = outings.ready(outing.id);
  const askedReady = texts.some((x) => x.text === READY_ASK);
  const askedByLeader = !leader && askedReady && !ready.has(outing.me);
  const points: MapPoint[] = members.filter((m) => m.heard).map((m) => ({ lat: m.heard!.place.lat, lon: m.heard!.place.lon, color: m.lost ? colors.textFaint : m.far ? colors.warning : colors.primary, label: nameOf(m.member.m).slice(0, 1).toUpperCase() }));
  for (const s of sos) if (s.place) points.push({ lat: s.place.lat, lon: s.place.lon, color: colors.danger, label: '!' });
  if (here) points.push({ lat: here.lat, lon: here.lon, color: colors.success, label: t('Me').slice(0, 2) });
  const say = (words: string) => {
    if (!outings.say(outing.id, words)) ask(t('Not over LoRa'), t('The radio is not linked, or its air is used up: it went through the internet only, where there is any.'), [{ text: t('OK') }]);
  };
  return (
    <>
      <Row>
        <Text variant="title" style={{ flex: 1 }}>
          {outing.name}
        </Text>
        <Button compact kind="secondary" title={t('All outings')} onPress={onClose} />
      </Row>
      <Text tone="muted">{t('Until {time}', { time: timeText(outing.until) })}</Text>
      <OutingMaps outing={outing} />
      <MapsNearby outing={outing} nameOf={nameOf} />
      <Text variant="caption" tone="muted">
        {t('While the outing goes on, this phone keeps where it went, encrypted here and sent nowhere. At the end you keep the route or delete it.')}
      </Text>
      <ReadyCheck outing={outing} now={now} />
      {sos.map((s) => (
        <Card key={`${s.from}`} style={{ borderColor: colors.danger, borderWidth: 2 }}>
          <Text variant="bodyStrong">{t('SOS from {name}', { name: nameOf(s.from) })}</Text>
          {here && s.place ? <Text>{`${distanceText(distanceTo(here, s.place).metres)} ${t(POINT[compassPoint(distanceTo(here, s.place).bearing)])}`}</Text> : null}
          {!s.place ? <Text tone="muted">{t('Where they are is not known: their phone had not found it.')}</Text> : null}
          <Row wrap>
            <Button kind="danger" title={t('I saw it')} onPress={() => outings.sawSos(outing.id, s.from)} />
            <Button kind="secondary" title={t('Call 112')} onPress={() => void Linking.openURL('tel:112').catch(() => undefined)} />
          </Row>
        </Card>
      ))}
      <SosButton outing={outing} />
      <CheckCard outing={outing} now={now} />
      {askedByLeader ? (
        <Card>
          <Text variant="bodyStrong">{t('The leader asks: ready?')}</Text>
          <Button title={t('Ready')} onPress={() => say(READY_SAID)} />
        </Card>
      ) : null}
      {points.length > 0 ? <OfflineMap points={points} height={300} /> : null}
      {here ? <MapOfferLine lat={here.lat} lon={here.lon} /> : null}
      <Card>
        {members.length === 0 ? <Text tone="muted">{t('No one has said they are in yet.')}</Text> : null}
        {members.map(({ member, heard, lost, far, metres, heardMe, nowhere, late }) => (
          <View key={member.m}>
            <Text variant="bodyStrong">
              {nameOf(member.m)}
              {leader && askedReady && ready.has(member.m) ? ` · ${t('ready')}` : ''}
            </Text>
            {late !== null ? <Text style={{ color: colors.danger }}>{t("Did not say I'm fine in time: where they were last is on the map.")}</Text> : null}
            <Text tone={lost || far ? undefined : 'muted'} style={lost || far ? { color: colors.danger } : undefined}>
              {nowhere !== null
                ? [
                    // Heard since their last place, with none (#126): no GPS fix on their phone yet.
                    t('heard, with no place'),
                    plural(Math.max(0, Math.floor((now - nowhere) / 60_000)), '{n} minute ago', '{n} minutes ago'),
                    heardMe !== null ? heardYou(minutesSince(heardMe, now)) : '',
                    lost ? t('not heard for over 15 minutes') : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : heard
                ? [
                    metres !== null && here ? `${distanceText(metres)} ${t(POINT[compassPoint(distanceTo(here, heard.place).bearing)])}` : '',
                    plural(Math.max(0, Math.floor((now - heard.at) / 60_000)), '{n} minute ago', '{n} minutes ago'),
                    heard.way === 'lora' ? t('over LoRa') : heard.way === 'radio' ? t('from their radio') : t('through the internet'),
                    heard.battery !== undefined ? t('their radio {n}%', { n: heard.battery }) : '',
                    heardMe !== null ? heardYou(minutesSince(heardMe, now)) : '',
                    lost ? t('not heard for over 15 minutes') : '',
                    far ? t('further than allowed') : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : t('Not heard yet')}
            </Text>
            {outings.hasRadio(outing.id, member.m) && (!heard || lost || now - heard.came > 10 * 60_000) ? (
              <Button
                compact
                kind="secondary"
                title={asking === member.m ? t('Asking their radio…') : t('Ask their radio where they are')}
                disabled={asking !== null}
                onPress={() => {
                  setAsking(member.m);
                  void outings
                    .askRadio(outing.id, member.m)
                    .then((came) => {
                      if (came === null) ask(t('No answer'), t('Their radio did not answer: it may be off, out of reach, or not on the outing yet.'), [{ text: t('OK') }]);
                      else if (came === 'older') ask(t('Nothing newer'), t('Their radio had nothing newer than what came from their phone.'), [{ text: t('OK') }]);
                    })
                    .finally(() => setAsking(null));
                }}
              />
            ) : null}
            {heard?.way === 'radio' ? (
              <Text variant="caption" tone="muted">
                {t('Said by their radio: where their phone last told it, or its GPS found.')}
              </Text>
            ) : null}
          </View>
        ))}
      </Card>
      <Card>
        <AirMeter />
      </Card>
      <Card>
        {texts
          .filter((x) => x.text !== READY_ASK && x.text !== READY_SAID)
          .slice(-20)
          .map((x, n) => (
            <Text key={n}>
              <Text variant="bodyStrong">{x.from === outing.me ? t('Me') : nameOf(x.from)}: </Text>
              {QUICK_SHOWN[x.text] ? t(QUICK_SHOWN[x.text]) : x.text}
            </Text>
          ))}
        <Row wrap>
          {QUICK.map((q) => (
            <Chip key={q} label={t(QUICK_SHOWN[q])} onPress={() => say(q)} />
          ))}
        </Row>
        <Input value={text} onChangeText={(v) => setText(fitBytes(v))} placeholder={t('A short text to everyone')} />
        <Row>
          <Text variant="caption" tone="muted" style={{ flex: 1 }}>
            {`${utf8Encode(text).length}/${MAX_SMALL_TEXT}`}
          </Text>
          <Button
            compact
            title={t('Send')}
            disabled={!text.trim()}
            onPress={() => {
              say(text);
              setText('');
            }}
          />
        </Row>
      </Card>
      <Card>
        {leader ? (
          <>
            <Button kind="secondary" title={t('Ready?')} onPress={() => say(READY_ASK)} />
            <Text tone="muted">{t('More time')}</Text>
            <Row wrap>
              {[60, 3 * 60, 24 * 60].map((m) => (
                <Chip key={m} label={`+${lengthText(m)}`} onPress={() => void outings.extend(outing.id, m)} />
              ))}
            </Row>
          </>
        ) : null}
        <Row>
          <Text style={{ flex: 1 }}>{t('This phone is the base')}</Text>
          <Chip label={outing.bridge ? t('On') : t('Off')} selected={!!outing.bridge} onPress={() => outings.setBridge(outing.id, !outing.bridge)} />
        </Row>
        <Text variant="caption" tone="muted">
          {t('A phone left where there is internet, with a radio: it carries the outing between LoRa and the internet, so those at home see too.')}
        </Text>
        <Button
          kind="danger"
          title={leader ? t('End the outing for everyone') : t('Leave the outing')}
          onPress={() =>
            ask(leader ? t('End the outing for everyone?') : t('Leave the outing?'), t('Where you are stops going to its members.'), [
              { text: t('Cancel'), style: 'cancel' },
              {
                text: leader ? t('End') : t('Leave'),
                style: 'destructive',
                onPress: () => {
                  void outings.end(outing.id);
                  onClose();
                },
              },
            ])
          }
        />
      </Card>
    </>
  );
}

const dayText = (at: number) => new Date(at).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' });

// A route on the map: where this phone went, thinned to what is drawn, its start and its end marked.
function RouteMap({ track }: { track: Track }) {
  const colors = useColors();
  const drawn = thinned(track.points, 300);
  const first = drawn[0];
  const last = drawn[drawn.length - 1];
  const points: MapPoint[] = drawn.map(([lat, lon]) => ({ lat, lon, color: colors.primary, faint: true }));
  if (first) points.push({ lat: first[0], lon: first[1], color: colors.success, label: '1' });
  if (last && last !== first) points.push({ lat: last[0], lon: last[1], color: colors.danger, label: '2' });
  return <OfflineMap points={points} height={240} />;
}

// The routes of outings that ended (#131): each waits for a word, keep or delete; those kept after.
function Routes() {
  const [shown, setShown] = useState<string | null>(null);
  const asking = tracks.asking();
  const kept = tracks.kept();
  const line = (track: Track) => `${distanceText(trackLength(track.points))} · ${dayText(track.from)}`;
  return (
    <>
      {asking.map((track) => (
        <Card key={track.id}>
          <Text variant="bodyStrong">{t('The route of {outing}', { outing: track.name })}</Text>
          <Text tone="muted">{line(track)}</Text>
          <RouteMap track={track} />
          <Text variant="caption" tone="muted">
            {t('Where this phone went, encrypted in this space and sent nowhere. Not answered within 7 days, it is deleted.')}
          </Text>
          <Row wrap>
            <Button title={t('Keep it')} onPress={() => tracks.choose(track.id, true)} />
            <Button kind="secondary" title={t('Delete it')} onPress={() => tracks.choose(track.id, false)} />
          </Row>
        </Card>
      ))}
      {kept.length > 0 ? (
        <Card>
          <Text variant="bodyStrong">{t('Kept routes')}</Text>
          {kept.map((track) => (
            <View key={track.id}>
              <Row>
                <View style={{ flex: 1 }}>
                  <Text>{track.name}</Text>
                  <Text variant="caption" tone="muted">
                    {line(track)}
                  </Text>
                </View>
                <Button compact kind="secondary" title={shown === track.id ? t('Hide') : t('Show')} onPress={() => setShown(shown === track.id ? null : track.id)} />
                <Button
                  compact
                  kind="secondary"
                  title={t('Delete')}
                  onPress={() =>
                    ask(t('Delete the route?'), t('It cannot be brought back.'), [
                      { text: t('Cancel'), style: 'cancel' },
                      { text: t('Delete'), style: 'destructive', onPress: () => tracks.remove(track.id) },
                    ])
                  }
                />
              </Row>
              {shown === track.id ? <RouteMap track={track} /> : null}
            </View>
          ))}
        </Card>
      ) : null}
    </>
  );
}

export default function OutingScreen() {
  const now = useTick();
  const colors = useColors();
  // Opened on one outing (its row at the top of the chats), or on a new one (the chats' menu), #125.
  const params = useLocalSearchParams<{ id?: string; new?: string }>();
  const [open, setOpen] = useState<string | null>(typeof params.id === 'string' && params.id ? params.id : null);
  const [making, setMaking] = useState(params.new === '1');
  const outing = open ? outings.get(open) : null;
  if (outing && outing.state === 'in') {
    return (
      <Page>
        <OpenOuting outing={outing} now={now} onClose={() => setOpen(null)} />
      </Page>
    );
  }
  const active = outings.listed(now);
  const invites = outings.invites();
  const contacts = contactsNow();
  return (
    <Page>
      <Text variant="title">{t('Outings')}</Text>
      <Text tone="muted">
        {t('Out where there is no internet, each sees where the others are, over LoRa radios and the phones nearby, end-to-end encrypted with the outing’s own key. SOS, short texts, and a word when someone is lost or far.')}
      </Text>
      {invites.map((o) => (
        <Card key={o.id}>
          <Text variant="bodyStrong">{t('{name} invites you to {outing}', { name: contacts.find((c) => c.identity === o.leader)?.name || o.leader.slice(0, 8), outing: o.name })}</Text>
          <Text tone="muted">{t('Until {time}', { time: timeText(o.until) })}</Text>
          {o.maps.some((id) => !isAreaId(id) && !keptMaps().some((m) => m.id === id)) ? <Text variant="caption" tone="muted">{t('It uses maps this phone does not have yet: get them in Maps without internet.')}</Text> : null}
          {o.maps.some((id) => isAreaId(id) && !keptMaps().some((m) => m.id === id)) ? (
            <Text variant="caption" tone="muted">{t('It uses an area of a map that only a member can give: once you are in, on the same Wi-Fi or hotspot, Give the maps on their phone brings it.')}</Text>
          ) : null}
          <Row wrap>
            <Button
              title={t("I'm in")}
              onPress={() => {
                void outings.answer(o.id, true);
                prepareOutingMaps(o);
                setOpen(o.id);
              }}
            />
            <Button kind="secondary" title={t('No')} onPress={() => void outings.answer(o.id, false)} />
          </Row>
        </Card>
      ))}
      {active.map((o) => (
        <Card key={o.id}>
          <Row>
            <Text variant="bodyStrong" style={{ flex: 1 }}>
              {o.name}
            </Text>
            <Button compact title={t('Open')} onPress={() => setOpen(o.id)} />
          </Row>
          {o.until > now ? (
            <Text tone="muted">{t('Until {time}', { time: timeText(o.until) })}</Text>
          ) : (
            <Text style={{ color: colors.danger }}>{t('Ended at {time}. Your SOS still goes: open it to stop it.', { time: timeText(o.until) })}</Text>
          )}
        </Card>
      ))}
      <Routes />
      {making ? (
        <NewOuting
          onMade={(id) => {
            setMaking(false);
            setOpen(id);
          }}
        />
      ) : (
        <Button title={t('New outing')} onPress={() => setMaking(true)} />
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  sos: { borderRadius: radius.md, paddingVertical: space.lg, alignItems: 'center' },
  bar: { height: 10, borderRadius: radius.sm, overflow: 'hidden', marginTop: space.xs },
});
