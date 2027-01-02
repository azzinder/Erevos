// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The quick note widget (#311, modules/erevos-widget NoteWidget.kt): its tap opens an empty note,
// behind the password, a second time too, and never over a note being written; it shows no note;
// and its Kotlin, its manifest and its resources name the same things.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { linkMove, linkOnce, linkParts, ONLY_SCREENS } from '../lib/open-link';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const MAIN = 'modules/erevos-widget/android/src/main/';
const kt = read(`${MAIN}java/expo/modules/erevoswidget/NoteWidget.kt`);
const first = read(`${MAIN}java/expo/modules/erevoswidget/ErevosWidget.kt`);

test('its link opens Chat with myself to write, also with it on top already', () => {
  const link = /LINK = "erevos:\/(\/[^"]+)"/.exec(kt)?.[1];
  assert.ok(link);
  assert.deepEqual(linkParts(link), { path: '/myself', params: { write: '1' } });
  assert.equal(linkMove(link, { path: '/', hidden: false }), 'push');
  assert.equal(linkMove(link, { path: '/myself', hidden: false }), 'params');
  // Not among what the SMS's or the Contacts' password opens alone.
  for (const only of Object.values(ONLY_SCREENS)) assert.equal(only.has('myself'), false);
});

test('taken once and let go, so a second press works; a note being written stays', () => {
  // Each press is its own; the one taken is not taken again when the screen is drawn again.
  const one = linkParts(linkOnce('/myself?write=1', 1)).params;
  const two = linkParts(linkOnce('/myself?write=1', 2)).params;
  assert.deepEqual(one, { write: '1', opened: '1' });
  assert.notDeepEqual(one, two);
  assert.equal(linkOnce('/myself?write=1&opened=1', 2), '/myself?write=1&opened=1');
  for (const other of ['/myself', '/myself?show=0123456789abcdef', '/collection?camera=1', '/?write=1']) assert.equal(linkOnce(other, 1), other);
  assert.match(read('app/_layout.tsx'), /const href = linkOnce\(/);
  assert.match(read('app/myself.tsx'), /write=\{params\.write === '1' \? \(params\.opened \?\? '1'\) : undefined\}/);
  const chat = read('components/myself-chat.tsx');
  const effect = chat.slice(chat.indexOf('if (!write || write === written) return;'), chat.indexOf('}, [write]);'));
  assert.match(effect, /setEditing\(\(was\) => was \?\? \{ id: null, text: '' \}\)/);
  assert.match(effect, /written = write;/);
});

test('it reads no note and no count, and no clock wakes it', () => {
  assert.equal(/myself-data|getInt\("|unread|IconNumbers|erevos-widget-counts/.test(kt), false);
  assert.match(read(`${MAIN}res/xml/erevos_note_widget_info.xml`), /updatePeriodMillis="0"/);
});

test('a button of its own, drawn again when the look or the language changes', () => {
  const code = Number(/CODE = (\d+)/.exec(kt)?.[1]);
  assert.ok(code > 10);
  assert.match(kt, /ErevosWidget\.opening\(context, LINK, CODE\)/);
  assert.match(first, /NoteWidget\.refreshAll\(context\)/);
});

test('the manifest, the resources and the Kotlin name the same', () => {
  const manifest = read(`${MAIN}AndroidManifest.xml`);
  assert.match(manifest, /erevoswidget\.NoteWidget"[\s\S]*?APPWIDGET_UPDATE[\s\S]*?@xml\/erevos_note_widget_info/);
  const layout = read(`${MAIN}res/layout/erevos_note_widget.xml`);
  for (const [, id] of kt.matchAll(/R\.id\.(\w+)/g)) assert.ok(layout.includes(`@+id/${id}"`), id);
  const everything = kt + layout + read(`${MAIN}res/xml/erevos_note_widget_info.xml`);
  for (const [, name] of everything.matchAll(/(?:R\.drawable\.|@drawable\/)(\w+)/g)) assert.ok(existsSync(new URL(`../${MAIN}res/drawable/${name}.xml`, import.meta.url)), name);
  for (const lang of ['', '-de', '-el', '-es', '-fr', '-it', '-pt']) {
    const strings = read(`${MAIN}res/values${lang}/strings.xml`);
    for (const name of ['name', 'description', 'words']) assert.match(strings, new RegExp(`name="erevos_note_widget_${name}">[^<]+<`), lang + name);
  }
});

test('its words in every language of Erevos', () => {
  for (const lang of ['el', 'de', 'es', 'fr', 'it', 'pt', 'sh']) assert.match(kt, new RegExp(`"${lang}" -> "[^"]+…"`), lang);
});
