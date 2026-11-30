// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { IMMICH_KEY, type CollectionItem } from '../lock/collection-data';
import { utf8Encode } from './crypto';
import { t } from './i18n';

// What Erevos reads and writes of an Immich server's API (lib/collection-immich.ts), by itself, so
// the checks run it under plain Node: the address and API key as the owner gives them, the
// photos and videos of a page of the server, the body a file goes up in, and what an answer to it
// says. Erevos speaks the API of Immich 1.135 and later.

/** A photo or video on the Immich server, as the Collection shows it: its id there, whether a video, its name, when it was taken (ms) and how long a video is (ms, 0 if not known). */
export type ImmichAsset = { id: string; video: boolean; name: string; at: number; ms: number };

/** How many photos and videos one page of the Immich tab has. */
export const IMMICH_PAGE = 60;
/** The most bytes of a file read into memory to go through Tor. */
export const TOR_MOST = 64 * 1024 * 1024;
/** The most bytes of a file read into memory to go straight; a larger one is read as it is sent. */
export const IN_MEMORY_MOST = 32 * 1024 * 1024;
/** The most bytes of a file read as it is sent: Android tells React Native's upload its size as an int (CollectionProvider.kt). */
export const STREAMED_MOST = 2 ** 31 - 1;
export const IMMICH_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The address of an Immich server as the owner typed it, made its root as Erevos keeps it: https
 * (added when no scheme is typed), the host and any path, ending in /, with the API's own /api
 * taken off; null for anything else, plain http, a user name or password, a query or # among them.
 */
export function immichAddress(text: string): string | null {
  let s = text.trim();
  if (!s) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = `https://${s}`;
  const m = /^https:\/\/([^\s/?#@]+)(\/[^\s?#]*)?$/i.exec(s);
  if (!m) return null;
  const host = m[1].toLowerCase();
  if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?::\d{1,5})?$|^\[[0-9a-f:.]+\](?::\d{1,5})?$/.test(host)) return null;
  const path = (m[2] ?? '').replace(/\/+$/, '').replace(/\/api$/i, '');
  const out = `https://${host}${path}/`;
  return out.length <= 2048 ? out : null;
}

/** The address the owner typed, as immichAddress makes it: throws why it is not one, in words. */
export function checkedImmichAddress(text: string): string {
  const url = immichAddress(text);
  if (url) return url;
  if (/^http:\/\//i.test(text.trim())) throw new Error(t('The address has to start with https://, so the API key never goes in the clear.'));
  throw new Error(t('That is not a server address. It starts with https://'));
}

/** The API key the owner pasted, as kept: throws why it is not one, in words. */
export function checkedImmichKey(text: string): string {
  const key = text.trim();
  if (!IMMICH_KEY.test(key)) throw new Error(t('That is not an API key of Immich. Copy it whole from Immich, under Account Settings, API Keys.'));
  return key;
}

/** Why Immich did not do what was asked, in words: null when it did. */
export function immichTrouble(status: number): string | null {
  if (status >= 200 && status < 300) return null;
  if (status === 401) return t('Immich did not take the API key. Make a new one in Immich, under Account Settings, API Keys.');
  if (status === 403) return t('The API key may not do this. Give it all permissions, or at least asset.read, asset.view, asset.download and asset.upload.');
  return t('Immich answered {status}.', { status });
}

/** The photos and videos of an answer of search/metadata, as the Collection shows them, and the next page's number (null at the end); anything not as Immich writes it is left out. */
export function assetsOf(json: unknown): { assets: ImmichAsset[]; next: number | null } {
  const found = (json as { assets?: { items?: unknown; nextPage?: unknown } } | null)?.assets;
  const assets: ImmichAsset[] = [];
  for (const one of Array.isArray(found?.items) ? found.items : []) {
    const x = one as { id?: unknown; type?: unknown; originalFileName?: unknown; fileCreatedAt?: unknown; localDateTime?: unknown; duration?: unknown } | null;
    if (typeof x?.id !== 'string' || !IMMICH_ID.test(x.id) || (x.type !== 'IMAGE' && x.type !== 'VIDEO')) continue;
    const id = x.id.toLowerCase();
    if (assets.some((a) => a.id === id)) continue;
    const name = typeof x.originalFileName === 'string' ? x.originalFileName.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 255) : '';
    const when = Date.parse(typeof x.fileCreatedAt === 'string' ? x.fileCreatedAt : typeof x.localDateTime === 'string' ? x.localDateTime : '');
    assets.push({ id, video: x.type === 'VIDEO', name, at: Number.isFinite(when) ? when : 0, ms: durationOf(x.duration) });
  }
  const page = typeof found?.nextPage === 'string' ? Number.parseInt(found.nextPage, 10) : typeof found?.nextPage === 'number' ? found.nextPage : NaN;
  return { assets, next: Number.isSafeInteger(page) && page > 1 ? page : null };
}

