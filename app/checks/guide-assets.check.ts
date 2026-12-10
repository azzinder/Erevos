// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Android and iOS apps read the guide from files (assets/guide/<lang>.txt), written from
// guide/<lang>.ts by scripts/guide-assets.mjs: each the same as its source, and none of the guide
// in their code; each language's words run only as asked for. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { GUIDE_LANGS } from '../guide/index';
import { GUIDE_SOURCES } from '../guide/sources';

const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('each guide file is its source as it is now (else run node scripts/guide-assets.mjs)', () => {
  for (const lang of GUIDE_LANGS) assert.equal(src(`assets/guide/${lang}.txt`), GUIDE_SOURCES[lang], lang);
});

test('the Android and iOS apps hold no guide in their code, and read every language from its file', () => {
  const native = src('guide/sources.native.ts');
  assert.doesNotMatch(native, /from '\.\/(de|el|en|es|fr|it|pt|sh)'/);
  for (const lang of GUIDE_LANGS) assert.match(native, new RegExp(`require\\('\\.\\./assets/guide/${lang}\\.txt'\\)`));
  assert.doesNotMatch(src('guide/index.ts'), /from '\.\/(de|el|en|es|fr|it|pt|sh)'/);
  assert.match(src('metro.config.js'), /assetExts\.push\('txt'\)/);
});

test('each language is run only as it is asked for', () => {
  assert.match(src('lib/i18n.ts'), /get el\(\) \{\n\s+return EL;/);
  assert.match(src('guide/sources.ts'), /get el\(\) \{\n\s+return el;/);
});
