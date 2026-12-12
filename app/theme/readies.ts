// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { BubbleShape, FontChoice, Wallpaper } from './look';

// The ready-made looks beside the styles (#198): one tap sets the Custom style with a ground and an
// accent, the letters, the bubbles and what lies behind the screens. «Offset» (#182, first named
// «Warm paper») and three more are flat like print and follow the Theme, each with a dark paper of
// its own; four more are terminals in one colour, as Matrix is, and one a blueprint. Their text and
// surfaces are made from the ground as every Custom's are (theme/colors.ts customColors), so each
// ink is stepped until it reads.

export type ReadyName = 'offset' | 'riso' | 'kraft' | 'newsprint' | 'blueprint' | 'amber' | 'frost' | 'eink' | 'redroom';

export interface Ready {
  /** The ground it is chosen by; with `dark`, the light one, and the look follows the Theme. */
  ground: string;
  /** Its own dark ground at night; without it the look is as its one ground is. */
  dark?: string;
  accent: string;
  font: FontChoice;
  bubbles: BubbleShape;
  wallpaper: Wallpaper;
  /** The colour of its text, where it is not the plain off-white or near-black of a Custom: a terminal writes in its phosphor. */
  ink?: string;
  /** In the spirit of Offset (print), or in Matrix's (a terminal). */
  kin: 'print' | 'terminal';
}

export const READIES: Record<ReadyName, Ready> = {
  offset: { ground: '#F4F3EF', dark: '#22231F', accent: '#E2542F', font: 'style', bubbles: 'round', wallpaper: 'auto', kin: 'print' },
  riso: { ground: '#F6F4EE', dark: '#16172A', accent: '#3D5BE0', font: 'style', bubbles: 'round', wallpaper: 'dots', kin: 'print' },
  kraft: { ground: '#E6D8C3', dark: '#2A2219', accent: '#0F7A78', font: 'style', bubbles: 'round', wallpaper: 'plain', kin: 'print' },
  newsprint: { ground: '#ECEBE6', dark: '#161616', accent: '#C8102E', font: 'serif', bubbles: 'square', wallpaper: 'plain', kin: 'print' },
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
