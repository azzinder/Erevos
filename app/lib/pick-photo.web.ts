// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { bitmapOf } from './bitmap.web';
import { cleanJpeg, cleanPng, isJpeg, isPng, photoSize } from './photo';
import { isThumb } from '../lock/attachment-files';
import { t } from './i18n';

// A photo to send, as pick-photo.ts, on a computer: from the computer's files, no camera. A new
// JPEG at 90% or 75% is drawn by the browser, turned upright. A photo of the Collection sent to a
// chat in the desktop app is made ready the same way (photoToSend, lib/collection-out.web.ts).

export type PhotoQuality = 'original' | 90 | 75;

export type PickedPhoto = { name: string; mime: string; bytes: Uint8Array; w?: number; h?: number; tb?: string };

export const CAN_TAKE_PHOTOS = false;

export class NoCameraError extends Error {}

/** A photo chosen and not sent yet: the browser's address of it, its size as it shows, and letting it go. */
export type ChosenPhoto = { uri: string; w: number; h: number; mime: string; drop: () => void };

/** The photo at `uri`, a browser's blob address, which `drop` lets go of. */
export const fileChosen = (uri: string, w: number, h: number, mime: string): ChosenPhoto => ({ uri, w, h, mime, drop: () => URL.revokeObjectURL(uri) });

function choose(most = 1): Promise<globalThis.File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = most > 1;
    input.onchange = () => resolve([...(input.files ?? [])].slice(0, most));
    input.oncancel = () => resolve([]);
    input.click();
  });
}

async function reencode(file: Blob, quality: number): Promise<PickedPhoto> {
  const image = await bitmapOf(file);
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d')!.drawImage(image, 0, 0);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality / 100));
  if (!blob) throw new Error(t('The photo could not be read.'));
  return { name: 'photo.jpg', mime: 'image/jpeg', bytes: new Uint8Array(await blob.arrayBuffer()), w: canvas.width, h: canvas.height };
}

export async function pickPhoto(_from: 'photos' | 'camera', quality: PhotoQuality): Promise<PickedPhoto | null> {
  const [file] = await choose();
  if (!file) return null;
  return photoToSend(file, quality);
}

/** Photos picked from the computer's files, up to `most`; none when the owner went back, or none of them is a picture. */
export async function choosePhotos(_from: 'photos' | 'camera', most: number): Promise<ChosenPhoto[]> {
  const files = await choose(most);
  const chosen: ChosenPhoto[] = [];
  let failed: unknown = null;
  for (const file of files) {
    try {
      const image = await bitmapOf(file);
      chosen.push(fileChosen(URL.createObjectURL(file), image.width, image.height, file.type || 'image/jpeg'));
      image.close();
    } catch (error) {
      failed = error;
    }
  }
  if (failed && chosen.length === 0) throw new Error(t('The photo could not be read.'));
  return chosen;
}

/** Makes a photo chosen ready to send, at `quality`. */
export const readyChosen = async (photo: ChosenPhoto, quality: PhotoQuality): Promise<PickedPhoto> => photoToSend(await (await fetch(photo.uri)).blob(), quality);

// How long the longer side of a photo's small preview is, pixels.
const THUMB_SIDE = 32;

// The photo drawn anew very small, as base64 JPEG: its preview (pick-photo.ts thumbOf). None when
// the browser cannot draw it, or it would not fit a message.
async function thumbOf(file: Blob): Promise<string | undefined> {
  try {
    const image = await bitmapOf(file);
    const scale = THUMB_SIDE / Math.max(image.width, image.height, 1);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const said = canvas.toDataURL('image/jpeg', 0.4);
    const tb = said.startsWith('data:image/jpeg;base64,') ? said.slice('data:image/jpeg;base64,'.length) : '';
    return isThumb(tb) ? tb : undefined;
  } catch {
    return undefined;
  }
}

/** A photo made ready to send at `quality`, with its small preview: as it is, cleaned of what it says besides its picture, or drawn anew as a JPEG. */
export async function photoToSend(file: Blob, quality: PhotoQuality): Promise<PickedPhoto> {
  const photo = await readyPhoto(file, quality);
  const tb = await thumbOf(file);
  return tb ? { ...photo, tb } : photo;
}

async function readyPhoto(file: Blob, quality: PhotoQuality): Promise<PickedPhoto> {
  if (quality !== 'original') return reencode(file, quality);
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    if (isJpeg(bytes)) return { name: 'photo.jpg', mime: 'image/jpeg', bytes: cleanJpeg(bytes), ...photoSize(bytes) };
    if (isPng(bytes)) return { name: 'photo.png', mime: 'image/png', bytes: cleanPng(bytes), ...photoSize(bytes) };
  } catch {
    // Not read: made anew below.
  }
  if (file.type === 'image/gif') return { name: 'photo.gif', mime: 'image/gif', bytes };
  return reencode(file, 100);
}

/** The same, letting the photo chosen go once it is ready, or could not be made so. */
export async function readyAndDrop(photo: ChosenPhoto, quality: PhotoQuality): Promise<PickedPhoto> {
  try {
    return await readyChosen(photo, quality);
  } finally {
    photo.drop();
  }
}
