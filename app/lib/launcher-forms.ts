// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The forms of the Phone's, the SMS's, the Camera's and the Contacts' icons among the phone's apps
// (Appearance → Launcher icons): today's, with Erevos's L and a dark bubble (the PNGs in each
// module's mipmap-*dpi), and four more drawn here, each in every colour. One drawing serves both:
// the app draws its pictures from it (components/launcher-icons.tsx), and scripts/launcher-forms.ts
// writes from it each form's Android layers (vector drawables) and its aliases in the module's
// manifest. A drawing is a list of shapes in a box of 0..100, the icon's visible circle.

export type LauncherForm = 'now' | 'a' | 'b' | 'c' | 'd';
export type FormIcon = 'phone' | 'sms' | 'camera' | 'contacts';
export type FormColor = 'red' | 'orange' | 'green' | 'blue' | 'violet' | 'dark';

/** The forms, in the order Appearance shows them; `now` is today's, the first after an update. */
export const LAUNCHER_FORMS: LauncherForm[] = ['now', 'a', 'b', 'c', 'd'];
/** The forms drawn here; `now` stays the PNGs it was. */
export const DRAWN_FORMS: Exclude<LauncherForm, 'now'>[] = ['a', 'b', 'c', 'd'];
export const FORM_ICONS: FormIcon[] = ['phone', 'sms', 'camera', 'contacts'];
export const FORM_COLORS: FormColor[] = ['red', 'orange', 'green', 'blue', 'violet', 'dark'];

/** Each colour's background, top to bottom, as the modules' erevos_*_launcher_bg_*.xml draw it. */
export const FORM_BACKGROUNDS: Record<FormColor, [string, string, string]> = {
  red: ['#ff6a4d', '#ec3013', '#ae1800'],
  orange: ['#ffc061', '#f28a12', '#a85200'],
  green: ['#5ee08a', '#19a34f', '#0a6330'],
  blue: ['#6aa8ff', '#2463eb', '#16348f'],
  violet: ['#c99bff', '#8b3fe6', '#4d1691'],
  dark: ['#2d2b2b', '#1c1b1b', '#0c0b0b'],
};

/** Erevos's L, light grey from its top left to its bottom right. */
export const L_FILL: [string, string] = ['#ffffff', '#dcdcdc'];

/** A shadow under a shape: black at this alpha, this far down. */
export const SHADOW = { alpha: 0.2, down: 1.6 };

/** One shape: its path, its colour (`L` for the L's grey), how opaque, whether it casts a shadow,
 *  and where a symbol drawn in a box of its own (0..100) sits: at x, y, that many times as large. */
export type FormShape = {
  d: string;
  fill: string;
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

/** The Android name of a form's look: today's keeps the names it had, a drawn one adds its letter. */
export function formSuffix(form: LauncherForm): string {
  return form === 'now' ? '' : form.toUpperCase();
}
