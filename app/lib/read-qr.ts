// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

import { t } from './i18n';
import { NoCameraError } from './pick-photo';
import { whilePicking } from './picking';
import { fromBase64 } from './crypto';
import { canScanLive, scanLive, type ScanGather, type ScanSoFar } from './scan-live';
import { scanView } from '../modules/erevos-collection';
import { readQrCode, readQrCodeBytes, readQrCodesBytes } from '../modules/erevos-contacts';

// A QR code read from a photo of it, taken with the camera or picked from the phone's photos
// (app/contacts.tsx, app/chat.tsx, components/erevos-id.tsx): the photo is read on the phone (modules/erevos-contacts, with ZXing) and the
// picker's copy deleted at once; it is not kept anywhere. With the camera, where Erevos has its own
// scanner (#233, lib/scan-live.ts), the code is read live from what the camera sees instead, and no
// photo is taken at all.

/** The QR code's text, '' when the photo has none, or null if the owner went back. */
export async function readQrPhoto(from: 'photos' | 'camera'): Promise<string | null> {
  if (from === 'camera' && canScanLive(scanView() !== null)) {
    // The owner may choose a photo instead, when the camera would not open.
    const code = await scanCode();
    if (code !== 'photo') return code?.text ?? null;
    return readPhoto('photos', readText);
  }
  return readPhoto(from, readText);
}

const readText = (uri: string) => readQrCode(uri).then((text) => text ?? '');
const readBytes = (uri: string) => readQrCodeBytes(uri).then((data) => (data ? fromBase64(data) : new Uint8Array(0)));

/** The QR code's bytes as written (a Matrix check's), empty when the photo has none, or null if the owner went back. */
export async function readQrPhotoBytes(from: 'photos' | 'camera'): Promise<Uint8Array | null> {
  if (from === 'camera' && canScanLive(scanView() !== null)) {
    // The owner may choose a photo instead, when the camera would not open.
    const code = await scanCode();
    if (code !== 'photo') return code?.bytes ?? null;
    return readPhoto('photos', readBytes);
  }
  return readPhoto(from, readBytes);
}

/** Takes each code's bytes while gathering a code in parts: the whole once all are in, or how far it is (lib/paper.ts paperGatherer). */
export type BytesGather = (bytes: Uint8Array) => Uint8Array | ScanSoFar;

/**
 * A code that may come in parts (a paper message in 2-4 codes, lib/paper.ts), each code read
 * going to `gather`: the whole, empty when the photo has no code, how far it is when the photo had
 * only some of the parts (the next photo goes on from there), or null if the owner went back. Live,
 * the scanner stays until all are read; a photo gives all the codes in it.
 */
export async function readQrPhotoParts(from: 'photos' | 'camera', gather: BytesGather): Promise<Uint8Array | ScanSoFar | null> {
  if (from === 'camera' && canScanLive(scanView() !== null)) {
    const code = await scanCode((read) => {
      const whole = gather(read.bytes);
      return whole instanceof Uint8Array ? { ...read, bytes: whole } : whole;
    });
    if (code !== 'photo') return code?.bytes ?? null;
    from = 'photos';
  }
  const all = await readPhoto(from, (uri) => readQrCodesBytes(uri));
  if (all === null) return null;
  let soFar: ScanSoFar | null = null;
  for (const data of all) {
    const whole = gather(fromBase64(data));
    if (whole instanceof Uint8Array) return whole;
    soFar = whole;
  }
  return soFar ?? new Uint8Array(0);
}

// The camera allowed first (asked of the owner if need be), then Erevos's own scanner.
async function scanCode(gather?: ScanGather) {
  const allowed = await whilePicking(() => ImagePicker.requestCameraPermissionsAsync());
  if (!allowed.granted) throw new NoCameraError();
  return scanLive(gather);
}

async function readPhoto<T>(from: 'photos' | 'camera', read: (uri: string) => Promise<T>): Promise<T | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false, allowsEditing: false };
  let picked: ImagePicker.ImagePickerResult;
  if (from === 'camera') {
    const allowed = await ImagePicker.requestCameraPermissionsAsync();
    if (!allowed.granted) throw new NoCameraError();
    picked = await whilePicking(() => ImagePicker.launchCameraAsync(options));
  } else {
    picked = await whilePicking(() => ImagePicker.launchImageLibraryAsync(options));
  }
  const asset = picked.canceled ? null : picked.assets[0];
  if (!asset) return null;
  try {
    return await read(asset.uri);
  } catch {
    // Not the phone's own words, which are for developers.
    throw new Error(t('The photo could not be read. Choose another one, or take it again.'));
  } finally {
    const copy = new File(asset.uri);
    if (asset.uri.startsWith(Paths.cache.uri) && copy.exists) copy.delete();
  }
}
