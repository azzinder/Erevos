// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { onTheirs } from '../theme/bubbles';
import { isClearColors } from '../theme/clear';
import type { ViewStyle } from 'react-native';

import { contrast, withAlpha, type Colors } from '../theme/colors';

// A colour for each person in a group (#184, his card «Ναι, όλα όπως είναι», an idea seen in Wire,
// none of its code): one of six, from their key, so the same person has the same colour in every
// group and on every device. It shows on their name, at the edge of their messages and round their
// face. Six that tell apart well, each stepped on what it is drawn on until it reads as words.

/** In light looks: orange, green, violet, teal, raspberry, ochre. */
export const PERSON_LIGHT = ['#D9480F', '#2B8A3E', '#7048E8', '#0C8599', '#C2255C', '#9C6F00'] as const;
/** The same six, lighter, for dark looks. */
export const PERSON_DARK = ['#FF8A5B', '#69DB7C', '#B197FC', '#66D9E8', '#F783AC', '#FFD43B'] as const;

/** Which of the six a person is: FNV-1a over their key, so it never changes. */
export function personIndex(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h % PERSON_LIGHT.length;
}

const isDark = (colors: Pick<Colors, 'text'>) => contrast(colors.text, '#000000') > contrast(colors.text, '#FFFFFF');

/** A person's colour, before it is fitted to where it is drawn; as it is, round their face. */
export function personHue(key: string, colors: Pick<Colors, 'text'>): string {
  return (isDark(colors) ? PERSON_DARK : PERSON_LIGHT)[personIndex(key)];
}

/** A person's colour as words in their bubble (the name, the edge of the bubble): it reads there. */
export function personInk(key: string, colors: Colors): string {
  // Clear view keeps its own strong inks (7:1): there no person colours.
  if (isClearColors(colors)) return colors.accentText;
  return onTheirs(colors, personHue(key, colors));
}

/** How wide the line of their colour is at the edge of their messages. */
export const PERSON_EDGE = 4;

/**
 * The message gone to from an answer, lit for a moment (#185): a line and, with the motion effects
 * on, a soft glow, in the colour of who wrote it (ours in the accent).
 */
export function litGlow(ink: string, moving: boolean): ViewStyle {
  return { borderWidth: 2, borderColor: ink, ...(moving ? { boxShadow: `0px 0px 22px 4px ${withAlpha(ink, 0.55)}` } : {}) };
}
