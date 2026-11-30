// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Inflate } from 'fflate';

import { utf8Decode, utf8Encode } from './crypto';
import { lang, locale, t } from './i18n';
import { zipEntries, type ZipEntry } from './zip-source';

// Passes as Apple Wallet and FossWallet keep them, a boarding pass, a ticket, a coupon or a store
// card (.pkpass): a zip of pass.json, its pictures and its words in other languages, read here to
// show in the Collection (components/collection-pass.tsx). Nothing in it runs, and nothing it names
// is fetched: its pictures are its own, and the only request is the owner's Update, to the pass's
// own web service (lib/collection-pass.ts). A .pkpasses holds several passes, each a .pkpass.
// Every size is held small, so a damaged or hostile file costs little: the file itself, each file
// in it, and each as it is unpacked, stopped once it grows past what it said it holds. Its
// signature is not checked: the pass is shown as the file says, as a photo is. Self-contained
// besides the zip's directory (lib/zip-source.ts), so it runs under plain Node for checks.

export const PASS_MIME = 'application/vnd.apple.pkpass';
export const PASSES_MIME = 'application/vnd.apple.pkpasses';
/** The largest pass, or file of passes, read. */
export const MOST_PASS = 10 * 1024 * 1024;
const MOST_JSON = 512 * 1024;
const MOST_PICTURE = 1024 * 1024;
// All the pictures of a pass together, and all the passes of a .pkpasses together.
const MOST_PICTURES = 3 * 1024 * 1024;
const MOST_STRINGS = 256 * 1024;
const MOST_FILES = 300;
const MOST_FIELDS = 30;
const MOST_TEXT = 2000;
const MOST_MESSAGE = 4000;
/** How many passes a .pkpasses holds at most, as Apple Wallet takes them. */
export const MOST_PASSES = 10;
// How much of a file is unpacked at a time: at most about a thousand times as much comes out.
const PIECE = 16 * 1024;

/** A line of a pass: its label ('' for none) and its value, as the pass's language and the app's say them. */
export type PassField = { key: string; label: string; value: string };

/** A pass's barcode: its kind, its message, whether that goes as Latin-1 or UTF-8, and the text shown under it ('' for none). */
export type PassBarcode = { format: 'qr' | 'pdf417' | 'aztec' | 'code128'; message: string; encoding: 'latin1' | 'utf8'; alt: string };

/** The pictures of a pass, each a PNG, as it holds them: the larger (@2x) when it has one. */
export type PassPictures = Partial<Record<'logo' | 'icon' | 'strip' | 'thumbnail' | 'background' | 'footer', Uint8Array>>;

export type PassStyle = 'boardingPass' | 'coupon' | 'eventTicket' | 'generic' | 'storeCard';

/** A pass as the Collection shows it. */
export type Pass = {
  style: PassStyle;
  /** For a boarding pass, Apple's word for how one travels (PKTransitTypeAir…), else ''. */
  transit: string;
  typeId: string;
  serial: string;
  organization: string;
  description: string;
  logoText: string;
  /** Its colours as #rrggbb, null where it says none. */
  colors: { background: string | null; foreground: string | null; label: string | null };
  header: PassField[];
  primary: PassField[];
  secondary: PassField[];
  auxiliary: PassField[];
  back: PassField[];
  barcode: PassBarcode | null;
  /** When it is for, and when it ends (ms), null if it does not say; whether its issuer voided it. */
  relevant: number | null;
  expires: number | null;
  voided: boolean;
  pictures: PassPictures;
  /** Where its newest version is asked for, and the pass's own key for it; null when it has none (lib/collection-pass.ts). */
  update: { url: string; token: string } | null;
};

export class PassError extends Error {
  constructor(message?: string) {
    super(message ?? t('This file is not a pass Erevos can read.'));
    this.name = 'PassError';
  }
}

const ending = (name: string) => /\.([a-z0-9]+)$/i.exec(name.trim())?.[1]?.toLowerCase() ?? '';

/** Whether a file is a pass (.pkpass), by its name's ending or its type. */
export const isPassFile = (name: string, mime: string): boolean => ending(name) === 'pkpass' || mime.split(';')[0].trim().toLowerCase() === PASS_MIME;

/** Whether a file holds several passes (.pkpasses), by its name's ending or its type. */
export const isPassesFile = (name: string, mime: string): boolean => ending(name) === 'pkpasses' || mime.split(';')[0].trim().toLowerCase() === PASSES_MIME;

const u16 = (b: Uint8Array, at: number) => b[at] | (b[at + 1] << 8);
const u32 = (b: Uint8Array, at: number) => (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16)) + b[at + 3] * 0x1000000;

