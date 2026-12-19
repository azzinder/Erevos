// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useTheme, ThemeProvider, type Theme } from './context';
import { applyLookShape, ensureStyleFonts } from './fonts';
import type { Look } from './look';

/** A chat's own look, as the chat showing tells it to the screen that draws it, and how to keep a new one (null: the space's again). */
export interface ChatLook {
  look: Look | null;
  save: (look: Look | null) => Promise<void>;
}

// A chat's own look: inside it, every screen part takes the look given to that chat (Appearance,
// from its details) instead of the space's. Without one, the chat takes the space's look. The
// shape tokens are module-level (theme/colors.ts): a chat's style sets them while it shows, and
// leaving it sets the space's again for the screens under it.
// The whole app's look, seen from inside a chat: Bubbles or Thread as the app has it, for a chat that
// reads as the app does (#209). Null outside a chat.
const AppLook = createContext<Theme | null>(null);

/** The whole app's look, inside a chat with a look of its own or not; null outside one. */
export function useAppLook(): Theme | null {
  return useContext(AppLook);
}

/** Whether two looks differ only in the chat's own Bubbles or Thread. */
function sameButView(a: Look, b: Look): boolean {
  const rest = (look: Look) => JSON.stringify({ ...look, chatViewHere: null, viewOnly: null, chatView: null });
  return rest(a) === rest(b);
}

export function ChatTheme({ look, onChange, children }: {
  look: Look | null;
  /** Keeps the chat's new look; null: it follows the app's again. */
  onChange: (look: Look | null) => Promise<void> | void;
  children: ReactNode;
}) {
  const app = useTheme();
  const outer = app.look;
  // The motion effects and the live line are the space's, whatever look the chat has (#139). Bubbles
  // or Thread is the chat's own when it chose one (#209: one chat as a Thread, the rest in Bubbles),
  // else the app's. In Easy-read view every chat is drawn clear, whatever look of its own it has.
  // A chat that chose only its view (viewOnly) is the app's look as it is now, with that view.
  const own = look?.chatViewHere && look.chatViewHere !== 'app' ? look.chatViewHere : outer.chatView;
  const base = useMemo(() => (look?.viewOnly ? { ...outer, chatViewHere: look.chatViewHere, viewOnly: true } : look), [look, outer]);
  const shown = useMemo(() => (base && !outer.clear ? { ...base, motion: outer.motion, liveWhere: outer.liveWhere, homeView: outer.homeView, chatView: own } : outer), [base, outer, own]);
  // Bubbles or Thread chosen in a chat that follows the app keeps only that (#209, FABLE! φ1): the
  // chat's colours go on following the app's, and As the whole app makes it follow wholly again.
  // Anything else changed there makes a look of its own, as before.
  const change = useCallback(
    (next: Look) => {
      // Easy-read view draws every chat alike (#251): nothing chosen in a chat is kept while it is on,
      // so a chat never takes Easy-read view's flat look as a look of its own.
      if (outer.clear) return;
      if (!look || look.viewOnly) {
        if (sameButView(next, shown)) return onChange(next.chatViewHere === 'app' ? null : { ...outer, chatViewHere: next.chatViewHere, viewOnly: true });
        return onChange({ ...next, viewOnly: false });
      }
      return onChange(next);
    },
    [look, shown, outer, onChange],
  );
  // A style whose fonts are not loaded yet draws in the phone's own until they are.
  const [, loaded] = useState(0);
  useEffect(() => {
    let active = true;
    void ensureStyleFonts(shown.style).then(() => active && loaded((n) => n + 1));
    return () => {
      active = false;
    };
  }, [shown.style]);
  // Leaving the chat sets the space's shape again, wholly (Clear view's letters too).
  useEffect(() => () => applyLookShape(outer), [outer]);
  return (
    <AppLook.Provider value={app}>
      <ThemeProvider look={shown} onChange={change}>
        {children}
      </ThemeProvider>
    </AppLook.Provider>
  );
}
