// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { CLEAR_MINE_LINE, isClearColors } from './clear';
import type { TextStyle, ViewStyle } from 'react-native';

import { contrast, glossColors, mixHex, radius, readableOn, shape, timeInk, withAlpha, type Colors } from './colors';
import { TEXT_SCALE, type BubbleShape, type ChatView, type TextSize } from './look';

// How a chat draws its messages (the look's `bubbles`): round bubbles, square ones, or no bubble
// at all but a line of the accent beside the text, as a log. Ours are filled with the accent and
// theirs with the surface; under the line styles (Nocturne, Neon, Matrix) theirs are outlined too,
// and under Neon and Matrix ours are outlined in the accent and glow.

export interface Bubbles {
  mine: ViewStyle;
  theirs: ViewStyle;
  /** The last of a run from one side: its corner on that side points to it. */
  mineTail: ViewStyle;
  theirsTail: ViewStyle;
  mineText: TextStyle;
  theirsText: TextStyle;
  /** A message's time and delivery word: softer than its text, but at 4.5:1 on the bubble still (#145 Ζ). */
  mineTime: TextStyle;
  theirsTime: TextStyle;
}


/**
 * The messages' text in the look's text size, over the chat's own (`base`, its line a little more):
 * nothing at the normal size, so each chat keeps the size it has.
 */
export function textSized(size: TextSize, base: number): TextStyle | null {
  if (size === 'normal') return null;
  const scale = TEXT_SCALE[size] ?? 1;
  return { fontSize: Math.round(base * scale), lineHeight: Math.round(base * 1.4 * scale) };
}

// A browser (React Native Web) takes a gradient as backgroundImage, phones as experimental_backgroundImage;
// told by the page's document, which phones have none of, so this file loads without React Native too.
const WEB = typeof document !== 'undefined';

/** Our bubble's gloss (#145 Η) as a style: see glossColors. */
export function glossOf(primary: string, onPrimary: string): ViewStyle {
  const { css, shadow } = glossColors(primary, onPrimary);
  const gradient = WEB ? ({ backgroundImage: css } as unknown as ViewStyle) : { experimental_backgroundImage: css };
  return { ...gradient, boxShadow: shadow };
}

export { timeInk };

/** No gloss: for a sticker, which stands on its own, with no bubble behind it. */
export const NO_GLOSS: ViewStyle = WEB ? ({ backgroundImage: 'none', boxShadow: 'none' } as unknown as ViewStyle) : { experimental_backgroundImage: [], boxShadow: [] };

/**
 * The ground of their bubbles (#176, his word on APK 132: «δεν ξεχωρίζει εύκολα»): under the glass
 * looks the surface is see-through, and their messages melted into the wallpaper; a ground at
 * least THEIRS_GROUND_ALPHA solid, its own colour kept, reads as a bubble over any wallpaper.
 */
export const THEIRS_GROUND_ALPHA = 0.92;
export function theirsGround(ground: string): string {
  const m = /^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)$/.exec(ground);
  if (!m || Number(m[4]) >= THEIRS_GROUND_ALPHA) return ground;
  return `rgba(${m[1]}, ${m[2]}, ${m[3]}, ${THEIRS_GROUND_ALPHA})`;
}

/** Their bubble's edge and shadow (#176): a thin line and a soft shadow, so it stands off the wallpaper. */
export function theirsEdge(colors: Colors): ViewStyle {
  return { borderWidth: 1, borderColor: colors.border, boxShadow: `inset 0px 1px 0px rgba(255, 255, 255, 0.12), 0px 1px 4px ${withAlpha('#000000', 0.14)}` };
}

/**
 * Their bubble as a tile like ours (#176, his word on APK 132: «τα πλακίδια της δικής μου είναι
 * τέλεια, έτσι να γίνουν και της άλλης»): a solid colour of its own, slate with a touch of the accent
 * in dark, near-white with a touch of it in light, with its own gentle gloss. The tile, its lighter top
 * and its foot are each stepped until every ink drawn in their bubbles (THEIRS_INKS: the words, the
 * time, the sender's name, the red and green notes) reads as small text, 4.5:1, or as well as that ink
 * can read at all.
 */
