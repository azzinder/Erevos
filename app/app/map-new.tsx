// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Card, Input, Page, Row, Text, TextButton } from '../components/ui';
import { ask as askFirst } from '../lib/alert';
import { fileSize } from '../lib/attachments';
import { freeRoom } from '../lib/files';
import { useOpenHiddenPlace } from '../lib/hidden-contacts';
import { t } from '../lib/i18n';
import { CutError, cutState, cutTaken, placeName, places as loadPlaces, planCut, search, startCut, type Country, type CutAsk, type CutPlan, type Found, type Names, type Places, type Region, type Town } from '../lib/map-cut';
import { canKeepMaps, fetchMap, keptMaps, MapCheckError, mapName, mapsThroughTor } from '../lib/maps';
import { callAudio } from '../modules/erevos-call';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';

// A new map (#256; Maps without internet → New map): a continent, then a country, then one of its
// regions, stopping where the owner likes, or a search for a country, a region or a town, done in the
// list on the phone; for a town, the area around it. The server says how large it is at each detail,
// cuts it when asked (lib/map-cut.ts), and the phone fetches it as any map. A cut being made goes on
// on the server when this screen closes, and is followed again as it opens.
// The lie of the land (#259): lines of one height and shaded slopes, cut for the same place on its
// own ask, after the map's sizes; or, opened from a kept map (`land`: its id), for that map's box.

type Chosen = { ask: CutAsk; names: Names; title: string; terrain?: boolean };
type Step =
  | { kind: 'pick' }
  | { kind: 'planning'; chosen: Chosen }
  | { kind: 'planned'; chosen: Chosen; plan: CutPlan; land?: number | 'asking' | 'failed' }
  | { kind: 'cutting'; chosen: Chosen; job: string; ahead?: number }
  | { kind: 'fetching'; chosen: Chosen; got: number; of: number; checked?: number };

/** The cut being made, kept while the app runs, so leaving this screen does not lose it. */
let pending: { chosen: Chosen; job: string } | null = null;

const KM = [10, 25, 50, 100];

/** In words, what a map at this detail shows. */
function detail(zoom: number): string {
  if (zoom >= 14) return t('Every street and path');
  if (zoom >= 12) return t('Roads and villages');
  return t('Main roads and towns only');
}

