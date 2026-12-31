// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { randomBytes, toHex } from '../lib/crypto';
import { deleteFile, listFiles, readBytes, writeBytes } from '../lib/files';

// The photos and files of messages, each in chunks in the app's folder, exactly as they went
// through the relay: encrypted with the file's own key (lib/attachments.ts). The key, the file's
// name and its size are kept only in the message (lock/history.ts), itself sealed in its space:
// without them a chunk is noise, and its name tells nothing. Deleting the message deletes its
// chunks. How many there are tells roughly how much the phone keeps, in all its spaces together.
//
// A photo can be a sticker made from a photo (lib/own-stickers.ts): small, and marked so in what it
// says of itself, which travels with it. An Erevos from before reads a file's fields one by one and
// leaves the mark out, so to it the sticker is a photo like any other. So is a photo hidden till
// tapped (`hidden`), which an Erevos from before shows as it is. A photo to see once (`once`) is
// hidden too, so that an Erevos from before that knows hidden photos at least blurs it. A file can be the imported chats
// a contact shared (`history`, lib/chat-share.ts): to an Erevos from before, a .json file like any other.

export type FileKind = 'photo' | 'file';

/** Where the chats a shared file holds were imported from, and how many messages they have together (lib/chat-share.ts). */
export type SharedMark = { from: ('telegram' | 'whatsapp' | 'viber')[]; count: number };

const SHARED_FROM: SharedMark['from'] = ['telegram', 'whatsapp', 'viber'];

/** The SharedMark a file says it has, or null when it says none that reads. */
export function readSharedMark(value: unknown): SharedMark | null {
  const v = value as { from?: unknown; count?: unknown } | null;
  if (!v || typeof v !== 'object' || !Array.isArray(v.from) || !Number.isSafeInteger(v.count) || (v.count as number) < 0) return null;
  const from = SHARED_FROM.filter((source) => (v.from as unknown[]).includes(source));
  return from.length > 0 ? { from, count: v.count as number } : null;
}

/**
 * What a file is: its name, type and size, for a photo how wide and high it is, whether it is a
 * sticker, whether it is hidden till tapped (`hidden`: blurred in the chat, whole once opened), whether
 * it is to see once (`once`, always hidden too: never shown in the chat, and let go of once seen,
 * lib/see-once.ts), and for a file, whether it is imported chats a contact shared (`history`).
 * `tb`: a photo's small preview (isThumb), which the chat shows blurred until the photo is here; it
 * goes inside the message, and is kept only until then (lock/history.ts). Never of a sticker, nor of
 * a photo that is hidden or to see once.
 * `al`: the photos sent together it is one of (isAlbumMark, lib/albums.ts). Never of those either.
 */
export type FileMeta = { name: string; mime: string; kind: FileKind; size: number; w?: number; h?: number; sticker?: true; hidden?: true; once?: true; history?: SharedMark; tb?: string; al?: string };

/** Whether `value` marks photos sent together: 8 random bytes in hex, the same on each of them. */
export const isAlbumMark = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{16}$/.test(value);

/** The longest small preview of a photo (FileMeta.tb), base64 letters: with it the message of a photo of a few chunks fits the third size the core pads one to (4096). */
export const MAX_THUMB = 1600;
const THUMB = /^\/9j\/[A-Za-z0-9+/]+={0,2}$/;

/** Whether `value` is a photo's small preview: a small JPEG, base64, as a link's picture is (lib/chat-parts.ts). */
export function isThumb(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_THUMB && THUMB.test(value);
}

/** The largest photo that goes as a sticker. */
export const MAX_STICKER = 100 * 1000;

/** Whether a photo can be a sticker: a JPEG or a PNG, and small. */
export function fitsSticker({ kind, mime, size }: Pick<FileMeta, 'kind' | 'mime' | 'size'>): boolean {
  return kind === 'photo' && (mime === 'image/jpeg' || mime === 'image/png') && size <= MAX_STICKER;
}