async function filesOf(zip: Uint8Array): Promise<ZipEntry[]> {
  if (zip.length > MOST_PASS) throw new PassError(t('The pass is larger than {n} MB, the most Erevos opens.', { n: MOST_PASS / (1024 * 1024) }));
  let entries: ZipEntry[];
  try {
    entries = await zipEntries({ size: zip.length, read: async (at, length) => zip.subarray(at, Math.min(zip.length, at + length)) });
  } catch {
    throw new PassError();
  }
  if (entries.length > MOST_FILES) throw new PassError();
  return entries;
}

// One file of the zip, unpacked: at most `most` bytes, and never more than it says it holds.
function unpack(zip: Uint8Array, entry: ZipEntry, most: number): Uint8Array {
  if (entry.size > most || (entry.method !== 0 && entry.method !== 8)) throw new PassError();
  const at = entry.offset;
  if (at + 30 > zip.length || u32(zip, at) !== 0x04034b50) throw new PassError();
  const start = at + 30 + u16(zip, at + 26) + u16(zip, at + 28);
  const end = start + entry.compressed;
  if (end > zip.length) throw new PassError();
  if (entry.method === 0) {
    if (entry.compressed !== entry.size) throw new PassError();
    return zip.slice(start, end);
  }
  const out = new Uint8Array(entry.size);
  let got = 0;
  let over = false;
  const inflate = new Inflate((chunk) => {
    if (over || got + chunk.length > out.length) {
      over = true;
      return;
    }
    out.set(chunk, got);
    got += chunk.length;
  });
  for (let from = start; from < end && !over; from += PIECE) {
    const to = Math.min(end, from + PIECE);
    try {
      inflate.push(zip.subarray(from, to), to >= end);
    } catch {
      throw new PassError();
    }
  }
  if (over || got !== out.length) throw new PassError();
  return out;
}

const clip = (value: unknown, most = MOST_TEXT): string => (typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').slice(0, most) : '');

function jsonOf(bytes: Uint8Array): Record<string, unknown> {
  const text = utf8Decode(bytes).replace(/^﻿/, '');
  for (const tried of [text, text.replace(/,(\s*[}\]])/g, '$1')]) {
    try {
      const value = JSON.parse(tried) as unknown;
      if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>;
    } catch {
      // Some issuers leave a comma before a closing bracket, which Wallet takes: tried again without.
    }
  }
  throw new PassError();
}

// A .strings file's text: UTF-16 as Apple's tools write it (with its byte order mark, or without
// one but with a zero byte after each Latin letter), else UTF-8.
function stringsText(bytes: Uint8Array): string {
  const utf16 = (from: number, little: boolean) => {
    let out = '';
    for (let i = from; i + 1 < bytes.length; i += 2) out += String.fromCharCode(little ? bytes[i] | (bytes[i + 1] << 8) : (bytes[i] << 8) | bytes[i + 1]);
    return out;
  };
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return utf16(2, true);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return utf16(2, false);
  if (bytes.length >= 2 && bytes[0] !== 0 && bytes[1] === 0) return utf16(0, true);
  if (bytes.length >= 2 && bytes[0] === 0 && bytes[1] !== 0) return utf16(0, false);
  return utf8Decode(bytes).replace(/^﻿/, '');
}

/** The words of a pass.strings file, by key: `"key" = "value";`, with its comments left out. */
export function passStrings(bytes: Uint8Array): Map<string, string> {
  const text = stringsText(bytes);
  const out = new Map<string, string>();
  let at = 0;
  const space = () => {
    for (;;) {
      while (at < text.length && /\s/.test(text[at])) at++;
      if (text.startsWith('/*', at)) {
        const close = text.indexOf('*/', at + 2);
        at = close < 0 ? text.length : close + 2;
      } else if (text.startsWith('//', at)) {
        const close = text.indexOf('\n', at);
        at = close < 0 ? text.length : close + 1;
      } else return;
    }
  };
  const quoted = (): string | null => {
    if (text[at] !== '"') return null;
    let s = '';
    for (at++; at < text.length; at++) {
      const c = text[at];
      if (c === '"') {
        at++;
        return s;
      }
      if (c !== '\\') {
        s += c;
        continue;
      }
      const next = text[++at];
      if (next === 'n') s += '\n';
      else if (next === 't') s += '\t';
      else if (next === 'r') s += '\r';
      else if ((next === 'U' || next === 'u') && /^[0-9a-fA-F]{4}$/.test(text.slice(at + 1, at + 5))) {
        s += String.fromCharCode(parseInt(text.slice(at + 1, at + 5), 16));
        at += 4;
      } else if (next !== undefined) s += next;
    }
    return null;
  };
  while (at < text.length && out.size < 5000) {
    space();
    if (at >= text.length) break;
    const key = quoted();
    space();
    if (key !== null && text[at] === '=') {
      at++;
      space();
      const value = quoted();
      space();
      if (value !== null && text[at] === ';') {
        at++;
        out.set(key, clip(value));
        continue;
      }
    }
    // Not as such a file is written: on from the next ';'.
    const next = text.indexOf(';', at + 1);
    if (next < 0) break;
    at = next + 1;
  }
  return out;
}