// How long a video is: Immich 3 says it in ms, earlier ones as "0:01:02.500000".
export function durationOf(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
  if (typeof value !== 'string') return 0;
  const m = /^(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/.exec(value);
  return m ? Math.round(((Number(m[1]) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000) : 0;
}

/** What Immich is told of a file besides itself: its id here (so Immich knows it again), this app, when it was taken, and its name. */
export function fieldsOf(item: Pick<CollectionItem, 'id' | 'added' | 'file'>): [string, string][] {
  const when = new Date(item.added).toISOString();
  return [
    ['deviceAssetId', `erevos-${item.id}`],
    ['deviceId', 'Erevos'],
    ['fileCreatedAt', when],
    ['fileModifiedAt', when],
    ['filename', item.file.name],
  ];
}

/** A multipart/form-data body of `fields` and the file, as Immich takes an upload (assetData), between lines of `boundary`. */
export function multipart(boundary: string, fields: [string, string][], file: { name: string; mime: string; bytes: Uint8Array }): Uint8Array {
  const quoted = (text: string) => text.replace(/[\r\n"\\]/g, '_');
  let head = '';
  for (const [name, value] of fields) head += `--${boundary}\r\nContent-Disposition: form-data; name="${quoted(name)}"\r\n\r\n${value.replace(/[\r\n]/g, ' ')}\r\n`;
  head += `--${boundary}\r\nContent-Disposition: form-data; name="assetData"; filename="${quoted(file.name)}"\r\nContent-Type: ${/^[\w.+-]+\/[\w.+-]+$/.test(file.mime) ? file.mime : 'application/octet-stream'}\r\n\r\n`;
  const start = utf8Encode(head);
  const end = utf8Encode(`\r\n--${boundary}--\r\n`);
  const out = new Uint8Array(start.length + file.bytes.length + end.length);
  out.set(start, 0);
  out.set(file.bytes, start.length);
  out.set(end, start.length + file.bytes.length);
  return out;
}

/** What became of a file sent: it went (or Immich had it), Immich refused it for good, the key was refused, or it goes again later. */
export type Sent = 'sent' | 'refused' | 'key' | 'later';

/** What an answer to an upload says became of the file. */
export function sentOf(status: number): Sent {
  if (status === 200 || status === 201) return 'sent';
  if (status === 401 || status === 403) return 'key';
  if (status === 400 || status === 413 || status === 415 || status === 422) return 'refused';
  return 'later';
}

/**
 * A file too large to go the only way it may: through Tor (`tor`), read whole into memory where
 * this phone cannot send one as it is read (`phone`, Android 7), or larger than any goes (`most`).
 */
export class ImmichTooLargeError extends Error {
  constructor(why: 'tor' | 'phone' | 'most') {
    super(
      why === 'tor'
        ? t('It is larger than {size} MB, the most that goes through Tor, so it did not go to Immich.', { size: TOR_MOST / (1024 * 1024) })
        : why === 'phone'
          ? t('It is larger than {size} MB, the most this phone sends to Immich, so it did not go.', { size: IN_MEMORY_MOST / (1024 * 1024) })
          : t('It is larger than {size} GB, the most Erevos sends to Immich, so it did not go.', { size: 2 }),
    );
    this.name = 'ImmichTooLargeError';
  }
}
