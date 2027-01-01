// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The app's folder holds thousands of files, a chunk of a chat's or the Collection's file each.
// Listing it asked the phone of each one, on the thread the screen answers on, and held the whole
// app still at every unlock (#299). What is held here, over a folder that counts what is asked of
// it: a list asks nothing of any one file, many files are not looked for one by one, and where the
// phone's own list of names fails the slow way still finds them.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { namesStarting, namesThere, type PhoneFolder } from '../lib/file-list';
import { DROP_PREFIX } from '../lock/camera-drop';

const DROP = `${DROP_PREFIX}${'0a'.repeat(16)}`;
const CHUNK = `erevos-attachment-${'1b'.repeat(16)}-`;
const chunks = Array.from({ length: 5000 }, (_, n) => `${CHUNK}${n}`);

/** A phone's folder with `files` and the folder `maps`, which counts each question about one file. */
function phone(files: string[], fails = false) {
  const asked = { each: 0, lists: 0 };
  const here = new Set(files);
  class File {
    readonly name: string;
    constructor(_folder: unknown, name: string) {
      asked.each++;
      this.name = name;
    }
    get exists() {
      asked.each++;
      return here.has(this.name);
    }
  }
  const document = { uri: 'file:///files/', list: () => [{ name: 'maps' }, ...files.map((name) => new File(null, name))] };
  const names = async (folder: string) => {
    asked.lists++;
    assert.equal(folder, 'file:///files/');
    if (fails) throw new Error('not here');
    return ['maps', ...files];
  };
  return { fs: { File, Paths: { document } } as unknown as PhoneFolder, names, asked };
}

test('the camera\'s notes are found among thousands of chunks with nothing asked of any file', async () => {
  const { fs, names, asked } = phone([...chunks, DROP, `${DROP}.new`]);
  assert.deepEqual(await namesStarting(fs, names, DROP_PREFIX), [DROP]);
  assert.deepEqual(asked, { each: 0, lists: 1 });
});

test('many files are looked for in one list, a few each on its own', async () => {
  const { fs, names, asked } = phone(chunks.slice(0, 4000));
  assert.equal((await namesThere(fs, names, chunks, CHUNK)).size, 4000);
  assert.deepEqual(asked, { each: 0, lists: 1 });
  assert.deepEqual([...(await namesThere(fs, names, [chunks[3999], chunks[4000]], CHUNK))], [chunks[3999]]);
  assert.equal(asked.lists, 1);
});

test('where the phone gives no names, the slow way finds the files, without the folders', async () => {
  const { fs, names } = phone([DROP, chunks[0], `${DROP}.new`], true);
  assert.deepEqual(await namesStarting(fs, names, ''), [DROP, chunks[0]]);
});

test('the app lists its folder only so', () => {
  const files = readFileSync(new URL('../lib/files.ts', import.meta.url), 'utf8');
  assert.ok(!/\.list\(\)/.test(files));
  assert.match(files, /if \(fs\) return namesStarting\(fs, phoneNames, prefix\);/);
  assert.match(files, /if \(fs\) return namesThere\(fs, phoneNames, names, prefix\);/);
  assert.match(files, /require\('expo-file-system\/legacy'\)[^;]*\.readDirectoryAsync\(folder\);/);
});
