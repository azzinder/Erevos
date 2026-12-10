// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Phone's geocoder (libphonenumber's, modules/erevos-phone) says where a number is in the
// app's language (NumberInfo.kt, Serbo-Croatian as Croatian), and in English where it has none:
// its place names in the other languages it carries are left out of the APK. Its data are one file
// per country prefix and language, named <prefix>_<language> (30_el, 86_zh_Hant), so a pattern
// *_<language> takes one language only.
const { withAppBuildGradle } = require('expo/config-plugins');

/** The geocoder's languages Erevos speaks, kept. */
const KEPT = ['en', 'el', 'de', 'es', 'fr', 'it', 'pt', 'hr'];
/** The geocoder's other languages, left out. */
const LEFT_OUT = ['ar', 'be', 'bg', 'bs', 'cs', 'da', 'fa', 'fi', 'hu', 'hy', 'id', 'iw', 'ja', 'kk', 'ko', 'nl', 'no', 'pl', 'ro', 'ru', 'sq', 'sr', 'sv', 'th', 'tr', 'uk', 'vi', 'zh', 'zh_Hant'];

const GRADLE = `
// with-geocoder-languages: the geocoder's place names only in Erevos's own languages.
android {
    packaging {
        resources {
            excludes += [${LEFT_OUT.map((lang) => `'com/google/i18n/phonenumbers/geocoding/data/*_${lang}'`).join(', ')}]
        }
    }
}
`;

module.exports = function withGeocoderLanguages(config) {
  return withAppBuildGradle(config, (c) => {
    if (!c.modResults.contents.includes('with-geocoder-languages')) c.modResults.contents += GRADLE;
    return c;
  });
};
module.exports.KEPT = KEPT;
module.exports.LEFT_OUT = LEFT_OUT;
module.exports.GRADLE = GRADLE;
