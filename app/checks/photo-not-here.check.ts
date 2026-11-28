// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A photo of a chat marked here whose chunks are not, as a backup or a move that came without them
// leaves it (components/attachment.tsx): read to show, it is found not here, and the bubble and the
// viewer say so, rather than «Opening the photo…» for ever; read from the component itself, as it
// draws only on a phone. And what it says, in every language.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const read = (file: string) => readFileSync(join(import.meta.dirname, '..', file), 'utf8');
const source = read('components/attachment.tsx');

// The text of `source` from the first `from` up to the next `to`.
const between = (from: string, to: string) => {
  const start = source.indexOf(from);
  assert.ok(start >= 0, from);
  const end = source.indexOf(to, start + from.length);
  assert.ok(end > start, to);
  return source.slice(start, end);
};

test('a photo read to show and not here is said to be not here, until it is', () => {
  const hook = between('export function useShownPhotos(', '/** Opens a chat');
  // Read: not here when nothing came (FileMissingError), here again once it is.
  assert.match(hook, /readFile\(ref\)\s*\n\s*\.then\(\(bytes\) => \{\s*\n\s*if \(showing > 0\) markNotHere\(ref\.id, !bytes\);/);
  // A file still coming is not read, so not said to be missing.
  assert.match(hook, /if \(ref\.from \|\| photosRef\.current\[ref\.id\] \|\| loading\.current\.has\(ref\.id\)\) continue;/);
  // Only ids, forgotten once no screen shows photos.
  assert.match(hook, /showing\+\+;[\s\S]*?showing--;\s*\n\s*if \(showing > 0\) return;\s*\n\s*for \(const id of \[\.\.\.notHere\]\) markNotHere\(id, false\);/);
  assert.match(source, /const notHere = new Set<string>\(\);/);
});

test('the bubble and the viewer say it, and the viewer offers nothing to save', () => {
  const bubble = between('export function Attachment(', '/**\n * The photos shown');
  assert.match(bubble, /const missing = usePhotoNotHere\(file\.kind === 'photo' && !file\.from && !uri \? file\.id : undefined\);/);
  assert.match(bubble, /\{status \?\? \(missing \? t\('Photo · not on this phone'\) : t\('Photo · tap to see it'\)\)\}/);
  const viewer = between('export function FileViewer(', '/**\n * A photo of a Matrix');
  assert.match(viewer, /const missing = usePhotoNotHere\(photo && !uri \? file\.id : undefined\);/);
  // Not «Opening the photo…» for ever: that it is not here, and what can be done, never a restore again.
  assert.match(viewer, /\) : missing \? \([\s\S]*?<View style=\{styles\.notHere\}>\s*\n\s*<Text[^>]*>\s*\n\s*\{t\('This photo is not on this phone\.'\)\}[\s\S]*?\{t\('It did not come with the backup or the move\. Whoever sent it can send it again\.'\)\}[\s\S]*?<\/View>\s*\n\s*\) : \(\s*\n\s*<Text[^>]*>\s*\n\s*\{t\('Opening the photo…'\)\}/);
  // Not here: only Close, as for a photo to see once.
  assert.match(viewer, /const tools = once \|\| missing \? \(\s*\n\s*<Row wrap style=\{styles\.viewerTools\}>\s*\n\s*<Button title=\{t\('Close'\)\}/);
});

test('every language says it', () => {
  for (const lang of ['de', 'el', 'es', 'fr', 'it', 'pt', 'sh']) {
    const words = read(`i18n/${lang}/chat.ts`);
    for (const key of ['Photo · not on this phone', 'This photo is not on this phone.', 'It did not come with the backup or the move. Whoever sent it can send it again.'])
      assert.ok(words.includes(`'${key}': '`), `${lang}: ${key}`);
  }
  assert.match(read('i18n/el/chat.ts'), /'This photo is not on this phone\.': 'Αυτή η φωτογραφία δεν είναι σε αυτό το τηλέφωνο\.'/);
  assert.match(read('i18n/el/chat.ts'), /'It did not come with the backup or the move\. Whoever sent it can send it again\.': 'Δεν την έφερε το αντίγραφο ασφαλείας ή η μεταφορά\. Όποιος την έστειλε μπορεί να τη στείλει ξανά\.'/);
});
