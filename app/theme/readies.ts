// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { BubbleShape, FontChoice, Wallpaper, WeightChoice } from './look';

// The ready-made looks beside the styles (#198): one tap sets the Custom style with a ground and an
// accent, the letters, the bubbles and what lies behind the screens. «Offset» (#182, first named
// «Warm paper») and three more are flat like print and follow the Theme, each with a dark paper of
// its own; four more are terminals in one colour, as Matrix is, and one a blueprint. Their text and
// surfaces are made from the ground as every Custom's are (theme/colors.ts customColors), so each
// ink is stepped until it reads.
//
// What is the look's own stays the look's (FABLE! φ1): choosing one keeps «The style's own» letters
// and wallpaper in the kept look, and the look gives its letters, its wallpaper and its titles'
// weight for as long as it is the one chosen (shownFont, shownWallpaper, shownTitleWeight). What it
// took the place of is kept beside it (Look.before, theme/look.ts changeLook) and put back when a
// style is chosen after it.

export type ReadyName = 'offset' | 'riso' | 'kraft' | 'newsprint' | 'blueprint' | 'amber' | 'frost' | 'eink' | 'redroom';

export interface Ready {
  /** The ground it is chosen by; with `dark`, the light one, and the look follows the Theme. */
  ground: string;
  /** Its own dark ground at night; without it the look is as its one ground is. */
  dark?: string;
  accent: string;
  /** Its accent on its dark paper, where the day's would be dull there (FABLE! φ2). */
  darkAccent?: string;
  font: FontChoice;
  bubbles: BubbleShape;
  wallpaper: Wallpaper;
  /** The colour of its text, where it is not the plain off-white or near-black of a Custom: a terminal writes in its phosphor. */
  ink?: string;
  /** The weight of its titles, where it is not the plain one: a newspaper's headline is heavy. */
  titleWeight?: WeightChoice;
  /** In the spirit of Offset (print), or in Matrix's (a terminal). */
  kin: 'print' | 'terminal';
}

export const READIES: Record<ReadyName, Ready> = {
  offset: { ground: '#F4F3EF', dark: '#22231F', accent: '#E2542F', font: 'style', bubbles: 'round', wallpaper: 'auto', kin: 'print' },
  riso: { ground: '#F6F4EE', dark: '#16172A', accent: '#3D5BE0', darkAccent: '#7C96FF', font: 'style', bubbles: 'round', wallpaper: 'dots', kin: 'print' },
  kraft: { ground: '#E6D8C3', dark: '#2A2219', accent: '#0F7A78', darkAccent: '#4FC1BC', font: 'style', bubbles: 'round', wallpaper: 'plain', kin: 'print' },
  newsprint: { ground: '#ECEBE6', dark: '#161616', accent: '#C8102E', darkAccent: '#FF5A6E', titleWeight: '800', font: 'serif', bubbles: 'square', wallpaper: 'plain', kin: 'print' },
  blueprint: { ground: '#0E2A5C', accent: '#FFFFFF', font: 'tight', bubbles: 'square', wallpaper: 'grid', kin: 'print' },
  amber: { ground: '#0A0600', accent: '#FFB000', ink: '#FFE3A6', font: 'mono', bubbles: 'square', wallpaper: 'stripes', kin: 'terminal' },
  frost: { ground: '#020812', accent: '#7DF9FF', ink: '#D6FBFF', font: 'mono', bubbles: 'square', wallpaper: 'stripes', kin: 'terminal' },
  eink: { ground: '#E4E4DF', accent: '#111111', font: 'mono', bubbles: 'square', wallpaper: 'plain', kin: 'terminal' },
  redroom: { ground: '#000000', accent: '#FF3B30', ink: '#FFB3AE', font: 'mono', bubbles: 'square', wallpaper: 'plain', kin: 'terminal' },
};
export const READY_NAMES = Object.keys(READIES) as ReadyName[];

const same = (a: string | undefined, b: string) => (a ?? '').toUpperCase() === b.toUpperCase();

/** The dark ground of a ready-made look that follows the Theme, by its light ground; undefined for any other ground. */
export function twinGround(ground: string | undefined): string | undefined {
  return READY_NAMES.map((n) => READIES[n]).find((r) => r.dark && same(ground, r.ground))?.dark;
}

/** The ready-made look a Custom ground and accent are, or null: told by the two colours alone, so changing the letters or the bubbles after keeps it chosen. */
export function readyOf(style: string, ground: string | undefined, accent: string | undefined): ReadyName | null {
  if (style !== 'custom') return null;
  return READY_NAMES.find((n) => same(ground, READIES[n].ground) && same(accent, READIES[n].accent)) ?? null;
}

type Kept = { style: string; customGround?: string; customAccent?: string };

/** The letters a look is shown in: those chosen, or the ready-made look's own while «The style's own» stands. */
export function shownFont(look: Kept & { font: FontChoice }): FontChoice {
  if (look.font !== 'style') return look.font;
  const ready = readyOf(look.style, look.customGround, look.customAccent);
  return ready ? READIES[ready].font : 'style';
}

/** What lies behind the screens: the wallpaper chosen, or the ready-made look's own while «The style's own» stands. */
export function shownWallpaper(look: Kept & { wallpaper: Wallpaper }): Wallpaper {
  if (look.wallpaper !== 'auto') return look.wallpaper;
  const ready = readyOf(look.style, look.customGround, look.customAccent);
  return ready ? READIES[ready].wallpaper : 'auto';
}

/** The weight of titles: the one chosen, or the ready-made look's own while «The style's own» stands. */
export function shownTitleWeight(look: Kept & { titleWeight: WeightChoice }): WeightChoice {
  if (look.titleWeight !== 'style') return look.titleWeight;
  const ready = readyOf(look.style, look.customGround, look.customAccent);
  return (ready && READIES[ready].titleWeight) || 'style';
}
