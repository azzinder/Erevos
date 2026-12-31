// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Erevos's screen may be shown small over other apps, as a video call is once Erevos is left
// (modules/erevos-call, SmallCall.kt), and is not made anew as it changes size. Only the call
// screen ever asks for it: Android makes no other screen small by itself.
const { withAndroidManifest } = require('expo/config-plugins');

const SIZES = ['screenSize', 'smallestScreenSize', 'screenLayout', 'orientation'];

module.exports = function withSmallCall(config) {
  return withAndroidManifest(config, (c) => {
    const main = (c.modResults.manifest.application[0].activity || []).find((activity) => activity.$['android:name'] === '.MainActivity');
    if (!main) throw new Error('with-small-call: no .MainActivity in the manifest');
    main.$['android:supportsPictureInPicture'] = 'true';
    const has = (main.$['android:configChanges'] || '').split('|').filter(Boolean);
    main.$['android:configChanges'] = [...new Set([...has, ...SIZES])].join('|');
    return c;
  });
};
