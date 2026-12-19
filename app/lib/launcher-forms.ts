// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The forms of the Phone's, the SMS's, the Camera's and the Contacts' icons among the phone's apps
// (Appearance → Launcher icons): today's, with Erevos's L and a dark bubble (the PNGs in each
// module's mipmap-*dpi), and ten more drawn here, each in every colour. The last six (E to J)
// paint their own ground over the colour's: a deep or a soft tone of it, graphite, or black. One drawing serves both:
// the app draws its pictures from it (components/launcher-icons.tsx), and scripts/launcher-forms.ts
// writes from it each form's Android layers (vector drawables) and its aliases in the module's
// manifest. A drawing is a list of shapes in a box of 0..100, the icon's visible circle.

import { CAMERA_GLASS, CONTACTS_SHOULDERS, SMS_GLASS } from './launcher-clear-paths';
import { THEME_COLORS, hslHex, themeBackground, themeParts, themeTouch, type ThemeColor } from './launcher-theme';

export type LauncherForm = 'now' | 'a' | 'b' | 'c' | 'd' | 'e' | 'z' | 'h' | 't' | 'i' | 'k';
export type FormIcon = 'phone' | 'sms' | 'camera' | 'contacts';
/** The six fixed colours, then the 36 ready colours an icon takes from the theme (lib/launcher-theme.ts). */
export type FixedColor = 'red' | 'orange' | 'green' | 'blue' | 'violet' | 'dark';
export type FormColor = FixedColor | ThemeColor;

/** The forms, in the order Appearance shows them; `now` is today's, the first after an update. */
export const LAUNCHER_FORMS: LauncherForm[] = ['now', 'a', 'b', 'c', 'd', 'e', 'z', 'h', 't', 'i', 'k'];
/** The forms drawn here; `now` stays the PNGs it was. */
export const DRAWN_FORMS: Exclude<LauncherForm, 'now'>[] = ['a', 'b', 'c', 'd', 'e', 'z', 'h', 't', 'i', 'k'];
export const FORM_ICONS: FormIcon[] = ['phone', 'sms', 'camera', 'contacts'];
export const FORM_COLORS: FixedColor[] = ['red', 'orange', 'green', 'blue', 'violet', 'dark'];
/** Every colour an icon can show: the fixed ones, then the theme's. */
export const ALL_COLORS: FormColor[] = [...FORM_COLORS, ...THEME_COLORS];
/** The forms that come in the theme's colours too (Appearance → Launcher icons → Colour from the theme). */
export const THEME_FORMS: LauncherForm[] = ['now', 'a', 'b', 'c', 'd', 'e', 'z', 'h', 't', 'i', 'k'];
/** The colours an icon comes in, in a form. */
export function colorsOf(form: LauncherForm): FormColor[] {
  return THEME_FORMS.includes(form) ? ALL_COLORS : FORM_COLORS;
}

/** Each colour's background, top to bottom, as the modules' erevos_*_launcher_bg_*.xml draw it. */
export const FIXED_BACKGROUNDS: Record<FixedColor, [string, string, string]> = {
  red: ['#ff6a4d', '#ec3013', '#ae1800'],
  orange: ['#ffc061', '#f28a12', '#a85200'],
  green: ['#5ee08a', '#19a34f', '#0a6330'],
  blue: ['#6aa8ff', '#2463eb', '#16348f'],
  violet: ['#c99bff', '#8b3fe6', '#4d1691'],
  dark: ['#2d2b2b', '#1c1b1b', '#0c0b0b'],
};
/** Each colour's background, the fixed ones' and the theme's. */
export const FORM_BACKGROUNDS = {
  ...FIXED_BACKGROUNDS,
  ...Object.fromEntries(THEME_COLORS.map((color) => [color, themeBackground(color)])),
} as Record<FormColor, [string, string, string]>;

/** Erevos's L, light grey from its top left to its bottom right. */
export const L_FILL: [string, string] = ['#ffffff', '#dcdcdc'];