/** A pass's colour, "rgb(r, g, b)" as Apple writes it, or #rrggbb, as #rrggbb; null for anything else. */
export function passColor(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  const rgb = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*[\d.]+\s*)?\)$/i.exec(s);
  if (rgb) return `#${[rgb[1], rgb[2], rgb[3]].map((n) => Math.min(255, Number(n)).toString(16).padStart(2, '0')).join('')}`;
  const long = /^#([0-9a-f]{6})$/i.exec(s);
  if (long) return `#${long[1].toLowerCase()}`;
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  return short ? `#${short.slice(1).map((c) => c + c).join('').toLowerCase()}` : null;
}

// When a date of the pass is, in ms: an ISO 8601 date with its time and zone, as passes write them.
function timeOf(value: unknown): number | null {
  if (typeof value !== 'string' || value.length > 64) return null;
  const at = Date.parse(value);
  return Number.isFinite(at) ? at : null;
}

const DATE_STYLES: Record<string, Intl.DateTimeFormatOptions> = {
  PKDateStyleShort: { day: 'numeric', month: 'numeric', year: '2-digit' },
  PKDateStyleMedium: { day: 'numeric', month: 'short', year: 'numeric' },
  PKDateStyleLong: { day: 'numeric', month: 'long', year: 'numeric' },
  PKDateStyleFull: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
};
const TIME_STYLE: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };

// A field's value as words: its text in the app's language when the pass has it; a date in the
// style the pass asks for, in this phone's time zone, or as written where the pass says so
// (ignoresTimeZone); a number, an amount of money in its currency, or a percentage.
function valueOf(field: Record<string, unknown>, words: (text: string) => string, where: string | undefined): string {
  const v = field.value;
  try {
    if (typeof v === 'number' && Number.isFinite(v)) {
      const currency = typeof field.currencyCode === 'string' && /^[A-Z]{3}$/.test(field.currencyCode) ? field.currencyCode : '';
      if (currency) return v.toLocaleString(where, { style: 'currency', currency });
      if (field.numberStyle === 'PKNumberStylePercent') return v.toLocaleString(where, { style: 'percent' });
      return v.toLocaleString(where);
    }
    if (typeof v !== 'string') return '';
    const date = typeof field.dateStyle === 'string' ? DATE_STYLES[field.dateStyle] : undefined;
    const time = typeof field.timeStyle === 'string' && field.timeStyle !== 'PKDateStyleNone' && field.timeStyle in DATE_STYLES ? TIME_STYLE : undefined;
    const at = date || time ? timeOf(v) : null;
    if (at !== null) {
      const options: Intl.DateTimeFormatOptions = { ...date, ...time };
      if (field.ignoresTimeZone === true) {
        // As written: the time the string says, whatever its zone.
        const zone = /([+-])(\d{2}):?(\d{2})$/.exec(v);
        const shift = zone ? (zone[1] === '-' ? -1 : 1) * (Number(zone[2]) * 60 + Number(zone[3])) * 60_000 : 0;
        return new Date(at + shift).toLocaleString(where, { ...options, timeZone: 'UTC' });
      }
      return new Date(at).toLocaleString(where, options);
    }
    return clip(words(v));
  } catch {
    return typeof v === 'string' ? clip(v) : String(v ?? '');
  }
}

function fieldsOf(value: unknown, words: (text: string) => string, where: string | undefined): PassField[] {
  if (!Array.isArray(value)) return [];
  const out: PassField[] = [];
  for (const one of value.slice(0, MOST_FIELDS)) {
    if (!one || typeof one !== 'object') continue;
    const f = one as Record<string, unknown>;
    const text = valueOf(f, words, where);
    if (!text) continue;
    out.push({ key: clip(f.key, 200), label: typeof f.label === 'string' ? clip(words(f.label), 200) : '', value: text });
  }
  return out;
}

const FORMATS: Record<string, PassBarcode['format']> = {
  PKBarcodeFormatQR: 'qr',
  PKBarcodeFormatPDF417: 'pdf417',
  PKBarcodeFormatAztec: 'aztec',
  PKBarcodeFormatCode128: 'code128',
};

