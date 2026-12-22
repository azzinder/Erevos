// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The glass look, ported from LPHL FASOULI (src/theme/look.ts there), as on the LPHL site
// (lphl.nekten.eu) and its admin panel: flat or glass. Glass changes the material, in one of two
// kinds: panes (the screens lie on a wallpaper under a light haze and their cards are panes of
// glass over it) or one pane (the screens lie on one frosted pane over the wallpaper and their
// cards are lighter wells in it). Fields are wells, bars and sheets denser glass. Every fill stays
// the palette's; an ink that would read under 4.5:1 somewhere on its ground
// takes a deeper step, a lighter one at dusk (see withLook). Nocturne draws behind the screens
// too: its glow.
//
// Everything here is plain data and CSS gradient strings; components/backdrop.tsx draws them.
// Gradient strings carry explicit units everywhere (0px, not 0) and no min()/clamp()/calc():
// React Native's own parser (Android) draws nothing for those, without an error.
import type { Wallpaper } from './look';
import {
  contrast,
  deepAccent,
  isScene,
  takesGlass,
  mixHex,
  NOCTURNE,
  rawAccent,
  type Colors,
  type PaletteChoice,
  type StyleName,
} from './colors';

export type LookName = 'flat' | 'glass';
export const LOOK_NAMES: LookName[] = ['flat', 'glass'];

/** The glass's two sides: frosted at noon (dark ink), smoked at dusk (light ink). */
export type GlassSide = 'noon' | 'dusk';

/**
 * How the glass lies over the wallpaper: a pane for each card (the panel's
 * Home), or one frosted pane under each screen (the site's sheet).
 */
export type GlassKind = 'cards' | 'sheet';
export const GLASS_KINDS: GlassKind[] = ['cards', 'sheet'];
/**
 * What lies behind the glass of a style that has a ground of its own (a scene, Custom's background
 * with the ready-made looks, Material You's): that ground, or the glass's wallpaper in the style's
 * accent. The other styles have the wallpaper only. Requested by the maintainer (12-22).
 */
export type GlassBehind = 'own' | 'wall';
export const GLASS_BEHINDS: GlassBehind[] = ['own', 'wall'];
/** Whether a style has a ground of its own to keep behind the glass. */
export const hasOwnGround = (style: StyleName): boolean => isScene(style) || style === 'custom' || style === 'material';

/** glass.css §1, value for value (the panel's are the same). */
const GLASS = {
  noon: {
    /** The cards: the panel's widgets on its Home (--glass). */
    glass: 'rgba(255, 255, 255, 0.66)',
    /** One pane under the screens' text: the site's sheet (--glass-sheet), denser than the panel's widgets. */
    pane: 'rgba(255, 255, 255, 0.82)',
    strong: 'rgba(255, 255, 255, 0.86)',
    well: 'rgba(255, 255, 255, 0.55)',
    wellStrong: 'rgba(255, 255, 255, 0.82)',
    edge: 'rgba(22, 33, 26, 0.12)',
    hi: 'rgba(255, 255, 255, 0.95)',
    shadow: '0px 20px 40px -24px rgba(60, 40, 120, 0.35)',
    /** The bars' glass over the wallpaper's top, where an opaque color is needed (the site's theme-color). */
    bar: '#FBFCFD',
    /** Pop-overs where nothing blurs what lies under them: nearly opaque (the site's --glass-solid). */
    solid: 'rgba(255, 255, 255, 0.97)',
    /**
     * The app's own, for panes: a haze over the whole wallpaper, as the glass that the site and
     * the panel blur would show it, light enough to keep it in view. The screens' text lies on
     * it straight, so withLook steps each ink that would not read on it toward the text.
     */
    haze: 'rgba(255, 255, 255, 0.4)',
  },
  dusk: {
    // Smoked in a dark grey (#131118, #145 Ζ), not near-black: easier on the eyes than black at night.
    glass: 'rgba(19, 17, 24, 0.74)',
    pane: 'rgba(19, 17, 24, 0.8)',
    strong: 'rgba(19, 17, 24, 0.84)',
    well: 'rgba(255, 255, 255, 0.07)',
    wellStrong: 'rgba(255, 255, 255, 0.13)',
    edge: 'rgba(255, 255, 255, 0.16)',
    hi: 'rgba(255, 255, 255, 0.14)',
    shadow: '0px 20px 40px -24px rgba(0, 0, 0, 0.7)',
    bar: '#131118',
    solid: 'rgba(19, 17, 24, 0.97)',
    haze: 'rgba(19, 17, 24, 0.45)',
  },
} as const;

