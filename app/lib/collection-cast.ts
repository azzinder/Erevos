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
// Android only.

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

/**
 * Gives `tv` the link of a station or channel that plays straight (collection-play castableAt):
 * the TV fetches it itself from the internet, straight, not through Tor or the VPN of Erevos, so
 * the station sees this Wi-Fi's IP address. Only http(s) links (Cast.startLink). Null, or why not.
 */
export async function castLinkTo(link: string, mime: string, tv: Tv): Promise<string | null> {
  const native = collectionNative;
  if (!native?.castLink) return old();
  const word = await native.castLink(link, mime, tv.id);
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
