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
  const assets = listOf(found?.items);
  const page = typeof found?.nextPage === 'string' ? Number.parseInt(found.nextPage, 10) : typeof found?.nextPage === 'number' ? found.nextPage : NaN;
  return { assets, next: Number.isSafeInteger(page) && page > 1 ? page : null };
}

// The photos and videos of a list as Immich writes one, each once; anything else in it is left out.
function listOf(items: unknown): ImmichAsset[] {
  const assets: ImmichAsset[] = [];
  const seen = new Set<string>();
  for (const one of Array.isArray(items) ? items : []) {
    const x = one as { id?: unknown; type?: unknown; originalFileName?: unknown; fileCreatedAt?: unknown; localDateTime?: unknown; duration?: unknown } | null;
    if (typeof x?.id !== 'string' || !IMMICH_ID.test(x.id) || (x.type !== 'IMAGE' && x.type !== 'VIDEO')) continue;
    const id = x.id.toLowerCase();
    if (seen.has(id)) continue;
    seen.add(id);
    const name = typeof x.originalFileName === 'string' ? clean(x.originalFileName) : '';
    const when = Date.parse(typeof x.fileCreatedAt === 'string' ? x.fileCreatedAt : typeof x.localDateTime === 'string' ? x.localDateTime : '');
    assets.push({ id, video: x.type === 'VIDEO', name, at: Number.isFinite(when) ? when : 0, ms: durationOf(x.duration) });
  }
  return assets;
}

// A name as the server wrote it, with nothing that is not shown, 255 letters at most.
const clean = (text: string) => text.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 255);

/** An album on the Immich server: its id there, its name, how many photos and videos it has, and the one whose small picture stands for it (null for none). */
export type ImmichAlbum = { id: string; name: string; count: number; cover: string | null };

/** The most albums, and the most folders, of a server the Collection lists. */
export const IMMICH_LISTED_MOST = 5000;

