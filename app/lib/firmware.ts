// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { sha256 } from '@noble/hashes/sha2.js';
import { Platform } from 'react-native';

import { onDfu, startDfu, type DfuEvent } from '../modules/erevos-radio';
import { utf8Decode } from './crypto';
import { FIRMWARE_LIST, PACKAGE_MOST, readFirmware, type FirmwareOffer } from './firmware-list';

const LIST_MOST = 64 * 1024;
import { httpFor, type Http } from './net-http';
import { T114 } from './meshtastic';
import { outings } from './outing';
import { lora, resumeLora } from './radio';

// A LoRa radio's Meshtastic firmware, made new from Erevos (#51): only a Heltec T114 linked by
// Bluetooth, only to a version Erevos's server lists as tested with Erevos, its package checked
// against the SHA-256 the list says, and never during an outing. Sent over Bluetooth with Nordic's
// DFU (modules/erevos-radio RadioDfu.kt); Erevos lets go of the radio while it goes, and links to it
// again after. Should it fail, the radio stays in its bootloader, and can be sent the firmware
// again, from here or from a computer by cable.

/** Why the radio linked cannot be updated from here now; null when it can. */
export function whyNot(now = Date.now()): 'not-android' | 'not-linked' | 'not-t114' | 'cable' | 'outing' | null {
  if (Platform.OS !== 'android') return 'not-android';
  const state = lora.state();
  const firmware = lora.firmwareOf();
  if (state.status !== 'up' || !firmware) return 'not-linked';
  if (firmware.hwModel !== T114) return 'not-t114';
  if (state.address.startsWith('usb:')) return 'cable';
  if (outings.active(now).length > 0) return 'outing';
  return null;
}

/** The firmware the server lists as tested. */
export async function firmwareOffers(http: Http = httpFor(false)): Promise<FirmwareOffer[]> {
  const answer = await http('GET', FIRMWARE_LIST, {}, undefined, LIST_MOST);
  if (answer.status !== 200) throw new Error(`HTTP ${answer.status}`);
  return readFirmware(utf8Decode(answer.bytes));
}

export { compareVersions, readFirmware, type FirmwareOffer } from './firmware-list';

export class FirmwareCheckError extends Error {}

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/**
 * Fetches a firmware package, checks it is the one the list says, lets go of the radio and sends it
 * to it over Bluetooth; links to the radio again once that ends. `said` hears how it goes. Throws
 * FirmwareCheckError when the package is not the one listed (nothing is sent then).
 */
export async function updateFirmware(offer: FirmwareOffer, said: (event: DfuEvent) => void, http: Http = httpFor(false)): Promise<void> {
  const why = whyNot();
  if (why) throw new Error(why);
  const { address, name } = lora.state();
  await sendFirmware(offer, address, name, said, http);
}

// The last update that failed: the radio waits in its bootloader, not linked, so it is sent again
// from here (tryAgain), to the same radio.
let failed: { offer: FirmwareOffer; address: string; name: string } | null = null;

/** Whether an update failed, so it can be tried again though the radio is not linked (it waits in its bootloader). */
export function canTryAgain(): boolean {
  return failed !== null && Platform.OS === 'android' && outings.active().length === 0;
}

/** Sends the firmware that failed again, to the same radio. */
export async function tryAgain(said: (event: DfuEvent) => void, http: Http = httpFor(false)): Promise<void> {
  const last = failed;
  if (!last || !canTryAgain()) throw new Error('nothing to try again');
  await sendFirmware(last.offer, last.address, last.name, said, http);
}

async function sendFirmware(offer: FirmwareOffer, address: string, name: string, said: (event: DfuEvent) => void, http: Http): Promise<void> {
  const answer = await http('GET', offer.url, {}, undefined, PACKAGE_MOST);
  if (answer.status !== 200 || answer.bytes.length !== offer.size || hex(sha256(answer.bytes)) !== offer.sha256) throw new FirmwareCheckError('not the package the list says');
  const { File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
  const file = new File(Paths.cache, 'radio-firmware.zip');
  if (file.exists) file.delete();
  file.create();
  file.writeSync(answer.bytes);
  // Erevos lets go of the radio, so Nordic's library can link to it alone.
  lora.turnOff();
  await new Promise((resolve) => setTimeout(resolve, 2000));
  const listening = onDfu((event) => {
    said(event);
    if (event.state === 'done' || event.state === 'failed') {
      failed = event.state === 'failed' ? { offer, address, name } : null;
      listening.remove();
      if (file.exists) file.delete();
      // The radio starts its new firmware, then Erevos links to it again.
      setTimeout(() => resumeLora(), 8000);
    }
  });
  if (!startDfu(address, decodeURIComponent(file.uri.replace(/^file:\/\//, '')), name || 'Meshtastic')) {
    listening.remove();
    if (file.exists) file.delete();
    resumeLora();
    throw new Error('dfu');
  }
}
