// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Writes the user guide of each language (app/guide/<lang>.ts) as plain text, app/assets/guide/<lang>.txt,
// which the Android and iOS apps read as the guide opens (app/guide/sources.native.ts), so the guide
// is not in their code, and the APK keeps it compressed. Run after any change to the guide:
//   node scripts/guide-assets.mjs
// checks/guide-assets.check.ts says when it was not.
import { readFileSync, writeFileSync } from 'node:fs';

export const GUIDE_LANGS = ['el', 'en', 'de', 'es', 'fr', 'it', 'pt', 'sh'];

/** The guide's text in app/guide/<lang>.ts: its template literal, with its escapes undone. */
export function guideText(source) {
  const start = source.indexOf('export const guide = `');
  const end = source.lastIndexOf('`;');
  if (start < 0 || end < start) throw new Error('No guide in this file');
  const body = source.slice(start + 'export const guide = `'.length, end);
  if (body.includes('${')) throw new Error('The guide may not hold ${');
  return body.replace(/\\([`\\$])/g, '$1');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = new URL('../app/', import.meta.url);
  for (const lang of GUIDE_LANGS) {
    const text = guideText(readFileSync(new URL(`guide/${lang}.ts`, app), 'utf8'));
    writeFileSync(new URL(`assets/guide/${lang}.txt`, app), text);
  }
}