/** The blur behind bars and sheets, where the platform draws one (browsers). */
export const GLASS_BLUR = 'blur(30px) saturate(160%)';

/**
 * Whether the engine blurs what lies behind (backdrop-filter, as the site's
 * @supports): browsers do; SailfishOS's Gecko 91 and the phones don't.
 */
export const CAN_BLUR =
  typeof CSS !== 'undefined' &&
  typeof CSS.supports === 'function' &&
  (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)'));

/**
 * Whether a phone draws the glass's blur itself (#165): Android 12 (API 31) and later, under the
 * glass look. Before Android 12 the blur would be drawn slowly on the phone's own thread, so the glass
 * stays a colour there, as everywhere but in a browser.
 */
export function phoneBlurs(os: string, api: number, look: string): boolean {
  return os === 'android' && api >= 31 && look === 'glass';
}

/** How strong the phone's blur is: under a bar, and over the screen behind a sheet (expo-blur intensity, 1-100). */
export const PHONE_BLUR_INTENSITY = { bar: 50, strong: 40 } as const;

/**
 * How much expo-blur divides its intensity by before the blur library scales it up again (Dimezis
 * BlurView: radius × its scale 4). At expo's own 4, intensity 60 blurred 60 px: so strong that the
 * rows under the bar ran into one even colour, an opaque bar (#171 on APK 131, log said the blur
 * was on). At 8, intensity 50 blurs 25 px: the rows show as soft bands, their words unreadable.
 */
export const PHONE_BLUR_REDUCTION = 8;

/** The glass's own colour over the phone's blur: see-through enough to show it, still enough for its words. */
export const PHONE_BLUR_GROUND = { noon: 'rgba(255, 255, 255, 0.25)', dusk: 'rgba(19, 17, 24, 0.3)' } as const;

/** What the look depends on. */
export interface LookContext {
  look: LookName;
  style: StyleName;
  scheme: 'light' | 'dark';
  palette: PaletteChoice;
  customAccent: string;
  /** The wallpaper chosen in Appearance (the style's own unless given). */
  wallpaper?: Wallpaper;
  /** The glass's kind (panes unless given). */
  glassKind?: GlassKind;
  /** What lies behind the glass of a style with a ground of its own (that ground unless given). */
  glassBehind?: GlassBehind;
  /** Whether the engine blurs behind bars and sheets (CAN_BLUR unless given). */
  blur?: boolean;
}

/** The glass's side: by the ink (the site's data-lphl-ink), which is light exactly when the scheme is dark. */
export function glassSide(scheme: 'light' | 'dark'): GlassSide {
  return scheme === 'dark' ? 'dusk' : 'noon';
}

/** A see-through #rrggbb color mixed into another see-through one, as CSS color-mix in sRGB does. */
function mixOver(ink: string, share: number, rgba: string): string {
  const m = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/.exec(rgba);
  if (!m) return rgba;
  const [r, g, b, a] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  const n = parseInt(ink.slice(1, 7), 16);
  const ic = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const alpha = share + (1 - share) * a;
  const ch = (i: number, c: number) => Math.round((share * ic[i] + (1 - share) * a * c) / alpha);
  return `rgba(${ch(0, r)}, ${ch(1, g)}, ${ch(2, b)}, ${Math.round(alpha * 1000) / 1000})`;
}

