// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Maps cut when asked (#256): the server keeps no maps of its own any more; the owner picks a
// continent, a country, a region of it, or a town to have the area around it, and the server cuts
// that out of the world map (deploy/maps/maps-cut.py), and the phone fetches it as any map
// (lib/maps.ts fetchMap: in pieces, checked against its SHA-256, kept encrypted). The list of places
// (deploy/maps/places-build.py, from Natural Earth) is fetched whole, so what is searched for never
// leaves the phone; the server learns only the place cut, and through Tor not by whom.

import { utf8Decode, utf8Encode } from './crypto';
import { lang } from './i18n';
import { MAPS_LIST, readOffers, type MapOffer } from './map-list';
import { httpFor, type Http } from './net-http';

const ORIGIN = new URL(MAPS_LIST).origin;
export const PLACES_LIST = `${ORIGIN}/maps/places.json`;
const CUT = `${ORIGIN}/maps/cut`;
const PLACES_MOST = 6 * 1024 * 1024;

export type Names = Record<string, string>;
export type Continent = { id: string; n: Names };
export type Country = { id: string; c: string; n: Names; b: [number, number, number, number] };
export type Region = { id: string; p: string; n: Names; b: [number, number, number, number] };
export type Town = { p: string; n: Names; at: [number, number] };
export type Places = { continents: Continent[]; countries: Country[]; regions: Region[]; towns: Town[] };

/** What is asked to be cut: a country or a region by its id, or the square around a point. */
export type CutAsk = { place: string } | { around: [number, number, number] } | { bounds: [number, number, number, number] };
// `bounds`: a map the phone already has, by its box, for its lie of the land (#259).

/** A name in the app's language, else English. */
export const placeName = (n: Names): string => n[lang()] ?? n.en ?? '';

const isBox = (b: unknown): b is [number, number, number, number] => Array.isArray(b) && b.length === 4 && b.every((v) => typeof v === 'number' && Number.isFinite(v));
const isNames = (n: unknown): n is Names => !!n && typeof n === 'object' && typeof (n as Names).en === 'string' && Object.values(n).every((v) => typeof v === 'string' && v.length <= 80);

/** The list of places, those well formed. */
export function readPlaces(text: string): Places {
  let said: Record<string, unknown[]>;
  try {
    said = JSON.parse(text) as Record<string, unknown[]>;
  } catch {
    return { continents: [], countries: [], regions: [], towns: [] };
  }
  const list = <T>(v: unknown, ok: (x: Record<string, unknown>) => boolean): T[] => (Array.isArray(v) ? (v.filter((x) => !!x && typeof x === 'object' && ok(x as Record<string, unknown>)) as T[]) : []);
  const id = (v: unknown, re: RegExp) => typeof v === 'string' && re.test(v);
  return {
    continents: list(said.continents, (x) => id(x.id, /^[a-z]{2}$/) && isNames(x.n)),
    countries: list(said.countries, (x) => id(x.id, /^[A-Z0-9]{3}$/) && id(x.c, /^[a-z]{2}$/) && isNames(x.n) && isBox(x.b)),
    regions: list(said.regions, (x) => id(x.id, /^[A-Z0-9]{3}-\d{1,12}$/) && id(x.p, /^[A-Z0-9]{3}$/) && isNames(x.n) && isBox(x.b)),
    towns: list(said.towns, (x) => id(x.p, /^[A-Z0-9]{3}$/) && isNames(x.n) && Array.isArray(x.at) && x.at.length === 2 && x.at.every((v) => typeof v === 'number')),
  };
}

let held: { tor: boolean; places: Promise<Places> } | null = null;

/** The list of places, fetched once (whole: nothing searched for goes to the server). */
export function places(tor: boolean, http: Http = httpFor(tor)): Promise<Places> {
  if (held && held.tor === tor) return held.places;
  const got = http('GET', PLACES_LIST, {}, undefined, PLACES_MOST).then((answer) => {
    if (answer.status !== 200) throw new Error(`HTTP ${answer.status}`);
    return readPlaces(utf8Decode(answer.bytes));
  });
  held = { tor, places: got };
  got.catch(() => {
    if (held?.places === got) held = null;
  });
  return got;
}

/** Letters as searched: small, without accents or Greek tonos. */
export const fold = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ').trim();

export type Found = { kind: 'country'; country: Country } | { kind: 'region'; region: Region; country?: Country } | { kind: 'town'; town: Town; country?: Country };

