// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The guide's part on filling the second space: there in every language, between Second password
// and Hidden chats, with nothing that tells another space exists in the app, and opened from
// the Second password card, which every space shows the same.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const LANGS = ['en', 'el', 'de', 'es', 'fr', 'it', 'pt', 'sh'];

test('every guide has the part, after Second password and before Hidden chats, linking back', () => {
  for (const lang of LANGS) {
    const guide = read(`guide/${lang}.ts`);
    const second = guide.indexOf('{#second}');
    const fill = guide.indexOf('{#second-fill}');
    const hidden = guide.indexOf('{#hidden}');
    assert.ok(second > 0 && second < fill && fill < hidden, lang);
    const part = guide.slice(fill, hidden);
    assert.match(part, /\]\(#second\)/, lang);
    assert.equal((part.match(/^\d\. \*\*/gm) ?? []).length, 4, lang);
    assert.match(part, /\{~[^}]+\}/, `${lang}: the Collection line is not for Lite`);
  }
  for (const lang of LANGS) {
    assert.match(read(`assets/guide/${lang}.txt`), /\{#second-fill\}/, lang);
  }
});

test('the Second password card opens it, in every space alike', () => {
  const security = read('app/security.tsx');
  const card = security.slice(security.indexOf("t('Second password')"), security.indexOf('</Card>', security.indexOf("t('Second password')")));
  assert.match(card, /t\('How to make it look used'\)/);
  assert.match(card, /params: \{ id: 'second-fill' \}/);
  assert.doesNotMatch(card, /second(Set|On|Exists)|hasSecond/);
});
