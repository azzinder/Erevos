// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { guideNamed } from '../lib/edition';
import { editionSource, parseGuide, parseInline } from '../lib/guide';

// Erevos asks for Erevos Help (help/) to be installed, so its guide says from where: one file for every
// edition, on the page of Erevos's stable release, and the page itself in case the file is not there.

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const PAGE = 'https://github.com/azzinder/erevos-releases/releases/latest';
const APK = 'erevos-help-android.apk';

/** The links of one guide, as its reader gets them. */
function links(lang: string, edition: 'erevos' | 'lite' | 'plus') {
  const source = /String\.raw`([\s\S]*)`|`([\s\S]*)`/.exec(read(`guide/${lang}.ts`))!;
  const text = (source[1] ?? source[2]).replace(/\\`/g, '`');
  return parseGuide(guideNamed(editionSource(text, edition), edition)).flatMap((section) =>
    [...JSON.stringify(section.blocks).matchAll(/\[[^\]]*\]\(https:[^)]*\)/g)].flatMap(([one]) => parseInline(one)),
  );
}

test('the guide links to the APK of Erevos Help and to its page, in every language and edition', () => {
  for (const lang of ['en', 'el', 'de', 'es', 'fr', 'it', 'pt', 'sh']) {
    for (const edition of ['erevos', 'lite', 'plus'] as const) {
      const all = links(lang, edition);
      assert.deepEqual(all.filter((one) => one.text === APK).map((one) => one.link), [`${PAGE}/download/${APK}`], `${lang} ${edition}`);
      const page = all.filter((one) => one.link === PAGE);
      assert.equal(page.length, 1, `${lang} ${edition}`);
      // It is Erevos's page in the other editions too: theirs does not carry the file.
      assert.match(page[0].text, /Erevos/);
      assert.doesNotMatch(page[0].text, /Erevos(\+| Lite)|[{}=]/, `${lang} ${edition}`);
    }
  }
});

test('the file the guide names is the one that is built', () => {
  assert.match(read('../.github/workflows/help-apk.yml'), new RegExp(`\\b${APK.replace(/\./g, '\\.')}\\b`));
});

test('Settings says where to look only where Erevos Help is missing, and starts no download', () => {
  const page = read('app/help.tsx');
  assert.match(page, /state === 'none' \? <Text [^\n]*Where to get it is in the user guide/);
  assert.doesNotMatch(page, /https:|openURL/);
});
