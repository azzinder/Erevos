// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, useColorScheme } from 'react-native';

import { moves } from '../lib/motion';
import { useReduceMotion } from '../lib/reduce-motion';
import { phoneTones } from '../modules/erevos-look';
import { setCallLook } from '../modules/erevos-phone';
import { refreshWidget } from '../modules/erevos-widget';
import { followTheme } from '../lib/launcher-follow';

import { buildColors, resolveScheme, setSystemTones, type Colors, type SystemTones } from './colors';
import { applyLookShape, clearFonts, ensureClearFonts, ensureStyleFonts, chosenFontsMissing, ensureChosenFonts } from './fonts';
import { fillsTheirs, oursInks, theirsFor, theirsInks, withOwnBubbles } from './bubbles';
import { clearColors, clearLook } from './clear';
import { shownGlassKind, withLook } from './glass';
import { changeLook, type Look } from './look';
import { shownFont, shownWallpaper } from './readies';

export interface Theme {
  look: Look;
  colors: Colors;
  scheme: 'light' | 'dark';
  /** Changes the look (theme/look.ts says how), once the fonts of a new style are loaded. */
  setLook: (patch: Partial<Look>) => Promise<void>;
}

const ThemeContext = createContext<Theme | null>(null);

// The phone's own colours (Material You), read again whenever Erevos comes back to the screen, as
// a new wallpaper may have changed them.
function usePhoneTones(): SystemTones | null {
  const [tones, setTones] = useState(phoneTones);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const next = phoneTones();
      setTones((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    });
    return () => subscription.remove();
  }, []);
  return tones;
}