export const THEIRS_TILE_DARK = '#2B2F3B';
export const THEIRS_TILE_LIGHT = '#FFFFFF';
export const THEIRS_INKS = ['text', 'textMuted', 'accentText', 'danger', 'success'] as const;
/** Inside ours on other networks every other ink is made from the words' or stepped on the tile (oursInks), so only the words are asked of it. */
export const OURS_INKS = ['text'] as const;
type TheirsInks = Pick<Colors, (typeof THEIRS_INKS)[number] | 'primary'>;
type TileInk = (typeof THEIRS_INKS)[number];
export type TheirsTile = { tile: string; top: string; foot: string; css: string; shadow: string };
const HEX = /^#[0-9a-fA-F]{6}$/;
/** How far each ink must read on their tile: 4.5:1, or what it reaches on black (dark) or white (light). */
export function theirsNeed(ink: string, dark: boolean): number {
  return Math.min(4.5, contrast(ink, dark ? '#000000' : '#FFFFFF') - 0.05);
}
export function theirsTile(colors: TheirsInks & Pick<Colors, 'bubbleTheirs'>): TheirsTile | null {
  if (!HEX.test(colors.text) || !HEX.test(colors.primary)) return null;
  const dark = contrast(colors.text, '#000000') > contrast(colors.text, '#FFFFFF');
  // A colour chosen for theirs (#178) is the tile's start, stepped by its lightness alone only until the words
  // read (FABLE! φ1: asked of all five inks it went nearly white); the other inks are stepped on it (theirsInks).
  if (colors.bubbleTheirs && HEX.test(colors.bubbleTheirs)) {
    const own = theirsOf(colors);
    return inkTile({ ...colors, text: own.ink }, OURS_INKS, 'lightness', own.fill);
  }
  return inkTile(colors, THEIRS_INKS, 'mix', mixHex(dark ? THEIRS_TILE_DARK : THEIRS_TILE_LIGHT, colors.primary, dark ? 0.16 : 0.07));
}

/**
 * The colours of our bubbles and of theirs that were chosen in Appearance (#178), in the look's colours;
 * none chosen, the colours as they are. Clear view keeps its own.
 */
export function withOwnBubbles(colors: Colors, look: { mineColour: string; theirsColour: string }): Colors {
  if (!look.mineColour && !look.theirsColour) return colors;
  return { ...colors, bubbleMine: look.mineColour || undefined, bubbleTheirs: look.theirsColour || undefined };
}

/** Our bubble's colour and the ink of its words: the one chosen (#178) with white or near-black words, whichever reads more, or the accent's. */
export function mineOf(colors: Pick<Colors, 'primary' | 'onPrimary' | 'bubbleMine'>): { fill: string; ink: string } {
  const own = colors.bubbleMine;
  if (!own || !HEX.test(own)) return { fill: colors.primary, ink: colors.onPrimary };
  const cached = MINE.get(own);
  if (cached) return cached;
  const ink = contrast('#FFFFFF', own) >= contrast('#111318', own) ? '#FFFFFF' : '#111318';
  // Darker under white words, lighter under dark ones, only as far as they read at 4.5:1.
  let fill = own.toUpperCase();
  for (let i = 1; i <= 30 && contrast(ink, fill) < 4.5; i++) fill = withLightness(own, ink === '#FFFFFF' ? -0.02 * i : 0.02 * i);
  const made = { fill, ink };
  MINE.set(own, made);
  return made;
}
const MINE = new Map<string, { fill: string; ink: string }>();

/**
 * Their bubble's chosen colour and the ink of its words (#178), as ours: white or near-black words,
 * whichever reads more, the colour moved only as far as they read; none chosen, the page's words.
 */
export function theirsOf(colors: Pick<Colors, 'text' | 'bubbleTheirs' | 'primary'>): { fill: string; ink: string } {
  const own = colors.bubbleTheirs;
  if (!own || !HEX.test(own)) return { fill: '', ink: colors.text };
  return mineOf({ primary: colors.primary, onPrimary: colors.text, bubbleMine: own });
}