/** A shadow under a shape: black at this alpha, this far down. */
export const SHADOW = { alpha: 0.2, down: 1.6 };

/** A colour running across a shape, in the shape's own box: at each stop a colour and how opaque. */
export type FormPaint =
  | { kind: 'linear'; from: [number, number]; to: [number, number]; stops: [number, string, number?][] }
  | { kind: 'radial'; center: [number, number]; radius: number; stops: [number, string, number?][] };

/** A line drawn along a shape: its colour (or a gradient), how wide, its ends and corners, how opaque. */
export type FormStroke = { color: string; width: number; cap: 'round' | 'square' | 'butt'; join?: 'round' | 'miter'; alpha?: number; paint?: FormPaint };

/** One shape: its path, its colour (`L` for the L's grey, `none` for a line only), how opaque,
 *  whether it casts a shadow, and where a symbol drawn in a box of its own (0..100) sits: at x, y,
 *  that many times as large, turned first by `turn` degrees about a point of its box. */
export type FormShape = {
  d: string;
  fill: string;
  paint?: FormPaint;
  stroke?: FormStroke;
  turn?: [number, number, number];
  alpha?: number;
  shadow?: boolean;
  at?: [number, number, number];
  /** The L's grey runs across this square, from its top left to its bottom right. */
  span?: [number, number, number];
};

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const ell = (x: number, y: number, size: number, thick: number) => `M${x} ${y}h${thick}v${size - thick}h${size - thick}v${thick}H${x}Z`;
// Erevos's L in its grey, with a shadow.
const erevosL = (x: number, y: number, size: number, thick: number): FormShape => ({ d: ell(x, y, size, thick), fill: 'L', shadow: true, span: [x, y, size] });

// Each icon's symbol in a box of 0..100: in `fill`, with its holes in `cut`.
const SYMBOLS: Record<FormIcon, (fill: string, cut: string) => FormShape[]> = {
  phone: (fill) => [{ d: 'M27 12h13l7 18-9 6c5 11 13 19 24 24l6-9 18 7v13c0 5-4 9-9 9C47 79 21 53 18 21c0-5 4-9 9-9Z', fill }],
  sms: (fill, cut) => [
    { d: 'M18 14h64a10 10 0 0 1 10 10v40a10 10 0 0 1-10 10H40L22 90V74h-4A10 10 0 0 1 8 64V24a10 10 0 0 1 10-10Z', fill },
    { d: circle(30, 44, 7), fill: cut },
    { d: circle(50, 44, 7), fill: cut },
    { d: circle(70, 44, 7), fill: cut },
  ],
  camera: (fill, cut) => [
    { d: 'M36 16h28l7 11h13a10 10 0 0 1 10 10v39a10 10 0 0 1-10 10H16A10 10 0 0 1 6 76V37a10 10 0 0 1 10-10h13Z', fill },
    { d: circle(50, 55, 19), fill: cut },
    { d: circle(50, 55, 11), fill },
  ],
  contacts: (fill) => [
    { d: circle(50, 31, 19), fill },
    { d: 'M13 88c2-20 18-32 37-32s35 12 37 32Z', fill },
  ],
};

// A symbol at x, y, `size` across; the first of its shapes, its outline, casts the shadow.
function symbol(icon: FormIcon, x: number, y: number, size: number, fill: string, cut: string, shadow: boolean): FormShape[] {
  return SYMBOLS[icon](fill, cut).map((shape, index) => ({ ...shape, at: [x, y, size / 100], shadow: shadow && (index === 0 || icon === 'contacts') }));
}

