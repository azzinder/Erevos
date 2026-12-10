// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';

import { toBase64 } from '../lib/crypto';
import { loadPhoto, type PhotoRef } from '../lock/avatar-photos';

// A photo kept sealed (lock/avatar-photos.ts), opened to show: a contact's picture, a wallpaper.
// Photos opened this time the app is open are kept by file id, so a list of chats, or each screen
// over a wallpaper, does not open the same file again. At most OPENED_MOST are kept, the ones
// not shown for longest going first, and all go when the space locks or closes and when hidden
// chats close (forgetSealedPhotos), so none stays in memory past what it was opened for.
export const OPENED_MOST = 200;
const opened = new Map<string, string>();
// Raised as all go (forgetSealedPhotos): a photo whose reading began before is not kept after.
let turn = 0;

function shownAgain(id: string): string | undefined {
  const address = opened.get(id);
  if (address === undefined) return undefined;
  // Last in the map = shown last.
  opened.delete(id);
  opened.set(id, address);
  return address;
}

function keep(id: string, address: string): void {
  opened.delete(id);
  opened.set(id, address);
  while (opened.size > OPENED_MOST) {
    const oldest = opened.keys().next().value;
    if (oldest === undefined) break;
    opened.delete(oldest);
  }
}

/** Every opened photo goes from memory: the space locked or closed, or hidden chats closed. */
export function forgetSealedPhotos(): void {
  turn++;
  opened.clear();
}

/** How many opened photos are kept now (for the checks). */
export function sealedPhotosKept(): number {
  return opened.size;
}

/** Kept as useSealedPhoto keeps it, unless all went since `since` (sealedPhotoTurn) (for the checks). */
export function keepSealedPhoto(id: string, address: string, since = turn): void {
  if (since === turn) keep(id, address);
}

/** The turn now: what began reading now is kept only if no forgetSealedPhotos came since. */
export function sealedPhotoTurn(): number {
  return turn;
}

/** The photo as an image address, or null until it is open, or if its file is gone. */
export function useSealedPhoto(ref: PhotoRef | null): string | null {
  const [uri, setUri] = useState(() => (ref ? (opened.get(ref.id) ?? null) : null));
  const id = ref?.id ?? '';
  const key = ref?.key ?? '';
  useEffect(() => {
    if (!id) {
      setUri(null);
      return;
    }
    const known = shownAgain(id);
    if (known) {
      setUri(known);
      return;
    }
    let active = true;
    const since = turn;
    loadPhoto({ id, key })
      .then((bytes) => {
        // All went while it was read (the space locked, hidden chats closed): not kept, not shown.
        if (!bytes || since !== turn) return;
        const address = `data:image/jpeg;base64,${toBase64(bytes)}`;
        keep(id, address);
        if (active) setUri(address);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [id, key]);
  return uri;
}