// The barcode shown: the first of `barcodes` (iOS 9 and later) of a kind drawn here, else the old
// `barcode`. Its message goes as Latin-1, as Apple's passes say it mostly, unless it says UTF-8,
// or holds a letter Latin-1 has not.
function barcodeOf(json: Record<string, unknown>): PassBarcode | null {
  const list = [...(Array.isArray(json.barcodes) ? json.barcodes : []), json.barcode];
  for (const one of list) {
    if (!one || typeof one !== 'object') continue;
    const b = one as Record<string, unknown>;
    const format = typeof b.format === 'string' ? FORMATS[b.format] : undefined;
    if (!format || typeof b.message !== 'string' || !b.message || b.message.length > MOST_MESSAGE) continue;
    const said = typeof b.messageEncoding === 'string' && /^utf-?8$/i.test(b.messageEncoding.trim()) ? 'utf8' : 'latin1';
    const encoding = said === 'latin1' && [...b.message].some((c) => (c.codePointAt(0) ?? 0) > 0xff) ? 'utf8' : said;
    return { format, message: b.message, encoding, alt: clip(b.altText, 200) };
  }
  return null;
}

/** A barcode's message as the bytes it holds: Latin-1, one byte a letter, or UTF-8. */
export function barcodeBytes(barcode: Pick<PassBarcode, 'message' | 'encoding'>): Uint8Array {
  if (barcode.encoding === 'utf8') return utf8Encode(barcode.message);
  return Uint8Array.from([...barcode.message], (c) => c.charCodeAt(0) & 0xff);
}

// Hosts a pass's web service is never asked at: an address by its numbers, or a name only a
// local network knows, so a pass cannot have Erevos knock on the owner's own network.
function plainHost(host: string): boolean {
  const name = host.replace(/:\d{1,5}$/, '').toLowerCase();
  if (name.startsWith('[') || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(name)) return false;
  if (name === 'localhost' || /\.(?:local|localhost|lan|internal|home\.arpa|home|intranet)$/.test(name) || !name.includes('.')) return false;
  return /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(name);
}

/**
 * Where a pass's newest version is asked for, and its key for it: its web service, https and a
 * host by its name (not an address by its numbers, nor a local network's), and its
 * authenticationToken, 16 to 512 printable characters, as Apple asks; null when it has none.
 */