type RGB = [number, number, number];
const rgbOf = (hex: string): RGB => {
  const n = parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgbaCss = ([r, g, b]: RGB, alpha: number) => `rgba(${r}, ${g}, ${b}, ${alpha})`;

const over = (top: RGB, alpha: number, under: RGB): RGB => [0, 1, 2].map((i) => alpha * top[i] + (1 - alpha) * under[i]) as RGB;
const rgbaParts = (color: string): { rgb: RGB; alpha: number } => {
  const m = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/.exec(color)!;
  return { rgb: [Number(m[1]), Number(m[2]), Number(m[3])], alpha: Number(m[4]) };
};
const hexOf = (c: RGB) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()}`;

/** A tint an ink is also drawn on: a color (the ink's own unless given) at an alpha over the ground. */
interface Tint {
  color?: string;
  alpha: number;
}

/**
 * A color mixed toward another, 2% at a time, until it reads at `ratio` on
 * `ground` (#rrggbb), and on its tint over the ground when it has one.
 */
function legible(color: string, toward: string, ground: string, ratio: number, tint?: Tint): string {
  const reads = (c: string) =>
    contrast(c, ground) >= ratio && (!tint || contrast(c, hexOf(over(rgbOf(tint.color ?? c), tint.alpha, rgbOf(ground)))) >= ratio);
  let c = color;
  for (let i = 1; i <= 50 && !reads(c); i++) c = mixHex(color, toward, i * 0.02);
  return c;
}

/**
 * What each kind of glass makes of the cards, the fields (and tracks) and a
 * pressed card, `ink` (the text, or black or white bounding it) tinting them
 * where a well alone would not show.
 */
function material(kind: GlassKind, side: GlassSide, ink: string): { card: string; field: string; pressed: string } {
  const g = GLASS[side];
  const noon = side === 'noon';
  if (kind === 'sheet') {
    // Cards are wells in the pane. Fields: at noon a brighter well would vanish on the white pane,
    // so the ink tints the well instead (5%); at dusk the brighter well shows. Pressed: the panel's
    // hover, the ink into the cards' well: 9% at noon, to stand out from the tinted fields; 4% at
    // dusk, between a card and a field (a field darkens a little when pressed, a card brightens),
    // since every white layer more pales the inks that must read on it.
    return { card: g.well, field: noon ? mixOver(ink, 0.05, g.well) : g.wellStrong, pressed: mixOver(ink, noon ? 0.09 : 0.04, g.well) };
  }
  // Cards are panes of glass. Fields: at noon a brighter well would vanish on the white glass and
  // the pale sky, so the ink tints it instead (8%); at dusk the well shows, as the panel's fields.
  // Pressed: the panel's hover, the ink into the cards' glass: 12% at noon, to stand out from the
  // tinted fields; 10% at dusk, a shade brighter than a card that stays smoked.
  return { card: g.glass, field: noon ? mixOver(ink, 0.08, g.well) : g.well, pressed: mixOver(ink, noon ? 0.12 : 0.1, g.glass) };
}

/**
 * The colors with the look applied. Flat changes nothing (Nocturne only lets
 * its glow show through the screens). Glass makes the screens' ground clear,
 * the cards panes of glass (panes) or wells in the one pane (one pane),
 * fields and tracks wells, bars and sheets denser glass, and gives small
 * accent text the step the site uses on its glass (deeper on the frosted
 * side, the palette's own bright accent on the smoked one). The screens' text
 * lies on the hazed wallpaper or on the pane straight (titles, a list's
 * labels, a form's fields), so each ink that would read under 4.5:1 on its
 * hardest point (inkGround: in a field for the inks fields hold, the text and
 * the muted and faint ones, hints and placeholders too (#145 Ζ);
 * on its tint too for a danger button's label and the chosen chip's) moves
 * toward the text, 2% at a time, until it reads: the muted and the colored
 * inks get deeper at noon, lighter at dusk.
 */
export function withLook(c: Colors, ctx: LookContext): Colors {
  // Nocturne's glow and the scenes of the styles that have one (and take no glass) show through the screens.
  if (ctx.look !== 'glass' || !takesGlass(ctx.style)) return backdropKind(ctx.style, 'flat', ctx.wallpaper) ? { ...c, ground: 'transparent' } : c;
  const side = glassSide(ctx.scheme);
  const g = GLASS[side];
  const kind = shownGlassKind(ctx.style, ctx.look, ctx.glassKind ?? 'cards', ctx.wallpaper, ctx.glassBehind);
  const accent = rawAccent(ctx.style, ctx.scheme, ctx.palette, ctx.customAccent);
  // Over the style's own ground the inks are held to it, and not to the wallpaper that is not there.
  const own = ownUnderGlass(ctx.style, ctx.look, ctx.wallpaper, ctx.glassBehind) ? ownGrounds(ctx.style, c) : undefined;
  const [wallGround, fieldGround] = [inkGround(side, accent, false, kind, own), inkGround(side, accent, true, kind, own)];
  const text = legible(c.text, side === 'noon' ? '#000000' : '#FFFFFF', fieldGround, 4.5);
  const ink = (color: string, ratio = 4.5, ground = wallGround, tint?: Tint) => legible(color, text, ground, ratio, tint);
  const m = material(kind, side, text);
  return {
    ...c,
    ground: 'transparent',
    // The bars' opaque colour: the glass's, or the style's own ground where that lies behind.
    background: own ? c.background : g.bar,
    surface: m.card,
    surfaceAlt: m.field,
    surfacePressed: m.pressed,
    border: g.edge,
    sheet: g.strong,
    // Sheets and dialogs lie over the screen's text: where nothing blurs it, as the site's menus.
    popover: (ctx.blur ?? CAN_BLUR) ? g.strong : g.solid,
    text,
    textMuted: ink(c.textMuted, 4.5, fieldGround),
    textFaint: ink(c.textFaint, 4.5, fieldGround),
    success: ink(c.success),
    warning: ink(c.warning),
    // Errors, and a danger button's label on its own tint (0.12 at rest).
    danger: ink(c.danger, 4.5, wallGround, { alpha: 0.12 }),
    // Also the chosen chip's label, on the accent's 14% tint.
    accentText: ink(
      side === 'noon' ? deepAccent(ctx.style, ctx.palette, ctx.customAccent) : rawAccent(ctx.style, 'dark', ctx.palette, ctx.customAccent),
      4.5,
      wallGround,
      { color: c.primary, alpha: 0.14 },
    ),
  };
}

/** The haze over the wallpaper under panes, and a card's lift there: the panel's inner highlight and soft shadow. */
export function glassHaze(side: GlassSide): string {
  return GLASS[side].haze;
}
export function glassLift(side: GlassSide): string {
  return `inset 0px 1px 0px ${GLASS[side].hi}, ${GLASS[side].shadow}`;
}

/**
 * The deep glass's edge (#145 Η): light falls on it from the top left, so those two sides are
 * bright and the others keep the plain edge, as a gradient border would show it.
 */
export function glassEdge(side: GlassSide): { lit: string; half: string; plain: string } {
  return side === 'noon'
    ? { lit: 'rgba(255, 255, 255, 0.95)', half: 'rgba(255, 255, 255, 0.7)', plain: GLASS.noon.edge }
    : { lit: 'rgba(255, 255, 255, 0.26)', half: 'rgba(255, 255, 255, 0.16)', plain: 'rgba(255, 255, 255, 0.07)' };
}

/** The glass's tokens for the one pane the screens lie on. */
export function glassPane(side: GlassSide): { fill: string; edge: string; hi: string; shadow: string } {
  const g = GLASS[side];
  return { fill: g.pane, edge: g.edge, hi: g.hi, shadow: g.shadow };
}

/** Where the one pane lies: inset 8 px on a phone, a centred column on a wide window (the site's sheet). */
export const PANE_WIDE_FROM = 840;
export const PANE_WIDTH = 792;
export function paneFrame(width: number): { left: number; width: number; radius: number } {
  if (width < PANE_WIDE_FROM) return { left: 8, width: width - 16, radius: 22 };
  return { left: Math.round((width - PANE_WIDTH) / 2), width: PANE_WIDTH, radius: 28 };
}

/** A glow of the wallpaper: an ellipse rx% by ry% of the screen at (x%, y%), from `alpha` to clear at `fade`% of the way out. */
interface Glow {
  rx: number;
  ry: number;
  x: number;
  y: number;
  rgb: RGB;
  alpha: number;
  fade: number;
}

/** The wallpaper as data (glass.css --wall): the sky's stops top to bottom, its glows, the water lines. */
interface Wall {
  sky: [string, number][];
  glows: Glow[];
  lines: { rgb: RGB; alpha: number };
}

/** The site's backdrop filter on its glass, blur(30px) saturate(160%): its saturation. */
const FROST_SATURATE = 1.6;

/** CSS saturate() (the Filter Effects matrix, in sRGB), clamped. */
function saturate([r, g, b]: RGB, s: number): RGB {
  const ch = (x: number) => Math.max(0, Math.min(255, Math.round(x)));
  return [
    ch((0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * b),
    ch((0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * b),
    ch((0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * b),
  ];
}

/** The wallpaper, plain or frosted as the one pane shows it (see frostedWall). */
function wall(side: GlassSide, accent: string, frost = false): Wall {
  const f = (c: RGB): RGB => (frost ? saturate(c, FROST_SATURATE) : c);
  const hex = (color: string) => (frost ? hexOf(f(rgbOf(color))) : color);
  if (side === 'noon') {
    // Frosted, the blur spreads the horizon's edge over about 9% of a screen's height.
    const [shore, sea] = frost ? [56, 65] : [59, 62];
    return {
      sky: [
        [hex('#DFE8EE'), 0],
        [hex('#E9EEF0'), 40],
        [hex(mixHex('#EEF0EA', accent, 0.18)), shore],
        [hex('#B9CFD6'), sea],
        [hex('#A7C0C8'), 82],
        [hex('#96B2BB'), 100],
      ],
      glows: [
        { rx: 34, ry: 28, x: 16, y: 12, rgb: f([255, 255, 255]), alpha: 0.75, fade: 70 },
        { rx: 60, ry: 18, x: 50, y: 61, rgb: f(rgbOf(accent)), alpha: 0.28, fade: 72 },
      ],
      lines: { rgb: [22, 60, 80], alpha: 0.06 },
    };
  }
  const [shore, sea] = frost ? [55, 65] : [58, 62];
  return {
    sky: [
      [hex('#131118'), 0],
      [hex('#1A1B29'), 34],
      [hex(mixHex('#212232', accent, 0.18)), shore],
      [hex('#152024'), sea],
      [hex('#12181C'), 80],
      [hex('#101418'), 100],
    ],
    glows: [
      { rx: 30, ry: 26, x: 84, y: 14, rgb: f([120, 150, 210]), alpha: 0.22, fade: 70 },
      { rx: 62, ry: 16, x: 50, y: 61, rgb: f(rgbOf(accent)), alpha: 0.45, fade: 72 },
    ],
    lines: { rgb: [255, 255, 255], alpha: 0.045 },
  };
}

/** The water lines cover the lowest 38% of the wallpaper. */
const WATER_FROM = 62;

/** A wallpaper's layers back to front: the sky, then its glows. */
function layersOf(w: Wall): string[] {
  return [
    `linear-gradient(to bottom, ${w.sky.map(([color, at]) => `${color} ${at}%`).join(', ')})`,
    ...w.glows.map(
      (o) => `radial-gradient(ellipse ${o.rx}% ${o.ry}% at ${o.x}% ${o.y}%, ${rgbaCss(o.rgb, o.alpha)} 0%, ${rgbaCss(o.rgb, 0)} ${o.fade}%)`,
    ),
  ];
}

/**
 * The glass's wallpaper (glass.css --wall), back to front: the sky, its pale
 * glow (white at noon, blue at dusk) and the accent's glow on the horizon,
 * then the water lines in the lowest 38%. The accent is the palette's own
 * (rawAccent), as the site's --color-accent; color-mix(in srgb) is mixHex.
 */
export function wallLayers(side: GlassSide, accent: string): { base: string; layers: string[]; lines: string } {
  const w = wall(side, accent);
  return { base: w.sky[0][0], layers: layersOf(w), lines: rgbaCss(w.lines.rgb, w.lines.alpha) };
}

/**
 * The wallpaper as the one pane shows it, under its glass: the site blurs and
 * saturates what lies behind its sheet (blur(30px) saturate(160%)), which
 * phones and SailfishOS cannot, so it is drawn ahead, the same everywhere:
 * every color 1.6 times as vivid (the filter is linear, so each layer may
 * take it alone), the horizon softened and the water lines blurred away.
 */
export function frostedWall(side: GlassSide, accent: string): { base: string; layers: string[] } {
  const w = wall(side, accent, true);
  return { base: w.sky[0][0], layers: layersOf(w) };
}

/** The sky's color at y% (its stops are opaque: a plain mix between the two around it). */
function skyAt(sky: [string, number][], y: number): RGB {
  for (let i = 1; i < sky.length; i++) {
    const [top, from] = sky[i - 1];
    const [bottom, to] = sky[i];
    if (y <= to) {
      const t = to === from ? 1 : Math.min(1, Math.max(0, (y - from) / (to - from)));
      const [a, b] = [rgbOf(top), rgbOf(bottom)];
      return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t) as RGB;
    }
  }
  return rgbOf(sky[sky.length - 1][0]);
}

const grounds = new Map<string, string>();

/**
 * Where small text is hardest to read under glass, as #rrggbb: the darkest
 * point at noon (dark ink), the brightest at dusk (light ink), among what may
 * lie under it: the screen's ground (the wallpaper under its haze, for panes;
 * the one pane over the frosted wallpaper), a card on it, a pressed row on
 * either, and the chosen segment, a card in a field ('text'); those and a
 * field, on the ground or on a card ('field'); or a card at rest ('card').
 * Black or white stands in for the ink that tints fields and pressed rows
 * (the text's own lies between). Sampled every half percent down the columns
 * through the glows' centres and the edges, water lines included where they
 * show.
 */
function hardest(side: GlassSide, accent: string, kind: GlassKind, on: 'text' | 'field' | 'card', own?: string[]): string {
  const key = `${side}${accent}${kind}${on}${own?.join('') ?? ''}`;
  const known = grounds.get(key);
  if (known) return known;
  const sheet = kind === 'sheet';
  const w = wall(side, accent, sheet);
  const veil = rgbaParts(sheet ? GLASS[side].pane : GLASS[side].haze);
  const m = material(kind, side, side === 'noon' ? '#000000' : '#FFFFFF');
  const [card, field, pressed] = [m.card, m.field, m.pressed].map(rgbaParts);
  const lay = (top: { rgb: RGB; alpha: number }, under: RGB) => over(top.rgb, top.alpha, under);
  let pick = '';
  let best = side === 'noon' ? Infinity : -Infinity;
  // Over a style's own ground: its colours stand where the wallpaper's points would.
  const points: RGB[] = [];
  if (own) points.push(...own.map(rgbOf));
  else {
    for (const x of [0, 16, 50, 84, 100]) {
      for (let y = 0; y <= 100; y += 0.5) {
        let c = skyAt(w.sky, y);
        for (const o of w.glows) {
          const t = Math.hypot((x - o.x) / o.rx, (y - o.y) / o.ry) / (o.fade / 100);
          if (t < 1) c = over(o.rgb, o.alpha * (1 - t), c);
        }
        if (!sheet && y >= WATER_FROM) c = over(w.lines.rgb, w.lines.alpha, c);
        points.push(c);
      }
    }
  }
  {
    for (const c of points) {
      const ground = lay(veil, c);
      const onCard = lay(card, ground);
      const candidates =
        on === 'card'
          ? [onCard]
          : [
              ground,
              onCard,
              // Pressed: a row on the ground, or in a card.
              lay(pressed, ground),
              lay(pressed, onCard),
              // The chosen segment: a card in a field (Segmented), whose label takes the colored inks.
              lay(card, lay(field, ground)),
              ...(on === 'field' ? [lay(field, ground), lay(field, onCard)] : []),
            ];
      for (const candidate of candidates) {
        const hex = hexOf(candidate);
        const lum = contrast(hex, '#000000');
        if (side === 'noon' ? lum < best : lum > best) [best, pick] = [lum, hex];
      }
    }
  }
  grounds.set(key, pick);
  return pick;
}

/** Where an ink is hardest to read under glass (see hardest), in a field when `inField`. */
export function inkGround(side: GlassSide, accent: string, inField = false, kind: GlassKind = 'cards', own?: string[]): string {
  return hardest(side, accent, kind, inField ? 'field' : 'text', own);
}

/**
 * The colours of a style's own ground, for the inks under glass: its background, and for a scene
 * what it draws on it at its strongest, stood in for by the accent half way into the background
 * (the grid's lines, the rain's letters and the light are fainter than that).
 */
export function ownGrounds(style: StyleName, c: Colors): string[] {
  return isScene(style) ? [c.background, mixHex(c.background, c.primary, 0.5)] : [c.background];
}

/** A card at rest under glass where small text on it is hardest to read (see hardest). */
export function cardGround(side: GlassSide, accent: string, kind: GlassKind = 'cards'): string {
  return hardest(side, accent, kind, 'card');
}

/**
 * Nocturne's glow from the top-left corner (nocturne.css §1): an ellipse of
 * min(840px, 66vw) by clamp(230px, 28vw, 360px), from the wash to the ground.
 * Opaque stops: the wash fading to the ground over the ground is exactly that.
 */
export function glowLayer(width: number): string {
  const rx = Math.round(Math.min(840, 0.66 * width));
  const ry = Math.round(Math.min(360, Math.max(230, 0.28 * width)));
  return `radial-gradient(ellipse ${rx}px ${ry}px at 0px 0px, ${NOCTURNE.wash} 0%, #161826 100%)`;
}

