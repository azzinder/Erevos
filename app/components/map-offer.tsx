// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';

import { ask } from '../lib/alert';
import { fileSize } from '../lib/attachments';
import { useOpenHiddenPlace } from '../lib/hidden-contacts';
import { t } from '../lib/i18n';
import { canKeepMaps, fetchMap, keptMaps, mapFor, mapName, mapOffers, mapsThroughTor, offerFor, onMapsChange, type MapOffer } from '../lib/maps';
import { callAudio } from '../modules/erevos-call';
import { Button, Row, Text, TextButton } from './ui';

// A map for where the phone is, offered with one tap (lib/maps.ts): under a live card, a group map
// or an outing, when no map kept on the phone has the place. Nothing is asked of the server before
// the tap; then the smallest map that has the place is offered, with its size, and fetched on a
// second tap, asked first on mobile data. A hidden place offers none: it fetches no maps.

type Step = { kind: 'idle' } | { kind: 'looking' } | { kind: 'offer'; offer: MapOffer } | { kind: 'none' } | { kind: 'getting'; got: number; of: number } | { kind: 'failed' };

export function MapOfferLine({ lat, lon }: { lat: number; lon: number }) {
  const hidden = useOpenHiddenPlace() !== null;
  const [step, setStep] = useState<Step>({ kind: 'idle' });
  const [, setTick] = useState(0);
  useEffect(() => onMapsChange(() => setTick((n) => n + 1)), []);
  if (!canKeepMaps() || hidden || mapFor(lat, lon, keptMaps())) return null;
  const look = () => {
    setStep({ kind: 'looking' });
    mapOffers(mapsThroughTor()).then(
      (offers) => {
        const offer = offerFor(lat, lon, offers);
        setStep(offer ? { kind: 'offer', offer } : { kind: 'none' });
      },
      () => setStep({ kind: 'failed' }),
    );
  };
  const get = (offer: MapOffer) => {
    const go = () => {
      setStep({ kind: 'getting', got: 0, of: offer.size });
      fetchMap(offer, mapsThroughTor(), (got, of) => setStep({ kind: 'getting', got, of })).then(
        () => setStep({ kind: 'idle' }),
        () => setStep({ kind: 'failed' }),
      );
    };
    if (callAudio?.networkKind?.() === 'cellular') {
      ask(t('On mobile data'), t('This map is {size}. Fetch it on mobile data, or wait for Wi-Fi?', { size: fileSize(offer.size) }), [
        { text: t('Wait for Wi-Fi'), style: 'cancel' },
        { text: t('Fetch now'), onPress: go },
      ]);
    } else go();
  };
  if (step.kind === 'offer') {
    return (
      <Row wrap>
        <Text variant="caption" style={{ flex: 1 }}>
          {t('Map of {map}, {size}. Get it?', { map: mapName(step.offer), size: fileSize(step.offer.size) })}
        </Text>
        <Button compact title={t('Get')} onPress={() => get(step.offer)} />
        <TextButton title={t('Cancel')} onPress={() => setStep({ kind: 'idle' })} />
      </Row>
    );
  }
  if (step.kind === 'getting') return <Text variant="caption" tone="muted">{t('{got} of {size}', { got: fileSize(step.got), size: fileSize(step.of) })}</Text>;
  if (step.kind === 'looking') return <Text variant="caption" tone="muted">{t('Getting the list…')}</Text>;
  return (
    <Row wrap>
      <Text variant="caption" tone="muted" style={{ flex: 1 }}>
        {step.kind === 'none' ? t('The server has no map of this place yet.') : step.kind === 'failed' ? t('The map did not come. Try again later.') : t('No map of this place on the phone.')}
      </Text>
      {step.kind === 'none' ? null : <TextButton title={t('Find a map')} onPress={look} />}
    </Row>
  );
}
