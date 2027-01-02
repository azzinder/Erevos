// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { BarColours, BarDesign, BarIcons, BarWords } from '../lib/bar-look';
import { DEFAULT_GROUP_SHAPE, DEFAULT_PERSON_SHAPE, FACE_SHAPES, type FaceShape } from '../lib/face-shape';
import { secureGet, secureSet } from '../lib/secure';
import { isPhotoRef, type PhotoRef } from '../lock/avatar-photos';

import { DEFAULT_CUSTOM_GROUND, FRAME_TEXTS, isFixed, PALETTE_CHOICES, STYLES, THEMES, type FrameText, type PaletteChoice, type PaletteStyle, type StyleName, type ThemePref } from './colors';
import { GLASS_BEHINDS, GLASS_KINDS, LOOK_NAMES, type GlassBehind, type GlassKind, type LookName } from './glass';
import { CLEAR_SIZES, type ClearSize } from './clear';
import { READIES, readyOf, shownFont, shownWallpaper } from './readies';

// How the app looks: what the Appearance screen sets. Each space keeps its own, sealed with its
// data (lock/space-data.ts), and a second space starts with the look of the space it was set in,
// so the two look alike. The password screen comes before any space is open, so it shows a copy
// of the look last used, kept in the keystore as in LPHL FASOULI (src/lock/look.ts there). The
// copy holds nothing but the look.

export interface Look {
  style: StyleName;
  theme: ThemePref;
  palette: PaletteChoice;
  customAccent: string;
  frameText: FrameText;
  frameTextColor: string;
  /** Under Nocturne: the style it was chosen over, which palettes are shown in and go back to. */
  prevStyle: PaletteStyle;
  /** Flat, or glass as on the LPHL site (glass.ts), in panes or one pane. */
  look: LookName;
  glassKind: GlassKind;
  /** Behind the glass of a style with a ground of its own: that ground, or the glass's wallpaper. */
  glassBehind: GlassBehind;
  /** How messages are drawn in a chat: round bubbles, square ones, or a line beside the text. */
  bubbles: BubbleShape;
  /** The Custom style's background; its accent is customAccent. */
  customGround: string;
  /** What lies behind the screens: the style's own, a plain ground, a pattern (components/wallpapers.tsx) or a photo. */
  wallpaper: Wallpaper;
  /** The photo of the 'photo' wallpaper, sealed in its own file (lock/avatar-photos.ts). */
  wallpaperPhoto: PhotoRef | null;
  /** How blurred the photo wallpaper is, 0 (sharp) to 100, in steps of WALLPAPER_BLUR_STEP (#180, his
   *  word on APK 133: «επιλογή για το ποσοστό θολώματος με μπάρα»). */
  wallpaperBlur: number;
  /** The letters of every text: the style's own, or the phone's, a serif or a monospace instead (theme/colors.ts applyStyle). */
  font: FontChoice;
  /** How heavy names, titles and the text are drawn, each by itself (#198; theme/fonts.ts applyLookShape). */
  nameWeight: WeightChoice;
  titleWeight: WeightChoice;
  bodyWeight: WeightChoice;
  /** What a ready-made look took the place of when it was chosen (changeLook): put back when a style is chosen after it. */
  before: LookBefore | null;
  /** How large the text of the messages is in a chat (TEXT_SCALE). */
  textSize: TextSize;
  /** Clear view (Καθαρή όψη, theme/clear.ts): for people who see little; over every other choice here. */
  clear: boolean;
  /** Clear view's letter size (theme/clear.ts CLEAR_TEXT_SCALES). */
  clearSize: ClearSize;
  /** Clear view: «Stronger contrast», the words black or white. */
  clearStrong: boolean;
  /** Clear view: «No moving effects or blur» (on by default). */
  clearStill: boolean;
  /** Clear view: «Ask before calling», a call starts only after «Call Anna?» is answered (on by default). */
  clearAskCall: boolean;
  /** The shape of people's faces and of groups' (#182, lib/face-shape.ts). */
  personShape: FaceShape;
  groupShape: FaceShape;
  /** The bar at the foot of the main screens (#199, lib/bar-look.ts): its icon set, colours, design and words. */
  barIcons: BarIcons;
  barColours: BarColours;
  barDesign: BarDesign;
  barWords: BarWords;
  /** Clear view was offered once on the home screen, for the phone's large letters (components/clear-offer.tsx). */
  clearOffered: boolean;
  /** The colour of our bubbles and of theirs, chosen in Appearance (#178); '' is as the look makes them. */
  mineColour: string;
  theirsColour: string;
  /** Motion effects (#139, lib/motion.ts): cards that rise, sheets that slide, the wallpaper that moves; off
   *  all the same while the phone asks for reduced motion. */
  motion: boolean;
  /** Under each message of ours, where it is now, in words, changing as it goes (#139); off, the ticks alone. */
  liveWhere: boolean;
  /** The home's chats as a List, or as the People map (lib/people-map.ts), round «You» by how lately
   *  you spoke (his card 12-12), or the whole home as a stack of cards (lib/home-cards.ts, his word
   *  01-02). Clear view keeps its list. */
  homeView: HomeView;
  /** A chat's messages in Bubbles, or as a Thread: the time at the left, a line down with a dot for
   *  each message (his card 12-12). Clear view keeps its own thread. */
  chatView: ChatView;
  /** In a chat's own look: Bubbles or Thread for that chat alone, or 'app' to read as the whole app
   *  does (#209). The app's own look keeps 'app'. */
  chatViewHere: ChatViewHere;
  /** A chat's own look that holds only its Bubbles or Thread (chatViewHere): the rest is the app's as
   *  it is now, not a copy kept from when it was chosen (#209, FABLE! φ1). Any other change in the
   *  chat's Appearance makes it a whole look of its own. */
  viewOnly: boolean;
}

