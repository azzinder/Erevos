// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect } from 'react';
import { Platform } from 'react-native';

import { FOCUS_STYLE_ID, focusCss } from '../lib/focus-ring';
import { useTheme } from '../theme/context';

// In the browser and the computer app (#138): what the keyboard is on shows a ring in the look's
// colour, as Tab moves through buttons, links and fields. The fields keep no outline of their own
// (components/ui.tsx webNoOutline), so the ring is set here over it; a click on a button shows none
// (:focus-visible), as a browser has it.

/** Puts the rules in the page, and changes them as the look does; nothing off the web. */
export function FocusRing() {
  const { colors, look } = useTheme();
  const clear = look.clear;
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    let style = document.getElementById(FOCUS_STYLE_ID) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement('style');
      style.id = FOCUS_STYLE_ID;
      document.head.appendChild(style);
    }
    style.textContent = focusCss(colors.primary, clear);
  }, [colors.primary, clear]);
  return null;
}