/**
 * Whether their bubbles are filled in this look: not in a Thread, as lines, in Clear view or under
 * Neon and Matrix. There a colour chosen for theirs is no ground to draw inks on.
 */
export function fillsTheirs(colors: Colors, look: { bubbles: BubbleShape; chatView?: ChatView }): boolean {
  return look.bubbles !== 'line' && look.chatView !== 'thread' && !shape.glow && !isClearColors(colors);
}

/**
 * The look's colours with their bubble in `hex`, the colour chosen for one person in a group: one
 * object for each look and colour, as it is asked for at every row drawn and tiles are kept by it.
 */
export function theirsFor(colors: Colors, hex: string): Colors {
  let made = THEIRS_FOR.get(colors);
  if (!made) THEIRS_FOR.set(colors, (made = new Map()));
  let own = made.get(hex);
  if (!own) made.set(hex, (own = { ...colors, bubbleTheirs: hex }));
  return own;
}
const THEIRS_FOR = new WeakMap<Colors, Map<string, Colors>>();

/**
 * Ours as a tile in the chats on other networks (his card «Ναι, παντού ίδια»): there the words in our
 * bubbles keep the page's inks, so ours is a tile of the accent itself, deep in dark and pale in light,
 * stepped like theirs until every ink reads, with the same gloss.
 */
export const OURS_SOFT_DARK = '#161A26';
export function oursSoftTile(colors: TheirsInks & Pick<Colors, 'bubbleMine'>): TheirsTile | null {
  if (!HEX.test(colors.text) || !HEX.test(colors.primary)) return null;
  const dark = contrast(colors.text, '#000000') > contrast(colors.text, '#FFFFFF');
  if (colors.bubbleMine && HEX.test(colors.bubbleMine)) return inkTile(colors, OURS_INKS, 'lightness', colors.bubbleMine.toUpperCase());
  return inkTile(colors, OURS_INKS, 'lightness', mixHex(dark ? OURS_SOFT_DARK : '#FFFFFF', colors.primary, dark ? 0.42 : 0.3));
}