/**
 * What is drawn behind every screen: nothing, Nocturne's glow, Neon's grid, Matrix's rain, Paper's
 * ruled lines, Aurora's light, or the
 * glass's wallpaper (with its haze or its pane).
 */
export type BackdropKind = 'glow' | 'wall' | 'grid' | 'rain' | 'ruled' | 'aurora' | 'pattern' | 'own' | null;
/**
 * What lies behind the screens: a wallpaper chosen in Appearance, or else the style's own scene,
 * Nocturne's glow or the glass's wallpaper. A plain one takes the style's scene or glow away, but
 * the glass keeps its wallpaper, which its panes need to be glass at all.
 */
export function backdropKind(style: StyleName, look: LookName, wallpaper: Wallpaper = 'auto', behind: GlassBehind = 'own'): BackdropKind {
  const glass = look === 'glass' && takesGlass(style);
  // Under glass the screens are clear, so a style's own ground is drawn behind them ('own').
  const own = glass && behind === 'own' && hasOwnGround(style);
  if (wallpaper === 'plain') return own ? 'own' : glass ? 'wall' : null;
  if (wallpaper !== 'auto') return 'pattern';
  if (glass && !own) return 'wall';
  if (style === 'neon') return 'grid';
  if (style === 'matrix') return 'rain';
  if (style === 'paper') return 'ruled';
  if (style === 'aurora') return 'aurora';
  if (own) return 'own';
  if (style === 'custom' || style === 'material') return null;
  return style === 'nocturne' ? 'glow' : null;
}

