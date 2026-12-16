// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A screen that comes into view again while its space is closing, as home does under the phone's own
// call screen once the space went behind the lock (149: «No space is open» closed the app and the call
// with it), reads nothing then instead of throwing: no focus effect asks for the open space bare.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('no focus effect asks for the open space bare as it starts', () => {
  const files = [...readdirSync(new URL('../app/', import.meta.url)).map((f) => `app/${f}`), ...readdirSync(new URL('../components/', import.meta.url)).map((f) => `components/${f}`)].filter((f) => f.endsWith('.tsx'));
  const bare: string[] = [];
  for (const file of files) {
    const lines = src(file).split('\n');
    lines.forEach((line, i) => {
      if (!line.includes('useFocusEffect(')) return;
      // Its first lines, before any work it starts: where it would ask.
      const start = lines.slice(i, i + 8).join('\n');
      if (/^\s*const \{[^}]*\} = currentSpace\(\);/m.test(start)) bare.push(`${file}:${i + 1}`);
    });
  }
  assert.deepEqual(bare, []);
  const home = src('app/index.tsx');
  assert.match(home, /const opened = openSpace\(\);\n\s+if \(!opened\) return \(\) => undefined;\n\s+let active = true;\n\s+const \{ space: current, key \} = opened;/);
  const sms = src('components/sms-home.tsx');
  assert.match(sms, /try \{\n\s+opened = currentSpace\(\);\n\s+\} catch \{\n\s+return \(\) => undefined;\n\s+\}/);
});
