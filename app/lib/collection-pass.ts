// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { addToCollection, carryMarks, deleteItems, renameItem, type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { passBarcodeRows } from '../modules/erevos-contacts';
import { bytesSource } from './attachments';
import { cloudRequest, straightRequest } from './backup-http';
import { LINE_FORMATS, type Barcode } from './collection-card';
import { t } from './i18n';
import { HttpTooLargeError } from './net-http';
import { barcodeBytes, MOST_PASS, PASS_MIME, PassError, passUpdateRequest, readPass, sameCard, type Pass, type PassBarcode } from './pkpass';
import { bitsPng, qrMatrix } from './qr';
import { throughTor } from './relay';

// A pass of the Collection (lib/pkpass.ts) as its screen shows it (components/collection-pass.tsx):
// its barcode drawn on this device, and its Update. Update asks the pass's issuer, at its own web
// service, for its newest version (a new gate, a new seat): through Tor only, started for it, so
// the issuer sees that the pass asks, as any update of it does, but not this device's IP address.
// Should Tor not get there, or the issuer's server turn Tor away, the owner may ask straight, never
// through Tor then whatever the space's Tor way, unless the space sends everything through Tor.
// What comes is kept only when it is the same pass, by its issuer's type and serial number, in the
// place of the one it came from: next to it, then the old one deleted, the name as it was.

/** Why a request through Tor did not go, so the owner may try straight. */
export class PassTorError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PassTorError';
  }
}

/** Whether the owner may ask a pass's issuer straight, the space not sending everything through Tor. */
export const passStraightAllowed = (): boolean => !throughTor();

/**
 * A barcode's picture, a PNG, about `pixels` wide: a pass's (lib/pkpass.ts) or a card's
 * (lib/collection-card.ts). A QR code drawn here (lib/qr.ts), any other kind by the phone (modules/erevos-contacts,
 * Barcodes.kt). Null where this device cannot draw it: those others on a computer or in a browser,
 * and in a build from before cards, the kinds a pass has not.
 */
export async function barcodePicture(barcode: PassBarcode | Barcode, pixels: number): Promise<{ png: Uint8Array; width: number; height: number } | null> {
  if (barcode.format === 'qr') {
    const { size, dark } = qrMatrix(barcodeBytes(barcode));
    const cell = Math.max(2, Math.floor(pixels / (size + 8)));
    return bitsPng(size, size, dark, cell, cell, 4, 4);
  }
  const asked = passBarcodeRows(barcode.format, barcode.message, barcode.encoding);
  if (!asked) return null;
  const rows = await asked;
  const cols = rows[0]?.length ?? 0;
  if (cols === 0 || rows.length > 2000 || rows.some((r) => r.length !== cols)) return null;
  const dark = new Uint8Array(cols * rows.length);
  rows.forEach((r, y) => {
    for (let x = 0; x < cols; x++) dark[y * cols + x] = r.charCodeAt(x) === 49 ? 1 : 0;
  });
  // Quiet zones as scanners want them: ten modules each side of a row of bars (a Code 128, an
  // EAN-13…), two around the others.
  const line = LINE_FORMATS.has(barcode.format);
  const quiet = line ? 10 : 2;
  const cell = Math.max(barcode.format === 'aztec' || barcode.format === 'datamatrix' ? 2 : 1, Math.floor(pixels / (cols + quiet * 2)));
  // A row of bars is drawn about a quarter as tall as it is wide.
  const tall = line && rows.length === 1 ? Math.max(cell * 30, Math.round((cols + quiet * 2) * cell * 0.25)) : cell;
  return bitsPng(cols, rows.length, dark, cell, tall, quiet, line ? 0 : 2);
}

// How a server that turns Tor away answers through it: 403, or 429 and 503 with a challenge for a browser.
const TOR_TURNED_AWAY = new Set([403, 429, 503]);

/** What became of asking for a pass's newest version: it is as kept, or a new version came. */
export type PassFetched = { kind: 'same' } | { kind: 'new'; bytes: Uint8Array; pass: Pass };

/**
 * Asks the pass's issuer for its newest version (Apple's web service for passes, with the pass's
 * own key): only through Tor, started for it, unless `straight`, when it goes straight, never
 * through Tor, and not at all while the space sends everything through Tor. `kept` is the pass as
 * kept now. Throws PassTorError where through Tor it did not get an answer, or the issuer's server
 * turned Tor away; PassError for anything else.
 */
export async function fetchPassUpdate(pass: Pass, kept: Uint8Array, straight: boolean): Promise<PassFetched> {
  const asked = passUpdateRequest(pass);
  if (!asked) throw new PassError(t('This pass cannot be updated.'));
  let answer;
  try {
    answer = straight ? await straightRequest('GET', asked.url, asked.headers, undefined, MOST_PASS) : await cloudRequest('GET', asked.url, asked.headers, undefined, MOST_PASS, true);
  } catch (error) {
    const why = (error instanceof Error ? error.message : String(error)).split('\n')[0];
    // Too large through Tor is too large straight too.
    if (straight || error instanceof HttpTooLargeError) throw new PassError(why);
    throw new PassTorError(why);
  }
  // A server that turns Tor away, as some do: the owner may try straight.
  if (!straight && TOR_TURNED_AWAY.has(answer.status)) throw new PassTorError(t("The issuer's server did not answer through Tor."));
  if (answer.status === 304) return { kind: 'same' };
  if (answer.status === 401 || answer.status === 403) throw new PassError(t('The issuer refused: this pass may no longer be valid.'));
  if (answer.status === 404 || answer.status === 410) throw new PassError(t('The issuer no longer has this pass.'));
  if (answer.status !== 200) throw new PassError(t("The issuer's server answered {status}.", { status: answer.status }));
  let next: Pass;
  try {
    next = await readPass(answer.bytes);
  } catch {
    throw new PassError(t('What came is not this pass.'));
  }
  if (!sameCard(pass, next)) throw new PassError(t('What came is not this pass.'));
  const bytes = answer.bytes;
  if (bytes.length === kept.length && bytes.every((b, i) => b === kept[i])) return { kind: 'same' };
  return { kind: 'new', bytes, pass: next };
}

/** Keeps a pass's newest version in the place of `old`: next to it, a favourite and used as it was, then `old` deleted, the name as it was. */
export async function keepPassUpdate(place: CollectionPlace, old: CollectionItem, bytes: Uint8Array): Promise<CollectionItem> {
  const made = await addToCollection(place, bytesSource(bytes), { name: old.file.name, mime: PASS_MIME, kind: 'file' }, { folder: old.folder });
  await carryMarks(place, old.id, made.id);
  await deleteItems(place, [old.id]);
  if (made.file.name === old.file.name) return made;
  await renameItem(place, made.id, old.file.name);
  return { ...made, file: { ...made.file, name: old.file.name } };
}

/** Keeps each pass of a .pkpasses as its own file, next to it: how many were kept. */
export async function keepEachPass(place: CollectionPlace, from: CollectionItem, passes: { name: string; bytes: Uint8Array }[]): Promise<number> {
  let kept = 0;
  for (const one of passes) {
    await addToCollection(place, bytesSource(one.bytes), { name: one.name, mime: PASS_MIME, kind: 'file' }, { folder: from.folder });
    kept++;
  }
  return kept;
}
