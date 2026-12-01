// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { readBarcode, readQrCode, readsBarcodes } from '../modules/erevos-contacts';
import { isCardFormat, type CardFormat } from './collection-card';
import { thumbOf } from './collection-import';
import { t } from './i18n';
import { NoCameraError } from './pick-photo';
import { whilePicking } from './picking';

// Photos of a card the owner makes in the Collection (components/card-maker.tsx, lib/collection-card.ts):
// a side of it, taken with the camera or picked from the phone's photos, and the barcode in it,
// read on the phone (modules/erevos-contacts, with ZXing). A side is kept as a new JPEG, upright,
// at most PHOTO_SIDE points on its longer side, so nothing the photo said besides its picture
// (where and when it was taken) is in it. The picker's copy is deleted at once; nothing is kept
// anywhere but in the card. On a computer and in a browser, collection-card-photo.web.ts.

/** Whether a photo's barcode of any kind reads here: else only a QR code does, and the number of any other is typed. */
export const READS_ALL_BARCODES = readsBarcodes();
/** Whether a side can be taken with the camera here. */
export const CAN_TAKE_CARD_PHOTO = true;

/** The longer side of a card's photo as kept, in points: enough to read its small print. */
const PHOTO_SIDE = 1600;

/** A barcode read from a photo: its kind and the number it carries. */
export type ReadBarcode = { format: CardFormat; number: string };

/** A side of a card: its photo, a small one for the Collection's list, and the barcode in it, if one read. */
export type CardSide = { photo: Uint8Array; thumb: Uint8Array | undefined; barcode: ReadBarcode | null };

async function pick(from: 'photos' | 'camera'): Promise<ImagePicker.ImagePickerAsset | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false, allowsEditing: false };
  let picked: ImagePicker.ImagePickerResult;
  if (from === 'camera') {
    const allowed = await ImagePicker.requestCameraPermissionsAsync();
    if (!allowed.granted) throw new NoCameraError();
    picked = await whilePicking(() => ImagePicker.launchCameraAsync(options));
  } else {
    picked = await whilePicking(() => ImagePicker.launchImageLibraryAsync(options));
  }
  return picked.canceled ? null : (picked.assets[0] ?? null);
}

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

/** The barcode in a photo of a card, taken or picked, the photo not kept: null if the owner went back, 'none' when none reads in it. */
export async function readCardBarcode(from: 'photos' | 'camera'): Promise<ReadBarcode | 'none' | null> {
  const asset = await pick(from);
  if (!asset) return null;
  try {
    return (await barcodeAt(asset.uri)) ?? 'none';
  } finally {
    forget(asset);
  }
}

/** A side of a card, taken or picked, with the barcode in it, if one reads; null if the owner went back. */
export async function takeCardSide(from: 'photos' | 'camera'): Promise<CardSide | null> {
  const asset = await pick(from);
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
      const saved = await image.saveAsync({ compress: 0.85, format: SaveFormat.JPEG });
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
