// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Erevos Lite (EREVOS_EDITION=lite, docs/editions.md) is Erevos's own chats and calls alone: the
// Phone's and the SMS's native modules are left out of its app, so neither their code nor the
// permissions their manifests ask for (calls, call log, SMS, MMS) are in it. The Collection's stays:
// chats open a file with another app and play its videos through it (lib/open-with.ts), while the
// Collection itself is not offered (lib/modules.ts). Expo's autolinking leaves out the modules
// named in `expoAutolinking.exclude`, set here in android/settings.gradle before the modules are
// found. Their JavaScript finds no native module
// (requireOptionalNativeModule), as in a browser, and lib/modules.ts never offers them.
//
// Neither Erevos Lite nor the plain Erevos has Matrix, so Element Call's window (erevos-webcall) and
// Element Call itself, a web app of 7 MB that npm's package carries built, are left out of both.
//
// What the Collection's module brings for the Collection alone goes too: the Camera's icon among
// the phone's apps and the activity it opens, and the one other cameras show what they took with
// (ReviewActivity, #230) (modules/erevos-collection AndroidManifest.xml), named
// here to be removed when Gradle merges the manifests. With them gone, the icons' module finds no
// Camera (modules/erevos-icons `exists`): no card for it under Launcher icons, and no Camera
// shortcut on Erevos Lite's icon.
const { withAndroidManifest, withSettingsGradle } = require('expo/config-plugins');

/** The local modules Erevos Lite has not. */
const NOT_IN_LITE = ['erevos-phone', 'erevos-sms', 'erevos-webcall'];

/** The local modules the plain Erevos has not: Matrix calls' own. */
const NOT_IN_EREVOS = ['erevos-webcall'];

/** What the Collection's manifest declares for its camera, which Erevos Lite has not: by kind. */
const { THEME_COLORS } = require('./with-launcher-icons');
const CAMERA = 'expo.modules.erevoscollection.Camera';
const CAMERA_NOT_IN_LITE = {
  activity: [`${CAMERA}OpenActivity`, 'expo.modules.erevoscollection.ReviewActivity'],
  // Today's form in each colour (the first, orange, is …Activity), then each drawn form in each
  // colour (lib/launcher-forms-android.ts).
  'activity-alias': [
    ...['Activity', 'Red', 'Green', 'Blue', 'Violet', 'Dark'],
    ...['Red', 'Orange', 'Green', 'Blue', 'Violet', 'Dark'].flatMap((color) => ['A', 'B', 'C', 'D', 'E', 'Z', 'H', 'T', 'I', 'K'].map((form) => color + form)),
    // The theme's colours (lib/launcher-theme.ts), in today's form and each drawn one.
    ...THEME_COLORS.map((color) => color[0].toUpperCase() + color.slice(1)).flatMap((color) => ['', 'A', 'B', 'C', 'D', 'E', 'Z', 'H', 'T', 'I', 'K'].map((form) => color + form)),
  ].map((name) => `${CAMERA}Launcher${name}`),
};
const TOOLS = 'http://schemas.android.com/tools';

const USE = 'expoAutolinking.useExpoModules()';
const MARK = '// Modules this edition has not (plugins/with-edition-modules.js)';

/** `contents` of settings.gradle with `names` left out of autolinking. */
function excluding(contents, names) {
  if (contents.includes(MARK)) return contents;
  if (!contents.includes(USE)) throw new Error(`with-edition-modules: settings.gradle has no ${USE}`);
  const list = names.map((name) => `'${name}'`).join(', ');
  return contents.replace(USE, `${MARK}\nexpoAutolinking.exclude = [${list}]\n${USE}`);
}

/**
 * The app's manifest (as expo's config plugins hold it) telling the merge to leave out each
 * component of `names` ({ activity: [...], 'activity-alias': [...] }) that a module's manifest brings.
 */
function removing(manifest, names) {
  manifest.manifest.$ = { ...manifest.manifest.$, 'xmlns:tools': TOOLS };
  const application = manifest.manifest.application[0];
  for (const [kind, list] of Object.entries(names)) {
    const kept = (application[kind] || []).filter((node) => !list.includes(node.$['android:name']));
    application[kind] = [...kept, ...list.map((name) => ({ $: { 'android:name': name, 'tools:node': 'remove' } }))];
  }
  return manifest;
}

module.exports = function withEditionModules(config, { edition } = {}) {
  if (edition !== 'lite' && edition !== 'erevos') return config;
  const without = withSettingsGradle(config, (c) => {
    c.modResults.contents = excluding(c.modResults.contents, edition === 'lite' ? NOT_IN_LITE : NOT_IN_EREVOS);
    return c;
  });
  if (edition !== 'lite') return without;
  return withAndroidManifest(without, (c) => {
    c.modResults = removing(c.modResults, CAMERA_NOT_IN_LITE);
    return c;
  });
};

module.exports.excluding = excluding;
module.exports.removing = removing;
module.exports.NOT_IN_LITE = NOT_IN_LITE;
module.exports.NOT_IN_EREVOS = NOT_IN_EREVOS;
module.exports.CAMERA_NOT_IN_LITE = CAMERA_NOT_IN_LITE;