export type HomeView = 'list' | 'map' | 'stack';
export const HOME_VIEWS: HomeView[] = ['list', 'map', 'stack'];
export type ChatView = 'bubbles' | 'thread';
export const CHAT_VIEWS: ChatView[] = ['bubbles', 'thread'];
export type ChatViewHere = 'app' | ChatView;
export const CHAT_VIEWS_HERE: ChatViewHere[] = ['app', 'bubbles', 'thread'];

export type Wallpaper = 'auto' | 'plain' | 'dots' | 'grid' | 'stripes' | 'stars' | 'bokeh' | 'gradient' | 'photo';
export const WALLPAPERS: Wallpaper[] = ['auto', 'plain', 'dots', 'grid', 'stripes', 'stars', 'bokeh', 'gradient', 'photo'];

export type BubbleShape = 'round' | 'square' | 'line';
export const BUBBLE_SHAPES: BubbleShape[] = ['round', 'square', 'line'];

export type FontChoice = 'style' | 'sans' | 'tight' | 'round' | 'serif' | 'mono';
export const FONT_CHOICES: FontChoice[] = ['style', 'sans', 'tight', 'round', 'serif', 'mono'];

/** How heavy a kind of text is drawn (#198): as the style or the ready-made look has it, or a weight chosen over it. */
export type WeightChoice = 'style' | '300' | '400' | '500' | '700' | '800';
/** For names (the strong lines of a list) and for titles: plain, bold or very bold. */
export const STRONG_WEIGHTS: WeightChoice[] = ['style', '500', '700', '800'];
/** For the text itself, of messages and of the line under a name: light to bold. */
export const BODY_WEIGHTS: WeightChoice[] = ['style', '300', '400', '500', '700'];

export type TextSize = 'small' | 'normal' | 'large' | 'larger';
export const TEXT_SIZES: TextSize[] = ['small', 'normal', 'large', 'larger'];

/** How much larger than the usual each text size draws the messages' text. */
export const TEXT_SCALE: Record<TextSize, number> = { small: 0.87, normal: 1, large: 1.15, larger: 1.3 };