/** The shapes of an icon in a form and colour, in drawing order, over its background. */
export function formShapes(icon: FormIcon, form: Exclude<LauncherForm, 'now'>, color: FormColor): FormShape[] {
  const mid = FORM_BACKGROUNDS[color][1];
  const dark = color === 'dark';
  // On the dark tile the symbol takes Erevos's red, as today's bubble does.
  const light = dark ? '#ff8a70' : '#ffffff';
  if (form === 'k') return clear(icon, color);
  if (form === 'e' || form === 'z' || form === 'h' || form === 't' || form === 'i') return groundShapes(icon, form, color);
  if (form === 'a') return [erevosL(18, 18, 64, 24), ...symbol(icon, 45, 17, 36, light, mid, true)];
  if (form === 'b') return [...symbol(icon, 23, 17, 54, light, mid, true), erevosL(21, 62, 16, 6)];
  if (form === 'c') {
    return [
      erevosL(16, 24, 58, 22),
      { d: box(48, 12, 40, 40, 12), fill: '#ffffff', alpha: 0.94, shadow: true },
      ...symbol(icon, 55, 19, 26, dark ? '#ff6a4d' : mid, '#ffffff', false),
    ];
  }
  // d: the app's own shape, white, with Erevos's L inside.
  const ink = dark ? '#ec3013' : mid;
  if (icon === 'sms') {
    return [
      { d: 'M24 20h52a10 10 0 0 1 10 10v34a10 10 0 0 1-10 10H46L30 86V74h-6a10 10 0 0 1-10-10V30a10 10 0 0 1 10-10Z', fill: '#ffffff', shadow: true },
      { d: ell(37, 31, 30, 11), fill: ink },
    ];
  }
  if (icon === 'camera') {
    return [
      { d: 'M38 20h24l6 10h12a9 9 0 0 1 9 9v33a9 9 0 0 1-9 9H20a9 9 0 0 1-9-9V39a9 9 0 0 1 9-9h12Z', fill: '#ffffff', shadow: true },
      { d: circle(50, 55, 19), fill: ink },
      { d: ell(42, 46, 18, 7), fill: '#ffffff' },
    ];
  }
  if (icon === 'contacts') {
    return [
      { d: box(16, 24, 68, 52, 10), fill: '#ffffff', shadow: true },
      { d: ell(25, 35, 28, 10), fill: ink },
      { d: box(58, 40, 18, 6, 3), fill: ink, alpha: 0.55 },
      { d: box(58, 52, 14, 6, 3), fill: ink, alpha: 0.55 },
    ];
  }
  return [
    { d: box(31, 13, 38, 74, 10), fill: '#ffffff', shadow: true },
    { d: box(36, 22, 28, 52, 4), fill: ink },
    { d: ell(41, 32, 20, 7), fill: '#ffffff' },
    { d: box(45, 78, 10, 3.5, 1.75), fill: ink, alpha: 0.6 },
  ];
}

// The new forms' symbols: lines, in a box of 0..100 (the line forms E, F and G), Erevos's L as a
// thin corner under them.
const LINES: Record<FormIcon, string> = {
  phone: 'M37 27c-4 0-7 3-6 7 2 15 15 28 30 31 4 1 7-2 7-6v-4l-9-4-5 5c-7-3-12-8-15-15l5-5-4-9Z',
  sms: 'M31 31h38a7 7 0 0 1 7 7v19a7 7 0 0 1-7 7H49l-11 9v-9h-7a7 7 0 0 1-7-7V38a7 7 0 0 1 7-7Z',
  camera: `M27 41a7 7 0 0 1 7-7h6l4-6h12l4 6h6a7 7 0 0 1 7 7v22a7 7 0 0 1-7 7H34a7 7 0 0 1-7-7Z${circle(50, 51, 10)}`,
  contacts: `${circle(50, 40, 9.5)}M31 71c2-11 10-17 19-17s17 6 19 17`,
};
const CORNER = 'M25 67v10h10';
// The whole layer: past the visible circle, so the ground fills whatever shape the launcher cuts.
const GROUND = 'M-25 -25h150v150h-150Z';
const RING = circle(50, 50, 49.3);

/** Two colours mixed, `share` of the first (as CSS's color-mix in srgb). */
export function mix(first: string, share: number, second: string): string {
  const parts = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  const [a, b] = [parts(first), parts(second)];
  return `#${a.map((value, index) => Math.round(value * share + b[index] * (1 - share)).toString(16).padStart(2, '0')).join('')}`;
}

