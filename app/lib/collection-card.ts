// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { fromBase64, toBase64, utf8Decode, utf8Encode } from './crypto';
import { t } from './i18n';
import type { PassBarcode } from './pkpass';

// A card the owner made in the Collection (components/card-maker.tsx): a store's loyalty card, a
// library's or a gym's, or an identity card, a driving licence, a health card. Its name, its number
// and the kind of barcode that carries it, if any (read from a photo of it, or typed), a note, and
// photos of its front and its back, both sides one card. Kept as one file of the Collection
// (.erevoscard), encrypted as every file there is, and shown as a card
// (components/collection-card.tsx): its barcode large on white, the screen as bright as it goes,
// its number under it, then its photos. Written by Erevos alone, as JSON, its photos JPEGs in
// base64. Every size is held small, so a damaged or hostile file costs little. Self-contained, so
// it runs under plain Node for checks.

export const CARD_MIME = 'application/vnd.erevos.card+json';
export const CARD_ENDING = 'erevoscard';
/** The largest card file read: two photos and the rest. */
export const MOST_CARD = 8 * 1024 * 1024;
/** The largest photo of a side kept, as it is written (components/card-maker.tsx makes them far smaller). */
export const MOST_CARD_PHOTO = 3 * 1024 * 1024;
export const MOST_CARD_NAME = 60;
/** The longest number: a QR code or a PDF417 may carry a long text. */
export const MOST_CARD_NUMBER = 1000;
export const MOST_CARD_NOTE = 500;
// The longest text a kind of bars carries, as ZXing draws it (Barcodes.kt).
const MOST_LINE = 80;

/** The kinds of barcode a card may carry its number in: what ZXing reads from a photo and draws (modules/erevos-contacts). */
export type CardFormat = 'qr' | 'aztec' | 'pdf417' | 'datamatrix' | 'code128' | 'code39' | 'code93' | 'codabar' | 'ean13' | 'ean8' | 'upca' | 'upce' | 'itf';

export const CARD_FORMATS: readonly CardFormat[] = ['qr', 'code128', 'ean13', 'ean8', 'upca', 'upce', 'code39', 'code93', 'codabar', 'itf', 'datamatrix', 'aztec', 'pdf417'];

/** The kinds that are one row of bars, drawn wide and low with a margin of ten bars each side. */
export const LINE_FORMATS: ReadonlySet<CardFormat> = new Set<CardFormat>(['code128', 'code39', 'code93', 'codabar', 'ean13', 'ean8', 'upca', 'upce', 'itf']);

/** Each kind's name as printed, the same in every language. */
export const FORMAT_NAMES: Record<CardFormat, string> = {
  qr: 'QR',
  code128: 'Code 128',
  ean13: 'EAN-13',
  ean8: 'EAN-8',
  upca: 'UPC-A',
  upce: 'UPC-E',
  code39: 'Code 39',
  code93: 'Code 93',
  codabar: 'Codabar',
  itf: 'ITF',
  datamatrix: 'Data Matrix',
  aztec: 'Aztec',
  pdf417: 'PDF417',
};

/** What a card is, as its owner says: a membership card (a store's, a library's), a ticket, or an identity card, whose number and photos stay hidden until tapped. */
export type CardKind = 'member' | 'ticket' | 'id';
export const CARD_KINDS: readonly CardKind[] = ['member', 'ticket', 'id'];

/** The colours a card may have, by name as its file holds them: how each looks is lib/card-face.ts's. */
export type CardColor = 'wine' | 'pink' | 'violet' | 'navy' | 'petrol' | 'green' | 'ochre' | 'brick' | 'graphite' | 'cream';
export const CARD_COLORS: readonly CardColor[] = ['wine', 'pink', 'violet', 'navy', 'petrol', 'green', 'ochre', 'brick', 'graphite', 'cream'];

/** A card as the Collection keeps it. `format` null: a card with no barcode (an identity card), its number shown only. */
export type Card = {
  name: string;
  number: string;
  format: CardFormat | null;
  note: string;
  /** Its front and back, each a JPEG (or a PNG), null for none. */
  front: Uint8Array | null;
  back: Uint8Array | null;
  /** Its kind and colour; neither for a card made before Erevos had them (lib/card-face.ts says what it shows then). An older Erevos reads the card without them. */
  kind?: CardKind;
  color?: CardColor;
};

/** A barcode as the screens draw it (lib/collection-pass.ts barcodePicture): a pass's or a card's. */
export type Barcode = Omit<PassBarcode, 'format'> & { format: CardFormat };

export class CardError extends Error {
  constructor(message?: string) {
    super(message ?? t('This file is not a card Erevos can read.'));
    this.name = 'CardError';
  }
}

const ending = (name: string) => /\.([a-z0-9]+)$/i.exec(name.trim())?.[1]?.toLowerCase() ?? '';

