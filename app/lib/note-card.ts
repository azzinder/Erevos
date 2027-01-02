// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { mixHex } from '../theme/colors';
import { noteLines, type NoteLine } from './note-text';

// A note of Chat with myself as a card (#314, components/note-cards.tsx): its colour, what of its
// words shows on it, and where each card stands in the columns. The colour and the pin are kept in
// the note (lock/myself-data.ts `c`, `top`) and go with it to the account's other devices.

/** The colours a note's card can have, in the order they are offered. */
export const NOTE_COLORS = ['plum', 'moss', 'sea', 'clay', 'honey', 'rose', 'ink'] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];
export const isNoteColor = (value: unknown): value is NoteColor => NOTE_COLORS.includes(value as NoteColor);

/** Each colour as its dot shows it. */
export const NOTE_PAINT: Record<NoteColor, string> = { plum: '#7A3E8E', moss: '#2F7A4B', sea: '#1F6F9E', clay: '#B4552D', honey: '#B5851A', rose: '#B03A6B', ink: '#4B57A8' };

/** A card's two grounds, its top's and its foot's, its edge, its ink, and a quieter ink; 4.5:1 or more on both grounds (checks/note-card.check.ts). */
export type NotePaint = { top: string; foot: string; edge: string; ink: string; soft: string };

export function notePaint(color: NoteColor, scheme: 'light' | 'dark'): NotePaint {
  const base = NOTE_PAINT[color];
  const dark = scheme === 'dark';
  const under = dark ? '#0E1524' : '#FFFFFF';
  return {
    top: mixHex(under, base, dark ? 0.72 : 0.24),
    foot: mixHex(under, base, dark ? 0.58 : 0.18),
    edge: mixHex(under, base, dark ? 0.95 : 0.5),
    ink: dark ? '#FFFFFF' : '#0E1726',
    soft: dark ? '#F0F3F8' : '#3A4557',
  };
}

/** What of a note's words a card shows: its title, the boxes of a list, words, and how many boxes more there are. */
export type CardWords = { title: string; checks: { text: string; done: boolean; line: number }[]; more: number; body: string };

/** The most boxes a card shows, and the most letters of words. */
export const CARD_CHECKS = 5;
export const CARD_LETTERS = 320;
/** The longest a first line is to be a title. */
const TITLE = 80;

/** The marks of a look, and links' brackets, are for the note itself: a card shows its words without them. */
const plain = (text: string) => text.replace(/(^|[\s(])([*_~`])(\S(?:.*?\S)?)\2(?=$|[\s).,;:!?])/gm, '$1$3');

/** A note's words in parts, its title apart: a first line with more under it, or a heading. The lines keep their place. */
export function titled(text: string): { title: string; parts: NoteLine[] } {
  const parts = noteLines(text);
  const first = parts[0];
  if (first?.kind === 'heading') return { title: first.text, parts: parts.slice(1) };
  if (first?.kind !== 'words') return { title: '', parts };
  const lines = first.text.split('\n');
  const at = lines.findIndex((line) => line.trim() !== '');
  const rest = lines.slice(at + 1).join('\n').trim();
  if (at < 0 || lines[at].trim().length > TITLE || (rest === '' && parts.length === 1)) return { title: '', parts };
  return { title: lines[at].trim(), parts: rest ? [{ kind: 'words', text: rest }, ...parts.slice(1)] : parts.slice(1) };
}

/** A note's words for its card. */
export function cardWords(text: string): CardWords {
  const { title, parts } = titled(text);
  const boxes = parts.flatMap((part) => (part.kind === 'check' ? [{ text: plain(part.text), done: part.done, line: part.line }] : []));
  const words = parts
    .flatMap((part) => (part.kind === 'check' ? [] : [part.kind === 'item' ? `• ${part.text}` : part.text]))
    .join('\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
  const body = plain(words.length > CARD_LETTERS ? `${words.slice(0, CARD_LETTERS).trimEnd()}…` : words);
  return { title: plain(title), checks: boxes.slice(0, CARD_CHECKS), more: Math.max(0, boxes.length - CARD_CHECKS), body };
}

/** Lines a run of words takes at `letters` letters a line. */
const linesOf = (text: string, letters: number) => (text ? text.split('\n').reduce((n, line) => n + Math.max(1, Math.ceil(line.length / letters)), 0) : 0);

/** The most lines of a card's title and of its words. */
export const TITLE_LINES = 3;
export const BODY_LINES = 8;

/** About how tall a card is before it is drawn, at `width`, its letters `scale` times as large. */
export function guessHeight(words: CardWords, has: { picture?: number; voice?: boolean; foot?: boolean; locked?: boolean }, width: number, scale = 1): number {
  const inner = Math.max(60, width - 28);
  const at = (size: number) => Math.max(6, Math.floor(inner / (size * 0.54 * scale)));
  let h = 28;
  let parts = 0;
  const add = (more: number) => {
    if (more <= 0) return;
    h += more + (parts++ > 0 ? 7 : 0);
  };
  add(Math.min(TITLE_LINES, linesOf(words.title, at(16))) * 21 * scale);
  add(has.picture ?? 0);
  add(has.voice || has.locked ? 28 * scale : 0);
  add(words.checks.reduce((n, one) => n + Math.min(2, linesOf(one.text, at(15))) * 19 * scale + 7, 0) + (words.more > 0 ? 24 * scale : 0));
  add(Math.min(BODY_LINES, linesOf(words.body, at(14))) * 20 * scale);
  add(has.foot ? 18 * scale : 0);
  return Math.round(h);
}

/** How many columns of cards fit: one of large letters on a narrow phone, three on a wide window. */
export const columnsIn = (width: number, scale = 1): number => Math.min(3, Math.max(1, Math.floor((width + 10) / (152 * scale))));

export type Placed = { left: number; top: number; column: number };

/**
 * Where each card stands: into the column shortest so far, by the guessed heights (`guess`), so a
 * card never changes column once it is drawn and measured; down its column by the measured ones
 * (`height`). And how tall it all is.
 */
export function placeCards(ids: readonly string[], guess: (id: string) => number, height: (id: string) => number, columns: number, width: number, gap: number): { at: Map<string, Placed>; tall: number } {
  const guessed = new Array<number>(columns).fill(0);
  const real = new Array<number>(columns).fill(0);
  const at = new Map<string, Placed>();
  for (const id of ids) {
    let column = 0;
    for (let i = 1; i < columns; i++) if (guessed[i] < guessed[column]) column = i;
    at.set(id, { left: column * (width + gap), top: real[column], column });
    guessed[column] += guess(id) + gap;
    real[column] += height(id) + gap;
  }
  return { at, tall: Math.max(0, ...real) };
}

/** The order of the cards: the pinned first, the one pinned last before the others, then the latest written. */
export function cardOrder<T extends { id: string; at: number; top?: number }>(notes: readonly T[]): T[] {
  return [...notes].sort((a, b) => (b.top ?? 0) - (a.top ?? 0) || b.at - a.at || (a.id < b.id ? -1 : 1));
}