const lineSymbol = (icon: FormIcon, color: string, width: number): FormShape => ({
  d: LINES[icon],
  fill: 'none',
  stroke: { color, width, cap: 'round', join: 'round' },
  at: [12, 4, 0.84],
});
const corner = (color: string, width: number, alpha: number): FormShape => ({ d: CORNER, fill: 'none', stroke: { color, width, cap: 'square', alpha } });
const ring = (alpha: number): FormShape => ({ d: RING, fill: 'none', stroke: { color: '#ffffff', width: 1.4, cap: 'butt', alpha } });

/** The one touch of colour of the graphite and the signal forms: Erevos's red on the dark and the red tiles. */
export function touchOf(color: FormColor): string {
  if (color === 'dark' || color === 'red') return '#ff4a1c';
  return color in FIXED_BACKGROUNDS ? FORM_BACKGROUNDS[color][0] : themeTouch(color as ThemeColor);
}

// H: graphite, the symbol in brushed metal, one touch of colour. The phone is the old handset,
// its upper end at the top left, as today's.
const METAL: [number, string][] = [
  [0, '#f2f2f2'],
  [0.45, '#b9babc'],
  [0.55, '#d6d7d9'],
  [1, '#9c9da0'],
];
const HANDSET =
  'M15 49C21 36 35 31 50 31C65 31 79 36 85 49L89 61C90 64 88 66 85 66L67 66C64.5 66 63 64 63.5 61.5L64.5 55C60 51.5 55 50 50 50C45 50 40 51.5 35.5 55L36.5 61.5C37 64 35.5 66 33 66L15 66C12 66 10 64 11 61Z';
const metal = (d: string, box: [number, number, number, number]): FormShape => ({
  d,
  fill: '#c4c5c7',
  paint: { kind: 'linear', from: [box[0], box[1]], to: [box[2], box[3]], stops: METAL },
  at: [-1, 0, 1.02],
});
const inMetal = (d: string, fill: string): FormShape => ({ d, fill, at: [-1, 0, 1.02] });

function graphite(icon: FormIcon, color: FormColor): FormShape[] {
  const touch = touchOf(color);
  const shapes: FormShape[] = [];
  if (icon === 'phone') {
    const handset = { at: [4.1, 5.1, 0.918] as [number, number, number], turn: [-135, 50, 52] as [number, number, number] };
    shapes.push(
      {
        d: HANDSET,
        fill: '#c4c5c7',
        paint: { kind: 'linear', from: [10, 31], to: [90, 66], stops: METAL },
        ...handset,
      },
      { d: box(13.5, 59.5, 21, 3.2, 1.6), fill: touch, ...handset },
    );
  } else if (icon === 'contacts') {
    shapes.push(metal(circle(50, 38, 13), [37, 25, 63, 51]), metal('M27 76c2-14 11-22 23-22s21 8 23 22Z', [27, 54, 73, 76]), inMetal('M68 27h4v13h-4Z', touch));
  } else if (icon === 'sms') {
    shapes.push(
      metal('M27 30h46a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H44L33 76V66h-6a6 6 0 0 1-6-6V36a6 6 0 0 1 6-6Z', [21, 30, 79, 76]),
      inMetal('M31 40h38v4h-38Z', '#141416'),
      inMetal('M31 51h22v4h-22Z', '#141416'),
      inMetal('M56 49h3.5v8h-3.5Z', touch),
    );
  } else {
    shapes.push(
      metal('M42 28h16l3 6h12a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H27a6 6 0 0 1-6-6V40a6 6 0 0 1 6-6h12Z', [21, 28, 79, 74]),
      inMetal(circle(50, 54, 13), '#141416'),
      metal(circle(50, 54, 9.5), [40.5, 44.5, 59.5, 63.5]),
      inMetal(circle(50, 54, 7), '#141416'),
      inMetal(circle(70, 41, 3.2), touch),
    );
  }
  return [{ d: GROUND, fill: '#18181a', paint: { kind: 'linear', from: [0, 0], to: [0, 100], stops: [[0, '#232325'], [1, '#0e0e0f']] } }, ...shapes, ring(0.13)];
}