/**
 * Where a message's file is: the id of its chunks here, its key (hex), how big each chunk is and
 * how many there are. `from` is where to take them while they are still only on the relay: its
 * address and the chunks' ids there, hex, one after another.
 */
export type FileRef = FileMeta & { id: string; key: string; chunk: number; count: number; from?: FileFrom };

/**
 * Where a file waits until taken. On a relay: its address and the chunks' ids there, hex, one
 * after another. Through Nostr (`via`): `relay` is 'nostr' and the ids are those of its pieces,
 * which come in wraps (lib/nostr-pieces.ts); or 'blossom', where it is one encrypted blob on the
 * file server at `url`, whose hash is `x` (the one id is its first 24 bytes).
 */
export type FileFrom = { relay: string; ids: string; via?: 'nostr' | 'blossom'; url?: string; x?: string };

/** How big a piece is that goes in a Nostr wrap, sealed (a wrap carries 48 KB at most). */
export const NOSTR_PIECE = 32 * 1024;

export const PREFIX = 'erevos-file-';
const ID = /^[0-9a-f]{32}$/;
const KEY = /^[0-9a-f]{64}$/;
/**
 * Whether `ids` is chunk ids one after another, each 24 bytes in hex (48 marks): at least one, or
 * none too when `empty`. Not one regular expression of repeated groups: on Android (Hermes) each
 * repeat is a step deeper, and a big file's thousands of ids threw «Maximum regex stack depth».
 */
export function isIdList(ids: string, empty = false): boolean {
  return (ids.length > 0 || empty) && ids.length % 48 === 0 && /^[0-9a-f]*$/.test(ids);
}
export const CHUNK_SIZES = [64 * 1024, 256 * 1024, 1024 * 1024];
const MIME = /^[a-z0-9][a-z0-9.+-]*\/[a-z0-9][a-z0-9.+-]*$/;
/** The longest file name kept. */
export const MAX_FILE_NAME = 120;

