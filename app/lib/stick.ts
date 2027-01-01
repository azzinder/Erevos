// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { chunkPlan, FileDamagedError, openChunk, type FileOffer, type Source } from './attachments';
import { fromHex, toHex } from './crypto';
import { holdChunks, releaseChunks } from './pending-chunks';
import { sha256Stream } from './sha256-stream';
import { CHUNK_SIZES, deleteChunks, newFileId, saveChunk, type FileRef } from '../lock/attachment-files';
import { t } from './i18n';

// Messages in a file carried by hand (#306), on a USB stick or a memory card (lib/stick-chats.ts
// writes and opens it, app/stick.tsx shows it): what waits for one contact, each message in the same
// end-to-end encrypted packets a server would have carried, and the photos and files they name in
// the same encrypted chunks. Nothing in it is in plain words and nothing new is sealed for it.
// Whoever finds it cannot read it, but sees that it is from Erevos, how many messages and files it
// holds and how large they are, and, of a chat not answered yet, the keys that start it, as on paper
// (lib/paper.ts, docs/protocol.md §6). It does not say for whom it is.
//
//   0  'E' 'U'
//   2  VERSION
//   3  records, one after the other: what it is (1 byte), its length (4 bytes, big-endian), its bytes
//        PACKET: a packet, in the order they were sealed
//        CHUNK: the transfer its message names it by (`str`, 8 bytes), which chunk (4), the chunk as encrypted
//        END: the SHA-256 of everything before this record; nothing follows it
//
// A stick pulled out too soon leaves a file cut short, and one kept long may lose a bit. Opening a
// message spends its key, so the whole file is read and its hash compared before any is opened: of
// one that is not whole nothing is opened, and it can be written again.

const MAGIC = [0x45, 0x55];
const VERSION = 1;
const PACKET = 1;
const CHUNK = 2;
const END = 3;
const HEADER = 5;
const CHUNK_HEADER = 12;
const HASH = 32;

/** The most bytes of a packet: more than the largest message takes. */
const PACKET_MOST = 64 * 1024;
/** The most packets one file may hold: more than is ever written to one (lib/stick-chats.ts). */
const PACKETS_MOST = 2000;
/** The largest such file: under the 4 GB a stick formatted as FAT32 takes, and what a phone copies in a while. */
export const MAX_STICK = 2 * 1000 * 1000 * 1000;
// Read this much at a time: many small records, one ask of the phone or the desktop app.
const WINDOW = 2 * 1024 * 1024;

/** A file that is not one of these (`not`), made by a newer Erevos (`newer`), or cut short or damaged (`broken`). */
export class StickError extends Error {
  readonly why: 'not' | 'newer' | 'broken';

  constructor(why: 'not' | 'newer' | 'broken') {
    super(
      why === 'newer'
        ? t('That file was made by a newer version. Update, then open it again.')
        : why === 'broken'
          ? t('The file is not whole: the stick was pulled out too soon, or it is damaged. Nothing was opened. Ask for it to be written again.')
          : t('That is not a file with messages.'),
    );
    this.why = why;
  }
}

