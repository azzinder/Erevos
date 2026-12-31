// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState, useSyncExternalStore } from 'react';

import { itemsWhole, keepPositions, loadCollection, placeIsOpen, positionOf, type CollectionChannel, type CollectionItem, type CollectionPlace, type CollectionStation } from '../lock/collection-data';
import type { FileRef } from '../lock/attachment-files';
import { collectionNative, type PlayerState, type Repeat, type SealedRef } from '../modules/erevos-collection';
import {
  deskArtwork,
  deskItem,
  deskJump,
  deskNext,
  deskPause,
  deskPlay,
  deskPlayChannel,
  deskPlayStation,
  deskPrevious,
  deskRepeat,
  deskResume,
  deskSeek,
  deskShuffle,
  deskSpeed,
  deskSubtitles,
  deskState,
  deskStop,
  deskTakePositions,
  onDeskPlayer,
} from './collection-desk-player';
import { dropCollectionMemory, memoryUri, releaseMemoryUri } from './collection-memory';
import { canTorHttp } from './core';
import { positionToKeep } from './collection-queue';
import { castType, playKind, playType } from './collection-view';
import { t } from './i18n';
import { throughTor, torForChat } from './relay';
import { subtitlesFor, subtitlesType } from './subtitles';
import { copyKey, dropKey } from './store-key';

// The Collection's music and videos, played on the phone by its Android part
// (modules/erevos-collection, Playing.kt) straight from their encrypted chunks. One list plays at a
// time; it goes on with the screen off and after the space locks, as the owner chose, unless the
// place's Stop playing when the space locks is on (lock/collection-data.ts stopOnLock). Android's
// notice and lock screen then let only play, pause, next and previous within the list, and show
// what a file is (its title, artist and cover) only when Show the title in the notification is on
// (showTitle); otherwise "Playing". The keys of the list's files are held in Android's memory only
// while it plays.
//
// The player's screen (components/collection-now-playing.tsx) shuffles, repeats, changes the speed
// and jumps within the list. A video, or music of 10 minutes or more, starts where it was left:
// where each file got to is asked of the player now and then while the Collection is open, and kept
// in the place's catalogue, sealed with it (lock/collection-data.ts keepPositions), never in plain
// storage; only while the place is open, so the player holds no place's key after it locks.
//
// An internet radio station (lib/collection-radio.ts) plays the same way, as a list of one, from
// its https link: on Android through the same player, with the same notice, the same choices and
// the same stops; its ICY title, when it sends one, shows as a song's title does. With the place's
// Play through Tor on (Collection.playTor), or the space sending everything through Tor, it plays
// only through Tor (the Android part's TorHttpDataSource.kt): Tor is started for it and waited for,
// and should it fail, nothing plays straight. Otherwise the station sees the device's IP address,
// which the Radio and TV tabs say before the first one plays (components/collection-radio.tsx).
//
// What the space's locking, closing and the panic button do to what the Collection opened here is
// told from here too: links to open files with other apps, PDFs shown, and the list.
//
// In the web build (the desktop app, a browser, Sailfish OS) they play in the page instead (lib/
// collection-desk-player.ts), each file decrypted into memory; there is no notice nor lock screen,
// so the place's two choices for them do not apply: the list always stops when the space locks or
// closes, and everything the Collection held in memory to show is let go of then (lib/
// collection-memory.ts).

// The page's own player: the web build's (no Android part, and a page to play in).
const DESK = !collectionNative && typeof document !== 'undefined';

/** Whether this device plays the Collection's music and videos. */
export const CAN_PLAY = !!collectionNative || DESK;

/** Whether the place's choices for playing (stop when the space locks, the title in the notice) apply here: Android's player only. */
export const PLAY_CHOICES = !!collectionNative;

/** A file of the catalogue as the Android part reads it: where its chunks are, and its key. */
export const sealedRef = (file: FileRef): SealedRef => ({ id: file.id, key: file.key, chunk: file.chunk, count: file.count, size: file.size });

// The list playing, by place in it: Android is never told the names unless shown in the notice.
let names: string[] = [];
let ids: string[] = [];
let videos: boolean[] = [];
// The place the list is of, to keep where its files got to: only while that place is open.
let listPlace: CollectionPlace | null = null;

