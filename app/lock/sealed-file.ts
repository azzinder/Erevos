// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { busy } from '../lib/busy';
import { decryptBytes, decryptText, encryptBytes, encryptText, randomBytes, sameBytes, toHex, utf8Decode, utf8Encode } from '../lib/crypto';
import { deleteFile, readBytes, readFile, writeBytes, writeFile } from '../lib/files';
import { unlockRead } from '../lib/unlock-drawn';

import { fileDamaged, fileSound } from './damaged-files';

import { SLOTS } from './slots';
import { notGone, copyKey, sameKey, type StoreKey } from '../lib/store-key';

// What is too large for the keystore and belongs to one space, or to its hidden chats, is kept in
// a file in the app's folder holding one sealed value per password slot for the spaces and one
// per slot for the hidden chats: at least SLOTS of each, the unused ones sealed with random keys.
// A space's value is sealed with the space's key (keys.ts), its hidden chats' value with their
// key (hidden.ts). Every value is padded with spaces to exactly `block` bytes, so a used value
// looks like an unused one. One file, rewritten whole, so neither the files there are nor when they
// last changed tell which spaces or hidden chats are in use, nor how much each holds.
//
// A value larger than that, unless the file is `fixed` (which refuses it), goes to pages: files of
// PAGE bytes named by a random id after PAGE_PREFIX, sealed with the same key, the same as the
// history's pages (history.ts) and lying among them. The value in the file then names its pages.
// So the pages tell how much the phone keeps in all, but not whose. A page never changes once
// written: a value saved again writes the pages that differ under new ids, then the file, and only
// then deletes the pages it no longer names. Values kept before there were pages, in whole blocks,
// are read as they are, and go to the new shape when next saved.
//
// Every space has POCKETS hidden chats, each with its own PIN (hidden.ts): the first is held as
// 'hidden', the others as 'hidden1', 'hidden2', … Each pocket has its value in every slot too.
//
// A space whose key changed (a new second password, or hidden chats set up again) finds its old
// value sealed with another key, and starts empty.

/** Hidden chats in every space, each opened with its own PIN. */
export const POCKETS = 4;

export type Holder = 'space' | 'hidden' | `hidden${number}`;

/** Where a space's hidden chats in `pocket` (0 to POCKETS - 1) keep their values. */
export const hiddenHolder = (pocket: number): Holder => (pocket ? `hidden${pocket}` : 'hidden');

export const HOLDERS: Holder[] = ['space', ...Array.from({ length: POCKETS }, (_, pocket) => hiddenHolder(pocket))];


export interface SealedFile<T> {
  /** A space's data, or its hidden chats', or an empty one when there is none sealed with `key`. */
  load(holder: Holder, space: number, key: StoreKey): Promise<T>;
  /** Replaces a space's data, or its hidden chats'. The others' values are kept as they are. */
  save(holder: Holder, space: number, key: StoreKey, data: T): Promise<void>;
  /** Whether a space's value, or its hidden chats', is sealed with `key`: not for a slot no one wrote, nor with no file. */
  opens(holder: Holder, space: number, key: StoreKey): Promise<boolean>;
  /** With `keep`: forgets every value kept open in memory, as a space locks (one slot's, or all). */
  forget(holder?: Holder, space?: number): void;
}

type Values = Record<Holder, string[]>;

/** The bytes of a page, and the start of the names of their files. */
export const PAGE = 16 * 1024;
export const PAGE_PREFIX = 'erevos-page-';
// What a value in pages says instead of itself: its pages' ids, one after another, and how many
// bytes the last one holds.
const PAGES = '~pages';
const LAST = '~last';
const ID_LENGTH = 24;
const newPageId = () => toHex(randomBytes(ID_LENGTH / 2));

type Paged = { ids: string[]; last: number };

function pagedOf(value: unknown): Paged | null {
  const v = value as Record<string, unknown> | null;
  if (!v || typeof v !== 'object' || typeof v[PAGES] !== 'string' || typeof v[LAST] !== 'number') return null;
  const all = v[PAGES] as string;
  if (all.length === 0 || all.length % ID_LENGTH !== 0 || !/^[0-9a-f]+$/.test(all)) return null;
  return { ids: all.match(new RegExp(`.{${ID_LENGTH}}`, 'g'))!, last: v[LAST] as number };
}

/** A value's pages could not all be read: it is not read as empty, which a save would then keep. */
// While a backup reads the app's files (backup.ts), pages no longer named are not deleted yet:
// a file it read earlier may still name them, and the backup must hold every page such a file
// names. They are deleted when the last backup reading lets go.
let holding = 0;
let held: string[] = [];

/** Keeps pages that are let go of from being deleted until the returned function is called. */
export function holdPages(): () => Promise<void> {
  holding++;
  let done = false;
  return async () => {
    if (done) return;
    done = true;
    holding--;
    if (holding > 0) return;
    const ids = held;
    held = [];
    for (const id of ids) await deleteFile(PAGE_PREFIX + id).catch(() => undefined);
  };
}

