// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { File } from 'expo-file-system';
import { startActivityAsync } from 'expo-intent-launcher';
import { AppState } from 'react-native';

import { device } from '../modules/erevos-device';
import { t } from './i18n';
import { giveToAndroid, type AskedBy } from './install-way';

// An Erevos downloaded and checked (lib/install-update.ts, lib/give-app.ts), given to Android to
// install: by a session of Erevos's own where it can, else to Android's installer screen, which
// turns calls over the lock screen off each time (#290, lib/install-way.ts).

const FLAG_GRANT_READ_URI_PERMISSION = 1;
// Android's installer in a task of its own, not inside Erevos's: installing the new Erevos closes
// Erevos's task, and an installer left in it opened nothing with its last Open (#221).
const FLAG_ACTIVITY_NEW_TASK = 0x10000000;

// Once Erevos is in sight: at once when it is.
function inSight(): Promise<void> {
  if (AppState.currentState !== 'background') return Promise.resolve();
  return new Promise((resolve) => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      subscription.remove();
      resolve();
    });
  });
}

export function installPackage(apk: File): Promise<AskedBy> {
  return giveToAndroid({
    session: async () => (await device?.installPackage?.(decodeURIComponent(apk.uri.replace(/^file:\/\//, '')))) ?? false,
    inSight,
    screen: async () => {
      await startActivityAsync('android.intent.action.VIEW', {
        data: apk.contentUri,
        type: 'application/vnd.android.package-archive',
        flags: FLAG_GRANT_READ_URI_PERMISSION | FLAG_ACTIVITY_NEW_TASK,
      });
    },
  });
}

/** Told, in words, when an install Android asked about did not happen. Returns how to stop. */
export function onNotInstalled(tell: (words: string) => void): () => void {
  // A build from before knows no such event, and never sends it.
  if (!device?.installPackage) return () => undefined;
  const listening = device.addListener('onInstall', ({ why }) =>
    tell(why === 'no' ? t('Nothing was installed.') : t('Android did not install it ({why}). Nothing changed here.', { why })),
  );
  return () => listening.remove();
}