/** Plays `list` from `start`, of `place`, with the place's own choices; each file where it was left. */
export async function playItems(place: CollectionPlace | null, list: CollectionItem[], start: number, { showTitle, stopOnLock }: { showTitle: boolean; stopOnLock: boolean }): Promise<void> {
  await keepWhereLeft();
  const collection = place ? await loadCollection(place).catch(() => null) : null;
  const resume = list.map((i) => (collection ? positionOf(collection, i.id) : 0));
  // A video's subtitles: an .srt or .vtt beside it with its name (lib/subtitles.ts), when here.
  const found = list.map((i) => (collection && playKind(i) === 'video' ? subtitlesFor(collection.items, i) : null));
  const here = new Set((await itemsWhole(found.filter((s): s is CollectionItem => !!s)).catch(() => [])).map((s) => s.id));
  const subtitles = found.map((s) => (s && here.has(s.id) ? s : null));
  if (DESK) {
    await deskPlay(list, start, resume, subtitles);
    rememberList(place, list);
    return;
  }
  if (!collectionNative) throw new Error(t('This build of Erevos cannot do this. Update Erevos for it.'));
  const items = list.map((i, n) => {
    const s = subtitles[n];
    return {
      ...sealedRef(i.file),
      name: showTitle ? i.file.name : '',
      mime: playType(i),
      video: playKind(i) === 'video',
      resume: resume[n],
      ...(s ? { subtitles: { ...sealedRef(s.file), mime: subtitlesType(s) } } : {}),
    };
  });
  await collectionNative.playList(items, start, { showTitle, neutral: t('Playing'), stopOnLock, stopLabel: t('Stop') });
  rememberList(place, list);
}

function rememberList(place: CollectionPlace | null, list: CollectionItem[]): void {
  listItems = list;
  liveLink = null;
  names = list.map((i) => i.file.name);
  ids = list.map((i) => i.id);
  videos = list.map((i) => playKind(i) === 'video');
  listPlace = place;
  station = false;
  liveChanged();
}

// The files of the list that plays, and the link of the station or channel that plays, for a TV.
let listItems: CollectionItem[] = [];
let liveLink: { url: string; mime: string; video: boolean } | null = null;

/** What a TV may be given of what plays (#244, components/cast-sheet.tsx). */
export type Castable = { kind: 'file'; item: CollectionItem } | { kind: 'link'; url: string; mime: string; video: boolean; id: string };

/**
 * What of the file at `index` of what plays a TV of the same Wi-Fi may play: the Collection's file
 * itself (given decrypted, lib/collection-cast.ts castTo), or the link of a station or channel
 * that plays straight (the TV fetches it itself, castLinkTo); null for one through Tor, one with
 * headers of its own, or a kind a TV does not play.
 */
export function castableAt(index: number): Castable | null {
  if (station) return liveLink && ids[0] ? { kind: 'link', ...liveLink, id: ids[0] } : null;
  const item = index >= 0 ? listItems[index] : undefined;
  return item && castType(item) ? { kind: 'file', item } : null;
}

// Whether what plays is a station: nothing of it is kept, and it has no length.
let station = false;

// Whoever shows whether a station or channel of theirs is the one playing (useLive).
const liveListeners = new Set<() => void>();
const liveChanged = () => liveListeners.forEach((listener) => listener());
const onLiveChange = (listener: () => void) => {
  liveListeners.add(listener);
  return () => void liveListeners.delete(listener);
};

/** The id of the station or channel that was played last and not let go of since, or null: whether it plays now, the player says (usePlayer). */
export const liveId = (): string | null => (station ? (ids[0] ?? null) : null);

/** Whether the station or channel `id` is that one, for what shows it: a card in a chat (components/air-card.tsx). */
export function useLive(id: string): boolean {
  return useSyncExternalStore(
    onLiveChange,
    () => liveId() === id,
    () => false,
  );
}

/** Whether what plays now is an internet radio station. */
export const stationPlaying = (): boolean => station;

// Whether the station or channel that plays now goes through Tor.
let stationTor = false;

/** Whether the station or channel that plays now plays through Tor. */
export const stationThroughTor = (): boolean => station && stationTor;

/** Whether this device plays a station or a channel through Tor: Android's player, with Tor in its core. */
export const canPlayThroughTor = (): boolean => canTorHttp() && !!collectionNative?.canPlayThroughTor?.();

