// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Tor bridges' lyrebird runs inside the app as a library, liblyrebird.so (transports/inproc,
// modules/erevos-core/android/build.gradle). The native libraries stay compressed in the APK and
// Android unpacks them on install (legacy packaging), the owner's choice (2026-12-10): stored
// uncompressed they would save some room on the phone but make the download much larger.
// lyrebird is kept as Go built it, not stripped again.
const { withGradleProperties } = require('expo/config-plugins');

const PROPERTIES = {
  'expo.useLegacyPackaging': 'true',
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
