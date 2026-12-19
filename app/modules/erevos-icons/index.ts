// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { requireOptionalNativeModule } from 'expo-modules-core';

import { ALL_COLORS, LAUNCHER_FORMS, type FixedColor, type FormColor, type LauncherForm } from '../../lib/launcher-forms';

// The colour of each launcher icon (modules/erevos-icons, Appearance → Launcher icons). Android
// only; null on other platforms and in a build made before this module was added, where the choice
// is not offered.
export type LauncherIcon = 'erevos' | 'phone' | 'sms' | 'contacts' | 'camera';
/** A fixed colour, the ones Appearance offers; an icon that follows the theme shows one of the
 *  theme's ready colours instead (lib/launcher-theme.ts). */
export type LauncherColor = FixedColor;
export type LauncherShownColor = FormColor;

export const LAUNCHER_ICONS: LauncherIcon[] = ['erevos', 'phone', 'sms', 'contacts', 'camera'];
export const LAUNCHER_COLORS: LauncherColor[] = ['red', 'orange', 'green', 'blue', 'violet', 'dark'];

const native = requireOptionalNativeModule<{
  colors(): Record<string, string> | null;
  setColor(icon: string, color: string): boolean;
  // Missing in a build before the theme's colours (lib/launcher-theme.ts).
  follows?(): Record<string, boolean> | null;
  setFollow?(icon: string, on: boolean): boolean;
  // Missing in a build before the forms (lib/launcher-forms.ts).
  forms?(): Record<string, string> | null;
  setForm?(icon: string, form: string): boolean;
  // Missing in a build before the calculator.
  calculator?(): boolean | null;
  setCalculator?(code: string): boolean;
  calculatorOff?(): boolean;
  // Missing in a build before the modules.
  setShown?(icon: string, shown: boolean): boolean;
  // Missing in a build before the Camera's icon.
  camera?(): boolean | null;
  setCamera?(wanted: boolean): boolean;
  setCameraAllowed?(allowed: boolean): boolean;
}>('ErevosIcons');

/** Each icon's colour as the launcher shows it now (an icon this app has not, missing), or null where there is no choice. */
export function launcherColors(): Partial<Record<LauncherIcon, LauncherShownColor>> | null {
  try {
    const colors = native?.colors();
    if (!colors) return null;
    const known = (color: string | undefined): color is LauncherShownColor => ALL_COLORS.includes(color as LauncherShownColor);
    // Erevos Lite has no Phone, no SMS and no camera, so no icons of theirs: the others are enough.
    if (!LAUNCHER_ICONS.filter((icon) => icon !== 'phone' && icon !== 'sms' && icon !== 'camera').every((icon) => known(colors[icon]))) return null;
    if (!LAUNCHER_ICONS.every((icon) => colors[icon] === undefined || known(colors[icon]))) return null;
    return colors as Record<LauncherIcon, LauncherShownColor>;
  } catch {
    return null;
  }
}

/** Shows the icon in that colour in the launcher; false if it could not be changed. */
export function setLauncherColor(icon: LauncherIcon, color: LauncherShownColor): boolean {
  try {
    return native?.setColor(icon, color) ?? false;
  } catch {
    return false;
  }
}

/** Which icons follow the app's theme, or null where this build has no theme's colours. */
export function launcherFollows(): Partial<Record<LauncherIcon, boolean>> | null {
  try {
    const follows = native?.follows?.();
    if (!follows) return null;
    return Object.fromEntries(Object.entries(follows).filter(([icon]) => LAUNCHER_ICONS.includes(icon as LauncherIcon))) as Partial<Record<LauncherIcon, boolean>>;
  } catch {
    return null;
  }
}

/** Whether an icon follows the app's theme (its colour is then set by lib/launcher-follow.ts); false if it could not be kept. */
export function setLauncherFollow(icon: LauncherIcon, on: boolean): boolean {
  try {
    return native?.setFollow?.(icon, on) ?? false;
  } catch {
    return false;
  }
}

/** The form of each icon that takes one (Phone, SMS, Contacts, Camera) as the launcher shows it now, or null where this build has no forms. */
export function launcherForms(): Partial<Record<LauncherIcon, LauncherForm>> | null {
  try {
    const forms = native?.forms?.();
    if (!forms) return null;
    const known = Object.entries(forms).filter(([icon, form]) => LAUNCHER_ICONS.includes(icon as LauncherIcon) && LAUNCHER_FORMS.includes(form as LauncherForm));
    return Object.fromEntries(known) as Partial<Record<LauncherIcon, LauncherForm>>;
  } catch {
    return null;
  }
}

/** Shows the icon in that form, its colour kept; false if it could not be changed. */
export function setLauncherForm(icon: LauncherIcon, form: LauncherForm): boolean {
  try {
    return native?.setForm?.(icon, form) ?? false;
  } catch {
    return false;
  }
}

/** Whether a calculator stands in place of Erevos's icon (CalculatorActivity.kt); null where it cannot. */
export function calculatorOn(): boolean | null {
  try {
    return native?.calculator?.() ?? null;
  } catch {
    return null;
  }
}

/** A calculator in place of Erevos's icon, opening Erevos with `code` then =; or a new code for it. */
export function setCalculator(code: string): boolean {
  try {
    return native?.setCalculator?.(code) ?? false;
  } catch {
    return false;
  }
}

/** Erevos's own icon again, and no calculator. */
export function calculatorOff(): boolean {
  try {
    return native?.calculatorOff?.() ?? false;
  } catch {
    return false;
  }
}

/** Takes the Phone's or the SMS's icon off the phone's apps, or puts it back (lib/modules.ts); false where it cannot. */
export function setLauncherShown(icon: 'phone' | 'sms', shown: boolean): boolean {
  try {
    return native?.setShown?.(icon, shown) ?? false;
  } catch {
    return false;
  }
}

/** Whether the owner put the Camera's icon among the phone's apps; null where this app has no camera, or this build no such icon. */
export function cameraIconOn(): boolean | null {
  try {
    return native?.camera?.() ?? null;
  } catch {
    return null;
  }
}

/** Puts the Camera's icon among the phone's apps, or takes it off; false where it cannot. It shows
 *  while the Collection is on and no calculator stands in place of Erevos. */
export function setCameraIcon(wanted: boolean): boolean {
  try {
    return native?.setCamera?.(wanted) ?? false;
  } catch {
    return false;
  }
}

/** Tells whether the Collection is on, which the Camera's icon and the Camera shortcut on Erevos's icon follow. */
export function setCameraAllowed(allowed: boolean): boolean {
  try {
    return native?.setCameraAllowed?.(allowed) ?? false;
  } catch {
    return false;
  }
}
