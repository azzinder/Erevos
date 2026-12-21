// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { MapLookChips } from '../components/map-look';
import { TorSwitch } from '../components/tor-switch';
import { Button, Card, Page, Row, Text } from '../components/ui';
import { ask } from '../lib/alert';
import { fileSize } from '../lib/attachments';
import { freeRoom } from '../lib/files';
import { t } from '../lib/i18n';
import { useOpenHiddenPlace } from '../lib/hidden-contacts';
import { canKeepMaps, deleteMap, fetchedOf, fetchMap, keptMaps, mapName, mapOffers, mapsKeyLost, mapsRoom, mapsThroughTor, mapsTor, MapCheckError, onMapsChange, openMaps, setMapsTor, type HeldMap, type MapOffer } from '../lib/maps';
import { modeNow } from '../lib/modes';
import { callAudio } from '../modules/erevos-call';

// Maps without internet (Settings → Server and networks; lib/maps.ts): the maps kept on the phone,
// encrypted, with the room each takes, when each was last used, and what is still free, and those
// Erevos's server has, to fetch, through Tor in ANONYMOUS and INVISIBLE or if chosen, asked first on
// mobile data. Shown in live location, group maps and outings. In a hidden place, only those kept:
// it fetches and deletes nothing.

export default function MapsScreen() {
  const [kept, setKept] = useState<HeldMap[]>(() => keptMaps());
  const [offers, setOffers] = useState<MapOffer[] | null>(null);
  const [free, setFree] = useState<number | null>(null);
  const [tor, setTor] = useState(() => mapsTor());
  const [note, setNote] = useState('');
  // The map being fetched, and how far.
  const [fetching, setFetching] = useState<{ id: string; got: number; of: number; checked?: number } | null>(null);
  const stop = useRef(false);

  const hidden = useOpenHiddenPlace() !== null;
  const torMode = modeNow() !== 'speed';
  const refresh = () => {
    setKept(keptMaps());
    setTor(mapsTor());
    void freeRoom().then(setFree);
  };

  const list = () => {
    setNote('');
    setOffers(null);
    mapOffers(mapsThroughTor())
      .then(setOffers)
      .catch(() => {
        setOffers([]);
        setNote(t('The list of maps did not come. Try again later.'));
      });
  };

  useEffect(() => {
    refresh();
    const stopWatch = onMapsChange(refresh);
    void openMaps()
      .then(() => {
        if (mapsKeyLost()) setNote(t('The phone lost the key of the maps kept, so they were deleted. Get them again.'));
        refresh();
        if (canKeepMaps() && !hidden) list();
      })
      .catch(() => undefined);
    return () => {
      stop.current = true;
      stopWatch();
    };
  }, []);

  if (!canKeepMaps()) {
    return (
      <Page>
        <Text variant="title">{t('Maps without internet')}</Text>
        <Text tone="muted">{t('Maps are kept only in the app on a phone.')}</Text>
      </Page>
    );
  }

  const fetchNow = async (offer: MapOffer) => {
    stop.current = false;
    setNote('');
    setFetching({ id: offer.id, got: fetchedOf(offer.id), of: offer.size });
    try {
      const done = await fetchMap(offer, mapsThroughTor(), (got, of, checked) => setFetching({ id: offer.id, got, of, checked }), () => stop.current);
      if (done) setNote(t('{map} is kept on the phone.', { map: mapName(offer) }));
    } catch (error) {
      setNote(error instanceof MapCheckError ? t('What came is not the map the list says, so it was deleted. Try again.') : t('The download stopped. Tap Get again to go on from where it stopped.'));
    } finally {
      setFetching(null);
      refresh();
    }
  };

  const get = (offer: MapOffer) => {
    const room = offer.size - fetchedOf(offer.id);
    if (free !== null && room > free) {
      setNote(t('The phone has {free} free, and this map needs {size}.', { free: fileSize(free), size: fileSize(room) }));
      return;
    }
    if (callAudio?.networkKind?.() === 'cellular') {
      ask(t('On mobile data'), t('This map is {size}. Fetch it on mobile data, or wait for Wi-Fi?', { size: fileSize(room) }), [
        { text: t('Wait for Wi-Fi'), style: 'cancel' },
        { text: t('Fetch now'), onPress: () => void fetchNow(offer) },
      ]);
      return;
    }
    void fetchNow(offer);
  };

  const remove = (map: HeldMap) =>
    ask(t('Delete {map}?', { map: mapName(map) }), t('It can be fetched again later.'), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('Delete'),
        style: 'destructive',
        onPress: () => {
          deleteMap(map.id);
          refresh();
        },
      },
    ]);

  const keptIds = new Set(kept.map((m) => m.id));
  return (
    <Page>
      <Text variant="title">{t('Maps without internet')}</Text>
      <Text tone="muted">
        {t('A map kept on the phone shows where your contacts are when there is no internet: in live location, on an outing, and for a place sent in a chat. The maps are made from OpenStreetMap, with roads, paths, rivers and peaks.')}
      </Text>
      <Card>
        <Text variant="bodyStrong">{t('On the phone')}</Text>
        {kept.length === 0 ? <Text tone="muted">{t('No map yet.')}</Text> : null}
        {kept.map((map) => (
          <Row key={map.id}>
            {/* Name and size only: the maps are the phone's, and what another space did with them is not for this one to see. */}
            <Text style={{ flex: 1 }}>
              {map.terrain ? t('Lie of the land: {map}', { map: mapName(map) }) : mapName(map)} · {fileSize(map.size)}
            </Text>
            {/* A map with no lie of the land over it yet offers it (#259), cut for the map's box. */}
            {hidden || map.terrain || kept.some((m) => m.terrain && m.bounds[0] <= map.bounds[0] + 0.05 && m.bounds[1] <= map.bounds[1] + 0.05 && m.bounds[2] >= map.bounds[2] - 0.05 && m.bounds[3] >= map.bounds[3] - 0.05) ? null : (
              <Button compact kind="secondary" title={t('Lie of the land')} onPress={() => router.push({ pathname: '/map-new', params: { land: map.id } })} />
            )}
            {hidden ? null : <Button compact kind="secondary" title={t('Delete')} onPress={() => remove(map)} />}
          </Row>
        ))}
        <Text tone="muted">
          {t('Maps take {used}; {free} still free.', { used: fileSize(mapsRoom()), free: free === null ? '?' : fileSize(free) })}
        </Text>
      </Card>
      <Text variant="caption" tone="muted">
        {t('The maps are kept encrypted, with a key in the phone’s own secure store, not your password: whoever can open Erevos can see them. The panic button deletes the key first, then the maps.')}
      </Text>
      {hidden || kept.length === 0 ? null : (
        <Card>
          <Text variant="bodyStrong">{t('How the map looks')}</Text>
          <MapLookChips />
          <Text variant="caption" tone="muted">{t('Street names show close in. For walking, paths and peaks stand out; Plain grey leaves the colours out.')}</Text>
        </Card>
      )}
      {hidden ? null : (
      <Card>
        <Text variant="bodyStrong">{t('To get')}</Text>
        {torMode ? (
          <Text variant="caption" tone="muted">{t('In ANONYMOUS and INVISIBLE maps always come through Tor.')}</Text>
        ) : (
          <TorSwitch
            on={tor}
            onChange={(on) => {
              setTor(on);
              setMapsTor(on);
            }}
          />
        )}
        <Button title={t('New map')} onPress={() => router.push('/map-new')} />
        <Text variant="caption" tone="muted">{t('A continent, a country, a region, or the area around a town: the server cuts it for you. It learns which place you choose, and how much detail, as soon as you choose it; through Tor, not your address.')}</Text>
        {offers === null ? <Text tone="muted">{t('Getting the list…')}</Text> : null}
        {offers?.map((offer) => {
          const busy = fetching?.id === offer.id;
          const part = fetchedOf(offer.id);
          return (
            <Card key={offer.id}>
              <Text variant="bodyStrong">{mapName(offer)}</Text>
              <Text tone="muted">
                {fileSize(offer.size)}
                {offer.contours ? ` · ${t('with contour lines')}` : ''}
              </Text>
              {busy ? <Text>{fetching.checked !== undefined ? t('Checking the map: {n}%', { n: Math.floor((100 * fetching.checked) / Math.max(1, fetching.of)) }) : t('{got} of {size}', { got: fileSize(fetching.got), size: fileSize(fetching.of) })}</Text> : null}
              <Row wrap>
                {busy ? (
                  <Button
                    compact
                    kind="secondary"
                    title={t('Stop')}
                    onPress={() => {
                      stop.current = true;
                    }}
                  />
                ) : (
                  <>
                    <Button compact disabled={fetching !== null} title={keptIds.has(offer.id) ? t('Get again') : part > 0 ? t('Go on') : t('Get')} onPress={() => get(offer)} />
                    {/* Only the area around where the owner goes (#128). */}
                    <Button compact kind="secondary" disabled={fetching !== null} title={t('Only an area')} onPress={() => router.push(`/map-area?id=${encodeURIComponent(offer.id)}`)} />
                  </>
                )}
              </Row>
            </Card>
          );
        })}
                {offers !== null && note ? <Button compact kind="secondary" title={t('Try again')} onPress={list} /> : null}
      </Card>
      )}
      {note ? <Text tone="muted">{note}</Text> : null}
    </Page>
  );
}
