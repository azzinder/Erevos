// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Clear view (Καθαρή όψη, his word «φτιάξ' το» on 12-11, for people who see little): flat, no
// wallpaper, no glass, no blur, no motion, its own colours in which every text reads at 7:1 and every
// edge at 3:1 (checks/clear-view.check.ts). Plan: erevos-ui-preview/clear-view/ΥΛΟΠΟΙΗΣΗ-ΚΑΘΑΡΗ-ΟΨΗ.md.

import type { Colors } from './colors';
import type { Look } from './look';

type Clear = Omit<Colors, 'ground' | 'sheet' | 'popover'>;

export const CLEAR: Record<'light' | 'dark', Clear> = {
  dark: {
    background: '#0D1B2E',
    surface: '#1A2C45',
    surfaceAlt: '#1A2C45',
    surfacePressed: '#22385A',
    border: '#7088AB',
    text: '#F7F9FC',
    textMuted: '#CDD6E4',
    textFaint: '#CDD6E4',
    primary: '#FFD23F',
    primaryPressed: '#E6B92A',
    onPrimary: '#0D1B2E',
    primarySoft: '#1A2C45',
    hero: '#FFD23F',
    heroText: '#0D1B2E',
    heroMuted: '#0D1B2E',
    success: '#5BE8A9',
    warning: '#FFD23F',
    danger: '#FFBAB3',
    overlay: 'rgba(0, 0, 0, 0.6)',
    accentText: '#FFD23F',
  },
  light: {
    background: '#F5F8FC',
    surface: '#FFFFFF',
    surfaceAlt: '#FFFFFF',
    surfacePressed: '#E4EBF4',
    border: '#5B6B82',
    text: '#0D1B2E',
    textMuted: '#3B4A60',
    textFaint: '#3B4A60',
    primary: '#0D1B2E',
    primaryPressed: '#1F3350',
    onPrimary: '#FFD23F',
    primarySoft: '#EDF2F8',
    hero: '#0D1B2E',
    heroText: '#FFD23F',
    heroMuted: '#FFD23F',
    success: '#064F33',
    warning: '#5E3A00',
    danger: '#8A1A13',
    overlay: 'rgba(13, 27, 46, 0.55)',
    accentText: '#0D1B2E',
  },
};

/** How much larger every text is in Clear view: Large, Larger, Largest (about 1, 1.15 and 1.32 over Large). */
export type ClearSize = 'large' | 'larger' | 'largest';
export const CLEAR_SIZES: ClearSize[] = ['large', 'larger', 'largest'];
export const CLEAR_TEXT_SCALES: Record<ClearSize, number> = { large: 1.2, larger: 1.38, largest: 1.58 };
/** The plan's «Large», the smallest of the three. */
export const CLEAR_TEXT_SCALE = CLEAR_TEXT_SCALES.large;
/** Clear view's smallest button or tab, dp (Κ2): a finger's width and more. */
export const CLEAR_TARGET = 56;
/** The word under a sign in Clear view (Κ2), before its scale: about 16 sp at «Large», as the bar's. */
export const CLEAR_WORD = 13.5;
/** The bar at the left of a chat with something new on Clear view's home, dp (Κ3). */
export const CLEAR_NEW_BAR = 6;
/** The line at the left of our own messages in Clear view (Κ4), dp. */
export const CLEAR_MINE_LINE = 5;
/** How many lines of a new message Clear view's home shows (FABLE! ν2): enough for most, never screens of it. */
export const CLEAR_NEW_LINES = 8;
/** The phone's own letter scale from which the home screen offers Clear view once (components/clear-offer.tsx). */
export const CLEAR_OFFER_SCALE = 1.3;

/** The edition's badge in Clear view, with white letters. */
export const CLEAR_EDITION = { erevos: '#A8240F', plus: '#4A30C4' } as const;

/** Clear view's colours for light or dark. */
export function clearColors(scheme: 'light' | 'dark', strong = false): Colors {
  const c = CLEAR[scheme];
  // «Stronger contrast»: the words black or white, and the second ink as strong as the words.
  const s = strong ? { text: scheme === 'dark' ? '#FFFFFF' : '#000000', textMuted: c.text, textFaint: c.text } : null;
  const colors: Colors = { ...c, ...s, ground: c.background, sheet: c.surface, popover: c.surface };
  CLEAR_COLORS.add(colors);
  return colors;
}

// The colours clearColors made: what draws from colours alone (the bubbles, theme/bubbles.ts) knows
// by them that Clear view is on, wherever it is drawn.
const CLEAR_COLORS = new WeakSet<Colors>();

/** Whether `colors` are Clear view's (made by clearColors). */
export function isClearColors(colors: Colors): boolean {
  return CLEAR_COLORS.has(colors);
}

/** The look as Clear view draws it: flat, plain, still, in plain letters; the rest as chosen. */
export function clearLook(look: Look): Look {
  if (!look.clear) return look;
  // Commissioner as the letters (theme/fonts.ts, given by ThemeProvider); motion only if «No moving
  // effects or blur» is turned off.
  return { ...look, style: 'classic', look: 'flat', wallpaper: 'plain', motion: look.clearStill ? false : look.motion, font: 'style' };
}

/**
 * Clear view's home line (Κ3): «3 new, from Anna and Nikos», «5 new, from Anna, Nikos and 2 more»,
 * or «Nothing new». Names as given, newest first, each once; at most two named.
 */
export function newsLine(news: number, from: readonly string[], words: {
  none: string;
  count: (n: number) => string;
  joined: (count: string, names: string) => string;
  and: string;
  more: (n: number) => string;
}): string {
  if (news <= 0) return words.none;
  const names = [...new Set(from.filter(Boolean))];
  if (names.length === 0) return words.count(news);
  const named = names.slice(0, 2);
  const rest = names.length - named.length;
  const list = rest > 0 ? `${named.join(', ')}${words.and}${words.more(rest)}` : named.join(words.and);
  return words.joined(words.count(news), list);
}
