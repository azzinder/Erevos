// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Papers photographed and sent as one PDF (lib/paper-pages.ts, PaperPage.kt): corners that stay a
// paper, a page of the right shape, and a PDF that opens and says nothing of who made it or when.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { isPage, jpegParts, moveCorner, nearestCorner, pageSize, pagesPdf, WHOLE_PAGE } from '../lib/paper-pages';

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
// A grey JPEG of 1 by 1 point.
const GREY = Uint8Array.from(Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==', 'base64'));

test('a corner moves with the finger, stays in the photo, and never turns the paper over', () => {
  assert.ok(isPage(WHOLE_PAGE));
  assert.deepEqual(moveCorner(WHOLE_PAGE, 0, 0.2, 0.1), [0.2, 0.1, 1, 0, 1, 1, 0, 1]);
  assert.deepEqual(moveCorner(WHOLE_PAGE, 0, -3, 0.1), [0, 0.1, 1, 0, 1, 1, 0, 1]);
  // Past the corner across: as it was.
  assert.equal(moveCorner(WHOLE_PAGE, 0, 1, 1), WHOLE_PAGE);
  assert.equal(isPage([0, 0, 1, 1, 1, 0, 0, 1]), false);
  assert.equal(isPage([0, 0, 1, 0, Number.NaN, 1, 0, 1]), false);
  assert.equal(nearestCorner(WHOLE_PAGE, 0.9, 0.2, 300, 400), 1);
});

test('a page is drawn in its paper’s shape, an A4 as one, and never larger than it has to be', () => {
  const a4 = pageSize(WHOLE_PAGE, 3000, 4100);
  assert.equal(a4.h, 2300);
  assert.ok(Math.abs(a4.h / a4.w - Math.SQRT2) < 0.01);
  assert.deepEqual(pageSize(WHOLE_PAGE, 800, 800), { w: 800, h: 800 });
  assert.deepEqual(pageSize([0, 0, 0.5, 0, 0.5, 1, 0, 1], 1000, 1500), { w: 500, h: 1500 });
});

test('the PDF has every page in order, its table points at each object, and it says no name, time or program', () => {
  assert.equal(jpegParts(GREY), 1);
  const pdf = pagesPdf([1, 2, 3].map(() => ({ jpeg: GREY, w: 1, h: 1, grey: true })));
  const text = Buffer.from(pdf).toString('latin1');
  assert.equal(text.match(/\/Type \/Page /g)?.length, 3);
  const table = Number(/startxref\n(\d+)/.exec(text)![1]);
  assert.equal(text.slice(table, table + 4), 'xref');
  text.slice(table).split('\n').slice(3, 14).forEach((line, i) => assert.ok(text.slice(Number(line.slice(0, 10))).startsWith(`${i + 1} 0 obj`)));
  for (const word of ['Producer', 'Creator', 'CreationDate', 'Author', 'Info', 'Erevos']) assert.ok(!text.includes(word), word);
});

test('a program of others opens it', { skip: !has('pdfinfo') }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pdf-'));
  try {
    writeFileSync(join(dir, 'a.pdf'), pagesPdf([{ jpeg: GREY, w: 1, h: 1, grey: true }, { jpeg: GREY, w: 1, h: 1, grey: true }]));
    assert.match(execFileSync('pdfinfo', [join(dir, 'a.pdf')], { encoding: 'utf8' }), /Pages:\s+2/);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('closed, locked or failed, no photo of the paper stays; nothing goes twice, and a page that fails says so', () => {
  const sheet = source('components/paper-scan.tsx');
  assert.match(sheet, /for \(const page of held\.current\.pages\) page\.photo\.drop\(\);\s*held\.current\.drawn\?\.drop\(\)/);
  assert.match(sheet, /if \(!alive\.current\) \{\s*photo\.drop\(\);\s*return null;/);
  assert.match(sheet, /title=\{t\('Send PDF'\)\} loading=\{busy === 'send'\} disabled=\{busy !== null\}/);
  assert.match(source('lib/paper-scan.ts'), /finally \{\s*page\.drop\(\)/);
  // What an Erevos closed in the middle left behind goes at the next start, as an edited photo does.
  assert.match(source('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/PaperPage.kt'), /"erevos-marked-\$\{PhotoMarks\.name\(\)\}\.jpg"/);
});

test('an edited photo or a cut video left by an Erevos closed in the middle goes as Erevos starts, before anything is unlocked, and none while it runs', () => {
  const swept = /if \(entry instanceof File && \/(.+?)\/\.test\(entry\.name\)\) entry\.delete\(\)/.exec(source('lib/photo-edit.ts'))![1];
  const made = [
    ['modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/PhotoMarks.kt', /cacheDir, "([^"$]+)/],
    ['modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/PaperPage.kt', /cacheDir, "([^"$]+)/],
    ['modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/VideoCut.kt', /cacheDir, "([^"$]+)/],
  ] as const;
  for (const [path, name] of made) assert.match(name.exec(source(path))![1], new RegExp(swept), path);
  assert.match(source('app/_layout.tsx'), /^clearChosen\(\);/m);
  assert.doesNotMatch(source('app/chat.tsx'), /clearChosen/);
});

function has(program: string): boolean {
  try {
    execFileSync('which', [program]);
    return true;
  } catch {
    return false;
  }
}
