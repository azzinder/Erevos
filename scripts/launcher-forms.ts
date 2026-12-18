// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Writes the drawn forms of the Phone's, the SMS's, the Camera's and the Contacts' launcher icons
// into their modules (app/lib/launcher-forms-android.ts): each form's vector layers, and its
// aliases in the module's manifest. Run from app/ after a change to app/lib/launcher-forms.ts:
//   node --import ./checks/register.mjs ../scripts/launcher-forms.ts

import { readFileSync, writeFileSync } from 'node:fs';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { FORM_ICONS } from '../app/lib/launcher-forms';
import { FORM_MODULES, formFiles, withFormAliases } from '../app/lib/launcher-forms-android';

const app = join(dirname(new URL(import.meta.url).pathname), '..', 'app');
let written = 0;
for (const [path, text] of Object.entries(formFiles())) {
  const file = join(app, path);
  mkdirSync(dirname(file), { recursive: true });
  let old = '';
  try {
    old = readFileSync(file, 'utf8');
  } catch {}
  if (old === text) continue;
  writeFileSync(file, text);
  written++;
}
for (const icon of FORM_ICONS) {
  const file = join(app, FORM_MODULES[icon].dir, 'android/src/main/AndroidManifest.xml');
  const old = readFileSync(file, 'utf8');
  const text = withFormAliases(old, icon);
  if (text === old) continue;
  writeFileSync(file, text);
  written++;
}
console.log(`launcher forms: ${written} files written`);
