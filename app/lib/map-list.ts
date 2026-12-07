// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The list of maps on Erevos's server, read (lib/maps.ts). Maps of shapes (vector tiles, from the
// OpenStreetMap builds of Protomaps) are under "vector", which Erevos 3.0.0-rc.10 never read: it
// took only the maps of pictures, under "maps", and could not open the others.

/** Where the list of maps is. */
export const MAPS_LIST = 'https://erevos.lphl.nekten.eu/maps/index.json';

/** A map the server has: its name in each language (en at least), its file, size, SHA-256, where it is and how near it goes. */
export type MapOffer = { id: string; names: Record<string, string>; url: string; size: number; sha256: string; bounds: [number, number, number, number]; maxZoom: number; contours: boolean };

/** A map kept on the phone. */
export type KeptMap = Omit<MapOffer, 'url'>;

const isBounds = (v: unknown): v is [number, number, number, number] =>
  Array.isArray(v) && v.length === 4 && v.every((n) => typeof n === 'number' && Number.isFinite(n)) && v[0] < v[2] && v[1] < v[3] && v[0] >= -180 && v[2] <= 180 && v[1] >= -90 && v[3] <= 90;

/** The maps a list says, those that are well formed; files only from Erevos's server, over HTTPS. */
export function readOffers(text: string, list = MAPS_LIST): MapOffer[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return [];
  }
  const said = parsed as { maps?: unknown; vector?: unknown } | null;
  const vector = Array.isArray(said?.vector) ? (said.vector as unknown[]).filter((m) => (m as { format?: unknown })?.format === 'mvt') : [];
  const maps = [...(Array.isArray(said?.maps) ? said.maps : []), ...vector];
  const origin = new URL(list).origin;
  const offers: MapOffer[] = [];
  const seen = new Set<string>();
  for (const m of maps as Record<string, unknown>[]) {
    if (!m || typeof m !== 'object') continue;
    const { id, names, url, size, sha256: hash, bounds, maxZoom, contours } = m;
    if (typeof id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(id) || seen.has(id)) continue;
    if (!names || typeof names !== 'object' || typeof (names as Record<string, unknown>).en !== 'string') continue;
    if (typeof url !== 'string') continue;
    let at: URL;
    try {
      at = new URL(url, list);
    } catch {
      continue;
    }
    if (at.protocol !== 'https:' || at.origin !== origin) continue;
    if (typeof size !== 'number' || !Number.isSafeInteger(size) || size <= 0) continue;
    if (typeof hash !== 'string' || !/^[0-9a-f]{64}$/.test(hash)) continue;
    if (!isBounds(bounds) || typeof maxZoom !== 'number' || maxZoom < 0 || maxZoom > 18) continue;
    const clean: Record<string, string> = {};
    for (const [l, name] of Object.entries(names as Record<string, unknown>)) if (typeof name === 'string' && name.length <= 80) clean[l] = name;
    seen.add(id);
    offers.push({ id, names: clean, url: at.href, size, sha256: hash, bounds, maxZoom, contours: contours === true });
  }
  return offers;
}
