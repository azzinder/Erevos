// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { cleanGif, cleanJpeg, cleanPng, isGif, isJpeg, isPng, photoSize } from './photo';
import { isThumb } from '../lock/attachment-files';
import { t } from './i18n';
import { whilePicking } from './picking';

// A photo to send, from the phone's photos or its camera, at the quality chosen: the original,
// with only what it says besides its picture taken out (lib/photo.ts), or a new JPEG at 90% or
// 75%. The picker hands over a copy in the app's cache; it is deleted once read. A photo taken
// here is not kept in the phone's photos. On a computer, pick-photo.web.ts.

/** How a photo goes: as it was, or made smaller at 90% or 75% JPEG quality. */
export type PhotoQuality = 'original' | 90 | 75;

/** `tb`: its small preview, for the chat to show blurred on the other side until the photo is there (FileMeta.tb). */
export type PickedPhoto = { name: string; mime: string; bytes: Uint8Array; w?: number; h?: number; tb?: string };

export const CAN_TAKE_PHOTOS = true;

export class NoCameraError extends Error {
  constructor() {
    super(t('Erevos may not use the camera. Allow it in the phone settings to take photos.'));
  }
}

// A new JPEG of the photo at `uri`, turned upright: for 90% and 75%, and for kinds lib/photo.ts
// cannot clean, at 100%.
async function reencode(uri: string, quality: number): Promise<PickedPhoto> {
  const image = await ImageManipulator.manipulate(uri).renderAsync();
  const saved = await image.saveAsync({ compress: quality / 100, format: SaveFormat.JPEG });
  const file = new File(saved.uri);
  try {
    return { name: 'photo.jpg', mime: 'image/jpeg', bytes: await file.bytes(), w: saved.width, h: saved.height };
  } finally {
    if (file.exists) file.delete();
  }
}

// How long the longer side of a photo's small preview is, pixels.
const THUMB_SIDE = 32;

// The photo at `uri` drawn anew very small, as base64 JPEG: its preview. None when it cannot be
// drawn, or would not fit a message; the photo goes without one then.
async function thumbOf(uri: string, w?: number, h?: number): Promise<string | undefined> {
  try {
    const image = await ImageManipulator.manipulate(uri)
      .resize(w && h && h > w ? { height: THUMB_SIDE } : { width: THUMB_SIDE })
      .renderAsync();
    const saved = await image.saveAsync({ compress: 0.4, format: SaveFormat.JPEG, base64: true });
    const file = new File(saved.uri);
    if (file.exists) file.delete();
    return isThumb(saved.base64) ? saved.base64 : undefined;
  } catch {
    return undefined;
  }
}

/** The photo at `uri` (as the picker gives one, or as another app shared it, lib/share-in.ts), made ready to send at `quality`, with its small preview. */
export async function preparePhoto(asset: Pick<ImagePicker.ImagePickerAsset, 'uri' | 'mimeType' | 'width' | 'height'>, quality: PhotoQuality): Promise<PickedPhoto> {
  // Drawn beside the photo's own making, off this thread, so it adds little to the wait.
  const thumb = thumbOf(asset.uri, asset.width, asset.height);
  const photo = await readyPhoto(asset, quality);
  const tb = await thumb;
  return tb ? { ...photo, tb } : photo;
}

async function readyPhoto(asset: Pick<ImagePicker.ImagePickerAsset, 'uri' | 'mimeType' | 'width' | 'height'>, quality: PhotoQuality): Promise<PickedPhoto> {
  if (quality !== 'original') return reencode(asset.uri, quality);
  const bytes = await new File(asset.uri).bytes();
  try {
    if (isJpeg(bytes)) return { name: 'photo.jpg', mime: 'image/jpeg', bytes: cleanJpeg(bytes), ...photoSize(bytes) };
    if (isPng(bytes)) return { name: 'photo.png', mime: 'image/png', bytes: cleanPng(bytes), ...photoSize(bytes) };
  } catch {
    // Not read: made anew below.
  }
  // A GIF may move: it goes as a GIF, without its comments and the blocks other apps write (XMP).
  if (isGif(bytes)) {
    try {
      return { name: 'photo.gif', mime: 'image/gif', bytes: cleanGif(bytes), w: asset.width, h: asset.height };
    } catch {
      // Not read: made anew below.
    }
  }
  return reencode(asset.uri, 100);
}

/** A photo chosen and not sent yet: its copy in Erevos's cache, its size as it shows, and letting the copy go. */
export type ChosenPhoto = { uri: string; w: number; h: number; mime: string; drop: () => void };

/** The photo at `uri`, a copy of Erevos's own in its cache, which `drop` deletes. */
export function fileChosen(uri: string, w: number, h: number, mime: string): ChosenPhoto {
  return {
    uri,
    w,
    h,
    mime,
    drop: () => {
      try {
        const copy = new File(uri);
        if (uri.startsWith(Paths.cache.uri) && copy.exists) copy.delete();
      } catch {
        // Cleared by the system already.
      }
    },
  };
}

/** Makes a photo chosen ready to send, at `quality`. */
export const readyChosen = (photo: ChosenPhoto, quality: PhotoQuality): Promise<PickedPhoto> => preparePhoto({ uri: photo.uri, mimeType: photo.mime, width: photo.w, height: photo.h }, quality);

/** Photos picked from the phone's, up to `most`, or one taken; none when the owner went back. Each is let go of (`drop`) once it went. */
export async function choosePhotos(from: 'photos' | 'camera', most: number): Promise<ChosenPhoto[]> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false, allowsEditing: false };
  let picked: ImagePicker.ImagePickerResult;
  if (from === 'camera') {
    const allowed = await ImagePicker.requestCameraPermissionsAsync();
    if (!allowed.granted) throw new NoCameraError();
    picked = await whilePicking(() => ImagePicker.launchCameraAsync(options));
  } else {
    picked = await whilePicking(() => ImagePicker.launchImageLibraryAsync({ ...options, ...(most > 1 ? { allowsMultipleSelection: true, selectionLimit: most, orderedSelection: true } : {}) }));
  }
  const chosen = (picked.canceled ? [] : picked.assets).map((asset) => fileChosen(asset.uri, asset.width, asset.height, asset.mimeType ?? 'image/jpeg'));
  // An older Android's own chooser may give more than asked.
  chosen.slice(most).forEach((one) => one.drop());
  return chosen.slice(0, most);
}

/** Picks a photo from the phone's photos or takes one, or null if the owner went back. */
export async function pickPhoto(from: 'photos' | 'camera', quality: PhotoQuality): Promise<PickedPhoto | null> {
  const [photo] = await choosePhotos(from, 1);
  if (!photo) return null;
  try {
    return await readyChosen(photo, quality);
  } finally {
    // The copy the picker left in the cache.
    photo.drop();
  }
}

/** The same, letting the photo chosen go once it is ready, or could not be made so. */
export async function readyAndDrop(photo: ChosenPhoto, quality: PhotoQuality): Promise<PickedPhoto> {
  try {
    return await readyChosen(photo, quality);
  } finally {
    photo.drop();
  }
}
