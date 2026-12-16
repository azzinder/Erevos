// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Platform } from 'react-native';

import { device } from '../modules/erevos-device';

// Whether this phone's screen is being recorded, while a call goes on: Android 15 and later tell
// an app when its screen shows in a recording, and when no longer (ScreenRecording.kt). A call
// with a contact, or in a group, tells the others as it changes, if their Erevos takes it
// (lib/call.ts, lib/group-call.ts), and their call screen says so; this one's too, so the owner
// knows they were told. Older Android, a computer, a browser, or a camera pointed at the screen
// tell nothing: no word of it says only that, not that nothing records.

/** Watches whether the screen is being recorded, `told` at once and as it changes, until the
 *  function given back is called; null where this phone cannot tell. */
export function watchScreenRecording(told: (recorded: boolean) => void): (() => void) | null {
  if (Platform.OS !== 'android' || !device?.screenRecordingWatch) return null;
  const subscription = device.addListener('onScreenRecording', (event) => told(event.recorded === true));
  let watching = false;
  try {
    watching = device.screenRecordingWatch();
  } catch {
    watching = false;
  }
  if (!watching) {
    subscription.remove();
    return null;
  }
  return () => {
    subscription.remove();
    try {
      device?.screenRecordingStop?.();
    } catch {
      // Gone with the app.
    }
  };
}
