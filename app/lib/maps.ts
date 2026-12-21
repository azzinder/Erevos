// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Platform } from 'react-native';

import { currentSpace } from '../lock/keys';
import type { Source } from './attachments';
import { noteError, noteJob } from './debug-log';
import { utf8Decode } from './crypto';
import { openHiddenPlace } from './hidden-contacts';
import { lang } from './i18n';
import { MAPS_LIST, readOffers, type KeptMap, type MapOffer } from './map-list';
import { MapSealError } from './map-seal';
import { MapStore, type HeldMap, type MapDisk, type MapProgress } from './map-store';
import { modeNow } from './modes';
import { httpFor, type Http } from './net-http';
import { AreaError, areaBytes, planArea, type AreaPlan } from './map-area';
import { MapFile } from './pmtiles';
import { secureDelete, secureGet, secureSet } from './secure';
import type { MapLook } from './vector-draw';

// Maps kept on the phone, to see where contacts are with no internet (live location, an outing):
// one file for a country or a region, of shapes (roads, paths, water, places, peaks; older ones of
// pictures), from OpenStreetMap (© OpenStreetMap contributors, built by Protomaps), cut on Erevos's
// server and fetched from it, through
// Tor in ANONYMOUS and INVISIBLE and if the owner chooses, in pieces, so a download cut short goes on
// where it stopped. Each is checked against the SHA-256 the server's list says before it is used.
// They are kept encrypted, one store for the whole phone that every space reads (lib/map-store.ts):
// a hidden place reads them and never writes; the panic button takes their key first, then them.

/** The largest list taken. */
const LIST_MOST = 256 * 1024;
const KEY = 'erevos.maps.key';

export { MAPS_LIST, readOffers, type KeptMap, type MapOffer } from './map-list';
export { MapCheckError } from './map-store';
export type { HeldMap } from './map-store';

/** A map's name in the app's language, or in English. */
export function mapName(map: Pick<MapOffer, 'names'>): string {
  return map.names[lang()] ?? map.names.en ?? '';
}

/** Whether maps can be kept here: on a phone, not in the web app. */
export function canKeepMaps(): boolean {
  return Platform.OS !== 'web' && fs() !== null;
}

type FileSystem = typeof import('expo-file-system');
function fs(): FileSystem | null {
  if (Platform.OS === 'web') return null;
  try {
    return require('expo-file-system') as FileSystem;
  } catch {
    return null;
  }
}