// I: black, a thin white line, one dot of colour, as on a metro's signs.
function signal(icon: FormIcon, color: FormColor): FormShape[] {
  const touch = touchOf(color);
  const white = '#f4f4f4';
  const line = (d: string): FormShape => ({ d, fill: 'none', stroke: { color: white, width: 4, cap: 'round', join: 'round' } });
  const dot = (x: number, y: number, r: number, fill: string): FormShape => ({ d: circle(x, y, r), fill });
  const shapes: Record<FormIcon, FormShape[]> = {
    phone: [line(LINES.phone), dot(66, 34, 7, touch)],
    contacts: [dot(50, 33, 9, touch), line('M28 74V70a22 22 0 0 1 44 0v4M38 74v-3a12 12 0 0 1 24 0v3')],
    sms: [line('M30 31h40a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6H46l-11 9v-9h-5a6 6 0 0 1-6-6V37a6 6 0 0 1 6-6Z'), dot(38, 47, 3.3, white), dot(50, 47, 3.3, white), dot(62, 47, 5, touch)],
    camera: [line('M27 40a5 5 0 0 1 5-5h7l5-7h12l5 7h7a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5H32a5 5 0 0 1-5-5Z'), line(circle(50, 53, 11)), dot(50, 53, 5.5, touch)],
  };
  return [{ d: GROUND, fill: '#0c0c0d' }, ...shapes[icon], ring(0.13)];
}

/** The shapes of an icon in one of the forms that paint their own ground (E to I). */
function groundShapes(icon: FormIcon, form: 'e' | 'z' | 'h' | 't' | 'i', color: FormColor): FormShape[] {
  const [lightest, mid, deepest] = FORM_BACKGROUNDS[color];
  const dark = color === 'dark';
  if (form === 'e') {
    // E: a deep tone of the colour lit from the top, thin light lines.
    const top = dark ? '#262222' : mix(deepest, 0.7, '#000000');
    const bottom = dark ? '#0b0a0a' : mix(deepest, 0.35, '#000000');
    const glow = dark ? '#ff6a4d' : mid;
    return [
      { d: GROUND, fill: top, paint: { kind: 'linear', from: [0, 0], to: [0, 100], stops: [[0, top], [1, bottom]] } },
      { d: GROUND, fill: 'none', paint: { kind: 'radial', center: [50, 15], radius: 70, stops: [[0, glow, 0.55], [1, glow, 0]] } },
      ring(0.14),
      lineSymbol(icon, dark ? '#ff8f78' : mix(lightest, 0.55, '#ffffff'), 5.2),
      corner('#ffffff', 3.6, 0.85),
    ];
  }
  if (form === 'z') {
    // F: a glass disc on graphite, the colour's light glowing behind it.
    const inner = dark ? '#ff6a4d' : lightest;
    const outer = dark ? '#ae1800' : mid;
    return [
      { d: GROUND, fill: '#121417' },
      { d: circle(58, 40, 42), fill: 'none', paint: { kind: 'radial', center: [54, 34], radius: 42, stops: [[0, inner], [0.45, outer], [0.7, outer, 0.6], [1, outer, 0]] } },
      {
        d: circle(53, 47, 29),
        fill: '#ffffff',
        paint: { kind: 'linear', from: [0, 18], to: [0, 76], stops: [[0, '#ffffff', 0.3], [1, '#ffffff', 0.06]] },
        stroke: { color: '#ffffff', width: 1, cap: 'butt', alpha: 0.35 },
      },
      lineSymbol(icon, '#ffffff', 5),
      corner('#ffffff', 3.4, 0.6),
    ];
  }
  if (form === 'h') {
    // G: a soft light tone, the lines in a deep tone of the colour, no shadows.
    const ink = dark ? '#c8250e' : mix(deepest, 0.85, '#000000');
    return [{ d: GROUND, fill: dark ? '#f3efee' : mix(lightest, 0.22, '#fbfcfd') }, lineSymbol(icon, ink, 6), corner(ink, 4.2, 0.55)];
  }
  return form === 't' ? graphite(icon, color) : signal(icon, color);
}