export default function MapNewScreen() {
  const colors = useColors();
  const params = useLocalSearchParams<{ land?: string }>();
  const hidden = useOpenHiddenPlace() !== null;
  const [all, setAll] = useState<Places | null>(null);
  const [failed, setFailed] = useState(false);
  const [continent, setContinent] = useState<string | null>(null);
  const [country, setCountry] = useState<Country | null>(null);
  const [town, setTown] = useState<{ town: Town; country?: Country } | null>(null);
  const [query, setQuery] = useState('');
  const [step, setStep] = useState<Step>(() => (pending ? { kind: 'cutting', ...pending } : { kind: 'pick' }));
  const [note, setNote] = useState('');
  const [free, setFree] = useState<number | null>(null);
  const live = useRef(true);
  const stop = useRef(false);

  const tor = mapsThroughTor();
  const load = () => {
    setFailed(false);
    loadPlaces(tor).then(
      (p) => live.current && setAll(p),
      () => live.current && setFailed(true),
    );
  };
  useEffect(() => {
    live.current = true;
    if (canKeepMaps() && !hidden) load();
    void freeRoom().then((f) => live.current && setFree(f));
    // A hidden place fetches no maps: a cut asked from the space is followed only there.
    if (pending && canKeepMaps() && !hidden) void follow(pending.chosen, pending.job);
    else if (params.land && canKeepMaps() && !hidden) {
      const kept = keptMaps().find((m) => m.id === params.land && !m.terrain);
      if (kept) choose({ ask: { bounds: kept.bounds }, names: kept.names, title: mapName(kept), terrain: true });
    }
    return () => {
      live.current = false;
    };
  }, []);

  if (!canKeepMaps() || hidden) {
    return (
      <Page>
        <Text variant="title">{t('New map')}</Text>
        <Text tone="muted">{hidden ? t('A hidden place fetches no maps.') : t('Maps are kept only in the app on a phone.')}</Text>
      </Page>
    );
  }

  const choose = (chosen: Chosen) => {
    setNote('');
    setStep({ kind: 'planning', chosen });
    planCut(chosen.ask, tor, undefined, chosen.terrain).then(
      (plan) => live.current && setStep({ kind: 'planned', chosen, plan }),
      (e) => {
        if (!live.current) return;
        setStep({ kind: 'pick' });
        setNote(e instanceof CutError && e.why === 'busy' ? t('The server is busy. Try again in a while.') : t('The server did not answer. Try again later.'));
      },
    );
  };
  const chooseCountry = (c: Country) => choose({ ask: { place: c.id }, names: c.n, title: placeName(c.n) });
  const chooseRegion = (r: Region, c?: Country) => choose({ ask: { place: r.id }, names: c ? joinNames(r.n, c.n) : r.n, title: placeName(r.n) });
  const chooseAround = (tw: Town, km: number) => {
    const names: Names = {};
    for (const [l, n] of Object.entries(tw.n)) names[l] = `${n} ${km} km`;
    choose({ ask: { around: [tw.at[0], tw.at[1], km] }, names, title: t('{place}, {n} km around', { place: placeName(tw.n), n: km }) });
  };

  async function follow(chosen: Chosen, job: string) {
    pending = { chosen, job };
    for (;;) {
      if (!live.current) return;
      let state;
      try {
        state = await cutState(job, tor);
      } catch {
        state = null;
      }
      if (!live.current) return;
      if (state?.state === 'ready') {
        pending = null;
        const map = { ...state.map, names: chosen.names };
        return fetchNow(chosen, job, map);
      }
      if (state?.state === 'failed') {
        pending = null;
        setStep({ kind: 'pick' });
        setNote(t('The server could not cut this map. Try again later.'));
        return;
      }
      setStep({ kind: 'cutting', chosen, job, ahead: state?.state === 'queued' ? state.ahead : undefined });
      await new Promise((r) => setTimeout(r, 3000));
    }
  }

  async function fetchNow(chosen: Chosen, job: string, map: Parameters<typeof fetchMap>[0]) {
    stop.current = false;
    setStep({ kind: 'fetching', chosen, got: 0, of: map.size });
    try {
      const done = await fetchMap(map, tor, (got, of, checked) => live.current && setStep({ kind: 'fetching', chosen, got, of, checked }), () => stop.current || !live.current);
      if (done) {
        void cutTaken(job, tor);
        if (live.current) {
          setStep({ kind: 'pick' });
          setNote(chosen.terrain ? t('The lie of the land for {map} is kept on the phone.', { map: chosen.title }) : t('{map} is kept on the phone.', { map: chosen.title }));
        }
        return;
      }
      if (live.current) setStep({ kind: 'pick' });
    } catch (e) {
      if (!live.current) return;
      setStep({ kind: 'pick' });
      setNote(e instanceof MapCheckError ? t('What came is not the map the list says, so it was deleted. Try again.') : t('The download stopped. Ask for the map again to go on from where it stopped.'));
    }
  }

  const start = (chosen: Chosen, zoom: number, size: number) => {
    if (free !== null && size > free) {
      setNote(t('The phone has {free} free, and this map needs {size}.', { free: fileSize(free), size: fileSize(size) }));
      return;
    }
    const go = () => {
      setNote('');
      startCut(chosen.ask, zoom, tor, undefined, chosen.terrain).then(
        (job) => void follow(chosen, job),
        (e) => {
          if (!live.current) return;
          const why = e instanceof CutError ? e.why : 'failed';
          setNote(why === 'today' ? t('Enough maps from here for today. Try again tomorrow.') : why === 'busy' ? t('The server is busy. Try again in a while.') : why === 'large' ? t('This map is too large. Choose less detail or a smaller area.') : t('The server did not answer. Try again later.'));
        },
      );
    };
    if (callAudio?.networkKind?.() === 'cellular') {
      askFirst(t('On mobile data'), t('This map is {size}. Fetch it on mobile data, or wait for Wi-Fi?', { size: fileSize(size) }), [
        { text: t('Wait for Wi-Fi'), style: 'cancel' },
        { text: t('Fetch now'), onPress: go },
      ]);
    } else go();
  };

  // The lie of the land for the place chosen, asked for only when wanted (one more size question).
  const askLand = (planned: Extract<Step, { kind: 'planned' }>) => {
    setStep({ ...planned, land: 'asking' });
    planCut(planned.chosen.ask, tor, undefined, true).then(
      (plan) => live.current && setStep((now) => (now.kind === 'planned' && now.chosen === planned.chosen ? { ...now, land: plan.sizes[0]?.size ?? 0 } : now)),
      () => live.current && setStep((now) => (now.kind === 'planned' && now.chosen === planned.chosen ? { ...now, land: 'failed' } : now)),
    );
  };
  const landLine = (planned: Extract<Step, { kind: 'planned' }>) => {
    const land = planned.land;
    const size = typeof land === 'number' && land > 0 ? land : null;
    return (
      <Row wrap>
        <View style={{ flex: 1 }}>
          <Text>{t('Lie of the land: contour lines and shaded slopes')}</Text>
          <Text variant="caption" tone="muted">
            {land === 'asking' ? t('Asking the server how large it is…') : land === 'failed' ? t('The server did not answer. Try again later.') : size ? t('About {size}, kept apart from the map', { size: fileSize(size) }) : t('Kept apart from the map, drawn over it')}
          </Text>
        </View>
        {size ? (
          <Button compact disabled={size > planned.plan.most} title={t('Get')} onPress={() => start({ ...planned.chosen, terrain: true }, 12, size)} />
        ) : (
          <Button compact kind="secondary" disabled={land === 'asking'} title={t('How much it takes')} onPress={() => askLand(planned)} />
        )}
      </Row>
    );
  };

  const line = (key: string, title: string, sub: string | null, onPress: () => void) => (
    <Pressable
      key={key}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ paddingVertical: space.sm, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: pressed ? colors.surfacePressed : 'transparent' })}
    >
      <Text>{title}</Text>
      {sub ? <Text variant="caption" tone="muted">{sub}</Text> : null}
    </Pressable>
  );

  if (step.kind !== 'pick') {
    const chosen = step.chosen;
    return (
      <Page>
        <Text variant="title">{chosen.title}</Text>
        {step.kind === 'planning' ? <Text tone="muted">{t('Asking the server how large it is…')}</Text> : null}
        {step.kind === 'planned' ? (
          <Card>
            {chosen.terrain ? null : <Text variant="bodyStrong">{t('How much detail?')}</Text>}
            {step.plan.sizes.map(({ zoom, size }) => {
              const large = size > step.plan.most;
              return (
                <Row key={zoom} wrap>
                  <View style={{ flex: 1 }}>
                    <Text>{chosen.terrain ? t('Lie of the land: contour lines and shaded slopes') : detail(zoom)}</Text>
                    <Text variant="caption" tone="muted">
                      {large ? t('{size}, too large', { size: fileSize(size) }) : chosen.terrain ? t('About {size}', { size: fileSize(size) }) : fileSize(size)}
                    </Text>
                  </View>
                  <Button compact disabled={large} title={t('Get')} onPress={() => start(chosen, zoom, size)} />
                </Row>
              );
            })}
            {chosen.terrain ? null : landLine(step)}
            <TextButton title={t('Cancel')} onPress={() => setStep({ kind: 'pick' })} />
          </Card>
        ) : null}
        {step.kind === 'cutting' ? (
          <Card>
            <Text>{step.ahead ? t('The server will cut it after {n} more.', { n: step.ahead }) : t('The server is cutting the map…')}</Text>
            <Text variant="caption" tone="muted">{t('You can leave this screen: the map is cut all the same, and fetched when you come back.')}</Text>
          </Card>
        ) : null}
        {step.kind === 'fetching' ? (
          <Card>
            <Text>{step.checked !== undefined ? t('Checking the map: {n}%', { n: Math.floor((100 * step.checked) / Math.max(1, step.of)) }) : t('{got} of {size}', { got: fileSize(step.got), size: fileSize(step.of) })}</Text>
            <Button
              compact
              kind="secondary"
              title={t('Stop')}
              onPress={() => {
                stop.current = true;
              }}
            />
          </Card>
        ) : null}
        {note ? <Text tone="muted">{note}</Text> : null}
      </Page>
    );
  }

  const found: Found[] = all && query.trim().length >= 2 ? search(all, query) : [];
  const where = (c?: Country) => (c ? placeName(c.n) : null);
  return (
    <Page>
      <Text variant="title">{t('New map')}</Text>
      <Text tone="muted">{t('Choose a continent, a country or one of its regions, or search. The server cuts that map for you and deletes it once it is on your phone.')}</Text>
      {note ? <Text tone="muted">{note}</Text> : null}
      <Input value={query} onChangeText={setQuery} placeholder={t('Search a country, region or town')} autoCorrect={false} />
      <Text variant="caption" tone="muted">{t('What you search for stays on the phone.')}</Text>
      {failed ? (
        <Row wrap>
          <Text tone="muted" style={{ flex: 1 }}>{t('The list of places did not come.')}</Text>
          <Button compact kind="secondary" title={t('Try again')} onPress={load} />
        </Row>
      ) : null}
      {!all && !failed ? <Text tone="muted">{t('Getting the list…')}</Text> : null}
      {town ? (
        <Card>
          <Text variant="bodyStrong">{t('Around {place}', { place: placeName(town.town.n) })}</Text>
          <Row wrap>
            {KM.map((km) => (
              <Button key={km} compact kind="secondary" title={t('{n} km', { n: km })} onPress={() => chooseAround(town.town, km)} />
            ))}
          </Row>
          <TextButton title={t('Cancel')} onPress={() => setTown(null)} />
        </Card>
      ) : null}
      {all && query.trim().length >= 2 ? (
        <Card>
          {found.length === 0 ? <Text tone="muted">{t('Nothing found.')}</Text> : null}
          {found.map((f, i) =>
            f.kind === 'country'
              ? line(`c${i}`, placeName(f.country.n), t('Country'), () => chooseCountry(f.country))
              : f.kind === 'region'
                ? line(`r${i}`, placeName(f.region.n), where(f.country), () => chooseRegion(f.region, f.country))
                : line(`t${i}`, placeName(f.town.n), where(f.country), () => setTown({ town: f.town, country: f.country })),
          )}
        </Card>
      ) : null}
      {all && query.trim().length < 2 ? (
        <Card>
          {country ? (
            <>
              <TextButton title={`‹ ${placeName(all.continents.find((c) => c.id === country.c)?.n ?? { en: '' })}`} onPress={() => setCountry(null)} />
              <Text variant="bodyStrong">{placeName(country.n)}</Text>
              {line('all', t('All of {place}', { place: placeName(country.n) }), null, () => chooseCountry(country))}
              {all.regions
                .filter((r) => r.p === country.id)
                .sort((a, b) => placeName(a.n).localeCompare(placeName(b.n)))
                .map((r) => line(r.id, placeName(r.n), null, () => chooseRegion(r, country)))}
            </>
          ) : continent ? (
            <>
              <TextButton title={`‹ ${t('Continents')}`} onPress={() => setContinent(null)} />
              {all.countries
                .filter((c) => c.c === continent)
                .sort((a, b) => placeName(a.n).localeCompare(placeName(b.n)))
                .map((c) => line(c.id, placeName(c.n), null, () => setCountry(c)))}
            </>
          ) : (
            all.continents.map((c) => line(c.id, placeName(c.n), null, () => setContinent(c.id)))
          )}
        </Card>
      ) : null}
      <Button kind="secondary" title={t('Back to maps')} onPress={() => router.back()} />
    </Page>
  );
}

/** A region's name with its country's: «Crete, Greece». */
function joinNames(region: Names, country: Names): Names {
  const out: Names = {};
  for (const [l, n] of Object.entries(region)) out[l] = `${n}, ${country[l] ?? country.en}`;
  return out;
}