/**
 * Whether a station or a channel of a place whose Play through Tor is `on` plays through Tor: with
 * it on, or while the space sends everything through Tor, in a build with Tor.
 */
export const playsThroughTor = (on: boolean): boolean => on || (canTorHttp() && throughTor());

/** The place's choices for a station or a channel: as for a list, and its Play through Tor (`tor`). */
export type LiveOptions = { showTitle: boolean; stopOnLock: boolean; tor?: boolean };

// Tor, started for a station or a channel and waited for; an error where this build has none for it.
async function torForPlaying(): Promise<void> {
  if (!canTorHttp()) throw new Error(t('This build of Erevos has no Tor, so with Play through Tor on, stations and channels do not play.'));
  if (!canPlayThroughTor()) {
    // A computer or Jolla has Tor but not this player: only Android's plays through it.
    throw new Error(collectionNative ? t('This build of Erevos cannot do this. Update Erevos for it.') : t('Stations and channels play through Tor only on the phone, so with Tor on for them they do not play here.'));
  }
  await torForChat();
}

/** Plays an internet radio station, with the place's own choices: through Tor as playsThroughTor says, else straight, and the station sees this device's IP address. */
export async function playStation(s: CollectionStation, options: LiveOptions): Promise<void> {
  await playLive(s, false, options);
}

/**
 * Plays a TV channel (lib/collection-tv.ts) as a station is played, with the place's own choices,
 * but as a video, shown by components/collection-player.tsx VideoScreen: through Tor as
 * playsThroughTor says, else straight, and the channel sees this device's IP address.
 */
export async function playChannel(c: CollectionChannel, options: LiveOptions): Promise<void> {
  await playLive(c, true, options);
}

/**
 * Plays a video from a server by its https link, with headers of its own (a photo server's API key,
 * lib/collection-immich.ts playImmichVideo), as a TV channel is played and shown (VideoScreen):
 * through Tor as playsThroughTor says, else straight, and the server sees this device's IP
 * address. The headers go only to the server its link names (modules/erevos-collection Playing.kt).
 * Only on the phone.
 */
export async function playVideoLink(video: { id: string; name: string; url: string; headers: Record<string, string> }, options: LiveOptions): Promise<void> {
  if (DESK || !collectionNative) throw new Error(t('This build of Erevos cannot do this. Update Erevos for it.'));
  await playLive({ ...video, mime: 'video/mp4' }, true, options);
}

// What plays from a link: a station, a channel, or a video of a server (playVideoLink).
type Live = { id: string; name: string; url: string; mime: string; headers?: Record<string, string> };

async function playLive(live: Live, video: boolean, { showTitle, stopOnLock, tor = false }: LiveOptions): Promise<void> {
  const viaTor = playsThroughTor(tor);
  if (viaTor) await torForPlaying();
  await keepWhereLeft();
  if (DESK) await (video ? deskPlayChannel : deskPlayStation)(live.url, live.mime);
  else if (collectionNative) {
    await collectionNative.playList([{ url: live.url, name: showTitle ? live.name : '', mime: live.mime, video, ...(viaTor ? { tor: true } : {}), ...(live.headers ? { headers: live.headers } : {}) }], 0, { showTitle, neutral: t('Playing'), stopOnLock, stopLabel: t('Stop') });
  } else throw new Error(t('This build of Erevos cannot do this. Update Erevos for it.'));
  rememberLive(live, video, viaTor && !DESK);
  // A TV may fetch it itself (#244), only when it plays straight and with no headers of its own:
  // never what goes through Tor, and never a server's key (playVideoLink).
  liveLink = !viaTor && !live.headers ? { url: live.url, mime: live.mime, video } : null;
}

// What plays is a stream with no length (a station or a channel): nothing of it is kept.
function rememberLive(live: { id: string; name: string }, video: boolean, viaTor: boolean): void {
  names = [live.name];
  ids = [live.id];
  videos = [video];
  listPlace = null;
  pendingPlace = null;
  station = true;
  stationTor = viaTor;
  liveChanged();
}

/** The name of the file at `index` in the list playing, and its id in the Collection. */
export const playingFile = (index: number): { name: string; id: string } | null => {
  const item = DESK ? deskItem(index) : null;
  if (item) return { name: item.file.name, id: item.id };
  return index >= 0 && index < names.length ? { name: names[index], id: ids[index] } : null;
};

