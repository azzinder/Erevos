// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The forms of the Phone's, the SMS's, the Camera's and the Contacts' launcher icons
// (lib/launcher-forms.ts): every form in every colour has its alias in the module's manifest and
// its pictures, the modules hold what scripts/launcher-forms.ts writes, and the forms keep the
// colours of the modules' own background layers.

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { DRAWN_FORMS, FORM_BACKGROUNDS, FORM_COLORS, FORM_ICONS, formShapes, LAUNCHER_FORMS, mix, ownGround, touchOf } from '../lib/launcher-forms';
import { formForeground } from '../lib/launcher-forms-android';
import { FORM_MODULES, formAlias, formAliases, formFiles, formPicture } from '../lib/launcher-forms-android';

const app = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, app), 'utf8');
const FIRST = { phone: 'green', sms: 'blue', contacts: 'violet', camera: 'orange' } as const;

test('the modules hold the forms as written', () => {
  const files = formFiles();
  assert.equal(Object.keys(files).length, FORM_ICONS.length * DRAWN_FORMS.length * FORM_COLORS.length * 3);
  for (const [path, text] of Object.entries(files)) assert.equal(read(path), text, `${path}: run scripts/launcher-forms.ts`);
  for (const icon of FORM_ICONS) assert.ok(read(`${FORM_MODULES[icon].dir}/android/src/main/AndroidManifest.xml`).includes(formAliases(icon)), `${icon}'s manifest`);
});

test("every form in every colour has its alias, off but for the first (the Camera's all off), and its picture", () => {
  for (const icon of FORM_ICONS) {
    const manifest = read(`${FORM_MODULES[icon].dir}/android/src/main/AndroidManifest.xml`);
    const res = `${FORM_MODULES[icon].dir}/android/src/main/res`;
    for (const form of LAUNCHER_FORMS) {
      for (const color of FORM_COLORS) {
        const alias = formAlias(icon, color, form, FIRST[icon]);
        const at = manifest.indexOf(`android:name="${alias}"`);
        assert.ok(at > 0, alias);
        const block = manifest.slice(at, manifest.indexOf('</activity-alias>', at));
        const picture = formPicture(icon, color, form);
        assert.ok(block.includes(`android:icon="@mipmap/${picture}"`), `${alias} shows ${picture}`);
        // The Camera's is off at first, the first colour too: the owner puts it there.
        assert.ok(block.includes(`android:enabled="${form === 'now' && color === FIRST[icon] && icon !== 'camera'}"`), `${alias} on only as the first`);
        assert.ok(existsSync(new URL(`${res}/mipmap-anydpi-v26/${picture}.xml`, app)), `${picture} for Android 8`);
        assert.ok(existsSync(new URL(form === 'now' ? `${res}/mipmap-mdpi/${picture}.png` : `${res}/mipmap-anydpi/${picture}.xml`, app)), `${picture} for Android 7`);
      }
    }
  }
});

test("the forms' names are the ones the Kotlin side turns on", () => {
  const kotlin = read('modules/erevos-icons/android/src/main/java/expo/modules/erevosicons/ErevosIconsModule.kt');
  assert.ok(kotlin.includes(`private val FORMS = listOf(${LAUNCHER_FORMS.map((form) => `"${form}"`).join(', ')})`));
  assert.ok(kotlin.includes('form != "now" -> prefix + color.replaceFirstChar(Char::uppercase) + form.uppercase()'));
  assert.equal(formAlias('phone', 'green', 'b', 'green'), 'expo.modules.erevosphone.PhoneLauncherGreenB');
  assert.equal(formAlias('phone', 'green', 'now', 'green'), 'expo.modules.erevosphone.PhoneLauncherActivity');
  assert.ok(kotlin.includes('"erevos_camera_launcher_${colorOf(context, "camera")}${if (form == "now") "" else "_$form"}"'));
  assert.equal(formPicture('camera', 'red', 'c'), 'erevos_camera_launcher_red_c');
});

test("each colour's background is the module's own", () => {
  for (const icon of FORM_ICONS) {
    for (const color of FORM_COLORS) {
      const layer = read(`${FORM_MODULES[icon].dir}/android/src/main/res/drawable/${FORM_MODULES[icon].res}_bg_${color}.xml`);
      const [top, middle, bottom] = FORM_BACKGROUNDS[color];
      assert.ok(layer.includes(`android:startColor="${top}" android:centerColor="${middle}" android:endColor="${bottom}"`), `${icon} ${color}`);
    }
  }
});

test('the dark tile draws its symbol in red, the others in white or their colour', () => {
  assert.ok(formShapes('phone', 'a', 'dark').some((shape) => shape.fill === '#ff8a70'));
  assert.ok(formShapes('phone', 'a', 'green').some((shape) => shape.fill === '#ffffff'));
  assert.ok(formShapes('sms', 'c', 'blue').some((shape) => shape.fill === FORM_BACKGROUNDS.blue[1]));
  assert.ok(formShapes('camera', 'd', 'dark').some((shape) => shape.fill === '#ec3013'));
});

test('the five forms with a ground of their own: all ten offered, the ground covers the whole layer', () => {
  assert.deepEqual(LAUNCHER_FORMS, ['now', 'a', 'b', 'c', 'd', 'e', 'z', 'h', 't', 'i']);
  for (const form of LAUNCHER_FORMS.filter(ownGround)) {
    for (const icon of FORM_ICONS) {
      for (const color of FORM_COLORS) {
        const [ground] = formShapes(icon, form as 'e', color);
        assert.equal(ground.d, 'M-25 -25h150v150h-150Z', `${icon} ${form} ${color} starts with its ground`);
        // Drawn as Android draws it: a vector, with its lines as strokes, never a picture.
        assert.ok(!formForeground(icon, form as 'e', color).includes('<bitmap'));
      }
    }
  }
  assert.ok(formForeground('sms', 'e', 'blue').includes('android:strokeLineCap="round"'));
  assert.ok(formForeground('phone', 't', 'green').includes('android:rotation="-135"'), "graphite's handset turned as today's");
  assert.ok(formForeground('camera', 'z', 'violet').includes('android:type="radial"'));
});

test("graphite and signal: one touch of colour, Erevos's red on the dark and the red icons", () => {
  assert.equal(touchOf('dark'), '#ff4a1c');
  assert.equal(touchOf('red'), '#ff4a1c');
  assert.equal(touchOf('green'), FORM_BACKGROUNDS.green[0]);
  for (const form of ['t', 'i'] as const) {
    assert.ok(formShapes('camera', form, 'dark').some((shape) => shape.fill === '#ff4a1c'), `${form} dark`);
    assert.ok(formShapes('contacts', form, 'blue').some((shape) => shape.fill === FORM_BACKGROUNDS.blue[0]), `${form} blue`);
  }
  // The soft form mixes its ground as the mock-up's color-mix does.
  assert.equal(mix('#ffffff', 0.5, '#000000'), '#808080');
  assert.equal(formShapes('phone', 'h', 'green')[0].fill, mix(FORM_BACKGROUNDS.green[0], 0.22, '#fbfcfd'));
});
