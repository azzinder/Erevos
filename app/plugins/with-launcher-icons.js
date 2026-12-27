// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Erevos's launcher icon comes in colours the owner chooses (Appearance → Launcher icons,
// modules/erevos-icons). Android takes an app's icons from its manifest only, so each colour is an
// activity-alias of MainActivity, with the icon drawn in that colour (modules/erevos-icons/res),
// and only the red one is on until the owner chooses another; MainActivity itself is no longer in
// the launcher, else Erevos would show twice. Phone's, SMS's and Contacts's aliases are in their
// modules' manifests. A tap on an alias brings no link, so it is given the one to Erevos's chats
// (modules/erevos-icons, ErevosIconsPackage.kt).
const { withAndroidManifest } = require('expo/config-plugins');

// The six fixed colours, then the 36 ready colours an icon takes from the theme (lib/launcher-theme.ts:
// twelve hues 30 degrees apart, deep, bright and soft; their pictures in modules/erevos-icons/res).
const THEME_COLORS = [...Array(12).keys()].flatMap((step) => ['d', 'm', 's'].map((tone) => `h${String(step * 30).padStart(3, '0')}${tone}`));
const COLORS = ['red', 'orange', 'green', 'blue', 'violet', 'dark', ...THEME_COLORS];
const FIRST = 'red';
const LAUNCHER = 'android.intent.category.LAUNCHER';
const INFO = 'android.intent.category.INFO';
const FRONT = '.ErevosFront';

module.exports = function withLauncherIcons(config) {
  return withAndroidManifest(config, (c) => {
    const application = c.modResults.manifest.application[0];
    const main = (application.activity || []).find((activity) => activity.$['android:name'] === '.MainActivity');
    if (!main) throw new Error('with-launcher-icons: no .MainActivity in the manifest');
    // MAIN stays (Android starts the app with it); only the launcher's category goes. The app's front
    // door (getLaunchIntentForPackage) is then the icon that is on: Open in Android's installer, after
    // an update, opens only a door of the LAUNCHER category and does nothing with one of INFO, which
    // Android takes first where there is one (#283). `order` puts Erevos's icons before the Phone's,
    // the SMS's and the others': Android sorts an app's activities by it as it reads the package
    // (ParsingPackageUtils, PackageImpl.sortActivities), and takes the first. While a calculator
    // stands in place of Erevos's icons they are all off, and FRONT, an INFO door off until then
    // (modules/erevos-icons, Front), keeps what opens Erevos from a library's notice opening Erevos,
    // not the calculator.
    for (const filter of main['intent-filter'] || []) {
      filter.category = (filter.category || []).filter((category) => category.$['android:name'] !== LAUNCHER && category.$['android:name'] !== INFO);
    }
    const label = main.$['android:label'] || application.$['android:label'];
    application['activity-alias'] = [
      ...(application['activity-alias'] || []).filter((alias) => !String(alias.$['android:name']).startsWith('.ErevosIcon') && alias.$['android:name'] !== FRONT),
      {
        $: { 'android:name': FRONT, 'android:targetActivity': '.MainActivity', 'android:enabled': 'false', 'android:exported': 'true' },
        'intent-filter': [{ action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }], category: [{ $: { 'android:name': INFO } }] }],
      },
      ...COLORS.map((color) => ({
        $: {
          'android:name': `.ErevosIcon${color[0].toUpperCase()}${color.slice(1)}`,
          'android:targetActivity': '.MainActivity',
          'android:enabled': color === FIRST ? 'true' : 'false',
          'android:exported': 'true',
          'android:icon': `@mipmap/erevos_launcher_${color}`,
          'android:roundIcon': `@mipmap/erevos_launcher_${color}`,
          ...(label ? { 'android:label': label } : {}),
        },
        'intent-filter': [{ $: { 'android:order': '1' }, action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }], category: [{ $: { 'android:name': LAUNCHER } }] }],
      })),
    ];
    return c;
  });
};

module.exports.THEME_COLORS = THEME_COLORS;
