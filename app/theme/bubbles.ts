// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { TextStyle, ViewStyle } from 'react-native';

import { contrast, glossColors, mixHex, radius, shape, timeInk, withAlpha, type Colors } from './colors';
import { TEXT_SCALE, type BubbleShape, type TextSize } from './look';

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
 * in dark, near-white with a touch of it in light, stepped until the words read as small text (4.5:1).
 */
export const THEIRS_TILE_DARK = '#2B2F3B';
export const THEIRS_TILE_LIGHT = '#FFFFFF';
const HEX = /^#[0-9a-fA-F]{6}$/;
export function theirsTile(colors: Pick<Colors, 'text' | 'primary' | 'surfaceAlt'>): string | null {
  if (!HEX.test(colors.text) || !HEX.test(colors.primary)) return null;
  const dark = contrast(colors.text, '#000000') > contrast(colors.text, '#FFFFFF');
  let tile = mixHex(dark ? THEIRS_TILE_DARK : THEIRS_TILE_LIGHT, colors.primary, dark ? 0.16 : 0.07);
  const away = dark ? '#000000' : '#FFFFFF';
  for (let i = 1; i <= 10 && contrast(colors.text, tile) < 4.5; i++) tile = mixHex(tile, away, 0.1);
  return tile;
}

/** The tile's gloss: our gradient, with a dark shadow under it (a pale tile's own colour would not show). */
export function theirsGloss(tile: string, ink: string, colors: Pick<Colors, 'border'>): ViewStyle {
  const dark = contrast(tile, '#000000') < contrast(tile, '#FFFFFF');
  const edge: ViewStyle = dark ? {} : { borderWidth: 1, borderColor: colors.border };
  return {
    ...glossOf(tile, ink),
    ...edge,
    boxShadow: `inset 0px 1px 0px rgba(255, 255, 255, ${dark ? 0.16 : 0.9}), 0px 8px 20px -8px ${withAlpha('#000000', dark ? 0.6 : 0.28)}`,
  };
}

export function bubbleStyles(kind: BubbleShape, colors: Colors, size: TextSize = 'normal'): Bubbles {
  // The text of the messages, in the look's size (over Chat's 15).
  const sized = textSized(size, 15);
  const glow: ViewStyle | null = shape.glow ? { boxShadow: `0px 0px 12px ${withAlpha(colors.primary, 0.45)}` } : null;
  const outline: ViewStyle | null = shape.lines ? { borderWidth: 1, borderColor: shape.ink?.fieldLine ?? colors.border } : null;
  if (kind === 'line') {
    return {
      mine: { alignSelf: 'flex-end', borderRightWidth: 3, borderColor: colors.primary, borderRadius: 0, paddingRight: 10 },
      theirs: { alignSelf: 'flex-start', borderLeftWidth: 3, borderColor: shape.ink?.kicker ?? colors.textFaint, borderRadius: 0, paddingLeft: 10 },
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
  return {
    // Under Neon and Matrix ours are lit glass: the accent as a line and a glow around a tinted fill.
    mine: shape.glow
      ? { alignSelf: 'flex-end', backgroundColor: withAlpha(colors.primary, 0.14), borderWidth: 1, borderColor: colors.primary, borderRadius: corner, ...glow }
      : { alignSelf: 'flex-end', backgroundColor: colors.primary, borderRadius: corner, ...glossOf(colors.primary, colors.onPrimary) },
    // Theirs: a tile like ours in its own colour (#176); under Neon and Matrix, or a colour we cannot
    // step, nearly solid glass with a thin edge.
    theirs:
      tile && !shape.glow
        ? { alignSelf: 'flex-start', backgroundColor: tile, borderRadius: corner, ...theirsGloss(tile, colors.text, colors), ...outline }
        : { alignSelf: 'flex-start', backgroundColor: theirsGround(colors.surfaceAlt), borderRadius: corner, ...theirsEdge(colors), ...outline },
    mineTail: { borderBottomRightRadius: tail },
    theirsTail: { borderBottomLeftRadius: tail },
    mineText: { color: shape.glow ? colors.text : colors.onPrimary, ...sized },
    theirsText: { color: colors.text, ...sized },
    mineTime: { color: shape.glow ? colors.textMuted : timeInk(colors.onPrimary, colors.primary, colors.textMuted) },
    theirsTime: { color: timeInk(colors.text, tile && !shape.glow ? tile : theirsGround(colors.surfaceAlt), colors.textMuted) },
  };
}

/**
 * A bubble of a chat on Matrix, XMPP or Nostr, in the look's shape: ours in a soft wash of the accent
 * and theirs on the surface, round or square, or no fill but a line beside the text, as the space's
 * chats draw theirs (bubbleStyles), so the words keep the colours they have.
 */
export function softBubble(kind: BubbleShape, colors: Colors, mine: boolean): ViewStyle {
  if (kind === 'line') {
    return mine
      ? { borderRightWidth: 3, borderColor: colors.primary, borderRadius: 0, paddingRight: 10 }
      : { borderLeftWidth: 3, borderColor: shape.ink?.kicker ?? colors.textFaint, borderRadius: 0, paddingLeft: 10 };
  }
  const round = kind === 'square' ? (radius.sm === 0 ? 0 : 4) : radius.md;
  return mine ? { backgroundColor: colors.primarySoft, borderRadius: round } : { backgroundColor: theirsGround(colors.surfaceAlt), borderRadius: round, ...theirsEdge(colors) };
}
