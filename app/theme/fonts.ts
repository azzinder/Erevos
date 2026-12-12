// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { InterTight_400Regular } from '@expo-google-fonts/inter-tight/400Regular';
import { InterTight_600SemiBold } from '@expo-google-fonts/inter-tight/600SemiBold';
import { InterTight_800ExtraBold } from '@expo-google-fonts/inter-tight/800ExtraBold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Comfortaa_400Regular } from '@expo-google-fonts/comfortaa/400Regular';
import { Comfortaa_600SemiBold } from '@expo-google-fonts/comfortaa/600SemiBold';
import { Comfortaa_700Bold } from '@expo-google-fonts/comfortaa/700Bold';
import { Commissioner_400Regular } from '@expo-google-fonts/commissioner/400Regular';
import { Commissioner_600SemiBold } from '@expo-google-fonts/commissioner/600SemiBold';
import { Commissioner_700Bold } from '@expo-google-fonts/commissioner/700Bold';
import { loadAsync, type FontSource } from 'expo-font';

import { applyStyle, shape, type Fonts, type StyleName } from './colors';
import type { Look } from './look';
import { shownFont, shownTitleWeight } from './readies';

// The styles' own fonts, as in LPHL FASOULI (src/lib/style-fonts.ts there). Modernist is set in
// Inter Tight, which has Greek letters (FASOULI uses Archivo for English, which has none, and
// chats mix both). Nocturne is set in Inter, as on the LPHL site: medium (500) for what other
// styles set bold. Each loads only when its style is in use, and the app waits for it before
// switching (theme/context.tsx), so no screen shows in a style without its font. Classic keeps
// the system font, as do Custom and Material You; Matrix the platform's monospace and Paper its
// serif (shape.family), so none of them loads anything.

const TIGHT = {
  fonts: { regular: 'InterTight_400Regular', semibold: 'InterTight_600SemiBold', bold: 'InterTight_800ExtraBold' },
  sources: { InterTight_400Regular, InterTight_600SemiBold, InterTight_800ExtraBold },
};

// The styles that load no font: the system's (Classic, Material You, Custom) or the platform's own family (Matrix, Paper).
type Own = Exclude<StyleName, 'classic' | 'material' | 'custom' | 'matrix' | 'paper'>;
const isOwn = (style: StyleName): style is Own => style in FACES;