/** The names and ids of the list playing, in its order. */
export const playingList = (): { name: string; id: string }[] => names.map((name, i) => ({ name, id: ids[i] }));

export const pausePlaying = () => (DESK ? Promise.resolve(deskPause()) : collectionNative?.pause().catch(() => undefined));
export const resumePlaying = () => (DESK ? Promise.resolve(deskResume()) : collectionNative?.resume().catch(() => undefined));
export const nextPlaying = () => (DESK ? Promise.resolve(deskNext()) : collectionNative?.next().catch(() => undefined));
export const previousPlaying = () => (DESK ? Promise.resolve(deskPrevious()) : collectionNative?.previous().catch(() => undefined));
export const seekPlaying = (ms: number) => (DESK ? Promise.resolve(deskSeek(ms)) : collectionNative?.seek(-1, ms).catch(() => undefined));
/** To the file at `index` of the list, where it was left. */
export const jumpPlaying = (index: number) => (DESK ? Promise.resolve(deskJump(index)) : collectionNative?.seek(index, 0).catch(() => undefined));
export const shufflePlaying = (on: boolean) => (DESK ? Promise.resolve(deskShuffle(on)) : collectionNative?.setShuffle?.(on).catch(() => undefined));
export const repeatPlaying = (mode: Repeat) => (DESK ? Promise.resolve(deskRepeat(mode)) : collectionNative?.setRepeat?.(mode).catch(() => undefined));
export const subtitlesPlaying = (on: boolean) => (DESK ? Promise.resolve(deskSubtitles(on)) : collectionNative?.setSubtitles?.(on).catch(() => undefined));
export const speedPlaying = (speed: number) => (DESK ? Promise.resolve(deskSpeed(speed)) : collectionNative?.setSpeed?.(speed).catch(() => undefined));
/** Whether this player shuffles, repeats and changes speed (an Android build before it does not). */
export const CAN_SHUFFLE = DESK || !!collectionNative?.setShuffle;

/**
 * Keeps, sealed in the catalogue of the list's place, where its long files got to, if that place
 * is open; otherwise nothing is asked, and the player keeps them till it is.
 */
export function keepWhereLeft(): Promise<void> {
  const place = listPlace;
  if (!place || !placeIsOpen(place) || ids.length === 0) return Promise.resolve();
  // Its own copy of the key, as the space's may be let go of while this is kept.
  return keepTaken({ ...place, key: copyKey(place.key) }, takePositionsNow(), [...ids], [...videos]);
}

// Where the list's files got to, asked of the player now: the page's at once.
type Taken = { index: number; position: number; duration: number }[];
function takePositionsNow(): Promise<Taken> {
  if (DESK) return Promise.resolve(deskTakePositions());
  return collectionNative?.takePositions?.().catch(() => []) ?? Promise.resolve([]);
}

async function keepTaken(place: CollectionPlace, taking: Promise<Taken>, listIds: string[], listVideos: boolean[]): Promise<void> {
  try {
    const left = (await taking).flatMap(({ index, position, duration }) => {
      const id = listIds[index];
      const ms = id === undefined ? null : positionToKeep(listVideos[index] === true, position, duration);
      return id !== undefined && ms !== null ? [{ id, ms }] : [];
    });
    await keepPositions(place, left).catch(() => undefined);
  } finally {
    dropKey(place.key);
  }
}

/** The Collection of `place` shows again: the list playing, if it is that place's, may keep where it got to there. */
export function placeShown(place: CollectionPlace | null): void {
  if (!place || listPlace || ids.length === 0) return;
  // The list's place went with the lock; the same place open again takes it back.
  if (pendingPlace && pendingPlace.holder === place.holder && pendingPlace.space === place.space) {
    listPlace = place;
    pendingPlace = null;
    void keepWhereLeft();
  }
}
// The place of the list playing while its space is locked: without its key.
let pendingPlace: Pick<CollectionPlace, 'holder' | 'space'> | null = null;

/** Stops the list: its keys go. */
export async function stopPlaying(): Promise<void> {
  if (DESK) deskStop();
  else await collectionNative?.stop().catch(() => undefined);
  await keepWhereLeft();
  names = [];
  ids = [];
  videos = [];
  listPlace = null;
  pendingPlace = null;
  station = false;
  liveChanged();
}