// Gives every screen the colours and shapes of `look`. `onChange` keeps a changed look (the root
// layout saves it in the open space). The shape tokens and the phone's colours are module-level
// (theme/colors.ts), set here before anything renders, and every component that reads them takes
// the theme too, so it renders again when they change.
export function ThemeProvider({ look: kept, onChange, children, phone = false, iconsFollow = false }: {
  look: Look;
  onChange: (look: Look) => Promise<void> | void;
  children: ReactNode;
  /** The app's own look (app/_layout.tsx), which the phone's call screen and widget follow; never a chat's own. */
  phone?: boolean;
  /** Whether the launcher icons that follow the theme take this look's colour: only the first space's,
   *  once it is open, never the default the app starts with (lib/launcher-follow.ts). */
  iconsFollow?: boolean;
}) {
  const system = useColorScheme();
  // Clear view (theme/clear.ts) draws over every other choice; what is kept stays as chosen.
  const look = useMemo(() => clearLook(kept), [kept]);
  const current = useRef(kept);
  current.current = kept;
  // The last style asked for: one asked for while the fonts of another load wins.
  const asked = useRef(0);
  const tones = usePhoneTones();
  setSystemTones(tones);
  const reduce = useReduceMotion();
  // The style's shapes and fonts, and Clear view's own letters (Commissioner) once loaded.
  const [clearTick, clearLoaded] = useState(0);
  applyLookShape(look);
  useEffect(() => {
    if (look.clear && !clearFonts()) void ensureClearFonts().then(() => clearLoaded((n) => n + 1));
  }, [look.clear]);
  useEffect(() => {
    // The narrow or rounded letters of a kept look come after the first screen; every screen takes them then.
    const letters = shownFont(look);
    if (chosenFontsMissing(letters)) void ensureChosenFonts(letters)?.then(() => clearLoaded((n) => n + 1));
  }, [look.font, look.style, look.customGround, look.customAccent]);

  const theme = useMemo<Theme>(() => {
    const scheme = resolveScheme(look.style, look.theme, system, look.customGround);
    // As it is drawn: over a style's own scene the glass is in panes, whichever kind is kept.
    const wall = shownWallpaper(look);
    const drawn = shownGlassKind(look.style, look.look, look.glassKind, wall, look.glassBehind);
    return {
      look: drawn === look.glassKind ? look : { ...look, glassKind: drawn },
      scheme,
      colors: look.clear ? clearColors(scheme, look.clearStrong) : withOwnBubbles(withLook(buildColors(look.style, scheme, look.palette, look), {
        look: look.look,
        glassKind: look.glassKind,
        glassBehind: look.glassBehind,
        style: look.style,
        scheme,
        palette: look.palette,
        customAccent: look.customAccent,
        wallpaper: shownWallpaper(look),
      }), look),
      setLook: async (patch) => {
        if (patch.style) {
          const n = ++asked.current;
          await ensureStyleFonts(patch.style);
          if (n !== asked.current) {
            const { style: _style, prevStyle: _prev, ...rest } = patch;
            if (!Object.keys(rest).length) return;
            patch = rest;
          }
        }
        if (patch.clear) await ensureClearFonts();
        // The letters the look will be shown in (its own, or a ready-made look's) are there before it is kept.
        await ensureChosenFonts(shownFont(changeLook(current.current, patch)));
        const next = changeLook(current.current, patch);
        current.current = next;
        await onChange(next);
      },
    };
    // clearTick: Clear view's letters came, so every screen takes them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [look, system, onChange, tones, clearTick]);

  // The phone's call screen follows the look (#152): light or dark as the look would be by day and
  // by night (the phone's own when they differ), the accent, and the motion effects; and so does the
  // widget in "As the app" (#153). The app's own look only: a chat with a look of its own leaves them.
  const accent = theme.colors.primary;
  const callScheme = callLookScheme(look);
  const callMotion = moves(look.motion, reduce);
  useEffect(() => {
    if (!phone) return;
    setCallLook(callScheme, accent, callMotion);
    refreshWidget();
  }, [phone, callScheme, accent, callMotion]);
  // The launcher icons that follow the theme (lib/launcher-follow.ts) take its colour by day, so
  // they do not change between day and night where the look does.
  const iconColor = useMemo(() => iconColorOf(look), [look, tones]);
  useEffect(() => {
    if (phone && iconsFollow) followTheme(iconColor);
  }, [phone, iconsFollow, iconColor]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/** The theme's colour the launcher icons follow (lib/launcher-follow.ts): the look's accent by day. */
export function iconColorOf(look: Look): string {
  return buildColors(look.style, resolveScheme(look.style, look.theme, 'light', look.customGround), look.palette, look).primary;
}

/** The look's light or dark for the phone's call screen: 'system' where it follows the phone. */
export function callLookScheme(look: Look): 'light' | 'dark' | 'system' {
  const day = resolveScheme(look.style, look.theme, 'light', look.customGround);
  const night = resolveScheme(look.style, look.theme, 'dark', look.customGround);
  return day === night ? day : 'system';
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme outside ThemeProvider');
  return theme;
}

/** Whether effects run (#139): Motion effects on in Appearance, and the phone not asking for reduced motion. */
export function useMotion(): boolean {
  const { look } = useTheme();
  return moves(look.motion, useReduceMotion());
}

export function useColors(): Colors {
  return useTheme().colors;
}

/**
 * A screen's styles made from the colours (and the shape tokens), made again when they change.
 * `make` is a module-level function returning StyleSheet.create(…), so it never changes.
 */
export function useStyles<T>(make: (colors: Colors) => T): T {
  const { colors } = useTheme();
  return useMemo(() => make(colors), [colors, make]);
}

/**
 * A bubble's inks on other networks (theme/bubbles.ts oursInks, theirsInks): every part drawn inside
 * takes the inks that read on that side's tile.
 */
/**
 * Their bubble in an Erevos chat in a colour chosen for it (#178): what is drawn inside takes the inks
 * stepped on that tile (theirsInks), as on other networks; otherwise as it is.
 */
export function TheirsChosenInks({ on, colour, children }: { on: boolean; colour?: string; children: ReactNode }) {
  return on || colour ? <BubbleInks mine={false} colour={colour}>{children}</BubbleInks> : <>{children}</>;
}

/** `colour`: the one chosen for who wrote it, in a group (lib/person-colour.ts). */
export function BubbleInks({ mine, colour, children }: { mine: boolean; colour?: string; children: ReactNode }) {
  const theme = useTheme();
  // In a Thread (12-12) there is no tile: the words lie on the page, in its own inks.
  const flat = theme.look.chatView === 'thread' && !theme.look.clear;
  const value = useMemo(() => {
    if (flat) return theme;
    if (mine) return { ...theme, colors: oursInks(theme.colors) };
    return { ...theme, colors: theirsInks(colour && fillsTheirs(theme.colors, theme.look) ? theirsFor(theme.colors, colour) : theme.colors) };
  }, [mine, colour, theme, flat]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
