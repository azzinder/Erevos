// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { AppState, Platform } from 'react-native';

import { device } from '../modules/erevos-device';

// Copy, in a message's menu: its words on the clipboard, for another app to paste. On Android
// through modules/erevos-device, marked sensitive so the phone's notice of a copy does not show
// them; on a computer and in the web app, the browser's clipboard. Once copied, they are outside
// Erevos: any app that reads the clipboard can read them.

/** Whether this build can copy: an Android build from before the module cannot. */
export const CAN_COPY = Platform.OS === 'web' ? typeof navigator !== 'undefined' && !!navigator.clipboard : !!device;

// What was copied does not stay there for good (12-21 AI-assisted security review): it is taken
// back a minute later, and at once when the space locks, if the clipboard still holds it. Android
// lets an app touch the clipboard only while it is in front, so a copy taken to another app stays
// until Erevos is in front again; it goes then, if its minute is over.
export const COPY_STAYS_MS = 60_000;

let copied: { text: string; until: number } | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

async function takeBack(): Promise<void> {
  const mine = copied;
  if (!mine) return;
  try {
    if (Platform.OS === 'web') {
      // Only if it can be read and is still ours: another copy made since is not ours to clear.
      if ((await navigator.clipboard.readText()) === mine.text) await navigator.clipboard.writeText('');
      if (copied === mine) copied = null;
      return;
    }
    if (!device?.clearCopied) copied = null;
    // Behind another app Android shows Erevos an empty clipboard: left for when it is in front again.
    else if (AppState.currentState === 'active' && device.clearCopied() && copied === mine) copied = null;
  } catch {
    // Not in front, or not allowed to read: asked again when Erevos comes back (copiedDue).
  }
}

/** Erevos is in front again: what was copied goes, if its minute is over. */
export function copiedDue(now = Date.now()): void {
  if (copied && now >= copied.until) void takeBack();
}

/** The space locks or closes: what was copied goes now. */
export function copiedGone(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  void takeBack();
}

function keep(text: string): void {
  copied = { text, until: Date.now() + COPY_STAYS_MS };
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void takeBack();
  }, COPY_STAYS_MS);
}

/** Copies the text. False when it could not. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      await navigator.clipboard.writeText(text);
      keep(text);
      return true;
    }
    const done = device?.copyText(text) ?? false;
    if (done) keep(text);
    return done;
  } catch {
    return false;
  }
}