// J: clear glass, the symbol in frosted glass over a ball of light in the colour, on a near-black
// ground. Drawn in a box of 0..512 as the designs were; a blur Android's vectors cannot draw is a
// gradient that fades as a blur does, inside the glass the light it lets through.
const CLEAR_AT: [number, number, number] = [0, 0, 100 / 512];
const CLEAR_GROUND: [number, string][] = [
  [0, '#252833'],
  [1, '#08090d'],
];
/** The colours of the ball of light: its glow, its light, middle and deep tones, and the camera's lens. */
type ClearColors = { glow: string; light: string; mid: string; deep: string; lens: [string, string, string] };
const clearOf = (hue: number, shift = 0): ClearColors => ({
  glow: hslHex(hue, 90, 55 + shift),
  light: hslHex(hue, 100, 88),
  mid: hslHex(hue, 85, 60 + shift),
  deep: hslHex(hue, 85, 38 + shift),
  lens: [hslHex(hue, 67, 31), hslHex(hue, 67, 13), hslHex(hue, 68, 7.5)],
});
const CLEAR_HUES: Record<Exclude<FixedColor, 'dark'>, number> = { red: 6, orange: 30, green: 145, blue: 218, violet: 268 };
// Each icon's own colours in the set it was drawn in: in its own colour (the one Appearance gives it
// when the form is chosen) an icon shows them.
const CLEAR_OWN: Record<FormIcon, [FixedColor, ClearColors]> = {
  phone: ['green', { glow: '#17d68a', light: '#c9ffe6', mid: '#45e9a0', deep: '#0ca56b', lens: clearOf(145).lens }],
  sms: ['blue', { glow: '#3c7dff', light: '#d7eeff', mid: '#55b2ff', deep: '#2f5bf5', lens: clearOf(218).lens }],
  camera: ['violet', { glow: '#b24cff', light: '#ffe0f7', mid: '#e46bf2', deep: '#7a36f4', lens: ['#3b1a86', '#160a36', '#0b0620'] }],
  contacts: ['orange', { glow: '#ff7e36', light: '#fff0c7', mid: '#ffae4f', deep: '#f0582e', lens: clearOf(30).lens }],
};
/** The colour an icon takes when the form J is chosen: the one it was drawn in. */
export function clearOwnColor(icon: FormIcon): FixedColor {
  return CLEAR_OWN[icon][0];
}
function clearColors(icon: FormIcon, color: FormColor): ClearColors {
  if (CLEAR_OWN[icon][0] === color) return CLEAR_OWN[icon][1];
  // On the dark ground the ball is Erevos's red, as today's bubble.
  if (color === 'dark') return { glow: '#ff4a1c', light: '#ffd9cf', mid: '#ff6a4d', deep: '#b8250e', lens: clearOf(6).lens };
  if (color in CLEAR_HUES) return clearOf(CLEAR_HUES[color as keyof typeof CLEAR_HUES]);
  const { hue, tone } = themeParts(color as ThemeColor);
  return clearOf(hue, tone === 'd' ? -8 : tone === 's' ? 8 : 0);
}