export const DEFAULT_LOOK: Look = {
  style: 'modernist',
  theme: 'system',
  palette: 'custom',
  customAccent: '#0EA5E9',
  frameText: 'palette',
  frameTextColor: '#FFFFFF',
  prevStyle: 'modernist',
  look: 'glass',
  glassKind: 'cards',
  glassBehind: 'own',
  bubbles: 'square',
  customGround: DEFAULT_CUSTOM_GROUND,
  // A new install starts on the style's own wallpaper. The Silk is gone (#158, his word on APK 128:
  // screen changes stuttered with it); a look kept with it takes the style's own (checkedLook).
  wallpaper: 'auto',
  wallpaperPhoto: null,
  wallpaperBlur: 25,
  font: 'sans',
  nameWeight: 'style',
  titleWeight: 'style',
  bodyWeight: 'style',
  before: null,
  textSize: 'normal',
  motion: true,
  liveWhere: true,
  homeView: 'list',
  chatView: 'bubbles',
  chatViewHere: 'app',
  viewOnly: false,
  clear: false,
  clearSize: 'large',
  clearStrong: false,
  clearStill: true,
  clearAskCall: true,
  personShape: DEFAULT_PERSON_SHAPE,
  groupShape: DEFAULT_GROUP_SHAPE,
  barIcons: 'line',
  barColours: 'accent',
  barDesign: 'pill',
  barWords: 'all',
  mineColour: '',
  theirsColour: '',
  clearOffered: false,
};

/** What a field missing from a kept look meant when it was kept: the defaults before 7.0.1, so a
 *  look kept by an older version looks as it did. DEFAULT_LOOK is only for a new one. */
export const KEPT_LOOK: Look = {
  ...DEFAULT_LOOK,
  style: 'classic',
  theme: 'dark',
  palette: 'auto',
  customAccent: '#D9A441',
  prevStyle: 'classic',
  look: 'flat',
  bubbles: 'round',
  wallpaper: 'auto',
  font: 'style',
};

const KEY = 'erevos.look';

export const WALLPAPER_BLUR_STEP = 5;
/** The photo's blur as a whole step from 0 to 100; anything else the default. */
export function checkedBlur(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return DEFAULT_LOOK.wallpaperBlur;
  return Math.min(100, Math.max(0, Math.round(v / WALLPAPER_BLUR_STEP) * WALLPAPER_BLUR_STEP));
}
/** The photo's blur radius on the phone: 100% blurs 25 px, drawn once, as the photo opens. */
export const WALLPAPER_BLUR_MOST = 25;
export function wallpaperBlurRadius(blur: number): number {
  return Math.round((checkedBlur(blur) / 100) * WALLPAPER_BLUR_MOST);
}
const HEX = /^#[0-9a-fA-F]{6}$/;
// The bar's choices by name (lib/bar-look.ts lists them with their words; kept apart so this file reads no texts).
const BAR_ICON_IDS: readonly BarIcons[] = ['line', 'filled', 'erevos', 'circle', 'ring', 'glass', 'neon'];
const BAR_COLOUR_IDS: readonly BarColours[] = ['accent', 'erevos', 'rainbow', 'pastel', 'neon', 'sunset', 'sea'];
const BAR_DESIGN_IDS: readonly BarDesign[] = ['pill', 'float', 'flat', 'dock'];
const BAR_WORD_IDS: readonly BarWords[] = ['all', 'chosen', 'none'];

/** The four choices a ready-made look sets for itself, as they were before it. */
export type LookBefore = Partial<Pick<Look, 'font' | 'wallpaper' | 'bubbles' | 'look'>>;
const BEFORE_KEYS = ['font', 'wallpaper', 'bubbles', 'look'] as const;

