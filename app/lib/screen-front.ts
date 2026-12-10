// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { NavigationContext } from 'expo-router/react-navigation';
import { useContext, useEffect, useState } from 'react';

// Whether the screen something is drawn on is the one in front (FABLE! lightness A3): a screen
// left open under another keeps its place, but what moves on it can rest. Outside a screen of
// a navigator (the password screen, a sheet of its own), it counts as in front.

export function useScreenInFront(): boolean {
  const navigation = useContext(NavigationContext);
  const [front, setFront] = useState(() => navigation?.isFocused() ?? true);
  useEffect(() => {
    if (!navigation) return;
    setFront(navigation.isFocused());
    const shown = navigation.addListener('focus', () => setFront(true));
    const hidden = navigation.addListener('blur', () => setFront(false));
    return () => {
      shown();
      hidden();
    };
  }, [navigation]);
  return front;
}