const whole = (v: unknown, most: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= most;

/** A file name as it may be shown and saved: no folders, no control characters, not too long. */
export function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  // eslint-disable-next-line no-control-regex
  const clean = base.replace(/[\u0000-\u001f\u007f<>:"|?*]/g, '').trim().replace(/^\.+/, '');
  if (clean.length <= MAX_FILE_NAME) return clean || 'file';
  const dot = clean.lastIndexOf('.');
  const ending = dot > 0 && clean.length - dot <= 10 ? clean.slice(dot) : '';
  return clean.slice(0, MAX_FILE_NAME - ending.length) + ending;
}

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  heic: 'image/heic',
  pdf: 'application/pdf',
  txt: 'text/plain',
  zip: 'application/zip',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  opus: 'audio/ogg',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  odt: 'application/vnd.oasis.opendocument.text',
  ods: 'application/vnd.oasis.opendocument.spreadsheet',
};

/** The type a file's name ending says, for when the phone or computer does not say one. */
export function mimeOf(name: string): string {
  const ending = name.toLowerCase().split('.').pop() ?? '';
  return TYPES[ending] ?? 'application/octet-stream';
}

export function cleanMime(mime: unknown): string {
  return typeof mime === 'string' && mime.length <= 100 && MIME.test(mime.toLowerCase()) ? mime.toLowerCase() : 'application/octet-stream';
}

// A sound's type: a file of one may be a voice message to hear once (lib/see-once.ts).
const SOUND = /^audio\/[a-z0-9.+-]+$/;

/** Whether `value` is a well-formed FileMeta. */
export function isFileMeta(value: unknown): value is FileMeta {
  const v = value as Partial<FileMeta> | null;
  return (
    typeof v?.name === 'string' &&
    v.name === cleanFileName(v.name) &&
    typeof v.mime === 'string' &&
    v.mime === cleanMime(v.mime) &&
    (v.kind === 'photo' || v.kind === 'file') &&
    whole(v.size, Number.MAX_SAFE_INTEGER) &&
    (v.w === undefined || whole(v.w, 100_000)) &&
    (v.h === undefined || whole(v.h, 100_000)) &&
    (v.sticker === undefined || (v.sticker === true && fitsSticker(v as FileMeta))) &&
    (v.hidden === undefined || (v.hidden === true && v.kind === 'photo' && !v.sticker)) &&
    (v.once === undefined || (v.once === true && (v.hidden === true || (v.kind === 'file' && SOUND.test(v.mime) && v.history === undefined)))) &&
    (v.history === undefined || (v.kind === 'file' && readSharedMark(v.history) !== null)) &&
    (v.tb === undefined || (isThumb(v.tb) && v.kind === 'photo' && !v.sticker && !v.hidden && !v.once)) &&
    (v.al === undefined || (isAlbumMark(v.al) && v.kind === 'photo' && !v.sticker && !v.hidden && !v.once))
  );
}

/** The most chunks a file of a message has; the Collection's may have more (lock/collection-data.ts). */
export const MOST_CHUNKS = 1000;

/**
 * The most chunks a file of an imported chat has, one brought in here or one a contact shared
 * (lib/imports.ts MAX_IMPORTED_FILE, lib/chat-share.ts), as many as one of the Collection's: such
 * a file goes only with its chat, never as a message's.
 */
export const HISTORY_CHUNKS = 4096;

/** Whether `value` is a well-formed FileRef of `mostChunks` chunks at most. */
export function isFileRef(value: unknown, mostChunks = MOST_CHUNKS): value is FileRef {
  const v = value as Partial<FileRef> | null;
  if (!v || !isFileMeta(value) || typeof v.id !== 'string' || !ID.test(v.id) || typeof v.key !== 'string' || !KEY.test(v.key)) return false;
  if (!(CHUNK_SIZES.includes(v.chunk as number) || v.chunk === NOSTR_PIECE) || !whole(v.count, mostChunks) || v.count === 0) return false;
  if (v.from === undefined) return true;
  const from = v.from as Partial<FileFrom> | null;
  if (typeof from?.relay !== 'string' || typeof from.ids !== 'string' || !isIdList(from.ids) || from.ids.length !== 48 * v.count) return false;
  if (from.via === undefined) return true;
  if (from.via === 'nostr') return from.relay === 'nostr' && v.chunk === NOSTR_PIECE;
  return from.via === 'blossom' && from.relay === 'blossom' && typeof from.url === 'string' && /^https:\/\/\S+$/.test(from.url) && from.url.length <= 2048 && typeof from.x === 'string' && KEY.test(from.x) && from.ids === from.x.slice(0, 48);
}

export const newFileId = () => toHex(randomBytes(16));

const chunkName = (id: string, n: number) => `${PREFIX}${id}-${n}`;

export function saveChunk(id: string, n: number, sealed: Uint8Array): Promise<void> {
  return writeBytes(chunkName(id, n), sealed);
}

/** One chunk as it was kept, or null when it is gone. */
export function readChunk(id: string, n: number): Promise<Uint8Array | null> {
  return readBytes(chunkName(id, n));
}

/** Which chunks of the file `id` are here, by their place in it: from the folder's list, none read. */
export async function chunksHere(id: string): Promise<Set<number>> {
  const here = new Set<number>();
  if (!ID.test(id)) return here;
  const start = `${PREFIX}${id}-`;
  for (const name of await listFiles(start)) {
    const n = name.slice(start.length);
    if (/^\d+$/.test(n)) here.add(Number(n));
  }
  return here;
}

export async function deleteChunks(id: string, count: number): Promise<void> {
  if (!ID.test(id)) return;
  for (let n = 0; n < count; n++) await deleteFile(chunkName(id, n));
}

/** `name`, or `name (1)`, `name (2)`… before its ending, whichever is not in `taken`. */
export function freeName(name: string, taken: Set<string>): string {
  if (!taken.has(name)) return name;
  const dot = name.lastIndexOf('.');
  const [stem, ending] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
  for (let n = 1; ; n++) {
    const next = `${stem} (${n})${ending}`;
    if (!taken.has(next)) return next;
  }
}
