// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { sha256 } from '@noble/hashes/sha2.js';
import { Platform } from 'react-native';

import type { Source } from './attachments';
import { utf8Decode } from './crypto';
import { lang } from './i18n';
import { httpFor, type Http } from './net-http';
import { MAPS_LIST, readOffers, type KeptMap, type MapOffer } from './map-list';
import { MapFile } from './pmtiles';

// Maps kept on the phone, to see where contacts are with no internet (live location, an outing):
// one file for a country or a region, of pictures of the map with its contour lines, from
// OpenStreetMap (© OpenStreetMap contributors), made on Erevos's server and fetched from it, through
// Tor if the owner chooses, in pieces, so a download cut short goes on where it stopped. Each is
// checked against the SHA-256 the server's list says before it is used. They are the same for
// everyone, so they are not encrypted, and are kept for every space; the panic button leaves them.

/** How much of a map is fetched at a time. */
const PIECE = 4 * 1024 * 1024;
/** The largest list taken. */
const LIST_MOST = 256 * 1024;

export { MAPS_LIST, readOffers, type KeptMap, type MapOffer } from './map-list';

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

const fileOf = (id: string, ending = '.pmtiles') => new (fs()!.File)(folder(), id + ending);

/** The maps on the server. */
export async function mapOffers(tor: boolean, http: Http = httpFor(tor)): Promise<MapOffer[]> {
  const answer = await http('GET', MAPS_LIST, {}, undefined, LIST_MOST);
  if (answer.status !== 200) throw new Error(`HTTP ${answer.status}`);
  return readOffers(utf8Decode(answer.bytes));
}

/** The maps kept on the phone. */
export function keptMaps(): KeptMap[] {
  if (!canKeepMaps()) return [];
  const list = fileOf('kept', '.json');
  if (!list.exists) return [];
  try {
    const kept = JSON.parse(list.textSync()) as KeptMap[];
    return Array.isArray(kept) ? kept.filter((m) => m && typeof m.id === 'string' && fileOf(m.id).exists) : [];
  } catch {
    return [];
  }
}

function keepList(maps: KeptMap[]) {
  fileOf('kept', '.json').writeSync(JSON.stringify(maps));
}

/** How many bytes the maps kept take. */
export function mapsRoom(): number {
  return keptMaps().reduce((sum, m) => sum + m.size, 0);
}

/** How much of a map a download cut short has fetched (bytes), or 0. */
export function fetchedOf(id: string): number {
  if (!canKeepMaps()) return 0;
  const part = fileOf(id, '.part');
  return part.exists ? part.size : 0;
}

function hasher(): { update(bytes: Uint8Array): void; digest(): string } {
  try {
    const { createHash } = require('react-native-quick-crypto') as typeof import('react-native-quick-crypto');
    const hash = createHash('sha256');
    return { update: (bytes) => void hash.update(bytes), digest: () => String(hash.digest('hex')) };
  } catch {
    const hash = sha256.create();
    return { update: (bytes) => void hash.update(bytes), digest: () => Array.from(hash.digest(), (b) => b.toString(16).padStart(2, '0')).join('') };
  }
}

export class MapCheckError extends Error {}

/**
 * Fetches a map, in pieces, from where a download cut short stopped, then checks it is the one the
 * list says (its size and SHA-256), and keeps it. `progress` gets the bytes fetched; `stopped`
 * stops it between pieces, keeping what came. Throws MapCheckError when it is not that map
 * (and deletes it, to be fetched again).
 */
export async function fetchMap(offer: MapOffer, tor: boolean, progress?: (got: number, of: number) => void, stopped?: () => boolean, http: Http = httpFor(tor)): Promise<boolean> {
  const files = fs()!;
  const part = fileOf(offer.id, '.part');
  if (part.exists && part.size > offer.size) part.delete();
  if (!part.exists) part.create();
  let got = part.size;
  progress?.(got, offer.size);
  while (got < offer.size) {
    if (stopped?.()) return false;
    const end = Math.min(offer.size, got + PIECE) - 1;
    const answer = await http('GET', offer.url, { Range: `bytes=${got}-${end}` }, undefined, PIECE + 1024);
    if (answer.status !== 206 || answer.bytes.length !== end - got + 1) throw new Error(`HTTP ${answer.status}`);
    const handle = part.open(files.FileMode.ReadWrite);
    try {
      handle.offset = got;
      handle.writeBytesSync(answer.bytes);
    } finally {
      handle.close();
    }
    got += answer.bytes.length;
    progress?.(got, offer.size);
  }
  const hash = hasher();
  const handle = part.open(files.FileMode.ReadOnly);
  try {
    for (;;) {
      const bytes = handle.readBytesSync(PIECE);
      if (bytes.length === 0) break;
      hash.update(bytes);
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  } finally {
    handle.close();
  }
  if (hash.digest() !== offer.sha256) {
    part.delete();
    throw new MapCheckError('not the map the list says');
  }
  forget(offer.id);
  const whole = fileOf(offer.id);
  if (whole.exists) whole.delete();
  part.moveSync(whole);
  const { url: _url, ...kept } = offer;
  keepList([...keptMaps().filter((m) => m.id !== offer.id), kept]);
  return true;
}

/** Deletes a map, or what a download cut short fetched of it. */
export function deleteMap(id: string): void {
  if (!canKeepMaps()) return;
  forget(id);
  for (const ending of ['.pmtiles', '.part']) {
    const file = fileOf(id, ending);
    if (file.exists) file.delete();
  }
  keepList(keptMaps().filter((m) => m.id !== id));
}

const opened = new Map<string, Promise<MapFile>>();
const handles = new Map<string, { close(): void }>();

function forget(id: string) {
  opened.delete(id);
  handles.get(id)?.close();
  handles.delete(id);
}

/** A kept map, opened to read its tiles. */
export function openMap(id: string): Promise<MapFile> {
  const held = opened.get(id);
  if (held) return held;
  const files = fs()!;
  const file = fileOf(id);
  const handle = file.open(files.FileMode.ReadOnly);
  handles.set(id, handle);
  const source: Source = {
    size: file.size,
    read: async (at, length) => {
      if (handle.offset !== at) handle.offset = at;
      return handle.readBytesSync(length);
    },
  };
  const map = MapFile.open(source);
  opened.set(id, map);
  map.catch(() => forget(id));
  return map;
}

/** Whether a place is in a map's bounds. */
export function covers(map: Pick<MapOffer, 'bounds'>, lat: number, lon: number): boolean {
  const [west, south, east, north] = map.bounds;
  return lon >= west && lon <= east && lat >= south && lat <= north;
}

/** The kept map that has a place, the most detailed of those that do; null if none. */
export function mapFor(lat: number, lon: number, kept = keptMaps()): KeptMap | null {
  return kept.filter((m) => covers(m, lat, lon)).sort((a, b) => b.maxZoom - a.maxZoom)[0] ?? null;
}

/** Whether maps are fetched only through Tor (the owner's choice, for every space). */
export function mapsTor(): boolean {
  if (!canKeepMaps()) return false;
  const file = fileOf('tor', '.json');
  try {
    return file.exists && file.textSync() === 'true';
  } catch {
    return false;
  }
}

export function setMapsTor(on: boolean): void {
  if (canKeepMaps()) fileOf('tor', '.json').writeSync(on ? 'true' : 'false');
}
