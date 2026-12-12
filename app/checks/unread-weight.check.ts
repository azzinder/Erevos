// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #181: the text of an unread chat in the list is in the style's heaviest letters, never lighter
// than its semibold (Nocturne's «bold» face is medium, FABLE! φ1).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { faceWeight, heaviestWeight } from '../lib/font-weight';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('the unread text takes a face never lighter than the semibold, in every style with its own', () => {
  assert.equal(faceWeight('Inter_500Medium'), 500);
  assert.equal(faceWeight('InterTight_800ExtraBold'), 800);
  assert.equal(heaviestWeight(null), '700');
  const sets = [...read('theme/fonts.ts').matchAll(/fonts: \{ regular: '(\w+)', semibold: '(\w+)', bold: '(\w+)' \}/g)].map(([, regular, semibold, bold]) => ({ regular, semibold, bold }));
  assert.ok(sets.length >= 4, 'every style with its own faces read');
  for (const fonts of sets) {
    const face = heaviestWeight(fonts) === '700' ? fonts.bold : fonts.semibold;
    assert.ok(faceWeight(face) >= faceWeight(fonts.semibold), `${face} not lighter than ${fonts.semibold}`);
    assert.ok(faceWeight(face) > faceWeight(fonts.regular));
  }
  assert.match(read('components/chat-row.tsx'), /previewUnread: \{\n\s+\.\.\.heaviestFont\(\),/);
});

test("#198: with the phone's own letters on Android a semibold is asked as bold, since its semibold reads as plain", () => {
  const ui = readFileSync(new URL('../components/ui.tsx', import.meta.url), 'utf8');
  assert.match(ui, /return weight === '600' \|\| weight === 600 \? '700' : weight;/);
  assert.match(ui, /letters === 'sans'\) return \{[^}]*fontWeight: Platform\.OS === 'android' \? androidWeight\(weight\) : weight \}/);
});
