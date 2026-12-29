// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Directory, File, Paths } from 'expo-file-system';
import { startActivityAsync } from 'expo-intent-launcher';

import { device } from '../modules/erevos-device';
import { loadCurrentSpaceData } from '../lock/space-data';
import { takeHelp } from './help-apk';
import { canInstall } from './install-update';
import { straightHttp } from './net-http';
import { loadNotice } from './release-notice';

// Erevos Help downloaded and handed to Android's installer (lib/help-apk.ts). Where Erevos installs no
// packages (F-Droid's build, a computer, the web app) its link opens in the browser, which downloads it.

export const CAN_TAKE_HELP = canInstall && !!device?.packageTrouble;

const FLAG_GRANT_READ_URI_PERMISSION = 1;
// A task of the installer's own, as for an update (lib/install-update.ts, #221).
const FLAG_ACTIVITY_NEW_TASK = 0x10000000;
const file = () => new File(Paths.cache, 'updates', 'erevos-help.apk');

export function installHelp(): Promise<void> {
  return takeHelp({
    hidden: async () => (await loadCurrentSpaceData().catch(() => null))?.tor === 'all' || (await loadNotice()).tor === true,
    get: straightHttp,
    keep: (bytes) => {
      const dir = new Directory(Paths.cache, 'updates');
      if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
      const apk = file();
      if (apk.exists) apk.delete();
      apk.create();
      apk.writeSync(bytes);
      return decodeURIComponent(apk.uri.replace(/^file:\/\//, ''));
    },
    drop: () => {
      const apk = file();
      if (apk.exists) apk.delete();
    },
    trouble: async (path, pkg) => (await device?.packageTrouble?.(path, pkg)) ?? 'not-apk',
    open: async () => {
      await startActivityAsync('android.intent.action.VIEW', {
        data: file().contentUri,
        type: 'application/vnd.android.package-archive',
        flags: FLAG_GRANT_READ_URI_PERMISSION | FLAG_ACTIVITY_NEW_TASK,
      });
    },
  });
}