/** What a search finds, in the list on the phone: names that start with it first, at most `most`. */
export function search(all: Places, query: string, most = 30): Found[] {
  const q = fold(query);
  if (q.length < 2) return [];
  const country = new Map(all.countries.map((c) => [c.id, c]));
  const score = (n: Names): number => {
    let best = 9;
    for (const name of Object.values(n)) {
      const f = fold(name);
      if (f === q) return 0;
      if (f.startsWith(q)) best = Math.min(best, 1);
      else if (f.split(/[\s\-–,]+/).some((w) => w.startsWith(q))) best = Math.min(best, 2);
      else if (f.includes(q)) best = Math.min(best, 3);
    }
    return best;
  };
  const found: { s: number; f: Found }[] = [];
  for (const c of all.countries) {
    const s = score(c.n);
    if (s < 9) found.push({ s, f: { kind: 'country', country: c } });
  }
  for (const r of all.regions) {
    const s = score(r.n);
    if (s < 9) found.push({ s: s + 0.1, f: { kind: 'region', region: r, country: country.get(r.p) } });
  }
  for (const town of all.towns) {
    const s = score(town.n);
    if (s < 9) found.push({ s: s + 0.2, f: { kind: 'town', town, country: country.get(town.p) } });
  }
  return found.sort((a, b) => a.s - b.s).slice(0, most).map((x) => x.f);
}

/** How large the cut is at each detail (zoom), and the largest the server cuts. */
export type CutPlan = { sizes: { zoom: number; size: number }[]; most: number };

async function post(http: Http, path: string, body: unknown): Promise<{ status: number; json: Record<string, unknown> }> {
  const answer = await http('POST', `${CUT}${path}`, { 'Content-Type': 'application/json' }, utf8Encode(JSON.stringify(body)), 64 * 1024);
  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(utf8Decode(answer.bytes)) as Record<string, unknown>;
  } catch {
    // an answer that is not ours
  }
  return { status: answer.status, json };
}

/** Why the server cut nothing: too many today from here, too busy, too large, or failed. */
export class CutError extends Error {
  readonly why: 'today' | 'busy' | 'large' | 'failed';
  constructor(why: 'today' | 'busy' | 'large' | 'failed') {
    super(why);
    this.why = why;
  }
}

const refusal = (status: number) => new CutError(status === 429 ? 'today' : status === 503 ? 'busy' : status === 413 ? 'large' : 'failed');

/**
 * Asks how large the place is at each detail; nothing is cut yet. `terrain`: its lie of the land
 * instead (#259), one size, about what it will be.
 */
export async function planCut(ask: CutAsk, tor: boolean, http: Http = httpFor(tor), terrain = false): Promise<CutPlan> {
  const { status, json } = await post(http, '/plan', terrain ? { ...ask, terrain: true } : ask);
  if (status !== 200) throw refusal(status);
  const sizes = Object.entries((json.sizes ?? {}) as Record<string, unknown>)
    .map(([z, s]) => ({ zoom: Number(z), size: Number(s) }))
    .filter((x) => Number.isInteger(x.zoom) && x.zoom >= 0 && x.zoom <= 18 && Number.isSafeInteger(x.size) && x.size > 0)
    .sort((a, b) => b.zoom - a.zoom);
  const most = Number(json.most);
  return { sizes, most: Number.isSafeInteger(most) && most > 0 ? most : 4 * 1024 ** 3 };
}

/** Asks the server to cut it (or its lie of the land, `terrain`); the job to follow. */
export async function startCut(ask: CutAsk, zoom: number, tor: boolean, http: Http = httpFor(tor), terrain = false): Promise<string> {
  const { status, json } = await post(http, '/start', { ...ask, maxZoom: zoom, ...(terrain ? { terrain: true } : {}) });
  if (status !== 200 || typeof json.job !== 'string' || !/^[0-9a-f]{32}$/.test(json.job)) throw refusal(status);
  return json.job;
}

export type CutState = { state: 'queued'; ahead: number } | { state: 'cutting' } | { state: 'failed' } | { state: 'ready'; map: MapOffer };

/** Where the cut is; ready, the map to fetch, as the server's list would say it. */
export async function cutState(job: string, tor: boolean, http: Http = httpFor(tor)): Promise<CutState> {
  const answer = await http('GET', `${CUT}/job/${job}`, {}, undefined, 64 * 1024);
  if (answer.status !== 200) return { state: 'failed' };
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(utf8Decode(answer.bytes)) as Record<string, unknown>;
  } catch {
    return { state: 'failed' };
  }
  if (json.state === 'queued') return { state: 'queued', ahead: Math.max(0, Number(json.ahead) || 0) };
  if (json.state === 'cutting') return { state: 'cutting' };
  if (json.state === 'ready') {
    const map = readOffers(JSON.stringify({ vector: json.vector }), MAPS_LIST)[0];
    if (map) return { state: 'ready', map };
  }
  return { state: 'failed' };
}

/** Tells the server the phone has it, so it is deleted there within the hour. */
export async function cutTaken(job: string, tor: boolean, http: Http = httpFor(tor)): Promise<void> {
  await post(http, `/done/${job}`, {}).catch(() => undefined);
}
