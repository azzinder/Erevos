// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The forms of the Phone's, the SMS's, the Camera's and the Contacts' launcher icons
// (lib/launcher-forms.ts): every form in every colour has its alias in the module's manifest and
// its pictures, the modules hold what scripts/launcher-forms.ts writes, and the forms keep the
// colours of the modules' own background layers.

import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { ALL_COLORS, clearOwnColor, colorsOf, DRAWN_FORMS, FORM_BACKGROUNDS, FORM_COLORS, FORM_ICONS, formShapes, LAUNCHER_FORMS, mix, ownGround, THEME_FORMS, touchOf, type FormColor } from '../lib/launcher-forms';
import { hslHex, nearestThemeColor, THEME_COLORS } from '../lib/launcher-theme';
import { formForeground } from '../lib/launcher-forms-android';
import { followedColor, followTheme, setFollowing } from '../lib/launcher-follow';
import { setCurrentSpace } from '../lock/keys';
import { colorsSet } from './icons-memory';
import { FORM_MODULES, formAlias, formAliases, formFiles, formPicture } from '../lib/launcher-forms-android';

const app = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, app), 'utf8');
const FIRST = { phone: 'green', sms: 'blue', contacts: 'violet', camera: 'orange' } as const;

test('the modules hold the forms as written', () => {
  const files = formFiles();
  // Each drawn form in each of its colours, three files; today's form in the theme's 36, three
  // files, for each of the four icons and Erevos's own.
  const drawn = DRAWN_FORMS.reduce((sum, form) => sum + colorsOf(form).length, 0);
  assert.equal(Object.keys(files).length, FORM_ICONS.length * (drawn + THEME_COLORS.length) * 3 + THEME_COLORS.length * 3);
  for (const [path, text] of Object.entries(files)) assert.equal(read(path), text, `${path}: run scripts/launcher-forms.ts`);
  for (const icon of FORM_ICONS) assert.ok(read(`${FORM_MODULES[icon].dir}/android/src/main/AndroidManifest.xml`).includes(formAliases(icon)), `${icon}'s manifest`);
});

