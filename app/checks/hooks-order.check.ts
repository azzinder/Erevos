// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Hooks above early returns (#154): a screen that returns early while something is not known yet
// (a group before its record is read, an SMS conversation before its number) and calls a hook below
// that return runs more hooks on the next draw, and React stops the app («Rendered more hooks than
// during the previous render»). This reads every screen and component and finds a hook called at the
// top of a component after an `if (…) return` there. A guard that cannot change while the app runs
// (the build has backups, the build has the phone part) is let be. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

// Guards whose answer is the same for the whole life of the app.
const FIXED = [/^  if \(!CAN_BACK_UP\)/, /^  if \(Platform\.OS !== 'android' \|\| !phoneReady\(\)\)/];

function tsxUnder(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.tsx'))
    .map((e) => join(e.parentPath, e.name));
}

function hooksAfterReturn(file: string): string[] {
  const lines = readFileSync(file, 'utf8').split('\n');
  const found: string[] = [];
  let component: string | null = null;
  let returned = 0;
  lines.forEach((line, i) => {
    const start = /^(?:export (?:default )?)?function ([A-Z]\w*|use[A-Z]\w*)\(/.exec(line);
    if (start) {
      component = start[1];
      returned = 0;
      return;
    }
    if (/^}/.test(line)) component = null;
    if (!component) return;
    if (!returned && /^  if \(/.test(line) && !FIXED.some((r) => r.test(line))) {
      // `if (…) return …;` on one line, or an `if (…) {` block that returns at its top.
      let returns = /\)\s*return\b/.test(line);
      if (/\{\s*$/.test(line)) for (let j = i + 1; !returns && j < lines.length && !/^  }/.test(lines[j]); j++) returns = /^    return\b/.test(lines[j]);
      if (returns) returned = i + 1;
    }
    if (returned && /^  (?:(?:const|let) [^=]+= )?use[A-Z]\w*\(/.test(line)) found.push(`${file}:${i + 1} ${component}: a hook after the return at line ${returned}`);
  });
  return found;
}

test('no component calls a hook after it may have returned early', () => {
  const files = ['app', 'components', 'lock', 'theme', 'lib'].flatMap((d) => {
    try {
      return tsxUnder(d);
    } catch {
      return [];
    }
  });
  assert.ok(files.length > 50, 'the screens are read');
  assert.deepEqual(files.flatMap(hooksAfterReturn), []);
});

test('the group screen makes its thread\'s rows and follows what it writes before it may return for a group not known yet', () => {
  const group = readFileSync('components/group-chat.tsx', 'utf8');
  // «New while away» is counted in its message list (components/message-list.tsx), from these.
  const hooks = ['const { rows, home: albumHome } = useMemo(', 'const theirs = useMemo(', 'if (came) list.current?.toNewest(true);'].map((hook) => group.indexOf(hook));
  const early = group.indexOf('  if (!info) {');
  assert.ok(early > 0);
  for (const hook of hooks) assert.ok(hook > 0 && hook < early);
});
