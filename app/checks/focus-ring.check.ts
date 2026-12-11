// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What the keyboard is on shows in the browser and the computer app (#138): a ring in the look's
// colour on :focus-visible, over the fields' own `outlineStyle: 'none'`, put in the page once.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { focusCss } from '../lib/focus-ring';

test('the ring is the look colour, on what the keyboard reached, over the fields that keep none', () => {
  const css = focusCss('#EC3013');
  assert.match(css, /^:focus-visible \{ outline: 2px solid #EC3013 !important;/m);
  assert.match(css, /input:focus-visible, textarea:focus-visible \{ outline: 2px solid #EC3013 !important;/);
  // Only :focus-visible: a mouse click on a button shows none.
  assert.doesNotMatch(css, /:focus[ ,{]/);
  // Nothing but a colour goes into the rules.
  assert.doesNotMatch(focusCss('red; } body { display: none'), /display/);
});

test('the app puts it in the page inside the look, once', () => {
  const layout = readFileSync(new URL('../app/_layout.tsx', import.meta.url), 'utf8');
  const theme = layout.slice(layout.indexOf('<ThemeProvider look={look}'), layout.indexOf('</ThemeProvider>'));
  assert.ok(theme.includes('<FocusRing />'));
  const ring = readFileSync(new URL('../components/focus-ring.tsx', import.meta.url), 'utf8');
  assert.match(ring, /if \(Platform\.OS !== 'web' \|\| typeof document === 'undefined'\) return;/);
  assert.match(ring, /document\.getElementById\(FOCUS_STYLE_ID\)/);
  assert.match(ring, /style\.textContent = focusCss\(colors\.primary, clear\);/);
});

test('Clear view: a double ring, dark inside and yellow around (Κ2)', () => {
  const css = focusCss('#EC3013', true);
  assert.match(css, /:focus-visible \{ outline: 3px solid #0D1B2E !important; outline-offset: 0 !important; box-shadow: 0 0 0 7px #FFD23F !important; \}/);
  assert.doesNotMatch(css, /#EC3013/);
});