function record(kind: number, ...parts: Uint8Array[]): Uint8Array {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(HEADER + length);
  out[0] = kind;
  new DataView(out.buffer).setUint32(1, length);
  let at = HEADER;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

export type Carried = { packet: Uint8Array } | { str: string; index: number; chunk: Uint8Array };

/** The bytes the file takes for a packet, or for a file's chunks. */
export const packetTakes = (packet: number) => HEADER + packet;
export const chunksTake = ({ chunk, count }: { chunk: number; count: number }) => (HEADER + CHUNK_HEADER + chunk) * count;

/** The file, a piece at a time, of what `carried` gives: its end only once all of it was given. */
export async function* stickOf(carried: AsyncIterable<Carried> | Iterable<Carried>): AsyncGenerator<Uint8Array> {
  const hash = sha256Stream();
  const out = (bytes: Uint8Array) => {
    hash.update(bytes);
    return bytes;
  };
  yield out(Uint8Array.from([...MAGIC, VERSION]));
  for await (const one of carried) {
    if ('packet' in one) {
      if (one.packet.length === 0 || one.packet.length > PACKET_MOST) throw new Error('a packet of no size for a file');
      yield out(record(PACKET, one.packet));
    } else {
      const head = new Uint8Array(CHUNK_HEADER);
      head.set(fromHex(one.str));
      new DataView(head.buffer).setUint32(8, one.index);
      yield out(record(CHUNK, head, one.chunk));
    }
  }
  yield record(END, fromHex(hash.digest()));
}

type Place = { at: number; length: number };
/** Where everything is in a file read whole: its packets in order, and each transfer's chunks by their number. */
export type StickIndex = { packets: Place[]; chunks: Map<string, Map<number, Place>> };

/**
 * Reads the whole file and compares its hash, before anything in it is opened. Throws StickError
 * for one that is not a file of these, or not whole. `progress`: how much was read, of how much.
 */
export async function readStick(source: Source, progress?: (read: number, of: number) => void): Promise<StickIndex> {
  const { size } = source;
  let held = new Uint8Array(0);
  let heldAt = 0;
  const bytes = async (at: number, length: number): Promise<Uint8Array> => {
    if (at + length > size) throw new StickError('broken');
    if (at < heldAt || at + length > heldAt + held.length) {
      const asked = Math.min(Math.max(length, WINDOW), size - at);
      const got = await source.read(at, asked);
      if (got.length !== asked) throw new StickError('broken');
      held = Uint8Array.from(got);
      heldAt = at;
      progress?.(at + asked, size);
    }
    return held.subarray(at - heldAt, at - heldAt + length);
  };
  if (size < MAGIC.length + 1) throw new StickError('not');
  const start = await bytes(0, MAGIC.length + 1);
  if (!MAGIC.every((byte, i) => start[i] === byte)) throw new StickError('not');
  if (start[2] > VERSION) throw new StickError('newer');
  if (start[2] !== VERSION) throw new StickError('not');
  if (size > MAX_STICK) throw new StickError('broken');
  const hash = sha256Stream();
  let ended = false;
  const end = () => {
    // Taken to its end whatever happens: the phone's own keeps its state until then.
    if (!ended) hash.digest();
    ended = true;
  };
  try {
    hash.update(start);
    const packets: Place[] = [];
    const chunks: StickIndex['chunks'] = new Map();
    for (let at = start.length; ; ) {
      const head = (await bytes(at, HEADER)).slice();
      const kind = head[0];
      const length = new DataView(head.buffer).getUint32(1);
      const body = at + HEADER;
      if (kind === END) {
        if (length !== HASH || body + HASH !== size) throw new StickError('broken');
        const said = toHex(await bytes(body, HASH));
        ended = true;
        if (hash.digest() !== said || packets.length === 0) throw new StickError('broken');
        return { packets, chunks };
      }
      if (kind === PACKET ? length === 0 || length > PACKET_MOST || packets.length >= PACKETS_MOST : kind !== CHUNK || !CHUNK_SIZES.includes(length - CHUNK_HEADER)) throw new StickError('broken');
      const all = await bytes(at, HEADER + length);
      hash.update(all);
      if (kind === PACKET) packets.push({ at: body, length });
      else {
        const str = toHex(all.subarray(HEADER, HEADER + 8));
        const index = new DataView(all.buffer, all.byteOffset + HEADER + 8, 4).getUint32(0);
        const of = chunks.get(str) ?? new Map<number, Place>();
        if (of.has(index)) throw new StickError('broken');
        of.set(index, { at: body + CHUNK_HEADER, length: length - CHUNK_HEADER });
        chunks.set(str, of);
      }
      at = body + length;
    }
  } finally {
    end();
  }
}

/** The bytes at a place of the file, all of them, or StickError: the stick may be gone by now. */
export async function takeFrom(source: Source, { at, length }: Place): Promise<Uint8Array> {
  const got = await source.read(at, length);
  if (got.length !== length) throw new StickError('broken');
  return got;
}

// The file being opened now: where the files its messages name are.
let open: { source: Source; index: StickIndex } | null = null;

/** While a file carried by hand is opened, the files its messages name are taken from it (carriedFile), until the function this gives is called. */
export function openingStick(source: Source, index: StickIndex): () => void {
  const mine = { source, index };
  open = mine;
  return () => {
    if (open === mine) open = null;
  };
}

/**
 * The file of a message in the file carried by hand that is being opened, kept on this phone, each
 * chunk opened with its key first. Null when it is not there, or not whole: nothing of it is kept
 * then. Erevos stopped in the middle, what was kept of it goes at the next start (lib/pending-chunks.ts).
 */
export async function carriedFile(offer: FileOffer): Promise<FileRef | null> {
  const now = open;
  const places = offer.via === 'straight' && offer.str ? now?.index.chunks.get(offer.str) : undefined;
  if (!now || !places) return null;
  const { chunk, count } = chunkPlan(offer.size);
  if (offer.chunk !== chunk || places.size !== count) return null;
  const id = newFileId();
  await holdChunks(id, count);
  try {
    const key = fromHex(offer.key);
    let size = 0;
    for (let i = 0; i < count; i++) {
      const place = places.get(i);
      if (!place) throw new FileDamagedError();
      const sealed = Uint8Array.from(await takeFrom(now.source, place));
      size += openChunk(key, i, sealed, chunk).length;
      await saveChunk(id, i, sealed);
    }
    if (size !== offer.size) throw new FileDamagedError();
  } catch {
    await deleteChunks(id, count).catch(() => undefined);
    await releaseChunks([id]).catch(() => undefined);
    return null;
  }
  await releaseChunks([id]).catch(() => undefined);
  const { relay: _relay, ids: _ids, via: _via, url: _url, x: _x, str: _str, ...meta } = offer;
  return { ...meta, id, count };
}

/** The name such a file gets: when it was written, never for whom. */
export function stickName(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `erevos-messages-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}.erevos-mail`;
}
