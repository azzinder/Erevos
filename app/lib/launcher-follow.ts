// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Launcher icons that follow the app's theme (Appearance → Launcher icons → Colour from the theme):
// each takes the ready colour nearest the theme's (lib/launcher-theme.ts), set as any colour is.
// The app's own look tells the theme's colour (theme/context.tsx), as it tells the call screen and
// the widget, whenever the palette, the style, My colour or the phone's own colours (Material You)
// change; an icon's alias changes only when its nearest colour does. The icons and which of them
// follow are the phone's, not a space's: they show before Erevos is unlocked.

import { nearestThemeColor } from './launcher-theme';
import { LAUNCHER_ICONS, launcherColors, launcherFollows, setLauncherColor, setLauncherFollow, type LauncherIcon } from '../modules/erevos-icons';

let themeColor: string | null = null;

/** The ready colour the icons that follow take now, or null before the theme told it. */
export function followedColor(): ReturnType<typeof nearestThemeColor> | null {
  return themeColor ? nearestThemeColor(themeColor) : null;
}

/** The theme's colour changed (or the app started): every icon that follows takes the nearest. */
export function followTheme(color: string): void {
  themeColor = color;
  const follows = launcherFollows();
  if (!follows) return;
  const colors = launcherColors();
  const nearest = nearestThemeColor(color);
  for (const icon of LAUNCHER_ICONS) {
    if (follows[icon] && colors?.[icon] !== undefined && colors[icon] !== nearest) setLauncherColor(icon, nearest);
  }
}

/** An icon follows the theme from now on, taking its colour at once; or no longer, keeping that colour until another is chosen. */
export function setFollowing(icon: LauncherIcon, on: boolean): boolean {
  if (!setLauncherFollow(icon, on)) return false;
  const nearest = followedColor();
  if (on && nearest) setLauncherColor(icon, nearest);
  return true;
}