export function passUpdateOf(json: Record<string, unknown>): { url: string; token: string } | null {
  const base = typeof json.webServiceURL === 'string' ? json.webServiceURL.trim() : '';
  const token = typeof json.authenticationToken === 'string' ? json.authenticationToken : '';
  const m = /^https:\/\/([^\s/?#@\\]+)(\/[^\s?#\\]*)?$/i.exec(base);
  if (!m || base.length > 2048 || !plainHost(m[1]) || !/^[\x21-\x7e]{16,512}$/.test(token)) return null;
  return { url: `https://${m[1].toLowerCase()}${(m[2] ?? '').replace(/\/+$/, '')}`, token };
}

/** The request for a pass's newest version, as Apple's web service for passes takes it; null when it has none. */
export function passUpdateRequest(pass: Pick<Pass, 'update' | 'typeId' | 'serial'>): { url: string; headers: Record<string, string> } | null {
  if (!pass.update) return null;
  return {
    url: `${pass.update.url}/v1/passes/${encodeURIComponent(pass.typeId)}/${encodeURIComponent(pass.serial)}`,
    headers: { Authorization: `ApplePass ${pass.update.token}`, Accept: `${PASS_MIME}, */*` },
  };
}

/** Whether two passes are the same one, by its issuer's type and serial number: what an update must keep. */
export const sameCard = (a: Pick<Pass, 'typeId' | 'serial'>, b: Pick<Pass, 'typeId' | 'serial'>): boolean => a.typeId === b.typeId && a.serial === b.serial;

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const isPng = (bytes: Uint8Array) => bytes.length > 8 && PNG.every((b, i) => bytes[i] === b);

// The languages a pass's words are taken in, best first: the app's, then English.
function languagesFor(app: string): string[] {
  const own = app === 'sh' ? ['sh', 'hr', 'sr', 'bs'] : [app];
  return [...own, 'en'];
}

/**
 * A pass (.pkpass) as the Collection shows it, in the app's language where the pass has its words.
 * Throws PassError for a file that is not one, or larger than any read.
 */
export async function readPass(zip: Uint8Array, app: string = lang()): Promise<Pass> {
  const entries = await filesOf(zip);
  const byName = new Map(entries.map((e) => [e.name, e]));
  const json = byName.get('pass.json');
  if (!json) throw new PassError();
  const data = jsonOf(unpack(zip, json, MOST_JSON));
  const style = (['boardingPass', 'coupon', 'eventTicket', 'storeCard', 'generic'] as const).find((s) => data[s] && typeof data[s] === 'object');
  const typeId = clip(data.passTypeIdentifier, 256);
  const serial = clip(data.serialNumber, 256);
  if (!style || !typeId || !serial) throw new PassError();

  // Its words in the app's language, else in English: folder "xx.lproj", or "xx-YY.lproj".
  const folders = [...new Set(entries.map((e) => /^([^/]+)\.lproj\//i.exec(e.name)?.[1]).filter((f): f is string => !!f))];
  const folder = languagesFor(app)
    .map((l) => folders.find((f) => f.toLowerCase() === l) ?? folders.find((f) => f.toLowerCase().startsWith(`${l}-`) || f.toLowerCase().startsWith(`${l}_`)))
    .find((f): f is string => !!f);
  let strings = new Map<string, string>();
  const stringsFile = folder ? entries.find((e) => e.name.toLowerCase() === `${folder.toLowerCase()}.lproj/pass.strings`) : undefined;
  if (stringsFile) {
    try {
      strings = passStrings(unpack(zip, stringsFile, MOST_STRINGS));
    } catch {
      // Words that cannot be read: the pass shows as it is written.
    }
  }
  const words = (text: string) => strings.get(text) ?? text;

  // A picture of its language's folder before its own; the larger first; those past MOST_PICTURES
  // all told left out.
  const pictures: PassPictures = {};
  let held = 0;
  for (const name of ['logo', 'icon', 'strip', 'thumbnail', 'background', 'footer'] as const) {
    const tries = [`${name}@2x.png`, `${name}.png`, `${name}@3x.png`];
    const paths = [...(folder ? tries.map((n) => `${folder}.lproj/${n}`) : []), ...tries];
    for (const path of paths) {
      const entry = byName.get(path);
      if (!entry || held + entry.size > MOST_PICTURES) continue;
      try {
        const bytes = unpack(zip, entry, MOST_PICTURE);
        if (isPng(bytes)) {
          pictures[name] = bytes;
          held += bytes.length;
          break;
        }
      } catch {
        // A picture that cannot be read is left out.
      }
    }
  }

  const where = locale();
  const body = data[style] as Record<string, unknown>;
  const transit = style === 'boardingPass' && typeof body.transitType === 'string' ? clip(body.transitType, 40) : '';
  return {
    style,
    transit,
    typeId,
    serial,
    organization: clip(words(clip(data.organizationName, 200)), 200),
    description: clip(words(clip(data.description, 500)), 500),
    logoText: clip(words(clip(data.logoText, 200)), 200),
    colors: { background: passColor(data.backgroundColor), foreground: passColor(data.foregroundColor), label: passColor(data.labelColor) },
    header: fieldsOf(body.headerFields, words, where),
    primary: fieldsOf(body.primaryFields, words, where),
    secondary: fieldsOf(body.secondaryFields, words, where),
    auxiliary: fieldsOf(body.auxiliaryFields, words, where),
    back: fieldsOf(body.backFields, words, where),
    barcode: barcodeOf(data),
    relevant: timeOf(data.relevantDate),
    expires: timeOf(data.expirationDate),
    voided: data.voided === true,
    pictures,
    update: passUpdateOf(data),
  };
}

/**
 * The passes a .pkpasses holds, each a .pkpass by its name, MOST_PASSES at most, MOST_PASS all
 * told. Throws PassError for a file that is not one.
 */
export async function readPasses(zip: Uint8Array): Promise<{ name: string; bytes: Uint8Array }[]> {
  const entries = (await filesOf(zip)).filter((e) => /\.pkpass$/i.test(e.name) && !e.name.split('/').some((part) => part.startsWith('.') || part === '__MACOSX'));
  if (entries.length === 0 || entries.length > MOST_PASSES || entries.reduce((all, e) => all + e.size, 0) > MOST_PASS) throw new PassError();
  return entries.map((e) => ({ name: clip(e.name.split('/').pop() ?? '', 200) || 'pass.pkpass', bytes: unpack(zip, e, MOST_PASS) }));
}

/** Whether a pass is past its end, or voided by its issuer, `now`. */
export const passOver = (pass: Pick<Pass, 'expires' | 'voided'>, now = Date.now()): boolean => pass.voided || (pass.expires !== null && pass.expires <= now);