test("every form in every colour has its alias, off but for the first (the Camera's all off), and its picture", () => {
  for (const icon of FORM_ICONS) {
    const manifest = read(`${FORM_MODULES[icon].dir}/android/src/main/AndroidManifest.xml`);
    const res = `${FORM_MODULES[icon].dir}/android/src/main/res`;
    for (const form of LAUNCHER_FORMS) {
      for (const color of colorsOf(form)) {
        const alias = formAlias(icon, color, form, FIRST[icon]);
        const at = manifest.indexOf(`android:name="${alias}"`);
        assert.ok(at > 0, alias);
        const block = manifest.slice(at, manifest.indexOf('</activity-alias>', at));
        const picture = formPicture(icon, color, form);
        assert.ok(block.includes(`android:icon="@mipmap/${picture}"`), `${alias} shows ${picture}`);
        // The Camera's is off at first, the first colour too: the owner puts it there.
        assert.ok(block.includes(`android:enabled="${form === 'now' && color === FIRST[icon] && icon !== 'camera'}"`), `${alias} on only as the first`);
        assert.ok(existsSync(new URL(`${res}/mipmap-anydpi-v26/${picture}.xml`, app)), `${picture} for Android 8`);
        const fixedNow = form === 'now' && (FORM_COLORS as FormColor[]).includes(color);
        assert.ok(existsSync(new URL(fixedNow ? `${res}/mipmap-mdpi/${picture}.png` : `${res}/mipmap-anydpi/${picture}.xml`, app)), `${picture} for Android 7`);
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

test('the six forms with a ground of their own: all eleven offered, the ground covers the whole layer', () => {
  assert.deepEqual(LAUNCHER_FORMS, ['now', 'a', 'b', 'c', 'd', 'e', 'z', 'h', 't', 'i', 'k']);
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

test('clear glass: each icon in its own colours as drawn, the ball in the colour chosen, the rim a gradient line', () => {
  assert.deepEqual(FORM_ICONS.map(clearOwnColor), ['green', 'blue', 'violet', 'orange']);
  const radial = (icon: 'phone' | 'sms' | 'camera' | 'contacts', color: FormColor) =>
    formShapes(icon, 'k', color).find((shape) => shape.paint?.kind === 'radial' && shape.fill !== 'none')?.paint?.stops.map(([, stop]) => stop);
  // The designs' own colours, then the rule they were made with for the rest.
  assert.deepEqual(radial('phone', 'green'), ['#c9ffe6', '#45e9a0', '#0ca56b']);
  assert.deepEqual(radial('camera', 'violet'), ['#ffe0f7', '#e46bf2', '#7a36f4']);
  assert.deepEqual(radial('sms', 'green'), [hslHex(145, 100, 88), hslHex(145, 85, 60), hslHex(145, 85, 38)]);
  assert.deepEqual(radial('contacts', 'dark'), ['#ffd9cf', '#ff6a4d', '#b8250e']);
  assert.deepEqual(radial('phone', 'h210m'), [hslHex(210, 100, 88), hslHex(210, 85, 60), hslHex(210, 85, 38)]);
  // The camera's lens takes the colour too.
  const lens = formShapes('camera', 'k', 'blue').find((shape) => shape.paint?.kind === 'radial' && shape.paint.radius === 58.8);
  assert.equal(lens?.paint?.stops[0][1], hslHex(218, 67, 31));
  const phone = formForeground('phone', 'k', 'green');
  assert.ok(phone.includes('android:rotation="-135"'), "the handset turned as graphite's");
  assert.ok(phone.includes('<aapt:attr name="android:strokeColor">'), 'the rim a gradient line');
  assert.ok(!phone.includes('<bitmap') && !phone.includes('filter'));
  // The app picks the icon's own colour when the form is chosen, unless the icon follows the theme.
  assert.ok(read('components/launcher-icons.tsx').includes("if (form === 'k' && icon !== 'erevos' && !follows?.[icon])"));
});

test("the theme's 37 colours: 36 ready ones and the dark, every one in every form, and Erevos's own icon in each", () => {
  assert.equal(THEME_COLORS.length, 36);
  assert.equal(new Set(ALL_COLORS).size, 42);
  assert.deepEqual(THEME_FORMS, LAUNCHER_FORMS);
  const plugin = read('plugins/with-launcher-icons.js');
  assert.ok(plugin.includes("const COLORS = ['red', 'orange', 'green', 'blue', 'violet', 'dark', ...THEME_COLORS];"));
  const kotlin = read('modules/erevos-icons/android/src/main/java/expo/modules/erevosicons/ErevosIconsModule.kt');
  assert.ok(kotlin.includes('private val THEME_FORMS = FORMS'));
  assert.ok(kotlin.includes('(0 until 360 step 30).flatMap { hue -> listOf("d", "m", "s").map { tone -> "h${hue.toString().padStart(3, \'0\')}$tone" } }'));
  for (const color of THEME_COLORS) {
    assert.ok(existsSync(new URL(`modules/erevos-icons/android/src/main/res/mipmap-anydpi-v26/erevos_launcher_${color}.xml`, app)), color);
  }
});

test('the icons follow the first space only: another space, its look and its changes leave them as they are', () => {
  const key = new Uint8Array(32);
  colorsSet.length = 0;
  // Before a space opens (the password screen's look is the last space's): nothing.
  followTheme('#ec3013');
  assert.ok(setFollowing('phone', true));
  assert.deepEqual(colorsSet, []);
  assert.equal(followedColor(), null);
  setCurrentSpace(0, key);
  try {
    followTheme('#ec3013');
    assert.deepEqual(colorsSet, ['phone:h000m']);
    assert.equal(followedColor(), 'h000m');
    // The second space opens with another look, and its look changes there: the phone shows nothing of it.
    setCurrentSpace(1, key);
    followTheme('#2f7fc4');
    followTheme('#4a8b2c');
    assert.deepEqual(colorsSet, ['phone:h000m']);
    assert.equal(followedColor(), null, 'no colour from the theme offered there');
    // Back in the first: its own look again.
    setCurrentSpace(0, key);
    followTheme('#2f7fc4');
    assert.deepEqual(colorsSet, ['phone:h000m', 'phone:h210m']);
  } finally {
    setCurrentSpace(null);
    setFollowing('phone', false);
  }
  // Appearance's line under the palettes shows only in the first space.
  assert.ok(read('components/launcher-icons.tsx').includes('if (!icons.length || !followsHere()) return null;'));
});

test('each palette takes the ready colour the mock-up showed for it', () => {
  // The mock-up's sheet 2 (erevos-ui-preview/launcher-icons/icons-follow-theme-mockup.zip, nearest()).
  const SHEET: [string, string][] = [
    ['#D9A441', 'h030m'],
    ['#ff9900', 'h030m'],
    ['#2f7fc4', 'h210m'],
    ['#17827f', 'h180d'],
    ['#4a8b2c', 'h090d'],
    ['#b4502a', 'h030m'],
    ['#a8751a', 'h030d'],
    ['#6b4fa8', 'h270m'],
    ['#ec3013', 'h000m'],
    ['#f0a07a', 'h030s'],
    ['#9dc489', 'h090s'],
    ['#92b9dd', 'h210s'],
    ['#b4a2d6', 'h270s'],
    ['#5B6CF0', 'h240s'],
    ['#C2185B', 'h330m'],
    ['#00BFA5', 'h180m'],
    ['#6E6A66', 'dark'],
  ];
  for (const [color, ready] of SHEET) assert.equal(nearestThemeColor(color), ready, color);
});

test("the icons follow the app's own look by day, and Appearance shows them under the palettes", () => {
  const follow = read('lib/launcher-follow.ts');
  // Only the icons that follow, and only when their nearest colour changed.
  assert.ok(follow.includes('if (follows[icon] && colors?.[icon] !== undefined && colors[icon] !== nearest) setLauncherColor(icon, nearest);'));
  const context = read('theme/context.tsx');
  assert.ok(context.includes('if (phone && iconsFollow) followTheme(iconColor);'), "only the app's own look, never a chat's");
  // Never the default look the app starts with (FABLE! φ1): only once the kept one has come, which
  // every start shows (show), so the icons do not change to the default's colour and back at each start.
  const layout = read('app/_layout.tsx');
  // And only the first space's, open (his card 12-19): the password screen's look is the last space's.
  assert.ok(layout.includes("<ThemeProvider look={look} onChange={keepLook} phone iconsFollow={lookKnown && phase.kind === 'open' && phase.space === 0}>"));
  assert.ok(layout.includes('    setLook(next);\n    setLookKnown(true);\n'), 'known only as the kept look is shown');
  assert.equal(layout.match(/setLookKnown\(/g)?.length, 1, 'nothing else says it is known');
  assert.ok(context.includes("resolveScheme(look.style, look.theme, 'light', look.customGround)"), 'by day, so day and night do not swap the icons');
  assert.ok(read('app/appearance.tsx').includes('<IconsFollowLine />'));
  // A fixed colour chosen takes the icon off the theme.
  assert.ok(read('components/launcher-icons.tsx').includes('if (follows?.[icon]) setFollowing(icon, false);'));
});

// Android's own two rules, as in its sources: the front door of an app (getLaunchIntentForPackage in
// ApplicationPackageManager: a door of INFO first, else the first of LAUNCHER; the package's
// activities were sorted by their filters' order as it was read, PackageImpl.sortActivities)
// and Open in its installer (openInstalledApp in packageinstaller's InstallLaunch.kt, from Android 15),
// which starts that door only when it is one of LAUNCHER.
type Door = { name: string; category: string; order: number; on: boolean };
const frontDoor = (doors: Door[]) => {
  const on = doors.filter((door) => door.on).sort((a, b) => b.order - a.order);
  return on.find((door) => door.category === 'INFO') ?? on.find((door) => door.category === 'LAUNCHER');
};
const installerOpens = (doors: Door[]) => {
  const door = frontDoor(doors);
  return door?.category === 'LAUNCHER' ? door.name : null;
};

test("Open in Android's installer, after an update, opens Erevos (#283)", async () => {
  type Node = { $?: Record<string, string>; action?: Node[]; category?: Node[]; 'intent-filter'?: Node[] };
  const plugin = createRequire(import.meta.url)('../plugins/with-launcher-icons.js') as (c: Record<string, unknown>) => { mods: { android: { manifest: (c: unknown) => Promise<any> } } };
  const main = (category: string): Node => ({
    $: { 'android:name': '.MainActivity' },
    'intent-filter': [{ action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }], category: [{ $: { 'android:name': `android.intent.category.${category}` } }] }],
  });
  const made = async (application: Record<string, Node[]>) =>
    (await plugin({ name: 'Erevos', slug: 'erevos' }).mods.android.manifest({
      modResults: { manifest: { $: {}, application: [{ $: {}, ...application }] } },
      modRequest: { platform: 'android', modName: 'manifest' },
      modRawConfig: {},
    })).modResults.manifest.application[0] as Record<string, Node[]>;
  const doorsOf = (application: Record<string, Node[]>): Door[] =>
    [...application.activity, ...application['activity-alias']].flatMap((node) =>
      (node['intent-filter'] ?? []).flatMap((filter) =>
        (filter.category ?? []).map((category) => ({
          name: node.$!['android:name'],
          category: category.$!['android:name'].replace('android.intent.category.', ''),
          order: Number(filter.$?.['android:order'] ?? 0),
          on: node.$!['android:enabled'] !== 'false',
        })),
      ),
    );
  // The Phone's icon stands before Erevos's here: which one opens must not hang on where the merge puts them.
  const phone: Door = { name: 'Phone', category: 'LAUNCHER', order: 0, on: true };
  // From a clean prebuild, and over a manifest an older Erevos left with INFO on MainActivity.
  for (const category of ['LAUNCHER', 'INFO']) {
    const application = await made({ activity: [main(category)] });
    const again = await made(application);
    assert.deepEqual(doorsOf(again), doorsOf(application), 'made twice, the same');
    const doors = [phone, ...doorsOf(application)];
    assert.equal(installerOpens(doors), '.ErevosIconRed');
    // Another colour chosen.
    const blue = doors.map((door) => (door.name.startsWith('.ErevosIcon') ? { ...door, on: door.name === '.ErevosIconBlue' } : door));
    assert.equal(installerOpens(blue), '.ErevosIconBlue');
    // Behind the calculator Erevos's icons are off and its own door on: a library's notice opens Erevos.
    const calculator: Door = { name: 'Calculator', category: 'LAUNCHER', order: 1, on: true };
    const hidden = [calculator, ...doors.map((door) => ({ ...door, on: door.name === '.ErevosFront' || door.name === 'Phone' }))];
    assert.equal(frontDoor(hidden)?.name, '.ErevosFront');
    assert.equal(doors.find((door) => door.name === '.ErevosFront')?.on, false, 'off until then');
  }
  // What 3.0.3 had: MainActivity by INFO, which the installer does not start.
  assert.equal(installerOpens([phone, { name: '.MainActivity', category: 'INFO', order: 0, on: true }, { name: '.ErevosIconRed', category: 'LAUNCHER', order: 0, on: true }]), null);
});

test("Erevos's own door behind the calculator goes on and off with it, and what is Erevos's own asks for MainActivity (#283)", () => {
  const icons = 'modules/erevos-icons/android/src/main/java/expo/modules/erevosicons/';
  const kotlin = read(`${icons}ErevosIconsModule.kt`);
  assert.match(kotlin, /hideAll\(context, "erevos"\)\n {6}Front\.keep\(context\)/);
  assert.match(kotlin, /internal fun calculatorOff[\s\S]*?COMPONENT_ENABLED_STATE_DISABLED[^\n]*\n {2}Front\.keep\(context\)/);
  assert.match(read(`${icons}ErevosIconsPackage.kt`), /override fun onCreate\(application: Application\) = Front\.keep\(application\)/);
  assert.match(read('modules/erevos-icons/android/src/main/AndroidManifest.xml'), /<intent-filter android:order="1">/);
  // An icon's alias goes off with another colour: a notice, a player or a radio's update holding it would open nothing.
  for (const file of ['erevos-call/android/src/main/java/expo/modules/erevoscall/Notices.kt', 'erevos-sms/android/src/main/java/expo/modules/erevossms/SmsStore.kt', 'erevos-contacts/android/src/main/java/expo/modules/erevoscontacts/Birthdays.kt', 'erevos-device/android/src/main/java/expo/modules/erevosdevice/Updates.kt', 'erevos-device/android/src/main/java/expo/modules/erevosdevice/Reminders.kt', 'erevos-device/android/src/main/java/expo/modules/erevosdevice/LivePlace.kt', 'erevos-device/android/src/main/java/expo/modules/erevosdevice/Backups.kt', 'erevos-device/android/src/main/java/expo/modules/erevosdevice/ScreenShare.kt', 'erevos-device/android/src/main/java/expo/modules/erevosdevice/Move.kt', 'erevos-collection/android/src/main/java/expo/modules/erevoscollection/PlayerService.kt', 'erevos-radio/android/src/main/java/expo/modules/erevosradio/RadioDfu.kt', 'erevos-icons/android/src/main/java/expo/modules/erevosicons/CalculatorActivity.kt']) {
    const code = read(`modules/${file}`);
    assert.ok(!code.includes('getLaunchIntentForPackage('), file);
    assert.ok(code.includes('.MainActivity"'), file);
  }
});