/** A #rrggbb colour with its lightness moved by `by` (−1…1), its saturation kept, and its hue unless turned by `turn` degrees. */
export function withLightness(hex: string, by: number, turn = 0): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h += turn / 60;
  const L = Math.min(1, Math.max(0, l + by));
  const c = (1 - Math.abs(2 * L - 1)) * sat;
  const x = c * (1 - Math.abs(((h % 6) + 6) % 2 - 1));
  const m = L - c / 2;
  const hh = ((h % 6) + 6) % 6;
  const [r1, g1, b1] = hh < 1 ? [c, x, 0] : hh < 2 ? [x, c, 0] : hh < 3 ? [0, c, x] : hh < 4 ? [0, x, c] : hh < 5 ? [x, 0, c] : [c, 0, x];
  return `#${[r1, g1, b1].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

function inkTile(colors: TheirsInks, keys: readonly TileInk[], step: 'mix' | 'lightness', start: string): TheirsTile {
  const dark = contrast(colors.text, '#000000') > contrast(colors.text, '#FFFFFF');
  const inks = keys.map((k) => colors[k]).filter((c) => HEX.test(c));
  const reads = (ground: string) => inks.every((ink) => contrast(ink, ground) >= theirsNeed(ink, dark));
  let tile = start;
  // Theirs toward black or white (as pushed for #176); ours by its lightness alone, its hue and
  // colourfulness kept, so it stays the accent's.
  for (let i = 1; i <= 30 && !reads(tile); i++) tile = step === 'mix' ? mixHex(start, dark ? '#000000' : '#FFFFFF', Math.min(1, i * 0.05)) : withLightness(start, dark ? -0.03 * i : 0.03 * i);
  // The top is lifted toward white only as far as every ink still reads there; the foot goes away from the inks.
  let top = tile;
  for (const t of dark ? [0.08, 0.06, 0.04, 0.02] : [0.6, 0.4, 0.2]) {
    const c = mixHex(tile, '#FFFFFF', t);
    if (reads(c)) {
      top = c;
      break;
    }
  }
  const foot = mixHex(tile, dark ? '#000000' : '#E6E8EE', dark ? 0.18 : 0.3);
  const finalFoot = reads(foot) ? foot : tile;
  return {
    tile,
    top,
    foot: finalFoot,
    css: `linear-gradient(160deg, ${top} 0%, ${tile} 55%, ${finalFoot} 100%)`,
    shadow: `inset 0px 1px 0px rgba(255, 255, 255, ${dark ? 0.14 : 0.9}), 0px 8px 20px -8px ${withAlpha('#000000', dark ? 0.6 : 0.28)}`,
  };
}

/** Where on the tile an ink reads least: light words on its lifted top, dark ones on its foot, whatever colour was chosen for it. */
export function theirsHardest(t: TheirsTile, ink: string): string {
  return [t.top, t.tile, t.foot].reduce((a, ground) => (contrast(ink, ground) < contrast(ink, a) ? ground : a));
}

/** The tile as a style: its gradient, light top line and dark shadow, and a thin line round a pale tile. */
export function theirsGloss(t: TheirsTile, colors: Pick<Colors, 'border'>): ViewStyle {
  const dark = contrast(t.tile, '#000000') < contrast(t.tile, '#FFFFFF');
  const gradient = WEB ? ({ backgroundImage: t.css } as unknown as ViewStyle) : { experimental_backgroundImage: t.css };
  return { ...gradient, ...(dark ? {} : { borderWidth: 1, borderColor: colors.border }), boxShadow: t.shadow };
}

/** A message in a Thread: no box, no edge, no gloss, across the text's column. */
export const THREAD_FLAT: ViewStyle = {
  alignSelf: 'stretch',
  backgroundColor: 'transparent',
  borderWidth: 0,
  borderRadius: 0,
  paddingHorizontal: 0,
  paddingTop: 0,
  paddingBottom: 0,
  maxWidth: '100%',
  ...NO_GLOSS,
};

export function bubbleStyles(kind: BubbleShape, colors: Colors, size: TextSize = 'normal', view: ChatView = 'bubbles'): Bubbles {
  // The text of the messages, in the look's size (over Chat's 15).
  const sized = textSized(size, 15);
  // A Thread (12-12, components/chat-thread-lines.tsx ThreadRow): no bubble, every message at the
  // left beside the thread's line, its words in the page's own inks (4.5:1 on the ground, as the
  // contrast checks hold), its time in the column at the left.
  if (view === 'thread' && !isClearColors(colors)) {
    return {
      mine: THREAD_FLAT,
      theirs: THREAD_FLAT,
      mineTail: {},
      theirsTail: {},
      mineText: { color: colors.text, ...sized },
      theirsText: { color: colors.text, ...sized },
      // As wide as the line, set at its right: as wide as its words alone, Android at times broke it before
      // the last word, which then did not show (#263, «Reached the» for «Reached the server»).
      mineTime: { color: colors.textMuted, alignSelf: 'stretch', textAlign: 'right' },
      theirsTime: { color: colors.textMuted, alignSelf: 'stretch', textAlign: 'right' },
    };
  }
  // Clear view (Κ4): flat, every message at the left; theirs in a framed box, ours with a thick line at
  // its left, the words and the time in the page's own inks, all at 7:1 (theme/clear.ts).
  if (isClearColors(colors)) {
    return {
      mine: clearBubble(colors, true),
      theirs: clearBubble(colors, false),
      mineTail: {},
      theirsTail: {},
      mineText: { color: colors.text, ...sized },
      theirsText: { color: colors.text, ...sized },
      mineTime: { color: colors.textMuted },
      theirsTime: { color: colors.textMuted },
    };
  }
  // Ours in the colour chosen for it (#178), or the accent.
  const own = mineOf(colors);
  const glow: ViewStyle | null = shape.glow ? { boxShadow: `0px 0px 12px ${withAlpha(own.fill, 0.45)}` } : null;
  const outline: ViewStyle | null = shape.lines ? { borderWidth: 1, borderColor: shape.ink?.fieldLine ?? colors.border } : null;
  if (kind === 'line') {
    return {
      mine: { alignSelf: 'flex-end', borderRightWidth: 3, borderColor: own.fill, borderRadius: 0, paddingRight: 10 },
      theirs: { alignSelf: 'flex-start', borderLeftWidth: 3, borderColor: colors.bubbleTheirs ?? shape.ink?.kicker ?? colors.textFaint, borderRadius: 0, paddingLeft: 10 },
      mineTail: {},
      theirsTail: {},
      mineText: { color: colors.text, textAlign: 'right', ...sized },
      theirsText: { color: colors.text, ...sized },
      mineTime: { color: colors.textMuted },
      theirsTime: { color: colors.textMuted },
    };
  }
  // Square bubbles keep a little rounding unless the style has none (Modernist, Matrix).
  const corner = kind === 'square' ? (radius.sm === 0 ? 0 : 4) : 20;
  const tail = kind === 'square' ? corner : 6;
  const tile = theirsTile(colors);
  // Their words: on a colour chosen for theirs (#178) white or near-black, as reads on it (theirsOf).
  const theirsWords = tile && !shape.glow ? theirsOf(colors).ink : colors.text;
  return {
    // Under Neon and Matrix ours are lit glass: the accent as a line and a glow around a tinted fill.
    mine: shape.glow
      ? { alignSelf: 'flex-end', backgroundColor: withAlpha(own.fill, 0.14), borderWidth: 1, borderColor: own.fill, borderRadius: corner, ...glow }
      : { alignSelf: 'flex-end', backgroundColor: own.fill, borderRadius: corner, ...glossOf(own.fill, own.ink) },
    // Theirs: a tile like ours in its own colour (#176); under Neon and Matrix, or a colour we cannot
    // step, nearly solid glass with a thin edge.
    theirs:
      tile && !shape.glow
        ? { alignSelf: 'flex-start', backgroundColor: tile.tile, borderRadius: corner, ...theirsGloss(tile, colors), ...outline }
        : { alignSelf: 'flex-start', backgroundColor: theirsGround(colors.surfaceAlt), borderRadius: corner, ...theirsEdge(colors), ...outline },
    mineTail: { borderBottomRightRadius: tail },
    theirsTail: { borderBottomLeftRadius: tail },
    mineText: { color: shape.glow ? colors.text : own.ink, ...sized },
    theirsText: { color: theirsWords, ...sized },
    mineTime: { color: shape.glow ? colors.textMuted : timeInk(own.ink, own.fill, colors.textMuted) },
    theirsTime: { color: timeInk(theirsWords, tile && !shape.glow ? theirsHardest(tile, theirsWords) : theirsGround(colors.surfaceAlt), colors.textMuted) },
  };
}

/**
 * A bubble of a chat on Matrix, XMPP, Nostr (and the other networks of Erevos+), in the look's shape:
 * ours a tile of the accent and theirs a tile of their own, both glossy (oursSoftTile, theirsTile),
 * round or square, or no fill but a line beside the text, so the words keep the colours they have.
 */
export function softBubble(kind: BubbleShape, colors: Colors, mine: boolean, view: ChatView = 'bubbles'): ViewStyle {
  if (isClearColors(colors)) return clearBubble(colors, mine);
  // A Thread (12-12): no tile, across the text's column (components/thread-row.tsx).
  if (view === 'thread') return THREAD_FLAT;
  if (kind === 'line') {
    return mine
      ? { borderRightWidth: 3, borderColor: colors.bubbleMine ?? colors.primary, borderRadius: 0, paddingRight: 10 }
      : { borderLeftWidth: 3, borderColor: colors.bubbleTheirs ?? shape.ink?.kicker ?? colors.textFaint, borderRadius: 0, paddingLeft: 10 };
  }
  const round = kind === 'square' ? (radius.sm === 0 ? 0 : 4) : radius.md;
  // Both sides tiles, as in Erevos's own chats (his card «Ναι, παντού ίδια»): ours of the accent, theirs
  // their own colour; under Neon and Matrix, or colours we cannot step, as before.
  const tile = shape.glow ? null : mine ? tilesOf(colors).ours : tilesOf(colors).theirs;
  if (tile) return { backgroundColor: tile.tile, borderRadius: round, ...theirsGloss(tile, colors) };
  return mine ? { backgroundColor: colors.primarySoft, borderRadius: round } : { backgroundColor: theirsGround(colors.surfaceAlt), borderRadius: round, ...theirsEdge(colors) };
}

// Both tiles of a look, kept per colours object: softBubble runs for every row drawn (FABLE! ν2).
const TILES = new WeakMap<Colors, { ours: TheirsTile | null; theirs: TheirsTile | null }>();
function tilesOf(colors: Colors): { ours: TheirsTile | null; theirs: TheirsTile | null } {
  let t = TILES.get(colors);
  if (!t) {
    t = { ours: oursSoftTile(colors), theirs: theirsTile(colors) };
    TILES.set(colors, t);
  }
  return t;
}

/**
 * An ink as words in their bubble, whatever it is in this look (#184): stepped on their tile's grounds,
 * or on their plain glass ground under Neon and Matrix and colours we cannot step.
 */
export function onTheirs(colors: Colors, ink: string): string {
  const tile = shape.glow ? null : tilesOf(colors).theirs;
  return tile ? onTile(tile, ink) : HEX.test(ink) ? readableOn(ink, theirsGround(colors.surfaceAlt)) : ink;
}

/** An ink stepped on each of a tile's grounds in turn: each step only takes it further from all three. */
function onTile(t: TheirsTile, ink: string): string {
  return HEX.test(ink) ? [t.top, t.tile, t.foot].reduce((c, ground) => readableOn(c, ground), ink) : ink;
}

/**
 * The inks inside a bubble on other networks (BubbleInks in theme/context.tsx). Ours is of the accent,
 * so the accent's ink (names in quotes, notes) is the words', and the muted, faint, red and green ones
 * are stepped until they read on all of the tile, 4.5:1 or as far as they can. Theirs keep the page's,
 * but the faint one (the status line under each message), which their tile is not darkened for, is
 * stepped on it the same way.
 */
export function oursInks(colors: Colors): Colors {
  // Clear view's bubbles are the page's own grounds, so its inks hold there as they are.
  if (isClearColors(colors)) return colors;
  const t = shape.glow ? null : tilesOf(colors).ours;
  if (!t) return { ...colors, accentText: colors.text };
  return { ...colors, accentText: colors.text, textMuted: onTile(t, colors.textMuted), textFaint: onTile(t, colors.textFaint), danger: onTile(t, colors.danger), success: onTile(t, colors.success) };
}
export function theirsInks(colors: Colors): Colors {
  if (isClearColors(colors)) return colors;
  const t = shape.glow ? null : tilesOf(colors).theirs;
  if (!t) return colors;
  // On a colour chosen for theirs (#178) only the words were asked of the tile: every other ink is stepped on it.
  if (colors.bubbleTheirs) return { ...colors, text: theirsOf(colors).ink, textMuted: onTile(t, colors.textMuted), textFaint: onTile(t, colors.textFaint), accentText: onTile(t, colors.accentText), danger: onTile(t, colors.danger), success: onTile(t, colors.success) };
  return { ...colors, textFaint: onTile(t, colors.textFaint) };
}

/** A bubble in Clear view (Κ4): theirs a box framed in the edge colour, ours a thick line at its left; both at the left, flat. */
export function clearBubble(colors: Colors, mine: boolean): ViewStyle {
  return mine
    ? { alignSelf: 'flex-start', backgroundColor: 'transparent', borderLeftWidth: CLEAR_MINE_LINE, borderColor: colors.primary, borderRadius: 0, paddingLeft: 12 }
    : { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, borderRadius: radius.md };
}
