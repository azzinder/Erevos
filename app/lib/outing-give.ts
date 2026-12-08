// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { KeptMap } from './map-list';
import { checkedOffer, MOST_HOSTS, type ChunkOffer } from './sync/lan-chunks';

// What a member who gives an outing's maps from phone to phone tells the others (#130,
// lib/outing-share.ts), and how it is checked as it comes: apart, so what reads the outings'
// messages (lib/outing.ts, lib/chat-parts.ts) needs nothing of files and chunks.

/** One map given: what it is, and its chunks as made for giving. */
export type MapGift = { map: KeptMap; file: { id: string; key: string; chunk: number; count: number } };

/** What a giver tells the members (OutingSignal give): where it listens on the local network, with the key, and the maps. */
export type Give = { at: ChunkOffer; maps: MapGift[] };

/** Maps given at most at once, and the largest. */
export const GIFTS_MOST = 8;
export const GIFT_MOST = 1000 * 1000 * 1000;

/**
 * Whether an address is one of a local network only (10/8, 172.16/12, 192.168/16, 169.254/16):
 * maps go from phone to phone there alone, never to or from an address on the internet, which
 * would show where a phone is to whoever gave it (in Anonymous and Invisible too).
 */
export function localHost(host: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return false;
  const [a, b, c, d] = m.slice(1).map(Number);
  if ([a, b, c, d].some((n) => n > 255)) return false;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254);
}

const isHex = (v: unknown, length: number): v is string => typeof v === 'string' && v.length === length && /^[0-9a-f]+$/.test(v);
const isBounds = (v: unknown): v is [number, number, number, number] =>
  Array.isArray(v) && v.length === 4 && v.every((n) => typeof n === 'number' && Number.isFinite(n)) && v[0] < v[2] && v[1] < v[3] && v[0] >= -180 && v[2] <= 180 && v[1] >= -90 && v[3] <= 90;

function checkedMap(v: unknown): KeptMap | null {
  const m = v as Record<string, unknown> | null;
  if (!m || typeof m !== 'object' || typeof m.id !== 'string' || !/^[a-z0-9@.,-]{1,80}$/.test(m.id)) return null;
  if (!m.names || typeof m.names !== 'object' || !isBounds(m.bounds) || !isHex(m.sha256, 64)) return null;
  if (typeof m.size !== 'number' || !Number.isInteger(m.size) || m.size <= 0 || m.size > GIFT_MOST) return null;
  if (typeof m.maxZoom !== 'number' || !Number.isInteger(m.maxZoom) || m.maxZoom < 0 || m.maxZoom > 22) return null;
  const names: Record<string, string> = {};
  for (const [lang, name] of Object.entries(m.names as Record<string, unknown>).slice(0, 16)) if (/^[a-z]{2}$/.test(lang) && typeof name === 'string') names[lang] = name.slice(0, 64);
  return { id: m.id, names, size: m.size, sha256: m.sha256, bounds: m.bounds, maxZoom: m.maxZoom, contours: m.contours === true };
}

/** What a giver said, checked; null when it is not that. */
export function checkedGive(v: unknown): Give | null {
  const g = v as { at?: unknown; maps?: unknown } | null;
  if (!g || typeof g !== 'object' || !Array.isArray(g.maps) || g.maps.length === 0 || g.maps.length > GIFTS_MOST) return null;
  const at = checkedOffer(g.at);
  const hosts = at ? at.hosts.filter(localHost).slice(0, MOST_HOSTS) : [];
  if (!at || hosts.length === 0) return null;
  const maps: MapGift[] = [];
  for (const raw of g.maps as { map?: unknown; file?: Record<string, unknown> }[]) {
    const map = checkedMap(raw?.map);
    const f = raw?.file;
    if (!map || !f || !isHex(f.id, 32) || !isHex(f.key, 64)) continue;
    if (typeof f.chunk !== 'number' || ![64 * 1024, 256 * 1024, 1024 * 1024].includes(f.chunk) || typeof f.count !== 'number' || !Number.isInteger(f.count) || f.count < 1 || f.count > 1000) continue;
    maps.push({ map, file: { id: f.id, key: f.key, chunk: f.chunk, count: f.count } });
  }
  return maps.length > 0 ? { at: { ...at, hosts }, maps } : null;
}