/** Whether a file is a card (.erevoscard), by its name's ending or its type. */
export const isCardFile = (name: string, mime: string): boolean => ending(name) === CARD_ENDING || mime.split(';')[0].trim().toLowerCase() === CARD_MIME;

export const isCardFormat = (value: unknown): value is CardFormat => typeof value === 'string' && (CARD_FORMATS as readonly string[]).includes(value);

export const isCardKind = (value: unknown): value is CardKind => typeof value === 'string' && (CARD_KINDS as readonly string[]).includes(value);
export const isCardColor = (value: unknown): value is CardColor => typeof value === 'string' && (CARD_COLORS as readonly string[]).includes(value);

// No control characters, no line breaks: a name or a number is one line.
// eslint-disable-next-line no-control-regex
const ONE_LINE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g;

/** A card's name as kept: one line, without spaces around, at most MOST_CARD_NAME characters. */
export function cleanCardName(name: string): string {
  return [...name.replace(ONE_LINE, ' ').replace(/\s+/g, ' ').trim()].slice(0, MOST_CARD_NAME).join('').trim();
}

/** A number as typed or read, kept: one line, without spaces around. Spaces inside stay, as some cards print them. */
export function cleanCardNumber(number: string): string {
  return number.replace(ONE_LINE, '').trim();
}

// The kinds that carry digits only.
const DIGIT_FORMATS: ReadonlySet<CardFormat> = new Set<CardFormat>(['ean13', 'ean8', 'upca', 'upce', 'itf']);

/** The number as a barcode of `format` carries it: for the kinds of digits only (EAN, UPC, ITF), without the spaces and dashes a card prints between them. */
export function numberFor(format: CardFormat | null, number: string): string {
  const clean = cleanCardNumber(number);
  return format && DIGIT_FORMATS.has(format) ? clean.replace(/[\s-]/g, '') : clean;
}

/** The file name a card gets in the Collection: its name, else «Card», and the ending of cards. */
export function cardFileName(name: string): string {
  const base = cleanCardName(name).replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim() || t('Card');
  return `${base}.${CARD_ENDING}`;
}

// The check digit of GS1's numbers (EAN, UPC, ITF-14): weights 3 and 1 in turn from the right.
function gs1Check(digits: string): number {
  let sum = 0;
  for (let i = digits.length - 1, w = 3; i >= 0; i--, w = 4 - w) sum += Number(digits[i]) * w;
  return (10 - (sum % 10)) % 10;
}

// A UPC-E's number written out as the UPC-A it stands for, without its check digit.
function upceAsUpca(upce: string): string {
  const s = upce.slice(1, 7);
  const last = s[5];
  const middle = last <= '2' ? `${s.slice(0, 2)}${last}0000${s.slice(2, 5)}` : last === '3' ? `${s.slice(0, 3)}00000${s.slice(3, 5)}` : last === '4' ? `${s.slice(0, 4)}00000${s[4]}` : `${s.slice(0, 5)}0000${last}`;
  return upce[0] + middle;
}

const digitsWithCheck = (number: string, short: number) => new RegExp(`^\\d{${short},${short + 1}}$`).test(number) && (number.length === short || gs1Check(number.slice(0, short)) === Number(number[short]));

// Characters each kind of bars carries.
// eslint-disable-next-line no-control-regex
const ASCII = /^[ -~]+$/;
const CODABAR = /^[ABCD]?[0-9\-$:/.+]+[ABCD]?$/i;

/** Whether `number` can go in a barcode of `format`: its characters, its length, and the check digit of an EAN, a UPC. */
export function cardNumberFits(format: CardFormat, number: string): boolean {
  if (!number || number.length > MOST_CARD_NUMBER) return false;
  switch (format) {
    case 'ean13':
      return digitsWithCheck(number, 12);
    case 'ean8':
      return digitsWithCheck(number, 7);
    case 'upca':
      return digitsWithCheck(number, 11);
    case 'upce':
      return /^[01]\d{6,7}$/.test(number) && (number.length === 7 || gs1Check(upceAsUpca(number)) === Number(number[7]));
    case 'itf':
      return /^\d+$/.test(number) && number.length % 2 === 0 && number.length <= MOST_LINE;
    case 'codabar':
      return CODABAR.test(number) && number.length <= MOST_LINE;
    case 'code128':
    case 'code39':
    case 'code93':
      return ASCII.test(number) && number.length <= MOST_LINE;
    default:
      // The squares and PDF417 carry any text.
      return true;
  }
}

/**
 * The kind of barcode a number typed by hand most likely is in: an EAN-13, EAN-8 or UPC-A when it
 * is that many digits with a right check digit, as most stores' are; else Code 128, which carries
 * any letters and digits; a QR code for what it does not (Greek letters, a long text).
 */