/** Deletes the pages `ids`, no longer named by anything, or, while pages are held, once they are let go. */
export async function letGoOfPages(ids: Iterable<string>): Promise<void> {
  if (holding > 0) {
    held.push(...ids);
    return;
  }
  for (const id of ids) await deleteFile(PAGE_PREFIX + id).catch(() => undefined);
}

export class DamagedValueError extends Error {
  constructor(name: string) {
    super(`${name}: a page of this value is missing or damaged`);
  }
}

/** The file is there and cannot be read: it is not read as empty, and nothing is saved over it (damaged-files.ts). */
export class DamagedFileError extends Error {
  constructor(name: string) {
    super(`${name}: this file is damaged and cannot be read`);
  }
}

/** The bytes `data` takes once sealed, before padding. */
export function sealedSize(data: unknown): number {
  return utf8Encode(JSON.stringify(data)).length;
}

export function sealedFile<T>({ name, empty, checked, block, fixed = false, keep = false, keepIf }: {
  name: string;
  empty: T;
  /** What was stored, with anything of the wrong shape left out. */
  checked: (value: unknown) => T;
  block: number;
  fixed?: boolean;
  /**
   * Keeps each slot's value as last read, while its sealed value in the file stays the same and the
   * same key asks: a large value read often (the Collection's index, #146) is then decrypted and
   * read only once, not again by each job that looks at it. The value is shared: whoever loads it
   * must not change it in place. Forgotten as it is written, and by `forget` as the space locks.
   */
  keep?: boolean;
  /** With `keep`: whether a slot may be kept now, as a load ends (a hidden place still open). */
  keepIf?: (holder: Holder, space: number) => boolean;
}): SealedFile<T> {
  function sealText(key: StoreKey, json: string): string {
    const bytes = utf8Encode(json).length;
    if (bytes > block) throw new Error(`${name}: ${bytes} bytes do not fit in ${block}`);
    return encryptText(key, json + ' '.repeat(block - bytes));
  }

  const fake = () => sealText(randomBytes(32), JSON.stringify(empty));

  // Each slot's pages as last read or written here, with what they hold: a page that would hold
  // the same again is kept, not written anew.
  const known = new Map<string, { key: StoreKey; ids: string[]; chunks: Uint8Array[] }>();
  const slotName = (holder: Holder, space: number) => `${holder}/${space}`;

  // The value a slot holds, or null when `key` does not open it. `took.ms` grows by how long
  // opening it kept Erevos busy (decrypting it, reading its text), the waits for its pages not
  // counted: for the log for testing (lib/unlock-drawn.ts, #220).
  async function open(holder: Holder, space: number, key: StoreKey, sealed: string, took: { ms: number }): Promise<{ value: unknown; paged: Paged | null } | null> {
    let value: unknown;
    let began = Date.now();
    try {
      value = busy('data', () => JSON.parse(decryptText(key, sealed)));
    } catch (error) {
      notGone(error);
      return null;
    }
    const paged = fixed ? null : pagedOf(value);
    took.ms += Date.now() - began;
    if (!paged) return { value, paged };
    const chunks: Uint8Array[] = [];
    for (const [i, id] of paged.ids.entries()) {
      const page = await readBytes(PAGE_PREFIX + id);
      began = Date.now();
      let bytes: Uint8Array;
      try {
        bytes = decryptBytes(key, page!);
      } catch (error) {
        notGone(error);
        throw new DamagedValueError(name);
      }
      if (bytes.length !== PAGE) throw new DamagedValueError(name);
      chunks.push(i === paged.ids.length - 1 ? bytes.slice(0, paged.last) : bytes);
      took.ms += Date.now() - began;
    }
    began = Date.now();
    known.set(slotName(holder, space), { key, ids: paged.ids, chunks });
    const all = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
    let at = 0;
    for (const chunk of chunks) {
      all.set(chunk, at);
      at += chunk.length;
    }
    try {
      const whole: unknown = busy('data', () => JSON.parse(utf8Decode(all)));
      took.ms += Date.now() - began;
      return { value: whole, paged };
    } catch {
      throw new DamagedValueError(name);
    }
  }

  // Seals `data` for a slot, writing the pages it needs. Returns the value for the file, and the
  // pages to delete once the file names the new ones.
  async function seal(holder: Holder, space: number, key: StoreKey, data: T, before: Paged | null): Promise<{ sealed: string; gone: string[] }> {
    const json = busy('data', () => JSON.stringify(data));
    const bytes = busy('data', () => utf8Encode(json));
    const gone = before?.ids ?? [];
    if (fixed || bytes.length <= block) {
      known.delete(slotName(holder, space));
      return { sealed: sealText(key, json), gone };
    }
    const kept = known.get(slotName(holder, space));
    const reusable = kept && sameKey(kept.key, key) && before ? kept : null;
    const ids: string[] = [];
    const chunks: Uint8Array[] = [];
    for (let at = 0; at < bytes.length; at += PAGE) {
      const chunk = bytes.slice(at, at + PAGE);
      const i = ids.length;
      const same = reusable && i < reusable.ids.length && before!.ids.includes(reusable.ids[i]) && sameBytes(reusable.chunks[i], chunk);
      if (same) {
        ids.push(reusable.ids[i]);
      } else {
        const id = newPageId();
        const page = new Uint8Array(PAGE).fill(0x20);
        page.set(chunk);
        await writeBytes(PAGE_PREFIX + id, encryptBytes(key, page));
        ids.push(id);
      }
      chunks.push(chunk);
    }
    known.set(slotName(holder, space), { key: copyKey(key), ids, chunks });
    const last = bytes.length - (ids.length - 1) * PAGE;
    return { sealed: sealText(key, JSON.stringify({ [PAGES]: ids.join(''), [LAST]: last })), gone: gone.filter((id) => !ids.includes(id)) };
  }

  /** The sealed values in the file, at least `count` (and SLOTS) of each, the added ones unused. */
  async function loadValues(count: number): Promise<Values> {
    const values = Object.fromEntries(HOLDERS.map((holder) => [holder, [] as string[]])) as Values;
    const raw = await readFile(name);
    // One there and empty is cut short too.
    if (raw !== null) {
      // A file that is there and is not what Erevos writes (cut short, as by the phone going off
      // while it was written, or changed) is not one to start again from: every space's and every
      // hidden chat's value is in it, and a save would put random ones in their place. It is
      // named as damaged, and whoever reads or saves is told (12-21 AI-assisted security review).
      let data: Partial<Values> | null = null;
      try {
        const parsed: unknown = busy('data', () => JSON.parse(raw));
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && HOLDERS.some((holder) => Array.isArray((parsed as Partial<Values>)[holder]))) data = parsed as Partial<Values>;
      } catch {
        // Not JSON: damaged.
      }
      if (!data) {
        fileDamaged(name);
        throw new DamagedFileError(name);
      }
      fileSound(name);
      const list = (v: unknown) => (Array.isArray(v) ? v.map((s) => (typeof s === 'string' ? s : fake())) : []);
      for (const holder of HOLDERS) values[holder] = list(data[holder]);
    }
    for (const holder of HOLDERS) {
      while (values[holder].length < Math.max(SLOTS, count)) values[holder].push(fake());
    }
    return values;
  }

  // Writes run one after another, each on what the one before it left, since a space's chat and
  // its hidden chats can both be open and write the same file.
  let writes: Promise<void> = Promise.resolve();

  // With `keep`, each slot's value as last read: by the sealed text it was read from, and the key.
  const kept = new Map<string, { sealed: string; key: StoreKey; value: T }>();
  // Counts each forget: a load that was under way while one came keeps nothing (FABLE! χ1b), as
  // the space may have locked, or the place closed, while it read.
  let forgets = 0;

  return {
    async load(holder, space, key) {
      const at = forgets;
      await writes.catch(() => undefined);
      const sealed = (await loadValues(space + 1))[holder][space];
      const slot = slotName(holder, space);
      const was = keep ? kept.get(slot) : undefined;
      if (was && was.sealed === sealed && sameKey(was.key, key)) return was.value;
      const took = { ms: 0 };
      const opened = await open(holder, space, key, sealed, took);
      const began = Date.now();
      const value = busy('data', () => checked(opened ? opened.value : empty));
      // How long reading it kept Erevos busy, counted right after a fast unlock for the log for
      // testing (lib/unlock-drawn.ts, #220): the space's own values only, by their file's name,
      // never a hidden chat's, whose reading must leave nothing there.
      if (holder === 'space') unlockRead(name, took.ms + Date.now() - began);
      // Kept only when this key opens it: what another key would see is the empty value.
      if (keep && opened && forgets === at && (keepIf?.(holder, space) ?? true)) kept.set(slot, { sealed, key: copyKey(key), value });
      return value;
    },
    forget(holder, space) {
      forgets += 1;
      if (holder === undefined) kept.clear();
      else kept.delete(slotName(holder, space ?? 0));
    },
    save(holder, space, key, data) {
      if (keep) kept.delete(slotName(holder, space));
      const run = writes
        .catch(() => undefined)
        .then(async () => {
          const values = await loadValues(space + 1);
          // What the slot names now, read only for its pages: the ones no longer named go after.
          let before: Paged | null = null;
          try {
            before = fixed ? null : pagedOf(JSON.parse(decryptText(key, values[holder][space])));
          } catch {
            // Not this key's: no pages of its own to let go of.
          }
          const { sealed, gone } = await seal(holder, space, key, data, before);
          values[holder][space] = sealed;
          if (keep) kept.delete(slotName(holder, space));
          await writeFile(name, busy('data', () => JSON.stringify(values)));
          await letGoOfPages(gone);
        });
      writes = run;
      return run;
    },
    async opens(holder, space, key) {
      await writes.catch(() => undefined);
      let sealed: string;
      try {
        sealed = (await loadValues(space + 1))[holder][space];
      } catch {
        // A damaged file opens with no key.
        return false;
      }
      try {
        decryptText(key, sealed);
        return true;
      } catch (error) {
        notGone(error);
        return false;
      }
    },
  };
}
