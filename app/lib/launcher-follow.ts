// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Launcher icons that follow the app's theme (Appearance → Launcher icons → Colour from the theme):
// each takes the ready colour nearest the theme's (lib/launcher-theme.ts), set as any colour is.
// The app's own look tells the theme's colour (theme/context.tsx), as it tells the call screen and
// the widget, whenever the palette, the style, My colour or the phone's own colours (Material You)
// change; an icon's alias changes only when its nearest colour does. The icons and which of them
// follow are the phone's, not a space's: they show before Erevos is unlocked. They follow the first
// space's look only: opening another space changes nothing on the phone's home screen, nor does a
// change of look made there, and there no colour from the theme is offered (app/_layout.tsx).

import { nearestThemeColor } from './launcher-theme';
import { currentSpace, spaceOpenNow } from '../lock/keys';
import { LAUNCHER_ICONS, launcherColors, launcherFollows, setLauncherColor, setLauncherFollow, type LauncherIcon } from '../modules/erevos-icons';

let themeColor: string | null = null;

/** Whether the space open now is the one the icons follow: the first. */
export function followsHere(): boolean {
  return spaceOpenNow() && currentSpace().space === 0;
}

/** The ready colour the icons that follow take now, or null before the theme told it. */
export function followedColor(): ReturnType<typeof nearestThemeColor> | null {
  return themeColor && followsHere() ? nearestThemeColor(themeColor) : null;
}

/** The theme's colour changed (or the app started): every icon that follows takes the nearest. */
export function followTheme(color: string): void {
  // Another space's look, even for the moment its look shows before Erevos says which is open.
  if (!followsHere()) return;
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
