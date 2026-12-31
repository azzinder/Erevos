// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useRef, useSyncExternalStore } from 'react';
import { Pressable, type PressableProps } from 'react-native';

import { endsDouble, onQuickReaction, quickReaction } from '../lib/quick-reaction';
import { press } from '../lib/haptics';

/**
 * What a message's bubble does when tapped: twice in a moment, `react` with the reaction chosen
 * for it (lib/quick-reaction.ts). Undefined, so the bubble takes no taps, while none is chosen or
 * the message takes no reaction. Only for bubbles a single tap does nothing on: a photo still
 * opens at once.
 */
export function useDoubleTap(react?: (emoji: string) => void): (() => void) | undefined {
  const sign = useSyncExternalStore(onQuickReaction, quickReaction, quickReaction);
  const last = useRef(0);
  if (!react || !sign) return undefined;
  return () => {
    const at = Date.now();
    if (!endsDouble(last.current, at)) {
      last.current = at;
      return;
    }
    last.current = 0;
    press();
    react(sign);
  };
}

/** A bubble with it, for a thread that draws its lines without a component each (components/group-chat.tsx). */
export function DoubleTapPressable({ react, ...rest }: PressableProps & { react?: (emoji: string) => void }) {
  return <Pressable onPress={useDoubleTap(react)} {...rest} />;
}
