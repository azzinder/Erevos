// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { noteAt, notePlace } from './debug-log';
import { immichWaiting, loadCollection, openItem, openPlaces, placeIsOpen, setCollectionImmich, watchCollections, type CollectionImmich, type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { Platform } from 'react-native';

import { callAudio } from '../modules/erevos-call';
import { collectionNative } from '../modules/erevos-collection';
import { cloudRequest } from './backup-http';
import { playVideoLink, sealedRef, type LiveOptions } from './collection-play';
import { logoType } from './collection-tv';
import { randomBytes, toHex, utf8Decode, utf8Encode } from './crypto';
import { plainError } from './error-text';
import { uploadForm } from './file-upload';
import { t } from './i18n';
import { albumsOf, assetsOf, checkedImmichAddress, checkedImmichKey, fieldsOf, folderAssetsOf, foldersOf, IMMICH_ID, IMMICH_PAGE, immichListTrouble, immichTrouble, ImmichTooLargeError, IN_MEMORY_MOST, multipart, sentOf, STREAMED_MOST, TOR_MOST, type ImmichAlbum, type ImmichAsset, type Sent } from './immich-api';
import { onNetworkChange } from './network-change';
import { heldOr, throughTorNow, type HttpAnswer, type HttpMethod } from './net-http';
import { throughTor } from './relay';

// The owner's own Immich server (immich.app), for a place's Collection (Collection settings,
// lock/collection-data.ts CollectionImmich): its address and an API key made there for Erevos,
// which goes as Immich asks for it (x-api-key) and only to that server. Two choices, each off until
// turned on:
// - The photos and videos Erevos's camera takes go to it too (`send`, lib/camera-copies.ts): once
//   one is in the Collection, its id waits in the place's list, and while the space or hidden place
//   is open they go one at a time, the oldest first, as they are. There they are not encrypted: the
//   server, and whoever runs it, sees them. One that went, or that Immich had already (a duplicate),
//   leaves the list; so does one Immich refuses, or one too large to go the only way it may, said
//   in the status. One that could not go yet (no network, the server down, the key refused) stays,
//   tried again later; one not whole on this phone yet is passed over until it is. They go only on
//   a network Android does not count as metered, such as Wi-Fi, unless the owner lets them go over
//   mobile data too (Collection.immichMetered): otherwise they wait, and go once the phone changes
//   network; Send now sends them at once, over any.
// - The Collection shows what is on it (`show`, its Immich tab, components/collection-immich.tsx):
//   a page at a time, newest first, each small picture and photo fetched as it shows and held in
//   memory only, never written on the phone; a video plays from the server as a TV channel does
//   (playImmichVideo), the API key going only to the server.
// The address and the key are kept with the place's Collection, encrypted with it, in its backups
// as the WebDAV server's password is, and on this device only: no linked device is sent them.
// Everything goes as the backups to a server go (lib/backup-http.ts): through Tor as the space's
// Tor way says, or, with the place's own Tor switch (Collection.immichTor), only through Tor. A file
// goes in one request, read whole into memory: through Tor TOR_MOST at most, straight
// IN_MEMORY_MOST; a larger video goes straight only, read from its chunks as it is sent through a
// link of Erevos's own (modules/erevos-collection, CollectionProvider.kt), with no plain copy, on
// Android 8 and later and up to 2 GB; so, with Tor only, it cannot go. What Erevos reads and
// writes of Immich's API is lib/immich-api.ts.

/** The most bytes of a small picture, and of a photo as the Immich tab shows it. */
const THUMB_MOST = 4 * 1024 * 1024;
const PREVIEW_MOST = 32 * 1024 * 1024;
/** The most bytes of an answer that is not a picture. */
const ANSWER_MOST = 4 * 1024 * 1024;
// The most bytes of a list of albums, of folders, or of a folder's photos and videos, which the server gives whole.
const LIST_MOST = 32 * 1024 * 1024;

/**
 * Who asks the server: its address and the API key; or, for the photos Immich keeps locked, a
 * session of the owner's own (lib/immich-session.ts), which Immich asks for there in place of a key.
 */
export type ImmichWho = Pick<CollectionImmich, 'url' | 'key'> & { session?: string };

/** How Erevos tells Immich who asks: the session if there is one, else the API key, and only to the server's own address. */
const whoHeader = (immich: Pick<ImmichWho, 'key' | 'session'>): Record<string, string> => (immich.session ? { 'x-immich-user-token': immich.session } : { 'x-api-key': immich.key });
const asked = (immich: Pick<ImmichWho, 'key' | 'session'>, more: Record<string, string> = {}): Record<string, string> => ({ ...whoHeader(immich), Accept: 'application/json', ...more });

export function jsonOf(bytes: Uint8Array): unknown {
  try {
    return JSON.parse(utf8Decode(bytes));
  } catch {
    return null;
  }
}

/** Asks the server `path` of its API, with the key (or the session), a JSON `body` if any: the answer, `most` bytes at most. */
export function ask(immich: ImmichWho, tor: boolean, method: HttpMethod, path: string, body?: unknown, most = ANSWER_MOST): Promise<HttpAnswer> {
  const headers = asked(immich, body === undefined ? {} : { 'Content-Type': 'application/json' });
  return cloudRequest(method, `${immich.url}api/${path}`, headers, body === undefined ? undefined : utf8Encode(JSON.stringify(body)), most, tor);
}

/**
 * Whether an Immich server answers at `url` (its root, immichAddress) and takes `key` for what
 * Erevos asks of it: throws why not, in words.
 */
export async function testImmich(url: string, key: string, tor: boolean): Promise<void> {
  const ping = await cloudRequest('GET', `${url}api/server/ping`, { Accept: 'application/json' }, undefined, 64 * 1024, tor);
  if (ping.status !== 200 || (jsonOf(ping.bytes) as { res?: unknown } | null)?.res !== 'pong') throw new Error(t('No Immich server answered at this address.'));
  const answer = await ask({ url, key }, tor, 'POST', 'search/metadata', { page: 1, size: 1 });
  const trouble = immichTrouble(answer.status);
  if (trouble) throw new Error(trouble);
}

/**
 * Gives the place's Collection the Immich server at `address` with `key`, once it answers and
 * takes the key, through Tor as the place's own switch says; how it is used stays, and `on`, the
 * switch that asked for a server, turns on. Throws why not, in words.
 */
export async function connectImmich(place: CollectionPlace, address: string, key: string, on: 'send' | 'show' | 'imports' | null): Promise<CollectionImmich> {
  const url = checkedImmichAddress(address);
  const k = checkedImmichKey(key);
  const c = await loadCollection(place);
  await testImmich(url, k, c.immichTor === true);
  const was = (await loadCollection(place)).immich;
  await setCollectionImmich(place, { url, key: k, send: on === 'send' || was?.send === true, show: on === 'show' || was?.show === true, imports: on === 'imports' || was?.imports === true });
  const now = (await loadCollection(place)).immich;
  if (!now) throw new Error(t('That is not a server address. It starts with https://'));
  return now;
}

/** A page of the newest photos and videos on the server (`page` from 1), as the Collection shows them: throws why not, in words. */
export async function immichPage(immich: Pick<CollectionImmich, 'url' | 'key'>, tor: boolean, page: number, album?: string): Promise<{ assets: ImmichAsset[]; next: number | null }> {
  // An album's own, whether or not they show in the server's timeline; else the timeline's.
  if (album !== undefined && !IMMICH_ID.test(album)) return { assets: [], next: null };
  const which = album === undefined ? { visibility: 'timeline' } : { albumIds: [album] };
  const answer = await ask(immich, tor, 'POST', 'search/metadata', { page, size: IMMICH_PAGE, order: 'desc', ...which, withDeleted: false });
  const trouble = album === undefined ? immichTrouble(answer.status) : immichListTrouble(answer.status, 'albums');
  if (trouble) throw new Error(trouble);
  return assetsOf(jsonOf(answer.bytes));
}

/** The albums on the server, the owner's and those shared with them, by name: throws why not, in words. */
export async function immichAlbums(immich: Pick<CollectionImmich, 'url' | 'key'>, tor: boolean): Promise<ImmichAlbum[]> {
  const answer = await ask(immich, tor, 'GET', 'albums', undefined, LIST_MOST);
  const trouble = immichListTrouble(answer.status, 'albums');
  if (trouble) throw new Error(trouble);
  const own = jsonOf(answer.bytes);
  // Immich before 3 answers a plain albums with the owner's own alone; the ones shared with him
  // come with shared=true (Immich 3 gives both to a plain one and leaves shared aside). Both are
  // asked and kept once each; the shared ones missing leaves the own ones shown.
  const shared = await ask(immich, tor, 'GET', 'albums?shared=true', undefined, LIST_MOST).catch(() => null);
  const theirs = shared && shared.status >= 200 && shared.status < 300 ? jsonOf(shared.bytes) : [];
  return albumsOf([...(Array.isArray(own) ? own : []), ...(Array.isArray(theirs) ? theirs : [])]);
}

/** The folders the server's photos and videos lie in, as it writes them (lib/immich-api.ts insideFolder walks them): throws why not, in words. */
export async function immichFolders(immich: Pick<CollectionImmich, 'url' | 'key'>, tor: boolean): Promise<string[]> {
  const answer = await ask(immich, tor, 'GET', 'view/folder/unique-paths', undefined, LIST_MOST);
  const trouble = immichListTrouble(answer.status, 'folders');
  if (trouble) throw new Error(trouble);
  return foldersOf(jsonOf(answer.bytes));
}

/** The photos and videos right in the folder `path` (one of immichFolders), the newest first: throws why not, in words. */
export async function immichFolder(immich: Pick<CollectionImmich, 'url' | 'key'>, tor: boolean, path: string): Promise<ImmichAsset[]> {
  const answer = await ask(immich, tor, 'GET', `view/folder?path=${encodeURIComponent(path)}`, undefined, LIST_MOST);
  const trouble = immichListTrouble(answer.status, 'folders');
  if (trouble) throw new Error(trouble);
  return folderAssetsOf(jsonOf(answer.bytes));
}

/** A photo's or video's small picture (`thumbnail`) or a photo as shown whole (`preview`), and its type: null when the server has none. */
export async function immichPicture(immich: ImmichWho, tor: boolean, id: string, size: 'thumbnail' | 'preview'): Promise<{ bytes: Uint8Array; mime: string } | null> {
  if (!IMMICH_ID.test(id)) return null;
  const answer = await cloudRequest('GET', `${immich.url}api/assets/${id}/thumbnail?size=${size}`, asked(immich, { Accept: 'image/*' }), undefined, size === 'preview' ? PREVIEW_MOST : THUMB_MOST, tor);
  const mime = answer.status === 200 ? logoType(answer.bytes) : null;
  return mime ? { bytes: answer.bytes, mime } : null;
}

/** Where a video of the server plays from, with the headers it is asked with (the API key, which the player adds only to what it asks of the server). */
export function immichVideo(immich: ImmichWho, id: string): { url: string; headers: Record<string, string> } | null {
  if (!IMMICH_ID.test(id)) return null;
  return { url: `${immich.url}api/assets/${id}/video/playback`, headers: whoHeader(immich) };
}

/**
 * Plays a video of the server as a TV channel plays and shows (lib/collection-play.ts
 * playVideoLink): only through Tor with the place's own Tor switch on (`tor`, Collection.immichTor)
 * or while the space sends everything through it, so not at all in a build without Tor for it;
 * else straight. The player adds the API key only to what it asks of the server (Playing.kt
 * BySchemeDataSource).
 */
export async function playImmichVideo(immich: ImmichWho, tor: boolean, asset: ImmichAsset, options: Omit<LiveOptions, 'tor'>): Promise<void> {
  const video = immichVideo(immich, asset.id);
  if (!video) throw new Error(t('This file could not be played.'));
  await playVideoLink({ id: asset.id, name: asset.name, ...video }, { ...options, tor: tor || throughTor() });
}

// ---- Sending what the camera took ----

/** A file whose chunks are not all on this phone yet: it goes once they are. */
class NotWholeError extends Error {}

// Sends `item` to the server, the way it may go: whole from memory through lib/net-http.ts, or,
// larger than that takes, straight, read as it is sent. The status Immich answered. With the
// place's own Tor switch on (`tor`), or while the space sends everything through Tor, a file goes
// only through Tor, whether or not Tor is there now: whole, up to TOR_MOST, and never straight as
// it is read, so a larger one does not go at all.
async function sendItem(immich: CollectionImmich, tor: boolean, item: CollectionItem, slot: Slot): Promise<number> {
  const size = item.file.size;
  if (tor || throughTor()) {
    if (size > TOR_MOST) throw new ImmichTooLargeError('tor');
    return sendWhole(immich, tor, item);
  }
  // Straight, where the phone reads a file as it is sent: every one so, small too, never decrypted
  // and copied whole on the app's own thread, which held its screen for seconds a photo (#146).
  if (CAN_STREAM && !throughTorNow(tor)) {
    if (size > STREAMED_MOST) throw new ImmichTooLargeError('most');
    return sendStreamed(immich, item, slot);
  }
  if (size <= (throughTorNow(tor) ? TOR_MOST : IN_MEMORY_MOST)) return sendWhole(immich, tor, item);
  if (!CAN_STREAM) throw new ImmichTooLargeError('phone');
  if (size > STREAMED_MOST) throw new ImmichTooLargeError('most');
  return sendStreamed(immich, item, slot);
}

// Whether a file goes as it is read: Android 8 and later serve it to the upload with its size
// (CollectionProvider.kt); Android 7 gives a pipe, whose size the upload would take wrong.
const CAN_STREAM = Platform.OS === 'android' && typeof Platform.Version === 'number' && Platform.Version >= 26;

async function sendWhole(immich: CollectionImmich, tor: boolean, item: CollectionItem): Promise<number> {
  const bytes = await openItem(item);
  if (!bytes) throw new NotWholeError();
  let body: Uint8Array | null = null;
  try {
    const boundary = `erevos-${toHex(randomBytes(16))}`;
    body = multipart(boundary, fieldsOf(item), { name: item.file.name, mime: item.file.mime, bytes });
    const answer = await cloudRequest('POST', `${immich.url}api/assets`, asked(immich, { 'Content-Type': `multipart/form-data; boundary=${boundary}` }), body, ANSWER_MOST, tor);
    return answer.status;
  } finally {
    bytes.fill(0);
    body?.fill(0);
  }
}

// Straight only: the file is read from its chunks and decrypted as React Native sends it, through
// a link of Erevos's own that is forgotten once it went (or the Collection's screen closes, which
// stops it: it goes again later). `slot` can end it, as the space locks (stopSlot).
async function sendStreamed(immich: CollectionImmich, item: CollectionItem, slot: Slot): Promise<number> {
  if (!collectionNative) throw new Error(t('This build of Erevos cannot do this. Update Erevos for it.'));
  const { token, uri } = collectionNative.openWith(sealedRef(item.file), item.file.name, item.file.mime);
  try {
    const form = new FormData();
    for (const [name, value] of fieldsOf(item)) form.append(name, value);
    form.append('assetData', { uri, name: item.file.name, type: item.file.mime } as unknown as Blob);
    const upload = uploadForm(`${immich.url}api/assets`, asked(immich), form);
    slot.cut = upload.stop;
    return await upload.done;
  } catch (error) {
    throw heldOr(error);
  } finally {
    slot.cut = null;
    collectionNative.forget(token);
  }
}

/** How sending to a place's Immich server goes: whether it runs now, how many went this time, how many wait, why the last did not go (or ''), when it last ran, and whether those left wait for Wi-Fi. */
export type ImmichStatus = { running: boolean; sent: number; left: number; error: string; at: number; wifi?: boolean };

const nameOf = ({ holder, space }: CollectionPlace) => `${holder}/${space}`;
const statuses = new Map<string, ImmichStatus>();
const statusWatchers = new Set<(place: CollectionPlace, status: ImmichStatus) => void>();

/** How sending to the place's Immich server went last, or null if it did not run yet. */
export const immichStatus = (place: CollectionPlace): ImmichStatus | null => statuses.get(nameOf(place)) ?? null;

/** Tells `watch` how sending to the place's Immich server goes, as it changes. Returns how to stop. */
export function watchImmichStatus(place: CollectionPlace, watch: (status: ImmichStatus) => void): () => void {
  const name = nameOf(place);
  const one = (p: CollectionPlace, status: ImmichStatus) => {
    if (nameOf(p) === name) watch(status);
  };
  statusWatchers.add(one);
  return () => statusWatchers.delete(one);
}

function tell(place: CollectionPlace, status: ImmichStatus): void {
  statuses.set(nameOf(place), status);
  for (const watch of [...statusWatchers]) {
    try {
      watch(place, status);
    } catch {
      // A watcher's trouble is its own.
    }
  }
}

// How long to wait before trying again what could not go: longer each time, half an hour at most.
const AGAIN_MS = [60_000, 5 * 60_000, 15 * 60_000, 30 * 60_000];
const AFTER_CHANGE_MS = 3_000;
const AFTER_OPEN_MS = 8_000;

// `now`: the owner asked for what waits to go now (Send now), so the next run sends over any network.
// `cut`: ends the file going straight now, if one is.
type Slot = { place: CollectionPlace; timer: ReturnType<typeof setTimeout> | null; running: boolean; again: boolean; stopped: boolean; tries: number; now: boolean; cut: (() => void) | null };
const slots = new Map<string, Slot>();

/**
 * Photos and videos just brought into the place's Collection, from the gallery or the phone's
 * files: they wait to go to its Immich server too when it says so (`imports`, #116), as the
 * camera's do. Nothing else brought in goes.
 */
export async function importedToImmich(place: CollectionPlace, items: CollectionItem[]): Promise<void> {
  const ids = items.filter((i) => i.file.mime.startsWith('image/') || i.file.mime.startsWith('video/')).map((i) => i.id);
  if (ids.length === 0 || !(await loadCollection(place)).immich?.imports) return;
  await immichWaiting(place, ids, false, 'import');
  scheduleImmichSend(place);
}

/**
 * Sends what waits for the place's Immich server `after` ms from now, while the place is open; one
 * running now goes on once it ends. `now`: the owner asked for it (Send now), so it goes over any
 * network, metered too.
 */
export function scheduleImmichSend(place: CollectionPlace, after = AFTER_CHANGE_MS, now = false): void {
  if (!collectionNative || !placeIsOpen(place)) return;
  const name = nameOf(place);
  const slot: Slot = slots.get(name) ?? { place, timer: null, running: false, again: false, stopped: false, tries: 0, now: false, cut: null };
  slots.set(name, slot);
  slot.place = place;
  slot.stopped = false;
  if (now) slot.now = true;
  if (slot.running) {
    slot.again = true;
    return;
  }
  if (slot.timer) clearTimeout(slot.timer);
  slot.timer = setTimeout(() => void run(name, slot), after);
  (slot.timer as { unref?: () => void }).unref?.();
}

async function run(name: string, slot: Slot): Promise<void> {
  slot.timer = null;
  if (slots.get(name) !== slot || slot.stopped || !placeIsOpen(slot.place)) return;
  slot.running = true;
  const now = slot.now;
  slot.now = false;
  let retry = false;
  try {
    retry = await sendWaiting(slot, now);
  } catch {
    retry = true;
  }
  slot.running = false;
  if (slot.stopped || slots.get(name) !== slot) return;
  if (slot.again) {
    slot.again = false;
    slot.tries = 0;
    scheduleImmichSend(slot.place, 0);
  } else if (retry) {
    const wait = AGAIN_MS[Math.min(slot.tries, AGAIN_MS.length - 1)];
    slot.tries++;
    scheduleImmichSend(slot.place, wait);
  } else slot.tries = 0;
}

// Whether the phone is on a network Android counts as metered now (mobile data, a hotspot): false
// where it cannot tell.
function onMetered(): boolean {
  try {
    return callAudio?.networkMetered?.() === true;
  } catch {
    return false;
  }
}

// Sends the place's waiting files, the oldest first, one at a time: whether some are left to try
// again later. On a metered network none goes, unless the owner lets them or asked for it now
// (`now`). One not whole on this phone is passed over for now; the first that could not go for the
// server's sake (no network, the server down, the key refused) ends the run.
async function sendWaiting(slot: Slot, now: boolean): Promise<boolean> {
  const { place } = slot;
  // Where to note, asked once: what began in a hidden place leaves no line as that closes.
  const log = notePlace();
  noteAt(log, 'collection', 'immich-send');
  let sent = 0;
  // Why the last one that will not go did not (it left the list), and why one passed over was.
  let dropped = '';
  let passed = '';
  const skip = new Set<string>();
  for (;;) {
    if (slot.stopped || !placeIsOpen(place)) return false;
    const c = await loadCollection(place);
    const at = c.immich;
    const waiting = at?.send || at?.imports ? (at.waiting ?? []) : [];
    const id = waiting.find((w) => !skip.has(w));
    if (!at || id === undefined) {
      if (at) tell(place, { running: false, sent, left: waiting.length, error: passed || dropped, at: Date.now() });
      return waiting.length > 0;
    }
    if (!now && c.immichMetered !== true && onMetered()) {
      tell(place, { running: false, sent, left: waiting.length, error: passed || dropped, at: Date.now(), wifi: true });
      return true;
    }
    tell(place, { running: true, sent, left: waiting.length, error: dropped, at: Date.now() });
    const item = c.items.find((i) => i.id === id);
    if (!item) {
      // Deleted from the Collection before it went: it goes no more.
      await immichWaiting(place, [id], true);
      continue;
    }
    let outcome: Sent;
    let why = '';
    try {
      const status = await sendItem(at, c.immichTor === true, item, slot);
      outcome = sentOf(status);
      if (outcome === 'refused') why = t('Immich did not take {name}.', { name: item.file.name });
      else if (outcome !== 'sent') why = immichTrouble(status) ?? '';
    } catch (e) {
      if (e instanceof NotWholeError) {
        skip.add(id);
        passed = t('{name} is not whole on this phone yet.', { name: item.file.name });
        continue;
      }
      if (e instanceof ImmichTooLargeError) {
        outcome = 'refused';
        why = `${item.file.name}: ${e.message}`;
      } else {
        outcome = 'later';
        why = plainError(e);
      }
    }
    // Ended as the place closed: it goes as it opens again, and nothing is told of it.
    if (slot.stopped && outcome === 'later') return false;
    noteAt(log, 'collection', `immich-${outcome}`);
    if (outcome === 'sent' || outcome === 'refused') {
      if (outcome === 'sent') sent++;
      else dropped = why;
      await immichWaiting(place, [id], true);
      continue;
    }
    tell(place, { running: false, sent, left: waiting.length, error: why, at: Date.now() });
    return true;
  }
}

function stopSlot(slot: Slot): void {
  slot.stopped = true;
  if (slot.timer) clearTimeout(slot.timer);
  slot.timer = null;
  slot.cut?.();
  slots.delete(nameOf(slot.place));
}

/** The space opened: what waits for its Immich server goes soon. */
export function immichOpened(): void {
  for (const place of openPlaces()) scheduleImmichSend(place, AFTER_OPEN_MS);
}

/** The space locked or closed, or the panic button: nothing more goes until a place opens again; a file going straight now is ended, and goes again then. */
export function stopImmich(): void {
  for (const slot of [...slots.values()]) stopSlot(slot);
  for (const stop of [...stopping]) {
    try {
      stop();
    } catch {
      // One's trouble is its own.
    }
  }
}

const stopping = new Set<() => void>();

/** Calls `stop` each time the space locks or closes (stopImmich), as lib/immich-session.ts ends its sessions. */
export function onImmichStop(stop: () => void): () => void {
  stopping.add(stop);
  return () => stopping.delete(stop);
}

// The phone changed network (onto Wi-Fi, say): what waits goes soon.
onNetworkChange(() => {
  for (const place of openPlaces()) scheduleImmichSend(place);
});

watchCollections((place, event) => {
  if (event === 'closed') {
    const slot = slots.get(nameOf(place));
    if (slot) stopSlot(slot);
  } else scheduleImmichSend(place, event === 'opened' ? AFTER_OPEN_MS : AFTER_CHANGE_MS);
});
