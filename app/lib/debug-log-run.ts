// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import Constants from 'expo-constants';
import { AppState } from 'react-native';

import { note, noteError, openDebugLog, writeDebugLogNow } from './debug-log';

// The log for testing (lib/debug-log.ts) while a space is open (app/_layout.tsx): its log read,
// the errors nobody caught noted, and Erevos coming to the front or going behind.

let installed = false;

/** For the open space, while it is open (lib/space-running.ts). Returns how to stop. */
export function startDebugLog(): () => void {
  const close = openDebugLog();
  const version = (Constants.expoConfig?.version ?? '').replace(/\./g, '-').toLowerCase();
  note('app', 'space-open', { version, build: Number(Constants.expoConfig?.extra?.build ?? 0) || null }, true);
  if (!installed) {
    installed = true;
    type Handler = (error: unknown, fatal?: boolean) => void;
    const utils = (globalThis as { ErrorUtils?: { getGlobalHandler: () => Handler; setGlobalHandler: (handler: Handler) => void } }).ErrorUtils;
    if (utils) {
      const before = utils.getGlobalHandler();
      utils.setGlobalHandler((error, fatal) => {
        noteError(fatal ? 'crash' : 'app', error, true);
        // A fatal one ends Erevos: what was noted is written first, as far as it can be.
        if (fatal) writeDebugLogNow();
        before(error, fatal);
      });
    }
  }
  const watch = AppState.addEventListener('change', (state) => {
    if (state === 'active') note('app', 'front', undefined, true);
    else if (state === 'background') {
      note('app', 'behind', undefined, true);
      writeDebugLogNow();
    }
  });
  return () => {
    watch.remove();
    close();
  };
}
