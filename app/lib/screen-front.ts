// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { NavigationContext } from 'expo-router/react-navigation';
import { useContext, useEffect, useState } from 'react';

// Whether the screen something is drawn on is the one in front (FABLE! lightness A3): a screen
// left open under another keeps its place, but what moves on it can rest. Outside a screen of
// a navigator (the password screen, a sheet of its own), it counts as in front.

// It changes only once a screen's slide or fade has ended (#156): told at once on focus and blur,
// both screens drew again and stopped or started their ribbons as the slide began, and the slide
// stuttered. Where no transition ends (a tab, motion off), it changes a little after.
export const FRONT_SETTLES_MS = 450;

export function useScreenInFront(): boolean {
  const navigation = useContext(NavigationContext);
  const [front, setFront] = useState(() => navigation?.isFocused() ?? true);
  useEffect(() => {
    if (!navigation) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const settle = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      setFront(navigation.isFocused());
    };
    const later = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(settle, FRONT_SETTLES_MS);
    };
    settle();
    const shown = navigation.addListener('focus', later);
    const hidden = navigation.addListener('blur', later);
    // Native stack screens say when their slide ended (not in every navigator's event types).
    const ended = (navigation.addListener as (name: string, run: () => void) => () => void)('transitionEnd', settle);
    return () => {
      if (timer) clearTimeout(timer);
      shown();
      hidden();
      ended();
    };
  }, [navigation]);
  return front;
}
