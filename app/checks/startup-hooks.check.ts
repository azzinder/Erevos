// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Each module runs the first time something uses it (metro.config.js), so a module that hooks into
// others as it loads must be run as Erevos starts (lib/startup-hooks.ts), or be one whose hooks
// matter only once it is used. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const src = (path: string) => readFileSync(new URL(path, root), 'utf8');

// What runs as a module loads: a call, a loop or a test at the start of a line.
const LOADS = /^(?:[a-zA-Z_][\w.?]*\(|if \(|void |for \(|try \{|\(async|\(\(\) =>)/m;

// Their hooks matter only once they are used: a table filled (qr, shamir), memory of what they
// show dropped (the Collection's players and screens), what they hold written as Erevos goes
// behind, the receiving's own task (lib/background.ts, run by what starts the receiving), the
// requests a relay was asked before the network changed (relay).
const LATER_FINE = new Set([
  'lib/background.ts',
  'lib/qr.ts',
  'lib/relay.ts',
  'lib/shamir.ts',
  'lib/collection-desk-player.ts',
  'components/collection-immich.tsx',
  // Small pictures it holds itself, dropped as the space locks: none before it ran.
  'components/home-card-kinds.tsx',
  'components/collection-tv.tsx',
  'components/sms-message.tsx',
  // Erevos's start itself, and screens that write out, as Erevos goes behind, only what was done on them.
  'app/_layout.tsx',
  'app/phone.tsx',
  'app/sms.tsx',
]);

function files(dir: string): string[] {
  return readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? entry.name === 'node_modules' || entry.name === 'android' || entry.name === 'ios'
        ? []
        : files(`${dir}/${entry.name}`)
      : /\.tsx?$/.test(entry.name) && !/\.(check|d)\.tsx?$/.test(entry.name)
        ? [`${dir}/${entry.name}`]
        : [],
  );
}

test('inline requires are on, with the startup hooks run as Erevos starts', () => {
  assert.match(src('metro.config.js'), /inlineRequires: true/);
  assert.match(src('app/_layout.tsx'), /^import '\.\.\/lib\/startup-hooks';$/m);
  assert.match(src('index.js'), /require\('\.\/lib\/startup-hooks'\)/);
});

test('every module that hooks in as it loads runs as Erevos starts', () => {
  const hooks = src('lib/startup-hooks.ts');
  const listed = new Set([...hooks.matchAll(/^import '(\.{1,2}\/[^']+)';$/gm)].map(([, path]) => new URL(path, new URL('lib/', root)).pathname));
  // A platform's own file (x.web.ts, x.native.ts) is run by the same import as x.
  const missing = ['lib', 'lock', 'components', 'theme', 'modules', 'app', 'guide']
    .flatMap(files)
    .filter((file) => LOADS.test(src(file)) && !LATER_FINE.has(file))
    .filter((file) => !listed.has(new URL(file.replace(/(\.(web|native|android|ios))?\.tsx?$/, ''), root).pathname));
  assert.deepEqual(missing, []);
});
