// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { mark } from './i18n';

// How the home-screen widget looks (#153, Appearance → Widget): its icon set (a shape and a
// palette, one colour for each button), its colour and its layout, chosen freely together. The
// widget draws itself from the same lists (modules/erevos-widget ErevosWidget.kt, WidgetLook.kt):
// checks/widget-look.check.ts holds both to the same names and colours. Pure, for the checks.

export type WidgetButton = 'phone' | 'sms' | 'messages' | 'contacts' | 'camera';
/** The widget's buttons in the order Erevos first shows them; the Camera came with #153. */
export const WIDGET_BUTTONS: WidgetButton[] = ['phone', 'sms', 'messages', 'contacts', 'camera'];

/** All the buttons, once each. */
export function isOrder(order: string[]): order is WidgetButton[] {
  return order.length === WIDGET_BUTTONS.length && WIDGET_BUTTONS.every((button) => order.includes(button));
}

export type WidgetShape = 'filled' | 'erevos' | 'line' | 'duo' | 'circle' | 'tile' | 'squircle' | 'blob' | 'ring' | 'glass' | 'neon';
export type WidgetLayout = 'bar' | 'big' | 'grid' | 'icons' | 'float' | 'dock';

export type WidgetLook = { shape: WidgetShape; palette: string; colour: string; layout: WidgetLayout };

/** As the widget was before #153: today's icons, dark, a bar. A widget changes only when its owner asks. */
export const FIRST_LOOK: WidgetLook = { shape: 'filled', palette: 'mono', colour: 'dark', layout: 'bar' };

export const SHAPES: { id: WidgetShape; name: string }[] = [
  { id: 'filled', name: mark('Filled') },
  // As the Lock, the call and the video call are drawn on home (#199): a coloured tile, a white sign.
  { id: 'erevos', name: mark('Erevos tiles') },
  { id: 'circle', name: mark('Circles') },
  { id: 'tile', name: mark('Tiles') },
  { id: 'squircle', name: mark('Rounded squares') },
  { id: 'blob', name: mark('Bubbles') },
  { id: 'ring', name: mark('Rings') },
  { id: 'glass', name: mark('Glass') },
  { id: 'neon', name: mark('Neon') },
  { id: 'duo', name: mark('Two-tone') },
  { id: 'line', name: mark('Outline') },
];

/** Shapes drawn on a coloured ground of their own, with a white (or, on a pale one, dark) icon. */
export const GROUNDED: WidgetShape[] = ['erevos', 'circle', 'tile', 'squircle', 'blob', 'glass'];

