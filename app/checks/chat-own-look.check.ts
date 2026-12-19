// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #253: a chat screen that draws its own backdrop (ChatScreen, components/chat-look.tsx) is one the
// root layout leaves bare (OWN_LOOK, app/_layout.tsx). One left out gets the layout's backdrop
// around its own: with a transparent header, each pads the screen by the header's height, so the
// chat's name sits a quarter of the screen down and covers the first message.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const dir = new URL('../app/', import.meta.url);
const read = (file: string) => readFileSync(new URL(file, dir), 'utf8');

test('every screen that draws its own chat backdrop is left bare by the layout', () => {
  const layout = read('_layout.tsx');
  const set = /const OWN_LOOK = new Set\(\[([^\]]*)\]\)/.exec(layout);
  assert.ok(set, 'OWN_LOOK is in app/_layout.tsx');
  const own = new Set([...set[1].matchAll(/'([^']+)'/g)].map((m) => m[1]));
  // A screen with no header (home, which shows a chat in its pane on a computer) has no header to pad by.
  const bare = /const HEADERLESS = new Set\(\[([^\]]*)\]\)/.exec(layout);
  assert.ok(bare, 'HEADERLESS is in app/_layout.tsx');
  const headerless = new Set([...bare[1].matchAll(/'([^']+)'/g)].map((m) => m[1]));
  const screens = readdirSync(dir).filter((file) => file.endsWith('.tsx') && !file.startsWith('_'));
  const drawing = screens
    .filter((file) => /<(?:Msg)?ChatScreen\b/.test(read(file)))
    .map((file) => file.replace(/\.tsx$/, ''))
    .filter((name) => !headerless.has(name));
  assert.ok(drawing.includes('person-chat'), 'one chat per person draws its own backdrop');
  for (const name of drawing) assert.ok(own.has(name), `${name} draws its own backdrop, so it is in OWN_LOOK`);
});
