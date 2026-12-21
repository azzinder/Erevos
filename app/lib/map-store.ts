// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { decryptText, encryptText, fromBase64, randomBytes, toBase64, toHex, utf8Encode } from './crypto';
import type { KeptMap, MapOffer } from './map-list';
import { CHUNK, fileKey, HEADER, MapSealError, newHeader, plainHeld, readHeader, SealedReader, sealedSize, sealFrom } from './map-seal';
import type { Http } from './net-http';
import { sha256Stream } from './sha256-stream';
import { MAP_LOOKS, type MapLook } from './vector-draw';

// The maps kept on the phone, encrypted (lib/map-seal.ts), one store for the whole device that
// every space reads, hidden places too, which never write to it. Its key is in the phone's secure
// store (the Android Keystore), read only while a space is open; the list of maps and the Tor
// choice are kept with a key made from it (maps.enc), and each map's file has a name by chance, so
// neither its name nor the list says which places the phone has. Design and FABLE!'s changes:
// review-7-0-0/2026-12-06-maps-encryption-design.md and -design-fable.md.

/** The files of the store, as the phone keeps them (lib/maps.ts), or a stand-in (checks). */
export type MapDisk = {
  names(): string[];
  exists(name: string): boolean;
  size(name: string): number;
  readText(name: string): string | null;
  /** Writes a whole file: to a file beside it, then put in its place. */
  writeText(name: string, text: string): void;
  readAt(name: string, at: number, length: number): Uint8Array | Promise<Uint8Array>;
  writeAt(name: string, at: number, bytes: Uint8Array): void;
  create(name: string): void;
  rename(from: string, to: string): void;
  remove(name: string): void;
};

/** Where the maps' key is kept: the phone's secure store, or a stand-in. */
export type MapKeys = { get(): Promise<string | null>; set(value: string): Promise<void>; remove(): Promise<void> };

/** A map kept: its file, when it was last used, whether the owner picked it, or until when the outing it came for goes. */
export type HeldMap = KeptMap & { file: string; used: number; picked: boolean; outing?: number };

// A download going on: of which map (its id, size and SHA-256, as offered), into which file.
type Part = { id: string; size: number; sha256: string; file: string; picked: boolean; outing?: number };

type State = { tor: boolean; maps: HeldMap[]; part: Part | null; look?: MapLook };

const LIST = 'maps.enc';
/** How often a map's last use is written: once a day at most. */
const USED_EVERY = 24 * 3600_000;
/** An outing's map not picked by the owner goes this long after the outing ended. */
export const OUTING_MAPS_KEPT = 30 * 24 * 3600_000;
/** How much of a map is fetched at a time: whole pieces. */
export const FETCH_PIECE = 256 * CHUNK;
/** A map not fetched in one go is checked in pieces of this size, the screen drawn between them. */
const CHECK_PIECE = 64 * CHUNK;

/** What came of a map (`got` of `of` bytes), and, once all came, how much of it was checked. */
export type MapProgress = (got: number, of: number, checked?: number) => void;
// Files of the maps from before they were encrypted (none was ever fetched: deleted, never read).
const PLAIN = /\.(pmtiles|json)$/;

export class MapKeyLostError extends Error {}
export class MapCheckError extends Error {}

const fresh = (): State => ({ tor: false, maps: [], part: null });

function stateOf(value: unknown): State {
  const v = value as Partial<State> | null;
  if (!v || typeof v !== 'object' || !Array.isArray(v.maps)) return fresh();
  const maps = v.maps.filter((m): m is HeldMap => !!m && typeof m.id === 'string' && typeof m.file === 'string' && /^[0-9a-f]{32}$/.test(m.file) && typeof m.size === 'number' && typeof m.used === 'number');
  const p = v.part;
  const part = p && typeof p.id === 'string' && typeof p.file === 'string' && /^[0-9a-f]{32}$/.test(p.file) && typeof p.size === 'number' && typeof p.sha256 === 'string' ? p : null;
  return { tor: v.tor === true, maps, part, look: v.look && MAP_LOOKS.includes(v.look) ? v.look : undefined };
}

