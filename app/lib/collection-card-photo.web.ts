// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { bitmapOf } from './bitmap.web';
import type { TakenPhoto } from './collection-camera';
import type { CardFormat } from './collection-card';
import { thumbOf } from './collection-import';
import { t } from './i18n';
import { decodeQr, readSizes } from './qr-decode';

// Photos of a card, as collection-card-photo.ts, on a computer and in the web app: chosen from the
// device's files (an iPhone offers its camera there too), drawn anew as a JPEG at most PHOTO_SIDE
// points on its longer side, upright, so nothing the photo said besides its picture is in it. Only
// a QR code reads from a photo here (lib/qr-decode.ts): the number of any other barcode is typed.

export const READS_ALL_BARCODES = false;
export const CAN_TAKE_CARD_PHOTO = false;

const PHOTO_SIDE = 1600;

export type ReadBarcode = { format: CardFormat; number: string };

export type CardSide = { photo: Uint8Array; thumb: Uint8Array | undefined; barcode: ReadBarcode | null };

function choose(): Promise<globalThis.File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

async function bitmap(file: Blob): Promise<ImageBitmap> {
  try {
    return await bitmapOf(file);
  } catch {
    throw new Error(t('The photo could not be read. Choose another one, or take it again.'));
  }
}

// The QR code in the picture, read at a few sizes in turn, as lib/read-qr.web.ts reads one.
function qrIn(image: ImageBitmap): ReadBarcode | null {
  const canvas = document.createElement('canvas');
  try {
    for (const { width, height } of readSizes(image.width, image.height)) {
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) break;
      context.drawImage(image, 0, 0, width, height);
      const found = decodeQr(context.getImageData(0, 0, width, height).data, width, height);
      if (found) return { format: 'qr', number: found };
    }
    return null;
  } finally {
    // An iPhone keeps a canvas's memory until it is made empty.
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function readCardBarcode(): Promise<ReadBarcode | 'none' | null> {
  const file = await choose();
  if (!file) return null;
  const image = await bitmap(file);
  try {
    return qrIn(image) ?? 'none';
  } finally {
    image.close();
  }
}

export async function takeCardSide(): Promise<CardSide | null> {
  const file = await choose();
  if (!file) return null;
  const image = await bitmap(file);
  const canvas = document.createElement('canvas');
  try {
    const barcode = qrIn(image);
    const scale = Math.min(1, PHOTO_SIDE / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error(t('The photo could not be read. Choose another one, or take it again.'));
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) throw new Error(t('The photo could not be read. Choose another one, or take it again.'));
    const photo = new Uint8Array(await blob.arrayBuffer());
    return { photo, thumb: await thumbOf(photo), barcode };
  } finally {
    image.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}

// No camera of Erevos's own here (CAN_TAKE_CARD_PHOTO): a photo is chosen from the device's files.
const noCamera = (): Promise<never> => Promise.reject(new Error(t('The photo could not be read. Choose another one, or take it again.')));
export const barcodeInPhoto = (_photo: TakenPhoto): Promise<ReadBarcode | 'none'> => noCamera();
export const cardSideOf = (_photo: TakenPhoto): Promise<CardSide> => noCamera();