export function guessFormat(number: string): CardFormat {
  const digits = numberFor('ean13', number);
  if (/^\d{13}$/.test(digits) && cardNumberFits('ean13', digits)) return 'ean13';
  if (/^\d{8}$/.test(digits) && cardNumberFits('ean8', digits)) return 'ean8';
  if (/^\d{12}$/.test(digits) && cardNumberFits('upca', digits)) return 'upca';
  return cardNumberFits('code128', cleanCardNumber(number)) ? 'code128' : 'qr';
}

/** The barcode a card shows, with its number under it; null for a card with none, or a number its kind cannot carry. */
export function cardBarcode(card: Pick<Card, 'number' | 'format'>): Barcode | null {
  if (!card.format || !cardNumberFits(card.format, card.number)) return null;
  // eslint-disable-next-line no-control-regex
  const latin1 = /^[\u0000-ÿ]*$/.test(card.number);
  return { format: card.format, message: card.number, encoding: latin1 ? 'latin1' : 'utf8', alt: LINE_FORMATS.has(card.format) || card.number.length <= 40 ? card.number : '' };
}

const isJpeg = (b: Uint8Array) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
const isPng = (b: Uint8Array) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;

function photoOf(value: unknown): Uint8Array | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.length > Math.ceil(MOST_CARD_PHOTO / 3) * 4) throw new CardError();
  let bytes: Uint8Array;
  try {
    bytes = fromBase64(value);
  } catch {
    throw new CardError();
  }
  if (!isJpeg(bytes) && !isPng(bytes)) throw new CardError();
  return bytes;
}

function checkedCard(card: Card): Card {
  const name = cleanCardName(card.name);
  const number = numberFor(card.format, card.number);
  const note = [...card.note.replace(/\r\n?/g, '\n').trim()].slice(0, MOST_CARD_NOTE).join('');
  if (number.length > MOST_CARD_NUMBER) throw new CardError(t('The number is too long.'));
  if (card.format && !isCardFormat(card.format)) throw new CardError();
  if (card.format && number && !cardNumberFits(card.format, number)) throw new CardError(t('A {kind} barcode cannot carry this number.', { kind: FORMAT_NAMES[card.format] }));
  for (const photo of [card.front, card.back]) if (photo && (photo.length > MOST_CARD_PHOTO || (!isJpeg(photo) && !isPng(photo)))) throw new CardError(t('The photo could not be kept.'));
  if (!number && !card.front && !card.back) throw new CardError(t('Give the card a number, or a photo of it.'));
  return { name, number, format: number ? card.format : null, note, front: card.front, back: card.back, ...(isCardKind(card.kind) ? { kind: card.kind } : {}), ...(isCardColor(card.color) ? { color: card.color } : {}) };
}

/** A card as its file holds it. Throws CardError when it is not one that can be kept: a number its barcode cannot carry, neither a number nor a photo. */
export function cardBytes(card: Card): Uint8Array {
  const c = checkedCard(card);
  return utf8Encode(
    JSON.stringify({
      erevos: 'card',
      v: 1,
      name: c.name,
      number: c.number,
      format: c.format,
      ...(c.kind ? { kind: c.kind } : {}),
      ...(c.color ? { color: c.color } : {}),
      ...(c.note ? { note: c.note } : {}),
      ...(c.front ? { front: toBase64(c.front) } : {}),
      ...(c.back ? { back: toBase64(c.back) } : {}),
    }),
  );
}

/** The card a file holds. Throws CardError when it is not one, too large, or damaged. */
export function readCard(bytes: Uint8Array): Card {
  if (bytes.length > MOST_CARD) throw new CardError();
  let value: Record<string, unknown>;
  try {
    value = JSON.parse(utf8Decode(bytes)) as Record<string, unknown>;
  } catch {
    throw new CardError();
  }
  if (!value || typeof value !== 'object' || value.erevos !== 'card' || typeof value.v !== 'number' || value.v < 1) throw new CardError();
  // A newer Erevos's card, of a version this one does not know.
  if (value.v > 1) throw new CardError(t('A newer Erevos made this card. Update Erevos to open it.'));
  const text = (v: unknown, most: number) => (typeof v === 'string' && v.length <= most ? v : v === undefined ? '' : null);
  const name = text(value.name, MOST_CARD_NAME * 4);
  const number = text(value.number, MOST_CARD_NUMBER);
  const note = text(value.note, MOST_CARD_NOTE * 4);
  const format = value.format === null || value.format === undefined ? null : isCardFormat(value.format) ? value.format : undefined;
  if (name === null || number === null || note === null || format === undefined) throw new CardError();
  try {
    // A kind or a colour of a later Erevos is left out: the card opens without it.
    return checkedCard({ name, number, format, note, front: photoOf(value.front), back: photoOf(value.back), kind: value.kind as CardKind, color: value.color as CardColor });
  } catch {
    throw new CardError();
  }
}