// How much of a disc of radius r, blurred this much, is left this far from its middle.
const blurred = (far: number, r: number, blur: number) => 1 / (1 + Math.exp((1.702 * (far - r)) / blur));
// The colour of the ball at this share of its radius, light at its middle, deep at its edge.
function ballAt(colors: ClearColors, share: number): string {
  if (share <= 0.5) return mix(colors.mid, share * 2, colors.light);
  return mix(colors.deep, Math.min(1, (share - 0.5) * 2), colors.mid);
}
const SHARES = [0, 0.3, 0.6, 0.8, 1, 1.2, 1.45, 1.75, 2.1];
// The glow of the ball, blurred far, as a gradient out to where it fades.
function glowStops(colors: ClearColors, r: number, alpha: number): { radius: number; stops: [number, string, number?][] } {
  const radius = r + 100;
  return { radius, stops: SHARES.filter((share) => share * r < radius).concat(radius / r).map((share) => [(share * r) / radius, colors.glow, alpha * blurred(share * r, r, 40)]) };
}
// Inside the glass: the ball blurred less, over its glow.
function throughStops(colors: ClearColors, r: number): { radius: number; stops: [number, string, number?][] } {
  const radius = r + 100;
  const parts = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  return {
    radius,
    stops: SHARES.filter((share) => share * r < radius)
      .concat(radius / r)
      .map((share) => {
        const ball = blurred(share * r, r, 22);
        const glow = 0.55 * blurred(share * r, r, 40);
        const alpha = ball + glow * (1 - ball);
        const [top, under] = [parts(ballAt(colors, Math.min(share, 1))), parts(colors.glow)];
        const color = top.map((value, index) => Math.round((value * ball + under[index] * glow * (1 - ball)) / (alpha || 1)));
        return [(share * r) / radius, `#${color.map((value) => value.toString(16).padStart(2, '0')).join('')}`, alpha] as [number, string, number];
      }),
  };
}

// Where a point of the 0..512 box falls in the Phone's handset, drawn at 8, 8, 4.3 / 5.12 as large
// and turned -135° about 50, 52.
function inHandset([x, y]: [number, number]): [number, number] {
  const [u, v] = [(x - 41) / 4.3 - 50, (y - 41) / 4.3 - 52];
  const [cos, sin] = [Math.cos((135 * Math.PI) / 180), Math.sin((135 * Math.PI) / 180)];
  return [50 + u * cos - v * sin, 52 + u * sin + v * cos];
}

