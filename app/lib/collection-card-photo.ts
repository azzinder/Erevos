// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { cameraView, collectionNative } from '../modules/erevos-collection';
import { readBarcode, readBarcodeIn, readQrCode, readsBarcodes } from '../modules/erevos-contacts';
import type { TakenPhoto } from './collection-camera';
import { isCardFormat, type CardFormat } from './collection-card';
import { thumbOf } from './collection-import';
import { fromBase64 } from './crypto';
import { t } from './i18n';
import { whilePicking } from './picking';

// Photos of a card the owner makes in the Collection (components/card-maker.tsx, lib/collection-card.ts):
// a side of it, or its barcode alone, and the barcode in it, read on the phone (modules/erevos-contacts,
// with ZXing). Taken with Erevos's own camera (components/erevos-camera.tsx), a photo is held in
// memory only: no other app sees it, and it is never written anywhere, not even for a moment in the
// cache; a side is drawn again there at most PHOTO_SIDE points on its longer side (CleanPhoto.kt).
// Picked from the phone's photos, a side is kept as a new JPEG, upright, at most PHOTO_SIDE points,
// so nothing the photo said besides its picture (where and when it was taken) is in it, and the
// picker's copy is deleted at once. Nothing is kept anywhere but in the card. On a computer and in a
// browser, collection-card-photo.web.ts.

/** Whether a photo's barcode of any kind reads here: else only a QR code does, and the number of any other is typed. */
export const READS_ALL_BARCODES = readsBarcodes();
/** Whether a side, or the barcode, can be photographed here: with Erevos's own camera, into memory. */
export const CAN_TAKE_CARD_PHOTO = cameraView() !== null && !!collectionNative?.photoAtMost;

/** The longer side of a card's photo as kept, in points: enough to read its small print. */
const PHOTO_SIDE = 1600;
/** How much the JPEG of a side is compressed, 1 to 100: as a picked one's (0.85). */
const PHOTO_QUALITY = 85;

/** A barcode read from a photo: its kind and the number it carries. */
export type ReadBarcode = { format: CardFormat; number: string };

/** A side of a card: its photo, a small one for the Collection's list, and the barcode in it, if one read. */
export type CardSide = { photo: Uint8Array; thumb: Uint8Array | undefined; barcode: ReadBarcode | null };

async function pick(): Promise<ImagePicker.ImagePickerAsset | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false, allowsEditing: false };
  const picked = await whilePicking(() => ImagePicker.launchImageLibraryAsync(options));
  return picked.canceled ? null : (picked.assets[0] ?? null);
}

const asBytes = (data: Uint8Array | string) => (typeof data === 'string' ? fromBase64(data) : data);

function forget(asset: ImagePicker.ImagePickerAsset): void {
  const copy = new File(asset.uri);
  if (asset.uri.startsWith(Paths.cache.uri) && copy.exists) copy.delete();
}

// The barcode in the photo at `uri`, any kind; in a build that reads only QR codes, a QR code.
async function barcodeAt(uri: string): Promise<ReadBarcode | null> {
  try {
    if (READS_ALL_BARCODES) {
      const found = await readBarcode(uri);
      return found && isCardFormat(found.format) && found.text ? { format: found.format, number: found.text } : null;
    }
    const text = await readQrCode(uri);
    return text ? { format: 'qr', number: text } : null;
  } catch {
    return null;
  }
}

// The barcode in a photo held in memory, any kind.
async function barcodeIn(photo: Uint8Array): Promise<ReadBarcode | null> {
  try {
    const found = await readBarcodeIn(photo);
    return found && isCardFormat(found.format) && found.text ? { format: found.format, number: found.text } : null;
  } catch {
    return null;
  }
}

/** The barcode in a photo of a card picked from the phone's photos, the photo not kept: null if the owner went back, 'none' when none reads in it. */
export async function readCardBarcode(): Promise<ReadBarcode | 'none' | null> {
  const asset = await pick();
  if (!asset) return null;
  try {
    return (await barcodeAt(asset.uri)) ?? 'none';
  } finally {
    forget(asset);
  }
}

/** The barcode in a photo of a card Erevos's own camera took into memory, 'none' when none reads in it: the photo is not kept, its bytes zeroed. */
export async function barcodeInPhoto(photo: TakenPhoto): Promise<ReadBarcode | 'none'> {
  const bytes = asBytes(photo.data);
  try {
    return (await barcodeIn(bytes)) ?? 'none';
  } finally {
    bytes.fill(0);
    if (photo.thumb instanceof Uint8Array) photo.thumb.fill(0);
  }
}

/** A side of a card picked from the phone's photos, with the barcode in it, if one reads; null if the owner went back. */
export async function takeCardSide(): Promise<CardSide | null> {
  const asset = await pick();
  if (!asset) return null;
  try {
    const barcode = await barcodeAt(asset.uri);
    const wide = asset.width >= asset.height;
    const longer = Math.max(asset.width, asset.height);
    const resize = longer > PHOTO_SIDE ? (wide ? { width: PHOTO_SIDE } : { height: PHOTO_SIDE }) : null;
    let photo: Uint8Array;
    try {
      const context = ImageManipulator.manipulate(asset.uri);
      const image = await (resize ? context.resize(resize) : context).renderAsync();
      const saved = await image.saveAsync({ compress: PHOTO_QUALITY / 100, format: SaveFormat.JPEG });
      const file = new File(saved.uri);
      try {
        photo = await file.bytes();
      } finally {
        if (file.exists) file.delete();
      }
    } catch {
      // Not the phone's own words, which are for developers.
      throw new Error(t('The photo could not be read. Choose another one, or take it again.'));
    }
    return { photo, thumb: await thumbOf(photo), barcode };
  } finally {
    forget(asset);
  }
}

/**
 * A side of a card Erevos's own camera took into memory: drawn again there at most PHOTO_SIDE
 * points on its longer side, with its small picture and the barcode in it, if one reads. The
 * photo as the camera took it is let go, its bytes zeroed; nothing is written anywhere.
 */
export async function cardSideOf(photo: TakenPhoto): Promise<CardSide> {
  const bytes = asBytes(photo.data);
  try {
    let drawn: TakenPhoto;
    try {
      if (!collectionNative?.photoAtMost) throw new Error('No photoAtMost');
      drawn = await collectionNative.photoAtMost(bytes, PHOTO_SIDE, PHOTO_QUALITY);
    } catch {
      // Not the phone's own words, which are for developers.
      throw new Error(t('The photo could not be read. Choose another one, or take it again.'));
    }
    const side = asBytes(drawn.data);
    return { photo: side, thumb: drawn.thumb ? asBytes(drawn.thumb) : undefined, barcode: await barcodeIn(side) };
  } finally {
    bytes.fill(0);
    if (photo.thumb instanceof Uint8Array) photo.thumb.fill(0);
  }
}