/**
 * Whether the glass lies over the style's own ground (its scene, Custom's background, Material
 * You's, a pattern on it) and not over the glass's wallpaper: then always in panes, under the
 * same haze, as one pane is the frosted wallpaper itself.
 */
export function ownUnderGlass(style: StyleName, look: LookName, wallpaper: Wallpaper = 'auto', behind: GlassBehind = 'own'): boolean {
  return look === 'glass' && takesGlass(style) && behind === 'own' && hasOwnGround(style);
}

/** The kind of glass a look is drawn in: panes over a style's own ground, else the one chosen. */
export function shownGlassKind(style: StyleName, look: LookName, kind: GlassKind, wallpaper: Wallpaper = 'auto', behind: GlassBehind = 'own'): GlassKind {
  return ownUnderGlass(style, look, wallpaper, behind) ? 'cards' : kind;
}

/** The bars' opaque color for a side (headers on the web's address bar, theme-color). */
export function barColor(side: GlassSide): string {
  return GLASS[side].bar;
}

/** How much of a pane's own colour lies over the blur: as on the Unread and Ways tiles (#171, #173). */
export const GLASS_PANE_ALPHA = 0.25;

/**
 * The colour of a pane over the wallpaper (#180, his word on APK 133: the tiles and frames were
 * almost the wallpaper's colour; his choice of the milder mock-up): frosted, about half white in
 * light and half a deep grey in dark, where before it was expo-blur's tint alone (22% and 35%).
 * The tiles with a real blur get PANE_VEIL over their blur's tint, so they come out the same.
 */
export function paneColor(scheme: 'light' | 'dark'): string {
  return scheme === 'dark' ? 'rgba(22, 24, 30, 0.5)' : 'rgba(255, 255, 255, 0.45)';
}
/** What lies over a tile's blur so it matches paneColor: 1 − (1 − 0.22) × (1 − 0.3) ≈ 0.45, 1 − 0.655 × 0.76 ≈ 0.5. */
export const PANE_VEIL = { light: 'rgba(255, 255, 255, 0.3)', dark: 'rgba(22, 24, 30, 0.24)' } as const;