export class MapStore {
  private master: Uint8Array | null = null;
  private state: State = fresh();
  private opened = false;
  private lost = false;
  private fetching: Promise<void> = Promise.resolve();
  private readonly listeners = new Set<() => void>();
  private readonly readers = new Map<string, SealedReader>();
  private readonly disk: MapDisk;
  private readonly keys: MapKeys;
  private readonly readOnly: () => boolean;

  /** `readOnly`: whether a hidden place is open now, which reads the maps and writes nothing. */
  constructor(disk: MapDisk, keys: MapKeys, readOnly: () => boolean) {
    this.disk = disk;
    this.keys = keys;
    this.readOnly = readOnly;
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private changed() {
    this.listeners.forEach((listener) => listener());
  }

  private listKey(): Uint8Array {
    return hkdf(sha256, this.master!, undefined, utf8Encode('erevos-maps-list-v1'), 32);
  }

  private save() {
    this.disk.writeText(LIST, encryptText(this.listKey(), JSON.stringify(this.state)));
  }

  /**
   * Opens the store, as a space opens: its key from the secure store (made the first time), and
   * the list. A key gone while maps were kept (the phone's Keystore let go of it) deletes them:
   * `keyLost` says so after. Files not in the list go, and those from before maps were encrypted.
   */
  async open(): Promise<void> {
    if (this.opened) return;
    // A read that fails is tried once more; failing again, the maps stay shut, never deleted for it.
    let saved: string | null;
    try {
      saved = await this.keys.get().catch(() => this.keys.get());
    } catch {
      return;
    }
    const write = !this.readOnly();
    if (saved) this.master = fromBase64(saved);
    else if (this.disk.exists(LIST)) {
      // Kept with a key that is no more: they cannot be read. Only a space that writes says so.
      if (!write) return;
      this.lost = true;
      for (const name of this.disk.names()) this.disk.remove(name);
      this.master = randomBytes(32);
      await this.keys.set(toBase64(this.master));
    } else {
      if (!write) return;
      this.master = randomBytes(32);
      await this.keys.set(toBase64(this.master));
    }
    const text = this.disk.readText(LIST);
    try {
      this.state = text ? stateOf(JSON.parse(decryptText(this.listKey(), text))) : fresh();
    } catch {
      this.state = fresh();
    }
    this.opened = true;
    if (write) {
      const known = new Set([LIST, ...this.state.maps.map((m) => `${m.file}.map`), ...(this.state.part ? [`${this.state.part.file}.part`] : [])]);
      for (const name of this.disk.names()) if (!known.has(name) || PLAIN.test(name)) this.disk.remove(name);
      this.state.maps = this.state.maps.filter((m) => this.disk.exists(`${m.file}.map`));
      if (this.state.part && !this.disk.exists(`${this.state.part.file}.part`)) this.state.part = null;
      if (text || this.state.maps.length > 0) this.save();
    }
    this.changed();
  }

  /** Lets go of the key and the list, as the space closes. */
  close(): void {
    this.master = null;
    this.state = fresh();
    this.opened = false;
    this.readers.clear();
    this.changed();
  }

  /** Whether the maps were deleted as their key was lost; read once. */
  keyLost(): boolean {
    const was = this.lost;
    this.lost = false;
    return was;
  }

  isOpen(): boolean {
    return this.opened;
  }

  kept(): HeldMap[] {
    return this.state.maps;
  }

  tor(): boolean {
    return this.state.tor;
  }

  /** How the maps look, as the owner chose (#259). */
  look(): MapLook {
    return this.state.look ?? 'standard';
  }

  setLook(look: MapLook): void {
    if (!this.opened || this.readOnly() || !MAP_LOOKS.includes(look)) return;
    this.state.look = look;
    this.save();
    this.changed();
  }

  setTor(on: boolean): void {
    if (!this.opened || this.readOnly()) return;
    this.state.tor = on;
    this.save();
    this.changed();
  }

  /** How much of a map a download cut short holds, or 0. */
  fetched(id: string): number {
    const part = this.state.part;
    if (!part || part.id !== id || !this.disk.exists(`${part.file}.part`)) return 0;
    return plainHeld(this.disk.size(`${part.file}.part`), part.size);
  }

  /**
   * Fetches a map, sealed as it comes, from where a download cut short stopped if it was of the
   * same map as now offered (its id, size and SHA-256), else from its start with a salt of its own;
   * then checks it is that map, and keeps it. `picked`: the owner asked for it, else it came for an
   * outing going until `outing`. `stopped` stops it between pieces. False when stopped.
   * `progress` says what came, then, while a map not fetched in one go is checked, how much of it is
   * (`checked`).
   */
  fetch(offer: MapOffer, http: Http, how: { picked: boolean; outing?: number }, progress?: MapProgress, stopped?: () => boolean): Promise<boolean> {
    // One at a time: there is one download cut short to go on from, so two at once would write
    // into each other's file.
    const run = this.fetching.then(() => this.fetchOne(offer, http, how, progress, stopped));
    this.fetching = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async fetchOne(offer: MapOffer, http: Http, how: { picked: boolean; outing?: number }, progress?: MapProgress, stopped?: () => boolean): Promise<boolean> {
    if (!this.opened || this.readOnly()) throw new MapKeyLostError('the maps are not open');
    // Fetched meanwhile, by a download before this one: kept as it is, picked if asked.
    const had = this.state.maps.find((m) => m.id === offer.id && m.size === offer.size && m.sha256 === offer.sha256);
    if (had && this.disk.exists(`${had.file}.map`)) {
      if (how.picked && !had.picked) {
        had.picked = true;
        delete had.outing;
        this.save();
        this.changed();
      } else if (!how.picked && how.outing) this.neededUntil(offer.id, how.outing);
      return true;
    }
    if (offer.size <= 0) throw new MapCheckError('no map');
    const same = this.state.part && this.state.part.id === offer.id && this.state.part.size === offer.size && this.state.part.sha256 === offer.sha256;
    if (!same) {
      if (this.state.part) this.disk.remove(`${this.state.part.file}.part`);
      const file = toHex(randomBytes(16));
      this.disk.create(`${file}.part`);
      this.disk.writeAt(`${file}.part`, 0, newHeader(offer.size));
      this.state.part = { id: offer.id, size: offer.size, sha256: offer.sha256, file, picked: how.picked, ...(how.outing ? { outing: how.outing } : {}) };
      this.save();
    } else if (how.picked && !this.state.part!.picked) {
      this.state.part = { ...this.state.part!, picked: true };
      this.save();
    }
    const part = this.state.part!;
    const name = `${part.file}.part`;
    const header = await this.disk.readAt(name, 0, HEADER);
    let key: Uint8Array;
    try {
      if (readHeader(header).size !== offer.size) throw new MapSealError('size');
      key = fileKey(this.master!, header, offer.id);
    } catch {
      this.drop();
      throw new MapCheckError('a download cut short that is not this map');
    }
    let got = plainHeld(this.disk.size(name), offer.size);
    progress?.(got, offer.size);
    // Fetched in one go, its SHA-256 is taken as it comes (#127): a map of a gigabyte read again
    // whole took an older phone many minutes, with the download showing done and nothing said.
    const hash = sha256Stream();
    const whole = got === 0;
    while (got < offer.size) {
      if (stopped?.()) return false;
      const end = Math.min(offer.size, got + FETCH_PIECE) - 1;
      const answer = await http('GET', offer.url, { Range: `bytes=${got}-${end}` }, undefined, FETCH_PIECE + 1024);
      if (answer.status !== 206 || answer.bytes.length !== end - got + 1) throw new Error(`HTTP ${answer.status}`);
      const { at, bytes } = sealFrom(key, offer.size, got, answer.bytes);
      this.disk.writeAt(name, at, bytes);
      if (whole) hash.update(answer.bytes);
      got += answer.bytes.length;
      progress?.(got, offer.size);
    }
    // Else the whole map, opened piece by piece as kept, must be the one the list says; stopped, it
    // is checked again from its start the next time.
    if (!whole) {
      const reader = new SealedReader((at, length) => this.disk.readAt(name, at, length), key, offer.size, 2);
      try {
        for (let at = 0; at < offer.size; at += CHECK_PIECE) {
          if (stopped?.()) return false;
          hash.update(await reader.bytes(at, CHECK_PIECE));
          progress?.(offer.size, offer.size, Math.min(offer.size, at + CHECK_PIECE));
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
        }
      } catch {
        this.drop();
        throw new MapCheckError('not the map the list says');
      }
    }
    if (hash.digest() !== offer.sha256 || this.disk.size(name) !== sealedSize(offer.size)) {
      this.drop();
      throw new MapCheckError('not the map the list says');
    }
    const was = this.state.maps.find((m) => m.id === offer.id);
    if (was) this.removeFile(was);
    this.disk.rename(name, `${part.file}.map`);
    const { url: _url, ...kept } = offer;
    const picked = part.picked || !!was?.picked;
    const outing = Math.max(part.outing ?? 0, was?.outing ?? 0);
    this.state.maps = [...this.state.maps.filter((m) => m.id !== offer.id), { ...kept, file: part.file, used: Date.now(), picked, ...(outing > 0 && !picked ? { outing } : {}) }];
    this.state.part = null;
    this.save();
    this.changed();
    return true;
  }

  /**
   * Keeps a map made on the phone (a piece of a country's, lib/map-area.ts): `bytes` in order, `size`
   * of them in all, sealed as they come, then kept as picked, its SHA-256 the one of what came. Not
   * gone on with when cut short: started again. False when stopped. One given by a phone nearby
   * (lib/outing-share.ts) comes with the SHA-256 it must have (`sha256`), and is kept for its outing
   * (`outing`, until when), as one fetched for an outing is.
   */
  keepMade(map: Omit<KeptMap, 'size' | 'sha256'>, size: number, bytes: AsyncIterable<Uint8Array>, progress?: MapProgress, stopped?: () => boolean, how: { sha256?: string; outing?: number } = {}): Promise<boolean> {
    const run = this.fetching.then(() => this.keepMadeNow(map, size, bytes, progress, stopped, how));
    this.fetching = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async keepMadeNow(map: Omit<KeptMap, 'size' | 'sha256'>, size: number, bytes: AsyncIterable<Uint8Array>, progress: MapProgress | undefined, stopped: (() => boolean) | undefined, how: { sha256?: string; outing?: number }): Promise<boolean> {
    if (!this.opened || this.readOnly()) throw new MapKeyLostError('the maps are not open');
    const file = toHex(randomBytes(16));
    const name = `${file}.made`;
    const header = newHeader(size);
    this.disk.create(name);
    this.disk.writeAt(name, 0, header);
    const key = fileKey(this.master!, header, map.id);
    const hash = sha256Stream();
    let got = 0;
    let held: Uint8Array[] = [];
    let heldSize = 0;
    const write = (last: boolean) => {
      const all = new Uint8Array(heldSize);
      let at = 0;
      for (const piece of held) {
        all.set(piece, at);
        at += piece.length;
      }
      // Whole pieces only, but at the end.
      const take = last ? all.length : all.length - (all.length % FETCH_PIECE);
      if (take === 0) return;
      const { at: where, bytes: sealed } = sealFrom(key, size, got, all.subarray(0, take));
      this.disk.writeAt(name, where, sealed);
      hash.update(all.subarray(0, take));
      got += take;
      held = take < all.length ? [all.slice(take)] : [];
      heldSize = all.length - take;
      progress?.(got, size);
    };
    try {
      for await (const piece of bytes) {
        if (stopped?.()) break;
        held.push(piece);
        heldSize += piece.length;
        if (got + heldSize > size) throw new MapCheckError('more than the map holds');
        if (heldSize >= FETCH_PIECE) write(false);
      }
      if (stopped?.()) {
        this.disk.remove(name);
        return false;
      }
      write(true);
      if (got !== size || this.disk.size(name) !== sealedSize(size)) throw new MapCheckError('not all of the map came');
    } catch (error) {
      this.disk.remove(name);
      throw error;
    }
    const sha256 = hash.digest();
    if (how.sha256 !== undefined && sha256 !== how.sha256) {
      this.disk.remove(name);
      throw new MapCheckError('not the map it said');
    }
    const was = this.state.maps.find((m) => m.id === map.id);
    if (was) this.removeFile(was);
    this.disk.rename(name, `${file}.map`);
    const outing = how.outing ?? 0;
    this.state.maps = [...this.state.maps.filter((m) => m.id !== map.id), { ...map, size, sha256, file, used: Date.now(), picked: outing <= 0, ...(outing > 0 ? { outing } : {}) }];
    this.save();
    this.changed();
    return true;
  }

  private drop() {
    if (this.state.part) this.disk.remove(`${this.state.part.file}.part`);
    this.state.part = null;
    this.save();
  }

  private removeFile(map: HeldMap) {
    this.readers.delete(map.id);
    if (this.disk.exists(`${map.file}.map`)) this.disk.remove(`${map.file}.map`);
  }

  /** Deletes a map, or what a download cut short fetched of it. Not while a hidden place is open. */
  delete(id: string): void {
    if (!this.opened || this.readOnly()) return;
    const map = this.state.maps.find((m) => m.id === id);
    if (map) this.removeFile(map);
    if (this.state.part?.id === id) this.disk.remove(`${this.state.part.file}.part`);
    this.state.maps = this.state.maps.filter((m) => m.id !== id);
    if (this.state.part?.id === id) this.state.part = null;
    this.save();
    this.changed();
  }

  /** A map an outing going until `until` needs, kept already: kept for it too. */
  neededUntil(id: string, until: number): void {
    const map = this.state.maps.find((m) => m.id === id);
    if (!map || map.picked || (map.outing ?? 0) >= until || this.readOnly()) return;
    map.outing = until;
    this.save();
  }

  /** Reads a kept map's bytes as they were; null when it is not kept, or does not open (then it goes, but in a hidden place). */
  async reader(id: string): Promise<SealedReader | null> {
    const map = this.state.maps.find((m) => m.id === id);
    if (!map || !this.master) return null;
    const now = Date.now();
    if (now - map.used >= USED_EVERY && !this.readOnly()) {
      map.used = now;
      this.save();
    }
    const held = this.readers.get(id);
    if (held) return held;
    const name = `${map.file}.map`;
    try {
      const header = await this.disk.readAt(name, 0, HEADER);
      if (readHeader(header).size !== map.size) throw new MapSealError('size');
      const reader = new SealedReader((at, length) => this.disk.readAt(name, at, length), fileKey(this.master, header, map.id), map.size);
      this.readers.set(id, reader);
      return reader;
    } catch {
      this.broken(id);
      return null;
    }
  }

  /** A map whose piece did not open: it goes, but never while a hidden place is open. */
  broken(id: string): void {
    this.delete(id);
  }

  /** Deletes the maps that came for an outing, unpicked, a month after it ended. Not in a hidden place. */
  clean(now = Date.now()): void {
    if (!this.opened || this.readOnly()) return;
    const old = this.state.maps.filter((m) => !m.picked && m.outing !== undefined && m.outing + OUTING_MAPS_KEPT < now);
    if (old.length === 0) return;
    for (const map of old) this.removeFile(map);
    this.state.maps = this.state.maps.filter((m) => !old.includes(m));
    this.save();
    this.changed();
  }

  /** The panic button: the key first, so what stays of the files on the phone never opens; then the files. */
  async wipe(): Promise<void> {
    this.master = null;
    await this.keys.remove().catch(() => undefined);
    for (const name of this.disk.names()) {
      try {
        this.disk.remove(name);
      } catch {
        // Wiped with the rest of Erevos's data.
      }
    }
    this.state = fresh();
    this.opened = false;
    this.readers.clear();
  }
}
