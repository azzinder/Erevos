// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How the bar at the foot of the main screens looks (#199, Appearance → Bottom bar): its icon set,
// its colours, its design and where its words show, as the home-screen widget has had since #153
// (lib/widget-look.ts, whose palettes these are). «Erevos tiles» is the set drawn as the Lock, the
// call and the video call are (components/shortcut-tile.tsx): a coloured tile with a white sign,
// in the colours of the launcher icons. The first look is the bar as it was, so a bar changes only
// when its owner asks. Clear view keeps its own bar, whatever is chosen here.

import type { BarTab } from './bottom-bar';
import { mark } from './i18n';
import { readableOn } from '../theme/colors';
import { PALETTES } from './widget-look';

export type BarIcons = 'line' | 'filled' | 'erevos' | 'circle' | 'ring' | 'glass' | 'neon';
export type BarColours = 'accent' | 'erevos' | 'rainbow' | 'pastel' | 'neon' | 'sunset' | 'sea';
export type BarDesign = 'pill' | 'float' | 'flat' | 'dock';
export type BarWords = 'all' | 'chosen' | 'none';

export const BAR_ICONS: { id: BarIcons; name: string }[] = [
  { id: 'line', name: mark('Outline') },
  { id: 'filled', name: mark('Filled') },
  { id: 'erevos', name: mark('Erevos tiles') },
  { id: 'circle', name: mark('Circles') },
  { id: 'ring', name: mark('Rings') },
  { id: 'glass', name: mark('Glass') },
  { id: 'neon', name: mark('Neon') },
];

/** The palettes of the widget offered for the bar too, by their names there. */
const FROM_WIDGET = ['rainbow', 'pastel', 'neon', 'sunset', 'sea'] as const;

export const BAR_COLOURS: { id: BarColours; name: string }[] = [
  { id: 'accent', name: mark("In the look's colour") },
  { id: 'erevos', name: 'Erevos' },
  ...FROM_WIDGET.map((id) => ({ id, name: PALETTES.find((p) => p.id === id)!.name })),
];

export const BAR_DESIGNS: { id: BarDesign; name: string }[] = [
  { id: 'pill', name: mark('Capsule with a lit frame') },
  { id: 'float', name: mark('Floating buttons') },
  { id: 'flat', name: mark('Fixed at the foot') },
  { id: 'dock', name: mark('Small capsule') },
];

export const BAR_WORDS: { id: BarWords; name: string }[] = [
  { id: 'all', name: mark('Under every icon') },
  { id: 'chosen', name: mark('Only under the chosen one') },
  { id: 'none', name: mark('No words') },
];

/** The bar as it was before #199. */
export const FIRST_BAR = { barIcons: 'line', barColours: 'accent', barDesign: 'pill', barWords: 'all' } as const;

/** A colour as a tile takes it: its top, its bottom, and a deep shade for the shadow under it. */
export type Stops = { top: string; bottom: string; deep: string };

/** The tiles' colours, as the launcher icons' backgrounds start (components/shortcut-tile.tsx), with a rose and a grey beside them. */
export const EREVOS_TINTS = {
  green: { top: '#5ee08a', bottom: '#19a34f', deep: '#0a6330' },
  violet: { top: '#c99bff', bottom: '#8b3fe6', deep: '#4d1691' },
  orange: { top: '#ffc061', bottom: '#f28a12', deep: '#a85200' },
  blue: { top: '#6aa8ff', bottom: '#2463eb', deep: '#16348f' },
  rose: { top: '#ff9fc0', bottom: '#e5487a', deep: '#8f1f47' },
  grey: { top: '#a6aec2', bottom: '#5b6270', deep: '#2f3440' },
} as const satisfies Record<string, Stops>;

/** Each tab's colour in «Erevos»: calls green and contacts violet as their tiles on home are. */
const EREVOS_BAR: Record<BarTab, keyof typeof EREVOS_TINTS> = { messages: 'blue', calls: 'green', contacts: 'violet', collection: 'orange', devices: 'grey', more: 'grey' };

/** Each tab's place in a palette of five: Devices and Others share the last. */
const PLACE: Record<BarTab, number> = { messages: 0, calls: 1, contacts: 2, collection: 3, devices: 4, more: 4 };

const HEX = /^#[0-9a-fA-F]{6}$/;

function mix(a: string, b: string, k: number): string {
  const part = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
  return `#${[1, 3, 5].map((at) => Math.round(part(a, at) * (1 - k) + part(b, at) * k).toString(16).padStart(2, '0')).join('')}`;
}

/** Whether every tab is drawn in one colour: the chosen one in the accent, the rest muted, as the bar always was. */
export const oneColour = (colours: BarColours): boolean => colours === 'accent';

/** The sets drawn on a ground of their own, with a white (on a pale ground, dark) sign. */
export const BAR_GROUNDED: BarIcons[] = ['erevos', 'circle'];

/** `tab`'s colour in `colours`; in «In the look's colour», `accent` (which may be any colour the look has). */
export function barStops(colours: BarColours, tab: BarTab, accent: string): Stops {
  if (colours === 'erevos') return EREVOS_TINTS[EREVOS_BAR[tab]];
  const palette = PALETTES.find((p) => p.id === colours);
  if (!palette) return { top: accent, bottom: accent, deep: HEX.test(accent) ? mix(accent, '#000000', 0.5) : accent };
  const [top, bottom] = palette.colours[PLACE[tab]];
  return { top, bottom, deep: mix(bottom, '#000000', 0.5) };
}

/** Whether a colour is pale enough that a dark sign reads on it better than a white one. */
export function paleStop(hex: string): boolean {
  if (!HEX.test(hex)) return false;
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.7;
}

/** The sign on a ground of its own. On the accent the look's own ink for it; on an Erevos tile always white, as the Lock on home is; on another palette white, or dark where the colour is pale. */
export function signOn(colours: BarColours, top: string, onAccent: string): string {
  if (colours === 'accent') return onAccent;
  if (colours === 'erevos') return '#FFFFFF';
  return paleStop(top) ? '#2A2533' : '#FFFFFF';
}

/** A sign needs this against what it stands on: it is a shape, not small text. */
export const SIGN_CONTRAST = 3;

/**
 * A palette's colour for a sign drawn bare on the bar (outline, filled, ring, glass, neon): stepped
 * toward black on a light bar, or white on a dark one, until it reads there. A tab that is not
 * chosen stands back by leaning toward the bar's ground first, and is stepped all the same, so it
 * never fades into a pale bar.
 */
export function bareInk(colour: string, ground: string, back: boolean): string {
  if (!HEX.test(colour) || !HEX.test(ground)) return colour;
  return readableOn(back ? mix(colour, ground, 0.35) : colour, ground, SIGN_CONTRAST);
}

/** Whether a tab's word shows. */
export function wordShown(words: BarWords, chosen: boolean): boolean {
  return words === 'all' || (words === 'chosen' && chosen);
}
