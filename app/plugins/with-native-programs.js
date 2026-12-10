// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Tor bridges' lyrebird runs inside the app as a library, liblyrebird.so (transports/inproc,
// modules/erevos-core/android/build.gradle), so Android needs to unpack no native library: they
// stay in the APK, stored as they are, and are loaded from there (no legacy packaging, about 190 MB
// less on the phone for Erevos+). lyrebird is kept as Go built it, not stripped again.
const { withGradleProperties } = require('expo/config-plugins');

const PROPERTIES = {
  'expo.useLegacyPackaging': 'false',
  'android.packagingOptions.doNotStrip': '**/liblyrebird.so',
};

module.exports = function withNativePrograms(config) {
  return withGradleProperties(config, (c) => {
    for (const [key, value] of Object.entries(PROPERTIES)) {
      c.modResults = c.modResults.filter((item) => !(item.type === 'property' && item.key === key));
      c.modResults.push({ type: 'property', key, value });
    }
    return c;
  });
};
