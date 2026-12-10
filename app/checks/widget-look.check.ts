// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The widget's look (#153): what Appearance → Widget offers and draws (lib/widget-look.ts,
// components/widget-order.tsx) must be what the widget draws itself (modules/erevos-widget,
// WidgetLook.kt, ErevosWidget.kt): the same shapes, palettes, colours, layouts and glyphs, and five
// buttons with the Camera. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { COLOURS, FIRST_LOOK, LAYOUTS, PALETTES, SHAPES, WIDGET_BUTTONS, appGround, buttonColours, fitLook, isOrder, pale } from '../lib/widget-look';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const KT = 'modules/erevos-widget/android/src/main/java/expo/modules/erevoswidget/';
const look = read(`${KT}WidgetLook.kt`);
const widget = read(`${KT}ErevosWidget.kt`);

/** A Kotlin `listOf("a", "b")` after `name`, as its strings. */
function listAfter(source: string, name: string): string[] {
  const at = source.indexOf(name);
  assert.ok(at >= 0, name);
  const list = /listOf\(([^)]*)\)/.exec(source.slice(at));
  assert.ok(list, name);
  return [...list[1].matchAll(/"([^"]*)"/g)].map((m) => m[1]);
}

/** A Kotlin `mapOf("key" to listOf(...), …)` after `name`, as key → strings. */
function mapAfter(source: string, name: string): Map<string, string[]> {
  const at = source.indexOf(name);
  const body = source.slice(at, source.indexOf('\n    )', at));
  return new Map([...body.matchAll(/"(\w+)" to listOf\(([^)]*)\)/g)].map((m) => [m[1], [...m[2].matchAll(/"([^"]*)"/g)].map((s) => s[1])]));
}

test('the widget knows the same shapes and layouts as the Appearance screen', () => {
  assert.deepEqual([...listAfter(look, 'val SHAPES')].sort(), SHAPES.map((s) => s.id).sort());
  assert.deepEqual([...listAfter(look, 'val LAYOUTS')].sort(), LAYOUTS.map((l) => l.id).sort());
});

test('each palette has the same five pairs of colours on both sides', () => {
  const kt = mapAfter(look, 'val PALETTES');
  assert.deepEqual([...kt.keys()].sort(), PALETTES.map((p) => p.id).sort());
  for (const palette of PALETTES) {
    assert.equal(palette.colours.length, WIDGET_BUTTONS.length, palette.id);
    assert.deepEqual(kt.get(palette.id), palette.colours.flat(), palette.id);
  }
});

test('each colour of the widget has the same ground, words and icons on both sides', () => {
  const kt = mapAfter(look, 'val COLOURS');
  for (const colour of COLOURS) {
    if (colour.id === 'app' || colour.id === 'none') {
      assert.ok(look.includes(`"${colour.id}"`), colour.id);
      assert.equal(kt.has(colour.id), false, colour.id);
      continue;
    }
    assert.ok(colour.ground, colour.id);
    assert.deepEqual(kt.get(colour.id), [...colour.ground, colour.ink, colour.icon], colour.id);
  }
  assert.equal(kt.size, COLOURS.length - 2);
});

test('the first look is the widget as it was, dark, on both sides', () => {
  assert.deepEqual(FIRST_LOOK, { shape: 'filled', palette: 'mono', colour: 'dark', layout: 'bar' });
  assert.match(look, /val FIRST = WidgetLook\("filled", "mono", "dark", "bar"\)/);
});

test('a look from another app is put back to the first look, part by part', () => {
  assert.deepEqual(fitLook(null), FIRST_LOOK);
  assert.deepEqual(fitLook({ shape: 'circle', palette: 'nope', colour: 'pink', layout: 'stack' }), { shape: 'circle', palette: 'mono', colour: 'pink', layout: 'bar' });
  assert.deepEqual(fitLook({ shape: 'tile', palette: 'sea', colour: 'beige', layout: 'grid' }), { shape: 'tile', palette: 'sea', colour: 'dark', layout: 'grid' });
  // A widget resized on the home screen draws its ground again for its new size.
  assert.match(widget, /override fun onAppWidgetOptionsChanged\([^)]*\) \{\n    draw\(context, manager, intArrayOf\(id\)\)/);
  assert.deepEqual(fitLook({ shape: 'neon', palette: 'retro', colour: 'none', layout: 'dock' }), { shape: 'neon', palette: 'retro', colour: 'none', layout: 'dock' });
});

test('the icons take one colour for each button, or the widget\'s own in "mono"', () => {
  assert.deepEqual(buttonColours('rainbow', 4, '#FFFFFF'), ['#FF7AA8', '#E5487A']);
  assert.deepEqual(buttonColours('mono', 2, '#8FA8FF'), ['#8FA8FF', '#8FA8FF']);
  // A pale ground (pastel, ice) takes a dark glyph, a deep one a white one.
  assert.equal(pale('#FFE0B8'), true);
  assert.equal(pale('#6D5BD0'), false);
  assert.equal(pale('#F2FAF9FC'), true);
});

test('"As the app" follows the app\'s dark or light and its accent', () => {
  const dark = appGround(true, '#8B7CF6');
  const light = appGround(false, '#8B7CF6');
  assert.equal(dark.ink, '#FFFFFF');
  assert.equal(light.ink, '#1D1A24');
  assert.equal(light.icon, '#8B7CF6');
  assert.match(dark.ground[0], /^#EB[0-9A-F]{6}$/);
});

test('five buttons with the Camera, and an order kept before it gets the Camera last', () => {
  assert.deepEqual(WIDGET_BUTTONS, ['phone', 'sms', 'messages', 'contacts', 'camera']);
  assert.deepEqual(listAfter(widget, 'val BUTTONS'), WIDGET_BUTTONS);
  assert.equal(isOrder(['contacts', 'phone', 'sms', 'messages']), false);
  assert.equal(isOrder(['camera', 'contacts', 'phone', 'sms', 'messages']), true);
  assert.match(widget, /kept\.size == BUTTONS\.size - 1 && "camera" !in kept\) kept \+ "camera"/);
  // The Camera opens Erevos's camera, and shows only where there is one and the Collection is on.
  assert.match(widget, /"camera" -> "erevos:\/\/collection\?camera=1"/);
  assert.match(widget, /"camera" to "expo\.modules\.erevoscollection\.CameraOpenActivity"/);
  assert.match(widget, /getSharedPreferences\("erevos-icons-camera", Context\.MODE_PRIVATE\)\.getBoolean\("allowed", true\)/);
  // Each layout has a place for each of the five.
  for (const layout of ['erevos_widget', 'erevos_widget_grid']) {
    const xml = read(`modules/erevos-widget/android/src/main/res/layout/${layout}.xml`);
    for (let i = 0; i < WIDGET_BUTTONS.length; i++) assert.match(xml, new RegExp(`@\\+id/erevos_widget_slot${i}_icon"`), `${layout} ${i}`);
  }
});

test('the Appearance screen draws the widget\'s own glyphs, filled and as outlines', () => {
  const screen = read('components/widget-order.tsx');
  for (const button of WIDGET_BUTTONS) {
    const drawable = (name: string) => /android:pathData="([^"]*)"/.exec(read(`modules/erevos-widget/android/src/main/res/drawable/${name}.xml`))?.[1];
    const filled = drawable(`erevos_widget_${button}`);
    assert.ok(filled, button);
    assert.ok(screen.includes(`${button}: '${filled}'`), button);
    assert.equal(drawable(`erevos_widget_${button}_line`), filled, `${button} outline`);
  }
});

test('the Large layout says how many are new in every language, never who or what', () => {
  const words = widget.slice(widget.indexOf('private fun summaryWords'));
  for (const lang of ['el', 'de', 'es', 'fr', 'it', 'pt', 'sh']) assert.match(words, new RegExp(`"${lang}" -> listOf\\(("[^"]*", ){6}"[^"]*"\\)`), lang);
  assert.match(words, /else -> listOf\("1 new message", "%d new messages", "1 missed call", "%d missed calls", "1 new SMS", "%d new SMS", "Nothing new"\)/);
});