function checkedBefore(value: unknown): LookBefore | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const o = value as Record<string, unknown>;
  const known = <T extends string>(list: readonly T[], v: unknown): T | undefined => list.find((x) => x === v);
  const before: LookBefore = {};
  const font = known(FONT_CHOICES, o.font);
  const wallpaper = known(WALLPAPERS, o.wallpaper);
  const bubbles = known(BUBBLE_SHAPES, o.bubbles);
  const look = known(LOOK_NAMES, o.look);
  if (font) before.font = font;
  if (wallpaper) before.wallpaper = wallpaper;
  if (bubbles) before.bubbles = bubbles;
  if (look) before.look = look;
  return Object.keys(before).length ? before : null;
}

/** A kept look, checked: anything this version does not know (written by a newer one, or damaged) takes the default. */
export function checkedLook(value: unknown): Look {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_LOOK };
  const o = value as Record<string, unknown>;
  const pick = <T extends string>(list: readonly T[], v: unknown, fallback: T): T => list.find((x) => x === v) ?? fallback;
  const hex = (v: unknown, fallback: string) => (typeof v === 'string' && HEX.test(v) ? v.toUpperCase() : fallback);
  return {
    style: pick(STYLES, o.style, KEPT_LOOK.style),
    theme: pick(THEMES, o.theme, KEPT_LOOK.theme),
    palette: pick(PALETTE_CHOICES, o.palette, KEPT_LOOK.palette),
    customAccent: hex(o.customAccent, KEPT_LOOK.customAccent),
    frameText: pick(FRAME_TEXTS, o.frameText, KEPT_LOOK.frameText),
    frameTextColor: hex(o.frameTextColor, KEPT_LOOK.frameTextColor),
    prevStyle: pick(['classic', 'modernist'] as const, o.prevStyle, KEPT_LOOK.prevStyle),
    look: pick(LOOK_NAMES, o.look, KEPT_LOOK.look),
    glassKind: pick(GLASS_KINDS, o.glassKind, KEPT_LOOK.glassKind),
    glassBehind: pick(GLASS_BEHINDS, o.glassBehind, KEPT_LOOK.glassBehind),
    bubbles: pick(BUBBLE_SHAPES, o.bubbles, KEPT_LOOK.bubbles),
    customGround: hex(o.customGround, KEPT_LOOK.customGround),
    // A photo wallpaper without its photo (as on the password screen's copy) is the style's own.
    wallpaper: o.wallpaper === 'photo' && !isPhotoRef(o.wallpaperPhoto) ? 'auto' : pick(WALLPAPERS, o.wallpaper, KEPT_LOOK.wallpaper),
    wallpaperPhoto: isPhotoRef(o.wallpaperPhoto) ? { id: o.wallpaperPhoto.id, key: o.wallpaperPhoto.key } : null,
    wallpaperBlur: checkedBlur(o.wallpaperBlur),
    font: pick(FONT_CHOICES, o.font, KEPT_LOOK.font),
    nameWeight: pick(STRONG_WEIGHTS, o.nameWeight, 'style'),
    titleWeight: pick(STRONG_WEIGHTS, o.titleWeight, 'style'),
    bodyWeight: pick(BODY_WEIGHTS, o.bodyWeight, 'style'),
    before: checkedBefore(o.before),
    textSize: pick(TEXT_SIZES, o.textSize, KEPT_LOOK.textSize),
    motion: o.motion !== false,
    liveWhere: o.liveWhere !== false,
    homeView: pick(HOME_VIEWS, o.homeView, 'list'),
    chatView: pick(CHAT_VIEWS, o.chatView, 'bubbles'),
    chatViewHere: pick(CHAT_VIEWS_HERE, o.chatViewHere, 'app'),
    viewOnly: o.viewOnly === true,
    clear: o.clear === true,
    clearSize: pick(CLEAR_SIZES, o.clearSize, 'large'),
    clearStrong: o.clearStrong === true,
    clearStill: o.clearStill !== false,
    clearAskCall: o.clearAskCall !== false,
    personShape: pick(FACE_SHAPES, o.personShape, DEFAULT_PERSON_SHAPE),
    groupShape: pick(FACE_SHAPES, o.groupShape, DEFAULT_GROUP_SHAPE),
    barIcons: pick(BAR_ICON_IDS, o.barIcons, 'line'),
    barColours: pick(BAR_COLOUR_IDS, o.barColours, 'accent'),
    barDesign: pick(BAR_DESIGN_IDS, o.barDesign, 'pill'),
    barWords: pick(BAR_WORD_IDS, o.barWords, 'all'),
    clearOffered: o.clearOffered === true,
    mineColour: hex(o.mineColour, ''),
    theirsColour: hex(o.theirsColour, ''),
  };
}

