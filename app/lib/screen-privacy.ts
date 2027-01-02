// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { device } from '../modules/erevos-device';
import { secureGet, secureSet } from './secure';
import { windowPrivate } from './screen-sources';
import { onWindows } from './shell';

// Keeping Erevos's screen out of screenshots, screen recordings and the recent apps preview
// (Android's FLAG_SECURE, modules/erevos-device). Without it, the last screen shown stays as a
// picture among the recent apps until Erevos opens again, so whoever holds the unlocked phone a
// moment sees a hidden chat without its PIN. Hidden chats keep out of it while they are open and
// the setting is on (app/chat.tsx), and the Collection does while it is shown (app/collection.tsx), and a chat
// either phone set to block screenshots (`shots`, Contact.shots) while it shows. A space with a password lock does too, unless the owner turns it off in
// Screenshots, or every screen does with it set to Always (#190): the setting is the phone's, the
// same in every space, so it tells nothing of which opened. Every activity of Erevos follows, a
// call's screen too (SecureScreens.kt).
// While the phone's screen is shown in a call (`sharing`, lib/screen-share.ts), all of Erevos is kept
// out of it, whatever the setting.
// Erevos for Windows keeps its window out the same way (desktop/main.js, setContentProtection):
// Windows leaves it out of screenshots, recordings and a screen shared by another app, but not out
// of the pictures of the windows open (Alt+Tab), nor from a program that reads the computer's memory.
// Other platforms have no such switch, and nothing happens there.

const KEY = 'erevos.screen-private';

/** Whether this phone can keep Erevos out of screenshots. */
export const CAN_KEEP_PRIVATE = typeof device?.setSecure === 'function' || onWindows();

// How many ask for each reason: screens lie over one another (a locked chat under a locked group it
// forwards to), and the one under stays private while the one over goes. The lock is a setting,
// on or off, not a screen.
const reasons = new Map<string, number>();

/** Keeps the screen private while any reason asks for it: `why` asks, or no longer. Said again on
 *  every change, so a screen made anew (Erevos swiped away and opened) gets it too. */
export function keepPrivate(why: 'lock' | 'hidden' | 'chat' | 'collection' | 'home' | 'shots' | 'once' | 'sharing', on: boolean): void {
  const was = reasons.get(why) ?? 0;
  const now = why === 'lock' ? (on ? 1 : 0) : Math.max(0, was + (on ? 1 : -1));
  if (now) reasons.set(why, now);
  else reasons.delete(why);
  if (device?.setSecure) device.setSecure(reasons.size > 0);
  // `sharing` has a word of its own there (screenShown).
  else if (CAN_KEEP_PRIVATE) windowPrivate([...reasons.keys()].some((reason) => reason !== 'sharing'));
}

/**
 * Screenshots (#190), the phone's, the same in every space: `off`, screenshots work everywhere but in
 * a chat that asks to keep them out and a photo seen once; `locked`, the default, a space with a
 * password lock and hidden chats are kept out too; `always`, every screen of Erevos is, the password
 * screen and a call's too, from before a space opens.
 */
export type ScreenPrivacy = 'off' | 'locked' | 'always';

/** The setting as kept: 'on' (kept before Always came, and read so by an Erevos from before) is `locked`. */
export function screenPrivacyOf(kept: string | null): ScreenPrivacy {
  return kept === 'off' ? 'off' : kept === 'always' ? 'always' : 'locked';
}

/** Whether the setting keeps the screens out now: always, or in an open space with a password lock. */
export function lockKeeps(mode: ScreenPrivacy, open: boolean, passwordLock: boolean): boolean {
  return mode === 'always' || (mode === 'locked' && open && passwordLock);
}

export async function loadScreenPrivacyMode(): Promise<ScreenPrivacy> {
  return screenPrivacyOf(await secureGet(KEY));
}

/** Whether hidden chats keep out of screenshots: unless Screenshots is off. */
export async function loadScreenPrivacy(): Promise<boolean> {
  return (await loadScreenPrivacyMode()) !== 'off';
}

/** Keeps the setting, and tells the phone whether it is Always, for screens that open before the app's code runs (SecureScreens.kt). */
export async function saveScreenPrivacyMode(mode: ScreenPrivacy): Promise<void> {
  await secureSet(KEY, mode === 'locked' ? 'on' : mode);
  device?.setSecureAlways?.(mode === 'always');
}

/** Says Always to the phone again, as the app starts: a backup put back, or a phone that forgot it. */
export async function sayScreenPrivacy(): Promise<ScreenPrivacy> {
  const mode = await loadScreenPrivacyMode();
  device?.setSecureAlways?.(mode === 'always');
  return mode;
}
