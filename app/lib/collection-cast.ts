// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { CollectionItem } from '../lock/collection-data';
import { collectionNative } from '../modules/erevos-collection';
import { sealedRef } from './collection-play';
import { castType } from './collection-view';
import { t } from './i18n';

// A photo, video or song of the Collection on a TV of the same Wi-Fi, with no Google (#244;
// Cast.kt): the TVs that play from the network (UPnP/DLNA) are found, and the one chosen is given
// the file from this phone, DECRYPTED, as it plays it: the screen says so first
// (components/cast-sheet.tsx). Only that TV's address is answered, under a random path; the TV is
// told "Erevos" as the title, never the file's name; it stops at Stop, as the sheet closes, and as
// the space locks or closes or the panic button is pressed (Cast.stop, which zeroes the key).
// A video a TV may not play (HEVC, HDR, not MP4) is first made into H.264 and AAC on the phone
// (CastConvert.kt, #260); a station or channel is passed on by the phone as one plain stream
// (CastLive.kt, #260), as most TVs play neither HLS nor https. Android only.

/** Whether this build of Erevos can give a file to a TV. */
export function canCast(): boolean {
  return typeof collectionNative?.castFind === 'function';
}

/** How long the TVs are waited for, in milliseconds. */
export const FIND_MS = 4000;

export type Tv = { id: string; name: string };

/** The TVs of the same Wi-Fi that answer, by name. */
export async function findTvs(): Promise<Tv[]> {
  const found = (await collectionNative?.castFind?.(FIND_MS)) ?? [];
  return found.filter((tv) => tv.id && tv.name).sort((a, b) => a.name.localeCompare(b.name));
}

/** What a word of Cast.kt means, for the owner. */
export function castWhy(word: string): string {
  if (word === 'gone') return t('That TV is no longer found. Look for TVs again.');
  if (word === 'cancelled') return '';
  if (word === 'convert') return t('This video could not be made ready for the TV.');
  if (word === 'station') return t('The station or channel did not answer. Try again in a while.');
  if (word === 'network') return t('The TV did not answer. Check that it is on, on the same Wi-Fi as this phone.');
  return t('The TV did not take it. It may not play this kind of file.');
}

const old = () => t('This build of Erevos cannot do this. Update Erevos for it.');

/** Gives `item` to `tv`, which plays it: null, or why not. Its chunks must all be here. */
export async function castTo(item: CollectionItem, tv: Tv): Promise<string | null> {
  const native = collectionNative;
  if (!native?.castStart) return old();
  const type = castType(item);
  if (!type) return t('The TV did not take it. It may not play this kind of file.');
  const word = await native.castStart(sealedRef(item.file), type, tv.id);
  return word ? castWhy(word) : null;
}

/** How far a video being made ready for a TV is, 0 to 100; -1 when none is. */
export function castProgress(): number {
  return collectionNative?.castProgress?.() ?? -1;
}

/** Stops making a video ready for a TV (castTo then gives ''). */
export function castCancel(): void {
  collectionNative?.castCancel?.();
}

/**
 * Gives `tv` a station or channel that plays straight (collection-play castableAt), `video` for a
 * channel: this phone fetches it from the internet, straight, not through Tor or the VPN of
 * Erevos, so the station sees this Wi-Fi's IP address, and passes it on to the TV over the Wi-Fi
 * (Cast.startLink). Only http(s) links. Null, or why not.
 */
export async function castLinkTo(link: string, mime: string, video: boolean, tv: Tv): Promise<string | null> {
  const native = collectionNative;
  if (!native?.castLink) return old();
  const word = await native.castLink(link, mime, video, tv.id);
  return word ? castWhy(word) : null;
}

/** Pauses (`on` false) or plays again on the TV: null, or why not. */
export async function castPlay(on: boolean): Promise<string | null> {
  const native = collectionNative;
  const word = on ? await native?.castResume?.() : await native?.castPause?.();
  return word === undefined ? old() : word ? castWhy(word) : null;
}

/** Tells the TV to stop, and stops giving it the file. */
export async function castStop(): Promise<void> {
  await collectionNative?.castStop?.().catch(() => undefined);
}
