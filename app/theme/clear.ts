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

/** How much larger every text is in Clear view (the plan's «Large»). */
export const CLEAR_TEXT_SCALE = 1.2;

/** The edition's badge in Clear view, with white letters. */
export const CLEAR_EDITION = { erevos: '#A8240F', plus: '#4A30C4' } as const;

/** Clear view's colours for light or dark. */
export function clearColors(scheme: 'light' | 'dark'): Colors {
  const c = CLEAR[scheme];
  return { ...c, ground: c.background, sheet: c.surface, popover: c.surface };
}

/** The look as Clear view draws it: flat, plain, still, in plain letters; the rest as chosen. */
export function clearLook(look: Look): Look {
  if (!look.clear) return look;
  return { ...look, style: 'classic', look: 'flat', wallpaper: 'plain', motion: false, font: 'sans' };
}