function clear(icon: FormIcon, color: FormColor): FormShape[] {
  const colors = clearColors(icon, color);
  // The ball: where, how large, its path; the glass: its path, its box, where it sits.
  const ball: Record<FormIcon, [number, number, number, string]> = {
    phone: [272, 276, 92.7, circle(272, 276, 92.7)],
    sms: [311, 190, 92, box(204, 106, 214, 168, 84)],
    camera: [256, 282, 108, circle(256, 282, 108)],
    contacts: [252, 206, 82.7, circle(252, 206, 82.7)],
  };
  const [bx, by, br, ballPath] = ball[icon];
  const phone = icon === 'phone';
  const glassAt: Pick<FormShape, 'at' | 'turn'> = phone ? { at: [41 / 5.12, 41 / 5.12, 4.3 / 5.12], turn: [-135, 50, 52] } : { at: CLEAR_AT };
  const glass = phone ? HANDSET : icon === 'sms' ? SMS_GLASS : icon === 'camera' ? CAMERA_GLASS : circle(252, 206, 72) + CONTACTS_SHOULDERS;
  const glassBox: [number, number, number, number] = phone ? [10, 31, 90, 66] : icon === 'sms' ? [92, 184, 392, 415] : icon === 'camera' ? [84, 118, 428, 388] : [113, 134, 391, 412];
  const local = (point: [number, number]) => (phone ? inHandset(point) : point);
  const scale = phone ? 1 / 4.3 : 1;
  const [ballLeft, ballTop] = icon === 'sms' ? [204, 106] : [bx - br, by - br];
  const ballWide = icon === 'sms' ? 214 : 2 * br;
  const glow = glowStops(colors, br, 0.6);
  const through = throughStops(colors, br);
  const ground = { from: local([256, 0]), to: local([256, 512]) };
  const across = { from: [glassBox[0], glassBox[1]] as [number, number], to: [glassBox[2], glassBox[3]] as [number, number] };
  const shapes: FormShape[] = [
    { d: GROUND, fill: '#16181f', paint: { kind: 'linear', from: [0, 0], to: [0, 100], stops: CLEAR_GROUND } },
    { d: circle(bx, by, glow.radius), fill: 'none', paint: { kind: 'radial', center: [bx, by], radius: glow.radius, stops: glow.stops }, at: CLEAR_AT },
    {
      d: ballPath,
      fill: colors.mid,
      paint: { kind: 'radial', center: [ballLeft + 0.36 * ballWide, ballTop + 0.3 * ballWide], radius: 0.82 * ballWide, stops: [[0, colors.light], [0.5, colors.mid], [1, colors.deep]] },
      at: CLEAR_AT,
    },
    // The glass's shadow, soft at its edge.
    { d: glass, fill: 'none', stroke: { color: '#000000', width: 14 * scale, cap: 'round', join: 'round', alpha: 0.12 }, ...glassAt, at: [glassAt.at![0], glassAt.at![1] + 2.3, glassAt.at![2]] },
    { d: glass, fill: '#000000', alpha: 0.32, ...glassAt, at: [glassAt.at![0], glassAt.at![1] + 2, glassAt.at![2]] },
    { d: glass, fill: '#16181f', paint: { kind: 'linear', from: ground.from, to: ground.to, stops: CLEAR_GROUND }, ...glassAt },
    { d: glass, fill: 'none', paint: { kind: 'radial', center: local([bx, by]), radius: through.radius * scale, stops: through.stops }, ...glassAt },
    {
      d: glass,
      fill: '#ffffff',
      paint: { kind: 'linear', ...across, stops: phone ? [[0, '#ffffff', 0.46], [0.55, '#ffffff', 0.24], [1, '#ffffff', 0.08]] : [[0, '#ffffff', 0.34], [0.55, '#ffffff', 0.15], [1, '#ffffff', 0.08]] },
      stroke: {
        color: '#ffffff',
        width: 7 * scale,
        cap: 'round',
        join: 'round',
        paint: { kind: 'linear', ...across, stops: [[0, '#ffffff', 0.95], [0.32, '#ffffff', 0.42], [0.62, '#ffffff', 0.08], [1, '#ffffff', 0.36]] },
      },
      ...glassAt,
    },
  ];
  const white = (d: string, alpha: number): FormShape => ({ d, fill: '#ffffff', alpha, at: CLEAR_AT });
  if (icon === 'sms') shapes.push(...[182, 242, 302].map((x) => white(circle(x, 283, 17), 0.94)));
  if (icon === 'camera') {
    // The lens, in deep tones of the colour, with its glints; the flash.
    const [ex, ey] = [12.29, 8.6];
    shapes.push(
      { d: circle(256, 282, 60), fill: 'none', stroke: { color: '#ffffff', width: 2.5, cap: 'butt', alpha: 0.22 }, at: CLEAR_AT },
      { d: circle(256, 282, 42), fill: colors.lens[1], paint: { kind: 'radial', center: [249.3, 273.9], radius: 58.8, stops: [[0, colors.lens[0]], [0.7, colors.lens[1]], [1, colors.lens[2]]] }, at: CLEAR_AT },
      white(`M${229 + ex} ${256 - ey}A15 10 -35 1 0 ${229 - ex} ${256 + ey}A15 10 -35 1 0 ${229 + ex} ${256 - ey}Z`, 0.9),
      white(circle(285, 310, 5.5), 0.55),
      white(circle(364, 230, 13), 0.92),
    );
  }
  return [...shapes, ring(0.16)];
}

/** Whether a form paints its own ground over the colour's. */
export function ownGround(form: LauncherForm): boolean {
  return form === 'e' || form === 'z' || form === 'h' || form === 't' || form === 'i' || form === 'k';
}

/** The Android name of a form's look: today's keeps the names it had, a drawn one adds its letter. */
export function formSuffix(form: LauncherForm): string {
  return form === 'now' ? '' : form.toUpperCase();
}
