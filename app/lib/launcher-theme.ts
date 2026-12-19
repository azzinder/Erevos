// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The launcher icons' colours from the theme (Appearance → Launcher icons → Colour from the
// theme): Android takes an icon only from those the app was built with, so the theme's colour
// cannot paint it as the start screen's sphere is painted. Instead the app holds 37 ready colours,
// twelve hues 30 degrees apart, each in three tones (deep, bright, soft), and the dark one; an icon
// that follows the theme takes the one nearest the theme's colour (the palette, Classic, a ready
// look, Material You, My colour). Nothing here knows Android: lib/launcher-forms-android.ts writes
// the pictures, modules/erevos-icons turns the aliases on.

/** The hues, in degrees. */
export const THEME_HUES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330] as const;
export type ThemeTone = 'd' | 'm' | 's';
/** Deep, bright (mid) and soft. */
export const THEME_TONES: ThemeTone[] = ['d', 'm', 's'];

/** Each tone's background, top, middle and bottom, as saturation and lightness in percent. */
export const TONE_STOPS: Record<ThemeTone, [[number, number], [number, number], [number, number]]> = {
  d: [
    [60, 48],
    [62, 32],
    [65, 18],
  ],
  m: [
    [100, 70],
    [82, 48],
    [78, 28],
  ],
  s: [
    [90, 86],
    [62, 70],
    [45, 50],
  ],
};

/** A ready colour: its hue (three digits) and tone, as `h210m`; Android's names end in it. */
export type ThemeColor = `h${string}${ThemeTone}`;

const id = (hue: number, tone: ThemeTone) => `h${String(hue).padStart(3, '0')}${tone}` as ThemeColor;

/** The 36 coloured ready colours, hue by hue; the dark one is the dark of the six fixed colours. */
export const THEME_COLORS: ThemeColor[] = THEME_HUES.flatMap((hue) => THEME_TONES.map((tone) => id(hue, tone)));

/** A ready colour's hue and tone. */
export function themeParts(color: ThemeColor): { hue: number; tone: ThemeTone } {
  return { hue: Number(color.slice(1, 4)), tone: color.slice(4) as ThemeTone };
}

/** A colour in HSL (hue in degrees, saturation and lightness in percent) as #rrggbb. */
export function hslHex(hue: number, saturation: number, lightness: number): string {
  const s = saturation / 100;
  const l = lightness / 100;
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    const value = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

/** A ready colour's background, top to bottom. */
export function themeBackground(color: ThemeColor): [string, string, string] {
  const { hue, tone } = themeParts(color);
  const [top, middle, bottom] = TONE_STOPS[tone];
  return [hslHex(hue, ...top), hslHex(hue, ...middle), hslHex(hue, ...bottom)];
}

/** The touch of colour of the graphite and the signal forms in a ready colour: its hue, bright. */
export function themeTouch(color: ThemeColor): string {
  return hslHex(themeParts(color).hue, 100, 60);
}

/** #rrggbb as hue (degrees), saturation and lightness (0..1). */
export function hexHsl(color: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255);
  const most = Math.max(r, g, b);
  const least = Math.min(r, g, b);
  const l = (most + least) / 2;
  if (most === least) return [0, 0, l];
  const d = most - least;
  const s = l > 0.5 ? d / (2 - most - least) : d / (most + least);
  const h = most === r ? (g - b) / d + (g < b ? 6 : 0) : most === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

/** The ready colour nearest a theme's colour (#rrggbb): by hue, as far as the colour has one, by
 *  lightness and a little by saturation; the dark one for a colour that is nearly grey. */
export function nearestThemeColor(color: string): ThemeColor | 'dark' {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return 'dark';
  const [h, s, l] = hexHsl(color);
  if (s < 0.15) return 'dark';
  let best: ThemeColor = THEME_COLORS[0];
  let bestDistance = Infinity;
  for (const each of THEME_COLORS) {
    const { hue, tone } = themeParts(each);
    const [S, L] = TONE_STOPS[tone][1];
    const apart = Math.min(Math.abs(hue - h), 360 - Math.abs(hue - h)) / 180;
    const distance = apart * 2.2 * Math.min(1, s * 1.5) + Math.abs(L / 100 - l) * 1.4 + Math.abs(S / 100 - s) * 0.4;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = each;
    }
  }
  return best;
}