/** The place's Stop playing when the space locks changed while its list plays. */
export function stopOnLockChanged(on: boolean): void {
  collectionNative?.setStopOnLock(on);
}

/**
 * The player's state, followed while the screen that asks is shown (and `on`): as it changes, and
 * its position every half second. Null where nothing plays here. Where the list's files got to is
 * kept every 15 seconds meanwhile.
 */
export function usePlayer(on = true): PlayerState | null {
  const [state, setState] = useState<PlayerState | null>(null);
  useEffect(() => {
    if (!on) return;
    const keeping = setInterval(() => void keepWhereLeft(), 15_000);
    if (DESK) {
      setState(deskState());
      const stop = onDeskPlayer(setState);
      // The position moves without an event worth telling each time: asked every half second.
      const timer = setInterval(() => setState(deskState()), 500);
      return () => {
        stop();
        clearInterval(timer);
        clearInterval(keeping);
      };
    }
    const native = collectionNative;
    if (!native) return () => clearInterval(keeping);
    let active = true;
    const ask = () =>
      void native
        .playerState()
        .then((s) => active && setState(s))
        .catch(() => undefined);
    ask();
    const subscription = native.addListener('onPlayer', (s) => active && setState(s));
    const timer = setInterval(ask, 500);
    return () => {
      active = false;
      subscription.remove();
      clearInterval(timer);
      clearInterval(keeping);
    };
  }, [on]);
  return state;
}

/** The cover inside the file playing, as an address to show, while `state` says it has one; null otherwise. */
export function usePlayingArt(state: PlayerState | null): string | null {
  const [uri, setUri] = useState<string | null>(null);
  const has = !!state?.active && state.artwork === true;
  const index = state?.index ?? -1;
  useEffect(() => {
    if (!has) {
      setUri(null);
      return;
    }
    if (DESK) {
      setUri(deskArtwork());
      return;
    }
    let active = true;
    let made: string | null = null;
    void collectionNative
      ?.playerArtwork?.()
      .then((data) => {
        if (!active || !data) return;
        made = memoryUri(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), 'image/jpeg');
        setUri(made);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      if (made) releaseMemoryUri(made);
    };
  }, [has, index]);
  return uri;
}

/**
 * The space locked or closed: links and PDFs go, and the list stops if the owner chose so. In the
 * desktop app the list always stops, and everything held in memory to show goes. Where the list's
 * files got to is kept first, while the place is still open.
 */
export function collectionLocked(): void {
  const place = listPlace;
  // Asked of the player before it stops, and kept with a copy of the key taken now.
  void keepWhereLeft();
  // From now on the list holds no place's key: the same place opened again takes it back (placeShown).
  if (place) pendingPlace = { holder: place.holder, space: place.space };
  listPlace = null;
  // Nor its files' keys for a TV.
  listItems = [];
  liveLink = null;
  if (DESK) {
    deskLockCancel();
    dropCollectionMemory();
    return;
  }
  collectionNative?.locked();
}

// In the desktop app, the time set for collectionLockAfter.
let deskLockTimer: ReturnType<typeof setTimeout> | null = null;
function deskLockCancel(): void {
  if (deskLockTimer) clearTimeout(deskLockTimer);
  deskLockTimer = null;
}

/** The space locks in `ms` unless Erevos shows again first (-1): then what collectionLocked does happens, in Android, or in the page in the desktop app. */
export function collectionLockAfter(ms: number): void {
  if (DESK) {
    deskLockCancel();
    if (ms >= 0) deskLockTimer = setTimeout(collectionLocked, ms);
    return;
  }
  collectionNative?.lockAfter(ms);
}

/** The panic button: everything the Collection opened stops, and every key goes; nothing is kept. */
export function collectionPanic(): void {
  names = [];
  ids = [];
  videos = [];
  listPlace = null;
  pendingPlace = null;
  station = false;
  listItems = [];
  liveLink = null;
  liveChanged();
  if (DESK) {
    deskLockCancel();
    dropCollectionMemory();
    return;
  }
  collectionNative?.panic();
}

/** A time in ms as the player shows it: 3:07, 1:02:05. */
export function playTime(ms: number): string {
  if (!(ms >= 0)) return '–:––';
  const all = Math.floor(ms / 1000);
  const h = Math.floor(all / 3600);
  const m = Math.floor((all % 3600) / 60);
  const s = String(all % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
