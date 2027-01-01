// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { fillsTheirs, onTheirs, theirsFor, theirsOf } from '../theme/bubbles';
import { isClearColors } from '../theme/clear';
import type { BubbleShape, ChatView } from '../theme/look';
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

/** A person's colour, before it is fitted to where it is drawn; as it is, round their face: the one chosen for them, or theirs of the six. */
export function personHue(key: string, colors: Pick<Colors, 'text'>, picked = ''): string {
  return picked || (isDark(colors) ? PERSON_DARK : PERSON_LIGHT)[personIndex(key)];
}

/** A person's colour as words in their bubble (the name, the edge of the bubble): it reads there. */
export function personInk(key: string, colors: Colors, picked = ''): string {
  // Clear view keeps its own strong inks (7:1): there no person colours.
  if (isClearColors(colors)) return colors.accentText;
  return onTheirs(colors, personHue(key, colors, picked));
}

// A colour of our own choice for a person's bubbles in a group, to see at once who said what. Kept
// with the group, on this device only: nobody is told.

/** The colours chosen in one group, #RRGGBB, by who: their key, their Matrix ID or their name in an XMPP group. */
export type PersonColours = Record<string, string>;

/** The most people of one group with a colour of their own: past it, the first chosen are forgotten. */
export const MAX_PERSON_COLOURS = 200;
const MAX_PERSON_KEY = 1024;
const COLOUR = /^#[0-9A-Fa-f]{6}$/;

/** The colours as kept, checked: undefined when there are none. */
export function checkedPersonColours(value: unknown): PersonColours | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const kept = Object.entries(value).filter((e): e is [string, string] => e[0].length > 0 && e[0].length <= MAX_PERSON_KEY && typeof e[1] === 'string' && COLOUR.test(e[1]));
  return kept.length > 0 ? Object.fromEntries(kept.slice(-MAX_PERSON_COLOURS).map(([who, hex]) => [who, hex.toUpperCase()])) : undefined;
}

/** The colours with `who`'s set to `hex`, or Automatic again with '': undefined when none is left. */
export function withPersonColour(colours: PersonColours | undefined, who: string, hex: string): PersonColours | undefined {
  const rest = Object.entries(colours ?? {}).filter(([one]) => one !== who);
  return checkedPersonColours(Object.fromEntries(hex ? [...rest, [who, hex]] : rest));
}

/** The colour chosen for `who`, or '': a name such as «constructor» is nobody's. */
export function pickedColour(colours: PersonColours | undefined, who: string): string {
  return colours && Object.hasOwn(colours, who) ? colours[who] : '';
}

export type PersonDrawn = { colors: Colors; ink: string; filled: boolean; /** What it glows in when gone to (litGlow). */ glow: string };

/**
 * How a person's messages are drawn: the colours their bubble is made of, the ink of their name, and
 * whether the bubble is filled with the colour chosen for them. Where no bubble is filled (a Thread,
 * lines, Neon and Matrix) the chosen colour is their name's and their line's, and Clear view keeps its own inks.
 */
export function personDrawn(colors: Colors, look: { bubbles: BubbleShape; chatView?: ChatView }, key: string, picked: string): PersonDrawn {
  if (!picked || !fillsTheirs(colors, look)) {
    const ink = personInk(key, colors, picked);
    return { colors, ink, filled: false, glow: ink };
  }
  const own = theirsFor(colors, picked);
  return { colors: own, ink: theirsOf(own).ink, filled: true, glow: picked };
}

/** The line at the edge of a message on another network whose bubble cannot be filled with the colour chosen: none in a Thread or Clear view. */
export function pickedEdge(colors: Colors, look: { chatView?: ChatView }, drawn: PersonDrawn, picked: string): ViewStyle | null {
  return picked && !drawn.filled && look.chatView !== 'thread' && !isClearColors(colors) ? { borderLeftWidth: PERSON_EDGE, borderLeftColor: drawn.ink } : null;
}

/** How wide the line of their colour is at the edge of their messages. */
export const PERSON_EDGE = 4;

/**
 * The message gone to from an answer, lit for a moment (#185): a line and, with the motion effects
 * on, a soft glow, in the colour of who wrote it (ours in the accent).
 */
export function litGlow(ink: string, moving: boolean, glow = ink): ViewStyle {
  return { borderWidth: 2, borderColor: ink, ...(moving ? { boxShadow: `0px 0px 22px 4px ${withAlpha(glow, 0.55)}` } : {}) };
}
