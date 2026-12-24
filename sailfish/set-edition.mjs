// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/**
 * Makes this folder build Erevos+ (`node set-edition.mjs plus`) instead of the plain Erevos, before
 * the RPM is built (build-web.sh runs it), as desktop/set-edition.mjs does for a computer: the
 * package, its program and its helper, its D-Bus names, its notices' categories, its icon and its
 * words get Erevos+'s names, so that the two are apps of their own, installed side by side, each with
 * its own data (src/edition.h). `erevos` leaves everything as it is.
 */

import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const edition = process.argv[2];
if (edition !== 'plus' && edition !== 'erevos') throw new Error(`No such edition: ${edition}`);

const at = (name) => fileURLToPath(new URL(name, import.meta.url));
const isPlus = existsSync(at('rpm/erevos-plus.spec'));
if (edition === 'erevos') {
  if (isPlus) throw new Error('This folder builds Erevos+ already: git checkout and git clean it first.');
  process.exit(0);
}
if (isPlus) process.exit(0);

/** `text` with Erevos's names, of its files, its programs and D-Bus and for people, as Erevos+'s (and «server», its word for a relay). */
const plus = (text) =>
  text
    .replaceAll('https://github.com/azzinder/Erevos\n', 'https://github.com/azzinder/ErevosPlus\n')
    .replace(/\bapp\.erevos\b/g, 'app.erevos.plus')
    .replace(/(?<!app\.)\berevos\b/g, 'erevos-plus')
    .replace(/\bErevos\b(?!\+)/g, 'Erevos+')
    .replace(/\brelay\b/g, 'server');

/** Writes `file` for Erevos+, named as it names it: the new one first, so that a run cut short is finished by the next. */
function make(file) {
  if (!existsSync(at(file))) return;
  const named = plus(file);
  writeFileSync(at(named), plus(readFileSync(at(file), 'utf8')));
  if (named !== file) rmSync(at(file));
}

for (const file of [
  'erevos.desktop',
  'qml/erevos.qml',
  'qml/cover/CoverPage.qml',
  'data/app.erevos.service',
  'watch/data/app.erevos.watch.service',
  'watch/data/erevos-watch.service',
  'watch/data/x-erevos.message.conf',
  'watch/data/x-erevos.call.conf',
]) {
  make(file);
}

const pri = readFileSync(at('edition.pri'), 'utf8')
  .replace(/^EREVOS_PROGRAM = erevos$/m, 'EREVOS_PROGRAM = erevos-plus')
  .replace(/^EREVOS_SERVICE = app\.erevos$/m, 'EREVOS_SERVICE = app.erevos.plus');
writeFileSync(at('edition.pri'), pri);
// Last: it is what says all of it was done, should this be cut short.
make('rpm/erevos.spec');

console.log('The package is now Erevos+ (erevos-plus).');
