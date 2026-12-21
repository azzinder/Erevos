// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { utf8Decode, utf8Encode } from '../lib/crypto';
import { CutError, cutState, fold, planCut, readPlaces, search, startCut } from '../lib/map-cut';
import { mapFor, terrainFor } from '../lib/map-list';
import type { Http } from '../lib/net-http';

// Maps cut when asked (#256, lib/map-cut.ts): the list of places read as it should be, searched on
// the phone, and the server's answers about a cut turned into a map the phone fetches as any other.

const LIST = JSON.stringify({
  v: 1,
  continents: [{ id: 'eu', n: { en: 'Europe', el: 'Ευρώπη' } }],
  countries: [
    { id: 'GRC', c: 'eu', n: { en: 'Greece', el: 'Ελλάδα' }, b: [19.6, 34.8, 28.2, 41.7] },
    { id: 'bad', c: 'eu', n: { en: 'Bad' }, b: [0, 0, 1, 1] },
  ],
  regions: [{ id: 'GRC-1159314211', p: 'GRC', n: { en: 'Crete', el: 'Κρήτη' }, b: [23.5, 34.8, 26.3, 35.7] }],
  towns: [
    { p: 'GRC', n: { en: 'Hania', el: 'Χανιά' }, at: [35.51, 24.02] },
    { p: 'GRC', n: { en: 'Heraklion', el: 'Ηράκλειο' }, at: [35.33, 25.13] },
  ],
});

test('the list of places keeps only what is well formed', () => {
  const p = readPlaces(LIST);
  assert.deepEqual(p.countries.map((c) => c.id), ['GRC']);
  assert.equal(p.regions.length, 1);
  assert.equal(p.towns.length, 2);
  assert.deepEqual(readPlaces('not json').countries, []);
});

test('a search folds accents and Greek tonos, and finds countries, regions and towns', () => {
  assert.equal(fold('Ηράκλειο'), 'ηρακλειο');
  const p = readPlaces(LIST);
  assert.deepEqual(search(p, 'χανια').map((f) => f.kind), ['town']);
  assert.deepEqual(search(p, 'ηρακλ').map((f) => f.kind), ['town']);
  assert.equal(search(p, 'kriti').length, 0);
  assert.deepEqual(search(p, 'κρητ').map((f) => f.kind), ['region']);
  assert.deepEqual(search(p, 'gree').map((f) => f.kind), ['country']);
  assert.deepEqual(search(p, 'g'), []);
});

const fake = (answers: Record<string, { status: number; body: unknown }>, seen: { method: string; url: string; body?: string }[] = []): Http =>
  (async (method, url, _headers, body) => {
    seen.push({ method, url, body: body ? utf8Decode(body) : undefined });
    const a = answers[`${method} ${new URL(url).pathname}`] ?? { status: 404, body: {} };
    return { status: a.status, headers: {}, bytes: utf8Encode(JSON.stringify(a.body)) };
  }) as Http;

test('a plan gives the sizes, most detail first; a refusal says why', async () => {
  const seen: { method: string; url: string; body?: string }[] = [];
  const http = fake({ 'POST /maps/cut/plan': { status: 200, body: { sizes: { '12': 600, '15': 5000, x: 1 }, most: 4000 } } }, seen);
  const plan = await planCut({ place: 'DEU' }, false, http);
  assert.deepEqual(plan, { sizes: [{ zoom: 15, size: 5000 }, { zoom: 12, size: 600 }], most: 4000 });
  assert.equal(seen[0].body, '{"place":"DEU"}');
  await assert.rejects(planCut({ place: 'DEU' }, false, fake({ 'POST /maps/cut/plan': { status: 503, body: {} } })), (e) => e instanceof CutError && e.why === 'busy');
  await assert.rejects(startCut({ place: 'DEU' }, 15, false, fake({ 'POST /maps/cut/start': { status: 429, body: {} } })), (e) => e instanceof CutError && e.why === 'today');
});

test('a cut made is a map like any on the server, and only from Erevos’s server', async () => {
  const job = 'a'.repeat(32);
  const map = { id: 'cut-aaaaaaaaaaaa', names: { en: 'Crete' }, url: `/maps/cut/out/${job}.pmtiles`, size: 36, sha256: 'b'.repeat(64), bounds: [23.5, 34.8, 26.3, 35.7], maxZoom: 15, format: 'mvt' };
  const ready = await cutState(job, false, fake({ [`GET /maps/cut/job/${job}`]: { status: 200, body: { state: 'ready', vector: [map] } } }));
  assert.equal(ready.state, 'ready');
  if (ready.state === 'ready') assert.equal(ready.map.url, `https://erevos.lphl.nekten.eu/maps/cut/out/${job}.pmtiles`);
  const elsewhere = await cutState(job, false, fake({ [`GET /maps/cut/job/${job}`]: { status: 200, body: { state: 'ready', vector: [{ ...map, url: 'https://elsewhere.example/x.pmtiles' }] } } }));
  assert.equal(elsewhere.state, 'failed');
  assert.deepEqual(await cutState(job, false, fake({ [`GET /maps/cut/job/${job}`]: { status: 200, body: { state: 'queued', ahead: 2 } } })), { state: 'queued', ahead: 2 });
});

test('the lie of the land is asked apart, and kept apart: never taken for the map of a place (#259)', async () => {
  const seen: { method: string; url: string; body?: string }[] = [];
  const http = fake({ 'POST /maps/cut/plan': { status: 200, body: { sizes: { '12': 120, heights: 480 }, most: 4000 } }, 'POST /maps/cut/start': { status: 200, body: { job: 'c'.repeat(32) } } }, seen);
  const plan = await planCut({ bounds: [19.6, 34.8, 28.2, 41.7] }, false, http, true);
  assert.deepEqual(plan.sizes, [{ zoom: 12, size: 120 }], 'one size; the heights fetched are not a size of it');
  assert.equal(seen[0].body, '{"bounds":[19.6,34.8,28.2,41.7],"terrain":true}');
  await startCut({ place: 'GRC' }, 12, false, http, true);
  assert.equal(seen[1].body, '{"place":"GRC","maxZoom":12,"terrain":true}');
  // As the server gives it: marked, and so never the map for a place.
  const job = 'd'.repeat(32);
  const land = { id: 'terrain-dddddddddddd', names: { en: 'Greece' }, url: `/maps/cut/out/${job}.pmtiles`, size: 120, sha256: 'e'.repeat(64), bounds: [19.6, 34.8, 28.2, 41.7], minZoom: 8, maxZoom: 12, format: 'mvt', terrain: true };
  const ready = await cutState(job, false, fake({ [`GET /maps/cut/job/${job}`]: { status: 200, body: { state: 'ready', vector: [land] } } }));
  assert.ok(ready.state === 'ready' && ready.map.terrain === true);
  if (ready.state !== 'ready') return;
  const { url: _url, ...kept } = ready.map;
  const held = { ...kept, file: 'f'.repeat(32), used: 0, picked: true };
  const map = { ...held, id: 'greece', terrain: undefined, maxZoom: 15 };
  assert.equal(mapFor(38, 23, [held]), null, 'the lie of the land alone is no map');
  assert.equal(mapFor(38, 23, [held, map])?.id, 'greece');
  assert.equal(terrainFor(38, 23, [held, map])?.id, 'terrain-dddddddddddd');
  assert.equal(terrainFor(50, 23, [held, map]), null);
});