function folder() {
  const files = fs()!;
  const dir = new files.Directory(files.Paths.document, 'maps');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

const fileOf = (name: string) => new (fs()!.File)(folder(), name);

// The store's files in the phone's own folder for Erevos, each opened as it is read and held open.
const handles = new Map<string, { offset: number | null; readBytesSync(length: number): Uint8Array; close(): void }>();
function letGo(name: string) {
  handles.get(name)?.close();
  handles.delete(name);
}

const phoneDisk: MapDisk = {
  names: () => folder()
    .list()
    .filter((entry) => entry instanceof fs()!.File)
    .map((entry) => entry.name),
  exists: (name) => fileOf(name).exists,
  size: (name) => {
    const file = fileOf(name);
    return file.exists ? (file.size ?? 0) : 0;
  },
  readText: (name) => {
    const file = fileOf(name);
    return file.exists ? file.textSync() : null;
  },
  writeText: (name, text) => {
    const next = fileOf(`${name}.tmp`);
    if (next.exists) next.delete();
    next.create();
    next.writeSync(text);
    next.moveSync(fileOf(name), { overwrite: true });
  },
  readAt: (name, at, length) => {
    let handle = handles.get(name);
    if (!handle) {
      handle = fileOf(name).open(fs()!.FileMode.ReadOnly);
      handles.set(name, handle);
    }
    if (handle.offset !== at) handle.offset = at;
    return handle.readBytesSync(length);
  },
  writeAt: (name, at, bytes) => {
    letGo(name);
    const handle = fileOf(name).open(fs()!.FileMode.ReadWrite);
    try {
      handle.offset = at;
      handle.writeBytesSync(bytes);
    } finally {
      handle.close();
    }
  },
  create: (name) => {
    letGo(name);
    const file = fileOf(name);
    if (file.exists) file.delete();
    file.create();
  },
  rename: (from, to) => {
    letGo(from);
    letGo(to);
    fileOf(from).moveSync(fileOf(to), { overwrite: true });
  },
  remove: (name) => {
    letGo(name);
    const file = fileOf(name);
    if (file.exists) file.delete();
  },
};

const store = new MapStore(
  phoneDisk,
  { get: () => secureGet(KEY), set: (value) => secureSet(KEY, value), remove: () => secureDelete(KEY) },
  () => openHiddenPlace() !== null,
);

function spaceOpen(): boolean {
  try {
    currentSpace();
    return true;
  } catch {
    return false;
  }
}

/** Opens the maps as a space opens (lib/live-run.ts), and cleans out the outings' old ones. */
export async function openMaps(): Promise<void> {
  if (!canKeepMaps() || !spaceOpen()) return;
  await store.open();
  store.clean();
}

/** Lets go of the maps' key as the space closes. */
export function closeMaps(): void {
  opened.clear();
  for (const name of [...handles.keys()]) letGo(name);
  store.close();
}

/** Calls `listener` as the maps kept change, or open. Returns how to stop. */
export function onMapsChange(listener: () => void): () => void {
  return store.onChange(listener);
}

/** Whether the maps were deleted as their key was lost (the phone's Keystore let go of it): said once. */
export function mapsKeyLost(): boolean {
  return store.keyLost();
}

/** The panic button: the maps' key first, then their files (lib/panic.ts wipeNow). */
export async function wipeMaps(): Promise<void> {
  if (!canKeepMaps()) return;
  opened.clear();
  for (const name of [...handles.keys()]) letGo(name);
  await store.wipe();
}

/** The maps on the server. */
export async function mapOffers(tor: boolean, http: Http = httpFor(tor)): Promise<MapOffer[]> {
  const answer = await http('GET', MAPS_LIST, {}, undefined, LIST_MOST);
  if (answer.status !== 200) throw new Error(`HTTP ${answer.status}`);
  return readOffers(utf8Decode(answer.bytes));
}

/** The maps kept on the phone, while a space is open. */
export function keptMaps(): HeldMap[] {
  return canKeepMaps() ? store.kept() : [];
}

/** How many bytes the maps kept take. */
export function mapsRoom(): number {
  return keptMaps().reduce((sum, m) => sum + m.size, 0);
}

/** How much of a map a download cut short has fetched (bytes), or 0. */
export function fetchedOf(id: string): number {
  return canKeepMaps() ? store.fetched(id) : 0;
}

/**
 * Fetches a map, encrypted as it comes, from where a download cut short stopped, checks it is the
 * one the list says, and keeps it. `how`: the owner picked it, or it came for an outing going until
 * `outing`. `stopped` stops it between pieces. Throws MapCheckError when it is not that map.
 */
export async function fetchMap(offer: MapOffer, tor: boolean, progress?: MapProgress, stopped?: () => boolean, http: Http = httpFor(tor), how: { picked: boolean; outing?: number } = { picked: true }): Promise<boolean> {
  // A map fetched anew is read from its new file. How long it took, and how it ended, in the log for testing.
  const end = noteJob('maps', 'fetch', true);
  try {
    const done = await store.fetch(offer, http, how, progress, stopped);
    end(done ? 'ok' : 'stopped');
    if (done) opened.delete(offer.id);
    return done;
  } catch (e) {
    end('failed');
    noteError('maps', e, true);
    throw e;
  }
}

/** The server's map, read a piece at a time as asked: to choose an area of it (#128). */
function remoteSource(offer: MapOffer, http: Http): Source {
  return {
    size: offer.size,
    read: async (at, length) => {
      const end = Math.min(offer.size, at + length) - 1;
      const answer = await http('GET', offer.url, { Range: `bytes=${at}-${end}` }, undefined, length + 1024);
      if (answer.status !== 206 || answer.bytes.length !== end - at + 1) throw new Error(`HTTP ${answer.status}`);
      return answer.bytes;
    },
  };
}

const remote = new Map<string, Promise<MapFile>>();

/** The server's map, opened to draw a piece at a time, as an area of it is chosen. */
export function openRemoteMap(offer: MapOffer, tor: boolean, http: Http = httpFor(tor)): Promise<MapFile> {
  const key = `${offer.id}|${offer.sha256}|${tor}`;
  const held = remote.get(key);
  if (held) return held;
  const map = MapFile.open(remoteSource(offer, http));
  remote.set(key, map);
  map.catch(() => remote.delete(key));
  return map;
}

/** What getting the area around a place, `km` each way, of the server's map takes: read from its directories. */
export function planMapArea(offer: MapOffer, lat: number, lon: number, km: number, tor: boolean, http: Http = httpFor(tor)): Promise<AreaPlan> {
  return planArea(remoteSource(offer, http), lat, lon, km);
}

/** The id of an area of a map: of the map, the place and how far. */
export function areaId(offer: Pick<MapOffer, 'id'>, lat: number, lon: number, km: number): string {
  return `${offer.id}@${lat.toFixed(3)},${lon.toFixed(3)},${km}`;
}

/** Whether a map is an area of one (areaId): it holds where its middle is. */
export const isAreaId = (id: string): boolean => id.includes('@');

/**
 * Gets the area around a place, `km` each way, of the server's map, as planned, and keeps it as a
 * map of its own named `name`. `stopped` stops it between pieces (then nothing is kept).
 */
export async function fetchMapArea(offer: MapOffer, plan: AreaPlan, at: { lat: number; lon: number; km: number }, name: string, tor: boolean, progress?: MapProgress, stopped?: () => boolean, http: Http = httpFor(tor)): Promise<boolean> {
  const id = areaId(offer, at.lat, at.lon, at.km);
  const source = remoteSource(offer, http);
  const names = name.trim() ? { [lang()]: name.trim(), en: name.trim() } : offer.names;
  const end = noteJob('maps', 'area', true);
  try {
    const done = await store.keepMade({ id, names, bounds: plan.bounds, maxZoom: plan.maxZoom, contours: offer.contours }, plan.size, areaBytes(plan, (from, length) => source.read(from, length), stopped), progress, stopped);
    end(done ? 'ok' : 'stopped');
    if (done) opened.delete(id);
    return done;
  } catch (e) {
    end('failed');
    noteError('maps', e, true);
    throw e;
  }
}

export { AreaError, AREA_KM } from './map-area';

/** A kept map's bytes as they were, to give to a phone nearby (lib/outing-share.ts); null when it is not kept. */
export async function mapSource(id: string): Promise<Source | null> {
  const reader = await store.reader(id);
  return reader ? { size: reader.size, read: (at, length) => reader.bytes(at, length) } : null;
}

/** Keeps a map a phone nearby gave for an outing (lib/outing-share.ts): checked against its SHA-256, kept until a month after `until`. */
export function keepGivenMap(map: KeptMap, bytes: AsyncIterable<Uint8Array>, until: number, progress?: MapProgress, stopped?: () => boolean): Promise<boolean> {
  const { size, sha256, ...rest } = map;
  return store.keepMade(rest, size, bytes, progress, stopped, { sha256, outing: until });
}

/** Deletes a map, or what a download cut short fetched of it. */
export function deleteMap(id: string): void {
  if (!canKeepMaps()) return;
  opened.delete(id);
  store.delete(id);
}

/** A kept map an outing going until `until` needs: kept for it, too. */
export function mapNeededUntil(id: string, until: number): void {
  if (canKeepMaps()) store.neededUntil(id, until);
}

const opened = new Map<string, Promise<MapFile>>();

/** A kept map, opened to read its tiles. A piece that does not open deletes it (but in a hidden place). */
export function openMap(id: string): Promise<MapFile> {
  const held = opened.get(id);
  if (held) return held;
  const map = (async () => {
    const reader = await store.reader(id);
    if (!reader) throw new MapSealError('not kept');
    const source: Source = {
      size: reader.size,
      read: async (at, length) => {
        try {
          return await reader.bytes(at, length);
        } catch (error) {
          if (error instanceof MapSealError) {
            opened.delete(id);
            store.broken(id);
          }
          throw error;
        }
      },
    };
    return MapFile.open(source);
  })();
  opened.set(id, map);
  map.catch(() => opened.delete(id));
  return map;
}

/** Whether a place is in a map's bounds. */
export function covers(map: Pick<MapOffer, 'bounds'>, lat: number, lon: number): boolean {
  const [west, south, east, north] = map.bounds;
  return lon >= west && lon <= east && lat >= south && lat <= north;
}

/** The kept map that has a place, the most detailed of those that do; null if none. */
export function mapFor(lat: number, lon: number, kept = keptMaps()): HeldMap | null {
  return kept.filter((m) => covers(m, lat, lon)).sort((a, b) => b.maxZoom - a.maxZoom)[0] ?? null;
}

/** The offered map that has a place, the smallest of those that do; null if none. */
export function offerFor(lat: number, lon: number, offers: MapOffer[]): MapOffer | null {
  return offers.filter((m) => covers(m, lat, lon)).sort((a, b) => a.size - b.size)[0] ?? null;
}

/** Whether maps are fetched only through Tor, as the owner chose (for every space). */
export function mapsTor(): boolean {
  return canKeepMaps() && store.tor();
}

export function setMapsTor(on: boolean): void {
  if (canKeepMaps()) store.setTor(on);
}

/** How the maps look, as the owner chose (for every space; #259). */
export function mapLook(): MapLook {
  return canKeepMaps() ? store.look() : 'standard';
}

export function setMapLook(look: MapLook): void {
  if (canKeepMaps()) store.setLook(look);
}

/** Whether maps are fetched through Tor now: always in ANONYMOUS and INVISIBLE, else as the owner chose. */
export function mapsThroughTor(): boolean {
  return modeNow() !== 'speed' || mapsTor();
}
