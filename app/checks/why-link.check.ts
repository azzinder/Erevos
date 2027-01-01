// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The small "Why?" on Tor, the safety number, Backups and Permissions (components/why-link.tsx):
// it shows the guide's own paragraph for that part (lib/guide.ts whyOf), in every language.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { GUIDE_LANGS, GUIDE_WHY, guideFor } from '../guide/index';
import { GUIDE_SOURCES } from '../guide/sources';
import { parseGuide, sectionAt, whyOf } from '../lib/guide';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const IDS = ['tor', 'safety', 'backup', 'permissions'] as const;

test('the paragraph that says why, of a section or of a heading inside one, without its label', () => {
  const sections = parseGuide(
    ['## One {#one}', '', 'What it is.', '', '**Why:** because of one.', '', '### Part {#part}', '', 'More.', '', '**Why:** so that **part** works.', '', '### Last {#last}', '', 'No reason given.', '', '## Two {#two}', '', '**Why:** two.'].join('\n'),
  );
  assert.deepEqual(whyOf(sections, 'one', '**Why:**'), { title: 'One', text: 'Because of one.' });
  assert.deepEqual(whyOf(sections, 'part', '**Why:**'), { title: 'Part', text: 'So that **part** works.' });
  // A heading's stops at the next heading; one with none has none, and so has an id that is not there.
  assert.equal(whyOf(sections, 'last', '**Why:**'), null);
  assert.equal(whyOf(sections, 'none', '**Why:**'), null);
  assert.equal(whyOf(sections, 'one', '**Warum:**'), null);
});

test('every language has its label, and as many such paragraphs as English', () => {
  const count = (lang: (typeof GUIDE_LANGS)[number]) => GUIDE_SOURCES[lang].split('\n').filter((line) => line.startsWith(`${GUIDE_WHY[lang]} `)).length;
  assert.ok(count('en') > 50);
  for (const lang of GUIDE_LANGS) assert.equal(count(lang), count('en'), lang);
});

test('each Why? has its paragraph in every language and edition, and its link opens that part', () => {
  for (const lang of GUIDE_LANGS) {
    for (const edition of ['plus', 'erevos', 'lite'] as const) {
      const sections = guideFor(lang, edition)!;
      for (const id of IDS) {
        const why = whyOf(sections, id, GUIDE_WHY[lang]);
        assert.ok(why && why.title && why.text.length > 80, `${lang} ${edition} ${id}`);
        assert.ok(!why.text.startsWith('**'), `${lang} ${id}`);
        assert.ok(sectionAt(sections, id) >= 0);
      }
    }
  }
  const el = guideFor('el', 'erevos')!;
  assert.equal(whyOf(el, 'safety', GUIDE_WHY.el)?.title, 'Ο αριθμός ασφαλείας');
  assert.match(whyOf(el, 'backup', GUIDE_WHY.el)?.text ?? '', /^Ένα τηλέφωνο χάνεται/);
});

test('the link: the guide’s words in the app’s language, nothing where there are none, and on the four screens', () => {
  const link = read('../components/why-link.tsx');
  assert.match(link, /const sections = useGuide\(lang\);\s*const why = sections \? whyOf\(sections, id, GUIDE_WHY\[lang\]\) : null;\s*if \(!why\) return null;/);
  assert.match(link, /<GuideText text=\{why\.text\} \/>/);
  assert.match(link, /router\.push\(\{ pathname: '\/guide\/\[id\]', params: \{ id \} \}\);/);
  assert.match(link, new RegExp(`export type WhyId = ${IDS.map((id) => `'${id}'`).join(' \\| ')};`));
  assert.match(read('../app/tor.tsx'), /<WhyLink id="tor" \/>/);
  assert.match(read('../app/permissions.tsx'), /<Text variant="title">\{t\('Permissions'\)\}<\/Text>\s*\{\/\*[^*]*\*\/\}\s*\{WEB \? null : <WhyLink id="permissions" \/>\}/);
  assert.match(read('../app/backup.tsx'), /<WhyLink id="backup" \/>\s*\{CAN_AUTO_BACKUP \? \(\s*<BackupHealthCard/);
  assert.match(read('../app/chat.tsx'), /show six pictures to compare\.'\)\}\s*<\/Text>\s*\)\}\s*<WhyLink id="safety" \/>/);
});
