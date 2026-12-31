// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// docs/promises.md: every promise names a file that is there and a check that is there, so the page
// cannot go on saying what nothing keeps or checks any more.

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../../', import.meta.url);
const page = readFileSync(new URL('docs/promises.md', root), 'utf8');
const rows = page.split('\n').filter((line) => line.startsWith('| ') && !line.startsWith('| Promise') && !line.startsWith('| ---'));

test('every promise names the code that keeps it and a check, and both are there', () => {
  assert.ok(rows.length >= 25);
  for (const row of rows) {
    const [, promise, code, check] = row.split(' | ').join('|').split('|').map((cell) => cell.trim());
    const kept = /^`([^`]+)`$/.exec(code)?.[1];
    const [, file, name] = /^`([^`]+)` “([^”]+)”$/.exec(check) ?? [];
    assert.ok(promise && kept && file && name, row);
    assert.ok(existsSync(new URL(kept, root)), `${promise}: no ${kept}`);
    const source = readFileSync(new URL(file, root), 'utf8');
    // In a check the name is a test's; in the core, a #[test] function's.
    const named = file.endsWith('.rs') ? source.includes(`fn ${name}()`) : source.replaceAll("\\'", "'").split('\n').some((line) => /^\s*(test|t)\(/.test(line) && line.includes(name));
    assert.ok(named, `${promise}: no check “${name}” in ${file}`);
    if (file.startsWith('app/checks/')) assert.ok(readFileSync(new URL('app/package.json', root), 'utf8').includes(file.slice(4)), `${file} is not run by npm run check`);
  }
});

test('it says that Erevos is not audited, and is found from the pages for reviewers', () => {
  assert.match(page, /\*\*not been audited\*\*/);
  for (const from of ['SECURITY.md', 'README.md', 'docs/security-review.md']) assert.match(readFileSync(new URL(from, root), 'utf8'), /promises\.md/, from);
});
