// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Notes from a Joplin export or Markdown, read a part at a time (lib/joplin.ts readMarkdownZipInParts,
// lib/notes-files.ts bringNotesFile): the same notes as read whole, how far it is told as it goes, Cancel
// heard between parts with nothing of the file kept, no more taken than there is room for, and the chat's
// strip with Cancel.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { zipSync } from 'fflate';

import { blobs, files } from './files-memory';
import { randomBytes, utf8Encode } from '../lib/crypto';
import { bytesSource } from '../lib/attachments';
import { bringNotesFile } from '../lib/notes-files';
import { NotesStopped, readMarkdownZip, readMarkdownZipInParts, ZIP_PART } from '../lib/joplin';
import { addNotes, loadNotes, MAX_NOTES, newNoteId, type NotesPlace } from '../lock/myself-data';

const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const place = (space = 0): NotesPlace => ({ holder: 'space', space, key: randomBytes(32) });

// A zip of `n` notes in two folders, every fifth with a file of `size` bytes beside it.
function vault(n: number, size: number): Uint8Array {
  const all: Record<string, Uint8Array> = {};
  for (let i = 0; i < n; i++) {
    const folder = i % 2 ? 'Work' : 'Home';
    const file = i % 5 === 0 ? `f${i}.bin` : null;
    all[`Vault/${folder}/note ${i}.md`] = utf8Encode(`---\ncreated: ${new Date(Date.UTC(2026, 0, 1) + i * 60_000).toISOString()}\n---\nline ${i}${file ? `\n[f](${file})` : ''}`);
    if (file) all[`Vault/${folder}/${file}`] = new Uint8Array(size).fill(i % 251);
  }
  return zipSync(all, { level: 1 });
}

test('read a part at a time: the same notes as read whole, how far it is told as it goes, up to the whole', async () => {
  const zip = vault(60, 1_500_000);
  const told: number[] = [];
  const parts = await readMarkdownZipInParts(zip, { progress: (part) => told.push(part) });
  const whole = readMarkdownZip(zip);
  assert.equal(parts.length, whole.length);
  assert.deepEqual(
    parts.map((n) => [n.at, n.text, n.folder, n.file?.name, n.file?.bytes.length]),
    whole.map((n) => [n.at, n.text, n.folder, n.file?.name, n.file?.bytes.length]),
  );
  // 12 files of 1.5 MB: more than one part, each larger than the last, the last the whole.
  assert.ok(told.length >= Math.floor((12 * 1_500_000) / ZIP_PART), `${told.length} parts`);
  assert.ok(told.every((part, i) => i === 0 || part > told[i - 1]));
  assert.equal(told[told.length - 1], 1);
});

test('a zip that says it opens to too much is refused read a part at a time too, nothing opened', async () => {
  const big = zipSync({ 'a.md': new Uint8Array(1000) });
  const view = new DataView(big.buffer, big.byteOffset);
  const dir = view.getUint32(big.length - 22 + 16, true);
  view.setUint32(dir + 24, 150_000_000, true);
  await assert.rejects(readMarkdownZipInParts(big), /Too large/);
  await assert.rejects(readMarkdownZipInParts(new Uint8Array([0x50, 0x4b, 1, 2, 3])), /Not a zip/);
});

test('Cancel: heard between parts, and nothing of the file stays, not its notes, not their files', async () => {
  files.clear();
  blobs.clear();
  const mine = place(7);
  const zip = vault(40, 900_000);
  const stop = new AbortController();
  let last = 0;
  await assert.rejects(
    bringNotesFile('vault.zip', bytesSource(zip), { place: mine, arm: false }, {
      signal: stop.signal,
      progress: (part) => {
        last = part;
        // Halfway through keeping the files.
        if (part > 0.7) stop.abort();
      },
    }),
    NotesStopped,
  );
  assert.ok(last > 0.7 && last < 1);
  assert.equal((await loadNotes(mine)).length, 0);
  assert.equal(blobs.size, 0, 'the files kept before Cancel are gone');
  // Not stopped: all of them, told up to the whole.
  let end = 0;
  const came = await bringNotesFile('vault.zip', bytesSource(zip), { place: mine, arm: false }, { progress: (part) => (end = part) });
  assert.deepEqual(came, { kept: 40, left: 0, full: 0 });
  assert.equal(end, 1);
});

test('no more taken than there is room for: the others not kept, their files never kept', async () => {
  files.clear();
  blobs.clear();
  const mine = place(8);
  await addNotes(mine, Array.from({ length: MAX_NOTES - 3 }, (_, i) => ({ id: newNoteId(), at: i + 1, text: `n${i}` })));
  const came = await bringNotesFile('vault.zip', bytesSource(vault(10, 1000)), { place: mine, arm: false });
  assert.deepEqual(came, { kept: 3, left: 0, full: 7 });
  assert.equal((await loadNotes(mine)).length, MAX_NOTES);
  // Notes 0, 1, 2 came; note 0's file only.
  assert.equal(blobs.size > 0, true);
  const kept = (await loadNotes(mine)).filter((n) => n.file);
  assert.equal(kept.length, 1);
});

test("the chat shows how far a file coming in is, with Cancel, and leaving the chat stops it", () => {
  const chat = src('components/myself-chat.tsx');
  assert.match(chat, /bringNotesFile\(picked\.name, picked\.source, where\.current, \{\s*signal: stop\.signal/);
  assert.match(chat, /t\('Bringing in notes: \{percent\}%'/);
  // Notes that did not fit are said as such, not as photos too large.
  assert.match(chat, /full > 0 \? plural\(full, '\{n\} note did not fit: there can be \{most\} notes at most\.'/);
  assert.match(chat, /onPress=\{\(\) => stopBringing\.current\?\.abort\(\)\}/);
  assert.match(chat, /useEffect\(\(\) => \(\) => stopBringing\.current\?\.abort\(\), \[\]\)/);
  assert.match(chat, /error instanceof NotesStopped\) say\(t\('Stopped\. Nothing of that file was brought in\.'\)\)/);
  const files = src('lib/notes-files.ts');
  assert.match(files, /readMarkdownZipInParts\(bytes, \{ signal,/);
  assert.doesNotMatch(files, /readMarkdownZip\(bytes\)/);
});
