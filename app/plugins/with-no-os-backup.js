// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Android's own backup (to Google's cloud) and its device-to-device transfer take nothing of
// Erevos: what it keeps leaves this phone only in Erevos's own encrypted backups (lib/backup-folder.ts)
// and its own move to another phone, which the owner chooses (#10 of the 12-20 AI-assisted
// security review). Without this the app's manifest said nothing, and Android took allowBackup as
// true. Its keys in Android's keystore never leave the phone anyway, so a copy Android brought back
// could not be opened: the rest is not given out at all.
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const RULES = 'erevos_no_os_backup';
const DOMAINS = ['root', 'file', 'database', 'sharedpref', 'external', 'device_root', 'device_file', 'device_database', 'device_sharedpref'];
const excluded = DOMAINS.map((domain) => `    <exclude domain="${domain}" path="." />`).join('\n');
// Android 12 and later read these: nothing in the cloud, nothing in a transfer.
const DATA_EXTRACTION = `<?xml version="1.0" encoding="utf-8"?>
<!-- plugins/with-no-os-backup.js -->
<data-extraction-rules>
  <cloud-backup>
${excluded}
  </cloud-backup>
  <device-transfer>
${excluded}
  </device-transfer>
</data-extraction-rules>
`;

/** The manifest's <application> with Android's backup off, for each Android version's way of saying it. */
function noOsBackup(manifest) {
  const root = manifest.manifest;
  root.$ = { ...root.$, 'xmlns:tools': root.$?.['xmlns:tools'] ?? 'http://schemas.android.com/tools' };
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  const replaced = new Set((application.$['tools:replace'] ?? '').split(',').filter(Boolean));
  for (const name of ['android:allowBackup', 'android:fullBackupContent', 'android:dataExtractionRules']) replaced.add(name);
  application.$ = {
    ...application.$,
    'android:allowBackup': 'false',
    'android:fullBackupContent': 'false',
    'android:dataExtractionRules': `@xml/${RULES}`,
    // A library's own manifest saying otherwise does not win when they are merged.
    'tools:replace': [...replaced].join(','),
  };
  return manifest;
}

module.exports = function withNoOsBackup(config) {
  config = withAndroidManifest(config, (c) => {
    c.modResults = noOsBackup(c.modResults);
    return c;
  });
  return withDangerousMod(config, [
    'android',
    (c) => {
      const dir = path.join(c.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'xml');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${RULES}.xml`), DATA_EXTRACTION);
      return c;
    },
  ]);
};
module.exports.noOsBackup = noOsBackup;
module.exports.DATA_EXTRACTION = DATA_EXTRACTION;