export async function saveLockScreenLook(look: Look): Promise<void> {
  // The copy is not sealed: a photo wallpaper's key stays in the space, and the password screen
  // shows the style's own.
  const shown = look.wallpaper === 'photo' ? { ...look, wallpaper: 'auto' as const } : look;
  await secureSet(KEY, JSON.stringify({ ...shown, wallpaperPhoto: null }));
}

export async function loadLockScreenLook(): Promise<Look> {
  try {
    return checkedLook(JSON.parse((await secureGet(KEY)) ?? ''));
  } catch {
    return { ...DEFAULT_LOOK };
  }
}

/**
 * A change to the look as the Appearance screen asks for it: choosing a style with its own colours (Nocturne, Neon, Matrix) remembers the
 * style it was chosen over, and leaving it for a palette goes back to that style.
 *
 * A ready-made look (theme/readies.ts, #198) keeps what is its own to itself: choosing one leaves
 * «The style's own» letters and wallpaper in the look, flat, with its bubbles, and remembers what
 * stood there (`before`); a style chosen after it finds its letters, wallpaper, bubbles and glass
 * as they were. A choice made while the look stands is the owner's and is not put back; a ground or
 * an accent changed makes the look the owner's Custom, which then keeps the look's letters and wallpaper.
 */
export function changeLook(look: Look, patch: Partial<Look>): Look {
  const next: Look = { ...look, ...patch };
  if (patch.style && isFixed(patch.style) && !isFixed(look.style) && !patch.prevStyle) next.prevStyle = look.style as PaletteStyle;
  if ('before' in patch) return next;
  const was = readyOf(look.style, look.customGround, look.customAccent);
  const now = readyOf(next.style, next.customGround, next.customAccent);
  const asked = (key: (typeof BEFORE_KEYS)[number]) => key in patch;
  if (now && now !== was) {
    // From one ready-made look to another, what stood before the first still does.
    next.before = was ? look.before : { font: look.font, wallpaper: look.wallpaper, bubbles: look.bubbles, look: look.look };
    if (!asked('font')) next.font = 'style';
    if (!asked('wallpaper')) next.wallpaper = 'auto';
    if (!asked('bubbles')) next.bubbles = READIES[now].bubbles;
    if (!asked('look')) next.look = 'flat';
  } else if (was && !now) {
    if (next.style === 'custom') {
      // Made the owner's own by a colour: it stays as it looked.
      if (!asked('font')) next.font = shownFont(look);
      if (!asked('wallpaper')) next.wallpaper = shownWallpaper(look);
    } else if (look.before) {
      const before = look.before;
      if (!asked('font') && before.font) next.font = before.font;
      // A photo is put back only while it is still there.
      if (!asked('wallpaper') && before.wallpaper) next.wallpaper = before.wallpaper === 'photo' && !next.wallpaperPhoto ? 'auto' : before.wallpaper;
      if (!asked('bubbles') && before.bubbles) next.bubbles = before.bubbles;
      if (!asked('look') && before.look) next.look = before.look;
    }
    next.before = null;
  } else if (was && look.before) {
    // A choice made while the look stands is kept after it.
    const kept: LookBefore = { ...look.before };
    for (const key of BEFORE_KEYS) if (asked(key)) delete kept[key];
    next.before = Object.keys(kept).length ? kept : null;
  }
  return next;
}