const FACES: Record<Own, { fonts: Fonts; sources: Record<string, FontSource> }> = {
  modernist: TIGHT,
  // Neon's narrow letters, as on a sign.
  neon: TIGHT,
  // Aurora: Inter, bold where others are.
  aurora: {
    fonts: { regular: 'Inter_400Regular', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold' },
    sources: { Inter_400Regular, Inter_600SemiBold, Inter_700Bold },
  },
  nocturne: {
    fonts: { regular: 'Inter_400Regular', semibold: 'Inter_600SemiBold', bold: 'Inter_500Medium' },
    sources: { Inter_400Regular, Inter_500Medium, Inter_600SemiBold },
  },
};

// «Narrow» letters over any style (#198): Inter Tight, which Modernist and Neon are set in.
let tightReady = false;
let tightLoading: Promise<void> | null = null;

/** Loads the narrow letters (once); never rejects. If they fail, the text shows in the system font. */
export function ensureTightFonts(): Promise<void> {
  tightLoading ??= loadAsync(TIGHT.sources).then(
    () => {
      tightReady = true;
    },
    () => undefined,
  );
  return tightLoading;
}

/** The narrow letters for the shape tokens: null until loaded. */
export function tightFonts(): Fonts | null {
  return tightReady ? TIGHT.fonts : null;
}

// «Rounded» letters over any style (#198): Comfortaa, which has Greek letters and the accented
// ones of every language of the app. Loaded only when chosen.
const ROUND: { fonts: Fonts; sources: Record<string, FontSource> } = {
  fonts: { regular: 'Comfortaa_400Regular', semibold: 'Comfortaa_600SemiBold', bold: 'Comfortaa_700Bold' },
  sources: { Comfortaa_400Regular, Comfortaa_600SemiBold, Comfortaa_700Bold },
};
let roundReady = false;
let roundLoading: Promise<void> | null = null;

/** Loads the rounded letters (once); never rejects. If they fail, the text shows in the system font. */
export function ensureRoundFonts(): Promise<void> {
  roundLoading ??= loadAsync(ROUND.sources).then(
    () => {
      roundReady = true;
    },
    () => undefined,
  );
  return roundLoading;
}

/** The rounded letters for the shape tokens: null until loaded. */
export function roundFonts(): Fonts | null {
  return roundReady ? ROUND.fonts : null;
}

/** The letters a font choice brings with it, loaded: the narrow or the rounded ones; undefined for a choice that has none of its own. */
export const ensureChosenFonts = (font: string | undefined): Promise<void> | undefined =>
  font === 'tight' ? ensureTightFonts() : font === 'round' ? ensureRoundFonts() : undefined;
/** Whether the letters of a font choice are still to load. */
export const chosenFontsMissing = (font: string): boolean => (font === 'tight' && !tightReady) || (font === 'round' && !roundReady);

const ready = new Set<StyleName>();
const loading = new Map<StyleName, Promise<void>>();

/** Loads the fonts a style needs (once); never rejects. If they fail, the style shows in the system font. */
export function ensureStyleFonts(style: StyleName): Promise<void> {
  if (!isOwn(style)) return Promise.resolve();
  let p = loading.get(style);
  if (!p) {
    p = loadAsync(FACES[style].sources).then(
      () => {
        ready.add(style);
      },
      () => undefined,
    );
    loading.set(style, p);
  }
  return p;
}

/** A style's fonts for the shape tokens (applyStyle): null until they are loaded, as an unknown name would show every text in the regular weight. */
export function styleFonts(style: StyleName): Fonts | null {
  return isOwn(style) && ready.has(style) ? FACES[style].fonts : null;
}

// Clear view's letters (theme/clear.ts): Commissioner (SIL OFL 1.1), wide open shapes with Greek,
// loaded only when Clear view is on.
const CLEAR_FACE = {
  fonts: { regular: 'Commissioner_400Regular', semibold: 'Commissioner_600SemiBold', bold: 'Commissioner_700Bold' } as Fonts,
  sources: { Commissioner_400Regular, Commissioner_600SemiBold, Commissioner_700Bold } as Record<string, FontSource>,
};
let clearReady = false;
let clearLoading: Promise<void> | null = null;

/** Loads Clear view's letters (once); never rejects. If they fail, Clear view shows in the system font. */
export function ensureClearFonts(): Promise<void> {
  clearLoading ??= loadAsync(CLEAR_FACE.sources).then(
    () => {
      clearReady = true;
    },
    () => undefined,
  );
  return clearLoading;
}

/** Clear view's letters for the shape tokens: null until loaded. */
export function clearFonts(): Fonts | null {
  return clearReady ? CLEAR_FACE.fonts : null;
}

/**
 * Sets the module-level shape tokens (theme/colors.ts) wholly for a shown look: its style's shapes
 * and fonts, and in Clear view its own letters once loaded. Used by ThemeProvider as it renders and
 * by ChatTheme when a chat closes, so leaving a chat never drops Clear view's letters.
 */
export function applyLookShape(look: Look): void {
  // The letters chosen, or a ready-made look's own (theme/readies.ts).
  const letters = shownFont(look);
  applyStyle(look.style, styleFonts(look.style), look.look, letters);
  // Narrow or rounded letters chosen over the style's: its three faces, in place of the style's own.
  if (letters === 'tight') shape.fonts = tightFonts();
  if (letters === 'round') shape.fonts = roundFonts();
  const chosen = <T extends string>(w: string): T | null => (w === 'style' ? null : (w as T));
  shape.weights = { name: chosen(look.nameWeight), title: chosen(shownTitleWeight(look)), body: chosen(look.bodyWeight) };
  if (look.clear) {
    // Clear view keeps its own letters and weights, over every other choice.
    shape.fonts = clearFonts();
    shape.weights = { name: null, title: null, body: null };
  }
}