/** The albums of an answer of albums, by name; anything not as Immich writes it is left out. */
export function albumsOf(json: unknown): ImmichAlbum[] {
  const albums: ImmichAlbum[] = [];
  const seen = new Set<string>();
  for (const one of Array.isArray(json) ? json : []) {
    const x = one as { id?: unknown; albumName?: unknown; assetCount?: unknown; albumThumbnailAssetId?: unknown } | null;
    if (typeof x?.id !== 'string' || !IMMICH_ID.test(x.id)) continue;
    const id = x.id.toLowerCase();
    if (seen.has(id) || albums.length >= IMMICH_LISTED_MOST) continue;
    seen.add(id);
    const cover = typeof x.albumThumbnailAssetId === 'string' && IMMICH_ID.test(x.albumThumbnailAssetId) ? x.albumThumbnailAssetId.toLowerCase() : null;
    const count = typeof x.assetCount === 'number' && Number.isSafeInteger(x.assetCount) && x.assetCount > 0 ? x.assetCount : 0;
    albums.push({ id, name: typeof x.albumName === 'string' ? clean(x.albumName).trim() : '', count, cover });
  }
  return albums.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

/** The photos and videos of an answer of view/folder, the newest first. */
export const folderAssetsOf = (json: unknown): ImmichAsset[] => listOf(json).sort((a, b) => b.at - a.at);

// A folder's path as the server writes one, in its parts: null for one that is not a plain path
// (a part that steps back, or nothing in it).
function partsOf(path: string): string[] | null {
  if (path.length > 4096 || /[\u0000-\u001f\u007f]/.test(path)) return null;
  const parts = path.split('/').filter((part) => part !== '');
  return parts.length && !parts.some((part) => part === '.' || part === '..') ? parts : null;
}

/** The folders of an answer of view/folder/unique-paths, as the server writes them; anything that is not a plain path is left out. */
export function foldersOf(json: unknown): string[] {
  const paths = new Set<string>();
  for (const one of Array.isArray(json) ? json : []) {
    if (typeof one !== 'string' || !partsOf(one) || paths.size >= IMMICH_LISTED_MOST) continue;
    paths.add(one);
  }
  return [...paths];
}

/**
 * What is inside the folder `at` (its parts, [] for the top) among the server's folders: the names
 * of the folders right under it, by name, and the server's own path for `at` when photos and
 * videos lie right in it (null when it only holds folders).
 */
export function insideFolder(paths: string[], at: string[]): { folders: string[]; own: string | null } {
  const folders = new Set<string>();
  let own: string | null = null;
  for (const path of paths) {
    const parts = partsOf(path);
    if (!parts || parts.length < at.length || at.some((part, i) => parts[i] !== part)) continue;
    if (parts.length === at.length) own = path;
    else folders.add(parts[at.length]);
  }
  return { folders: [...folders].sort((a, b) => a.localeCompare(b)), own };
}

/** Why Immich did not list albums (`what` 'albums') or folders, in words: null when it did. */
export function immichListTrouble(status: number, what: 'albums' | 'folders'): string | null {
  if (status !== 403) return immichTrouble(status);
  return what === 'albums'
    ? t('The API key may not read albums. In Immich, give it all permissions, or add album.read.')
    : t('The API key may not read folders. In Immich, give it all permissions, or add folder.read.');
}

// ---- The photos Immich keeps locked ----

/** Where Immich's sign-in comes back to in Erevos: the app's own package as the scheme, as for Google's (app.config.js). */
export const immichRedirectOf = (pkg: string): string => `${pkg}:/immich-callback`;

/** An Immich PIN as Immich takes one: six digits. */
export const IMMICH_PIN = /^[0-9]{6}$/;

/** The session token of an answer of oauth/callback (Immich's login answer), or '' when it is not one. */
export function sessionTokenOf(json: unknown): string {
  const token = (json as { accessToken?: unknown } | null)?.accessToken;
  return typeof token === 'string' && /^[A-Za-z0-9._~+/=-]{16,1024}$/.test(token) ? token : '';
}

/** The address of the sign-in page oauth/authorize gives, or '' when it is not an https one. */
export function signInPageOf(json: unknown): string {
  const url = (json as { url?: unknown } | null)?.url;
  if (typeof url !== 'string' || url.length > 8192 || !/^https:\/\/[^\s/?#@]+[/?]/i.test(url)) return '';
  return url;
}

/** Whether the owner has a PIN on the server, from auth/status: null when the answer is not one. */
export function hasPinOf(json: unknown): boolean | null {
  const pin = (json as { pinCode?: unknown } | null)?.pinCode;
  return typeof pin === 'boolean' ? pin : null;
}

/** Why signing in to Immich did not work, in words, by the status it answered. */
export function immichSignInTrouble(status: number): string | null {
  if (status >= 200 && status < 300) return null;
  if (status === 400) return t('Immich did not take the sign-in. In Immich, sign-in with OAuth must be on.');
  if (status === 401 || status === 403) return t('Immich did not take the sign-in. Try again.');
  return t('Immich answered {status}.', { status });
}

/** How the server lets its users sign in, from server/features: by email and password, by OAuth; both when it does not say. */
export function signInWaysOf(json: unknown): { password: boolean; oauth: boolean } {
  const x = json as { passwordLogin?: unknown; oauth?: unknown } | null;
  if (typeof x?.passwordLogin !== 'boolean' && typeof x?.oauth !== 'boolean') return { password: true, oauth: true };
  return { password: x?.passwordLogin !== false, oauth: x?.oauth === true };
}

/** Why signing in with email and password did not work, in words, by the status Immich answered. */
export function immichPasswordTrouble(status: number): string | null {
  if (status >= 200 && status < 300) return null;
  if (status === 400 || status === 401) return t('Immich did not take this email and password.');
  if (status === 429) return t('Too many tries. Wait a while, then try again.');
  return t('Immich answered {status}.', { status });
}

/** Why the locked photos did not open, in words, by the status unlocking answered. */
export function immichUnlockTrouble(status: number): string | null {
  if (status >= 200 && status < 300) return null;
  if (status === 400 || status === 401) return t('Immich did not take this PIN.');
  if (status === 429) return t('Too many tries. Wait a while, then try again.');
  return t('Immich answered {status}.', { status });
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
