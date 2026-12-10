// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import Constants from 'expo-constants';
import { AppState } from 'react-native';

import { debugLogOn, note, noteError, noteStall, openDebugLog, stallOf, STALL_EVERY_MS, watchDebugLog, writeDebugLogNow } from './debug-log';
import { noteUnhandledRejections, watchAppEvents } from './debug-log-events';

// The log for testing (lib/debug-log.ts) while a space is open (app/_layout.tsx): its log read,
// the errors nobody caught noted, Erevos coming to the front or going behind, and, while it is in
// front with the log on, each time its own work held everything up for half a second or more (#146):
// a look every quarter second that comes that late means nothing else could run, taps included. The
// looks run only while Erevos is in front and the log is on.

let installed = false;

/** For the open space, while it is open (lib/space-running.ts). Returns how to stop. */
export function startDebugLog(): () => void {
  const close = openDebugLog();
  const version = (Constants.expoConfig?.version ?? '').replace(/\./g, '-').toLowerCase();
  note('app', 'space-open', { version, build: Number(Constants.expoConfig?.extra?.build ?? 0) || null }, true);
  const unwatchEvents = watchAppEvents();
  if (!installed) {
    installed = true;
    noteUnhandledRejections();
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
  let looks: ReturnType<typeof setInterval> | null = null;
  let front: number | null = null;
  const stopLooking = () => {
    if (looks) clearInterval(looks);
    looks = null;
  };
  const look = () => {
    stopLooking();
    if (!debugLogOn() || AppState.currentState !== 'active') return;
    let before = Date.now();
    looks = setInterval(() => {
      const now = Date.now();
      const ms = stallOf(before, now);
      before = now;
      if (ms) noteStall(ms, front === null ? null : now - ms - front, now);
    }, STALL_EVERY_MS);
  };
  look();
  // The log turned on or off (or read as the space opens): the looks start or stop with it.
  const unwatch = watchDebugLog(() => {
    if (!debugLogOn()) stopLooking();
    else if (!looks) look();
  });
  const watch = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      front = Date.now();
      note('app', 'front', undefined, true);
      look();
    } else {
      // Behind, the looks would come late only because Erevos sleeps.
      stopLooking();
      if (state === 'background') {
        note('app', 'behind', undefined, true);
        writeDebugLogNow();
      }
    }
  });
  return () => {
    unwatchEvents();
    watch.remove();
    unwatch();
    stopLooking();
    close();
  };
}
