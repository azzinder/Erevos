// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { OfflineMap } from '../components/offline-map';
import { Button, Card, Field, Input, Page, Row, Text } from '../components/ui';
import { fileSize } from '../lib/attachments';
import { freeRoom } from '../lib/files';
import { t } from '../lib/i18n';
import { useOpenHiddenPlace } from '../lib/hidden-contacts';
import { AREA_KM, AreaError, canKeepMaps, fetchMapArea, mapName, mapOffers, mapsThroughTor, openMaps, openRemoteMap, planMapArea, type KeptMap, type MapOffer } from '../lib/maps';
import type { AreaPlan } from '../lib/map-area';
import { squareAround } from '../lib/map-area';
import type { MapFile } from '../lib/pmtiles';

// Only an area of a map (#128; Maps without internet → Only an area): the server's map drawn a
// piece at a time, moved by a finger until its cross is where the owner goes; how far around it,
// 25 to 150 km each way; what that takes, read from the map's directories; then fetched and kept,
// encrypted, as a map of its own, under the name the owner gives it. The server learns which area
// was fetched; through Tor, not by whom.

type Step = { kind: 'choose' } | { kind: 'planning' } | { kind: 'planned'; plan: AreaPlan; at: { lat: number; lon: number; km: number } } | { kind: 'fetching'; got: number; of: number };

export default function MapAreaScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const [offer, setOffer] = useState<MapOffer | null>(null);
  const [file, setFile] = useState<MapFile | null>(null);
  const [note, setNote] = useState('');
  const [km, setKm] = useState<number>(50);
  const [step, setStep] = useState<Step>({ kind: 'choose' });
  const [name, setName] = useState('');
  const [free, setFree] = useState<number | null>(null);
  const center = useRef<{ lat: number; lon: number } | null>(null);
  const [middle, setMiddle] = useState<{ lat: number; lon: number } | null>(null);
  const stop = useRef(false);
  const hidden = useOpenHiddenPlace() !== null;
  const tor = mapsThroughTor();

  useEffect(() => {
    void freeRoom().then(setFree);
    void openMaps()
      .then(() => mapOffers(tor))
      .then(async (offers) => {
        const found = offers.find((o) => o.id === params.id) ?? null;
        if (!found) {
          setNote(t('The server has no such map now.'));
          return;
        }
        setOffer(found);
        setFile(await openRemoteMap(found, tor));
      })
      .catch(() => setNote(t('The map did not come. Try again later.')));
    return () => {
      stop.current = true;
    };
  }, []);

  if (!canKeepMaps() || hidden) {
    return (
      <Page>
        <Text variant="title">{t('Only an area')}</Text>
        <Text tone="muted">{t('Maps are kept only in the app on a phone.')}</Text>
      </Page>
    );
  }

  const plan = async () => {
    const at = center.current;
    if (!offer || !at) return;
    setNote('');
    setStep({ kind: 'planning' });
    try {
      const made = await planMapArea(offer, at.lat, at.lon, km, tor);
      setStep({ kind: 'planned', plan: made, at: { ...at, km } });
    } catch (error) {
      setStep({ kind: 'choose' });
      setNote(error instanceof AreaError ? t('This place is not in this map, or the area is too large. Move the cross, or choose less.') : t('The map did not come. Try again later.'));
    }
  };

  const get = async (made: AreaPlan, at: { lat: number; lon: number; km: number }) => {
    if (!offer) return;
    if (free !== null && made.size > free) {
      setNote(t('The phone has {free} free, and this map needs {size}.', { free: fileSize(free), size: fileSize(made.size) }));
      return;
    }
    stop.current = false;
    setNote('');
    setStep({ kind: 'fetching', got: 0, of: made.size });
    try {
      const done = await fetchMapArea(offer, made, at, name, tor, (got, of) => setStep({ kind: 'fetching', got, of }), () => stop.current);
      setStep({ kind: 'choose' });
      if (done) setNote(t('{map} is kept on the phone.', { map: name.trim() || mapName(offer) }));
    } catch {
      setStep({ kind: 'choose' });
      setNote(t('The download stopped. Tap Get again to start it again.'));
    }
  };

  const shown: KeptMap | null = offer ? { id: `remote:${offer.id}`, names: offer.names, size: offer.size, sha256: offer.sha256, bounds: offer.bounds, maxZoom: offer.maxZoom, contours: offer.contours } : null;
  const busy = step.kind === 'planning' || step.kind === 'fetching';
  return (
    <Page>
      <Text variant="title">{t('Only an area')}</Text>
      <Text tone="muted">
        {t('Move the map until the cross is where you go, choose how far around it, and only that area is fetched and kept, not the whole map. The server sees which area you fetch; through Tor it does not see who.')}
      </Text>
      {offer ? <Text variant="bodyStrong">{mapName(offer)}</Text> : null}
      {file && shown ? (
        <OfflineMap
          points={[]}
          height={340}
          given={{ map: shown, file }}
          start={{ lat: file.header.center.lat, lon: file.header.center.lon, zoom: Math.max(5, Math.min(9, file.header.center.zoom || 7)) }}
          onCenter={(at) => {
            center.current = at;
            setMiddle(at);
            if (step.kind === 'planned') setStep({ kind: 'choose' });
          }}
          square={middle ? squareAround(middle.lat, middle.lon, km) : undefined}
        />
      ) : !note ? (
        <Text tone="muted">{t('Getting the map…')}</Text>
      ) : null}
      <Card>
        <Text variant="bodyStrong">{t('How far around the cross')}</Text>
        <Row wrap>
          {AREA_KM.map((n) => (
            <Button
              key={n}
              compact
              kind={n === km ? 'primary' : 'secondary'}
              disabled={busy}
              title={t('{n} km', { n })}
              onPress={() => {
                setKm(n);
                if (step.kind === 'planned') setStep({ kind: 'choose' });
              }}
            />
          ))}
        </Row>
        <Field label={t('Name')} hint={t('For example, the place you go to.')}>
          <Input value={name} onChangeText={setName} maxLength={40} editable={!busy} />
        </Field>
        {step.kind === 'planned' ? (
          <>
            <Text>{t('This area takes {size}.', { size: fileSize(step.plan.size) })}</Text>
            <Row wrap>
              <Button compact title={t('Get')} onPress={() => void get(step.plan, step.at)} />
            </Row>
          </>
        ) : step.kind === 'fetching' ? (
          <>
            <Text>{t('{got} of {size}', { got: fileSize(step.got), size: fileSize(step.of) })}</Text>
            <Row wrap>
              <Button
                compact
                kind="secondary"
                title={t('Stop')}
                onPress={() => {
                  stop.current = true;
                }}
              />
            </Row>
          </>
        ) : (
          <Row wrap>
            <Button compact disabled={!file || busy} title={step.kind === 'planning' ? t('Working out the size…') : t('How much it takes')} onPress={() => void plan()} />
          </Row>
        )}
      </Card>
      {note ? <Text tone="muted">{note}</Text> : null}
    </Page>
  );
}
