// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The launcher icons' module for the checks (checks/node-hooks.mjs): each icon's colour and whether
// it follows the theme, in memory, and every colour set, in order, for a check to read.
export type LauncherIcon = 'erevos' | 'phone' | 'sms' | 'contacts' | 'camera';
export const LAUNCHER_ICONS: LauncherIcon[] = ['erevos', 'phone', 'sms', 'contacts', 'camera'];

const colors: Partial<Record<LauncherIcon, string>> = { erevos: 'red', phone: 'green', sms: 'blue', contacts: 'violet', camera: 'orange' };
const follows: Partial<Record<LauncherIcon, boolean>> = {};
/** Each colour set, as icon:colour. */
export const colorsSet: string[] = [];

export function launcherColors(): Partial<Record<LauncherIcon, string>> {
  return { ...colors };
}
export function setLauncherColor(icon: LauncherIcon, color: string): boolean {
  colors[icon] = color;
  colorsSet.push(`${icon}:${color}`);
  return true;
}
export function launcherFollows(): Partial<Record<LauncherIcon, boolean>> {
  return { ...follows };
}
export function setLauncherFollow(icon: LauncherIcon, on: boolean): boolean {
  follows[icon] = on;
  return true;
}