/** One colour for each button, as two stops (top, bottom): Phone, SMS, Messages, Contacts, Camera. */
export const PALETTES: { id: string; name: string; colours: [string, string][] }[] = [
  // The tiles' own colours (components/shortcut-tile.tsx): Phone green, SMS blue, Contacts violet, the Camera orange, and a rose for Messages.
  { id: 'erevos', name: 'Erevos', colours: [['#5EE08A', '#19A34F'], ['#6AA8FF', '#2463EB'], ['#FF9FC0', '#E5487A'], ['#C99BFF', '#8B3FE6'], ['#FFC061', '#F28A12']] },
  { id: 'rainbow', name: mark('Rainbow'), colours: [['#3DDC84', '#1F9D6B'], ['#5AA9FF', '#2F6FE0'], ['#A28BFF', '#6D5BD0'], ['#FFB35A', '#F28C28'], ['#FF7AA8', '#E5487A']] },
  { id: 'pastel', name: mark('Pastel'), colours: [['#BDF2D5', '#8FE0B8'], ['#BFDDFF', '#94C2FF'], ['#DCD2FF', '#BBA9FF'], ['#FFE0B8', '#FFC98F'], ['#FFD1E3', '#FFAACB']] },
  { id: 'neon', name: mark('Neon'), colours: [['#39FF88', '#39FF88'], ['#2DE2FF', '#2DE2FF'], ['#C04BFF', '#C04BFF'], ['#FFE53B', '#FFE53B'], ['#FF3BA7', '#FF3BA7']] },
  { id: 'sunset', name: mark('Sunset'), colours: [['#FFC24B', '#FF9A3C'], ['#FF8A4C', '#FF5E5E'], ['#FF5E8A', '#E5487A'], ['#C74BB5', '#8E3FB8'], ['#6A4BD8', '#4A3CB0']] },
  { id: 'sea', name: mark('Sea'), colours: [['#7CF0E0', '#1FC9B5'], ['#5AD1FF', '#1FA3C9'], ['#4F9BFF', '#2F6FE0'], ['#6E8BFF', '#4256D0'], ['#9AB6FF', '#5C79E0']] },
  { id: 'forest', name: mark('Forest'), colours: [['#B8E06A', '#6FB83F'], ['#5FCF8F', '#1F9D6B'], ['#3FB6A0', '#1F7F6E'], ['#D9C35A', '#A88B2E'], ['#9CCB7B', '#4E8A3E']] },
  { id: 'autumn', name: mark('Autumn'), colours: [['#F2B544', '#D98A1F'], ['#E5793A', '#B8501F'], ['#C9483F', '#8E2B22'], ['#B8864F', '#7A5530'], ['#E0A070', '#A86438']] },
  { id: 'candy', name: mark('Candy'), colours: [['#FF9FD2', '#FF5FB1'], ['#9FE8FF', '#4FC6F2'], ['#FFF08A', '#FFD23B'], ['#B9FF9F', '#6EDC4F'], ['#D2A6FF', '#A05BFF']] },
  { id: 'lavender', name: mark('Lavender'), colours: [['#D9C9FF', '#A28BFF'], ['#C9B8FF', '#8E74F0'], ['#E8C9FF', '#B985F0'], ['#F0C9F0', '#C985D9'], ['#BFB0E8', '#7F6BC7']] },
  { id: 'fire', name: mark('Fire'), colours: [['#FFD23B', '#FF9A3C'], ['#FF9A3C', '#FF5E3A'], ['#FF5E3A', '#E5302F'], ['#FF7A59', '#C9241F'], ['#FFB35A', '#E5484D']] },
  { id: 'ice', name: mark('Ice'), colours: [['#E6F7FF', '#A9DDF7'], ['#DDEBFF', '#9DBDF2'], ['#E9E5FF', '#B3A9F2'], ['#DFFBF6', '#9EE3D6'], ['#F0F4F8', '#B8C6D6']] },
  { id: 'retro', name: mark('Retro 80s'), colours: [['#FF6EC7', '#D63AF9'], ['#00E5FF', '#2979FF'], ['#FFEA00', '#FF9100'], ['#76FF03', '#00C853'], ['#FF1744', '#C51162']] },
];

/** All icons in the widget's own icon colour: "In the widget's colour". */
export const MONO = { id: 'mono', name: mark("In the widget's colour") };

/** The widget's ground: `ground` two stops (the same twice for one colour), `ink` its icons and words. */
export type WidgetColour = { id: string; name: string; ground: [string, string] | null; ink: string; icon: string };

export const COLOURS: WidgetColour[] = [
  // The app's own light or dark and accent: the widget draws it from what the app keeps (erevos-look).
  { id: 'app', name: mark('As the app'), ground: null, ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'dark', name: mark('Dark'), ground: ['#EB141420', '#EB141420'], ink: '#E9EAF2', icon: '#8FA8FF' },
  { id: 'light', name: mark('Light'), ground: ['#F2FAF9FC', '#F2FAF9FC'], ink: '#1D1A24', icon: '#5B4BD6' },
  { id: 'glass', name: mark('Glass'), ground: ['#29FFFFFF', '#29FFFFFF'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'none', name: mark('No background'), ground: null, ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'orange', name: mark('Orange'), ground: ['#F28C28', '#F28C28'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'red', name: mark('Red'), ground: ['#E5484D', '#E5484D'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'pink', name: mark('Pink'), ground: ['#E5487A', '#E5487A'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'violet', name: mark('Violet'), ground: ['#6D5BD0', '#6D5BD0'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'blue', name: mark('Blue'), ground: ['#2F6FE0', '#2F6FE0'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'cyan', name: mark('Light blue'), ground: ['#1FA3C9', '#1FA3C9'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'green', name: mark('Green'), ground: ['#1F9D6B', '#1F9D6B'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'yellow', name: mark('Yellow'), ground: ['#D9A441', '#D9A441'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'grey', name: mark('Grey'), ground: ['#5B6270', '#5B6270'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'black', name: mark('Black'), ground: ['#0B0B0D', '#0B0B0D'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'sunset', name: mark('Sunset'), ground: ['#FF7A59', '#E5487A'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'sea', name: mark('Sea'), ground: ['#2F6FE0', '#1FC9B5'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'dusk', name: mark('Dusk'), ground: ['#6D5BD0', '#E58BD3'], ink: '#FFFFFF', icon: '#FFFFFF' },
  { id: 'forest', name: mark('Forest'), ground: ['#1F9D6B', '#B8D94A'], ink: '#FFFFFF', icon: '#FFFFFF' },
];

export const LAYOUTS: { id: WidgetLayout; name: string }[] = [
  { id: 'bar', name: mark('Row of buttons') },
  { id: 'big', name: mark('Large') },
  { id: 'grid', name: mark('Grid') },
  { id: 'icons', name: mark('Icons only') },
  { id: 'float', name: mark('Floating') },
  { id: 'dock', name: mark('Capsule') },
];

/** `look` with anything unknown (a name from a newer or older app) put back to the first look's. */
export function fitLook(look: Partial<Record<keyof WidgetLook, unknown>> | null | undefined): WidgetLook {
  const shape = SHAPES.find((s) => s.id === look?.shape)?.id ?? FIRST_LOOK.shape;
  const palette = look?.palette === MONO.id || PALETTES.some((p) => p.id === look?.palette) ? (look?.palette as string) : FIRST_LOOK.palette;
  const colour = COLOURS.some((c) => c.id === look?.colour) ? (look?.colour as string) : FIRST_LOOK.colour;
  const layout = LAYOUTS.find((l) => l.id === look?.layout)?.id ?? FIRST_LOOK.layout;
  return { shape, palette, colour, layout };
}

/** The app's ground for "As the app": its accent over its dark, or a touch of it over its light. */
export function appGround(dark: boolean, accent: string): { ground: [string, string]; ink: string; icon: string } {
  if (dark) return { ground: [alpha(mix('#141420', accent, 0.45), 0.92), alpha(mix('#141420', accent, 0.12), 0.92)], ink: '#FFFFFF', icon: mix(accent, '#FFFFFF', 0.45) };
  return { ground: [alpha(mix('#FAF9FC', accent, 0.18), 0.95), alpha('#FAF9FC', 0.95)], ink: '#1D1A24', icon: accent };
}

/** The colour of `button` (Phone, SMS, Messages, Contacts, Camera) as two stops, in `palette`; the widget's icon colour in "mono". */
export function buttonColours(palette: string, place: number, icon: string): [string, string] {
  const found = PALETTES.find((p) => p.id === palette);
  return found ? found.colours[place] : [icon, icon];
}

/** Whether a colour is pale enough that a white icon would be lost on it. */
export function pale(hex: string): boolean {
  const [r, g, b] = rgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.7;
}

/** `#RRGGBB` or `#AARRGGBB` as its red, green and blue. */
function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const six = h.length === 8 ? h.slice(2) : h;
  return [0, 2, 4].map((i) => parseInt(six.slice(i, i + 2), 16)) as [number, number, number];
}

function mix(a: string, b: string, k: number): string {
  const x = rgb(a);
  const y = rgb(b);
  return '#' + x.map((v, i) => Math.round(v * (1 - k) + y[i] * k).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function alpha(hex: string, a: number): string {
  return '#' + Math.round(a * 255).toString(16).padStart(2, '0').toUpperCase() + hex.replace('#', '').slice(-6);
}
