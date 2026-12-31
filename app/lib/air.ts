// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Air } from './chat-parts';
import { HLS, httpsLink, isHlsLink } from './collection-radio';

// A radio station or a TV channel of the Collection sent to a chat (#296), to play there at a tap
// (components/air-card.tsx). Its words are its name and its link, which an Erevos from before, and
// Erevos Lite, show as they are, the link to open as any other; beside them goes only what it is
// (chat-parts.ts Air), so what shows and what plays are never two things. Nothing plays, and nothing
// is asked of its server, until it is tapped.

const SIGNS = { radio: '📻', tv: '📺' } as const;

/** The longest name shown or sent, as the Collection keeps one. */
const MOST_NAME = 60;

/** A station or channel as a message says it: what it is, its name, its https link and its type (HLS or ''). */
export type AirShown = { kind: Air['k']; name: string; url: string; mime: string };

// One line, without the marks that change how text runs.
const oneLine = (text: string) =>
  [...text.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, MOST_NAME).join('');

/** What a station's or a channel's message says beside its words. */
export const airFor = (kind: Air['k'], mime: string): Air => ({ k: kind, ...(mime === HLS ? { h: true as const } : {}) });

/** Its words: a sign of what it is with its name, and its link under them. */
export function airWords(kind: Air['k'], name: string, url: string): string {
  return `${SIGNS[kind]} ${oneLine(name) || hostOf(url)}\n${url}`;
}

/**
 * The station or channel a message is, from its words and what it says it is (`air`); null for one
 * whose words are not a name and an https link under it, which then shows as its words.
 */
export function airShown(text: string, air: Air | undefined): AirShown | null {
  if (!air) return null;
  const lines = text.trim().split('\n');
  if (lines.length !== 2) return null;
  const url = httpsLink(lines[1]);
  const sign = SIGNS[air.k];
  const name = oneLine(lines[0].startsWith(sign) ? lines[0].slice(sign.length) : lines[0]);
  if (!url || !name) return null;
  return { kind: air.k, name, url, mime: air.h || isHlsLink(url) ? HLS : '' };
}

/** The server a link names, shown under the name: who sees this device's address as it plays. */
export function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return '';
  }
}

/** The id the player knows a message's station or channel by (lib/collection-play.ts). */
export const airId = (tag: string): string => `air:${tag}`;

// One handed from Send to (app/share.tsx, app/collection-send.tsx) to the chat or group picked,
// which sends it as it opens. In memory only, for a minute at most.
let handed: { to: string; text: string; air: Air; until: number } | null = null;
const FRESH = 60_000;

/** Hands a station or channel to `to` (`contact:` or `group:` and its id), as the message it goes as. */
export function handAir(to: string, text: string, air: Air, now = Date.now()): void {
  handed = { to, text, air, until: now + FRESH };
}

/** The one handed to `to`, once. */
export function takeAir(to: string, now = Date.now()): { text: string; air: Air } | null {
  const kept = handed;
  if (!kept || kept.until <= now || kept.to !== to) return null;
  handed = null;
  return { text: kept.text, air: kept.air };
}

/** The chat or group (`chat`) whose warning one there has: someone else's, or one of ours forwarded, was chosen by who sent it first. '' for one of this phone's own. */
export const airSentIn = (mine: boolean, forwarded: boolean, chat: string): string => (mine && !forwarded ? '' : chat);

/** Whether an app of `edition` plays them (`canPlay`, on this device): Erevos Lite has no player to stop one from. */
export const airPlays = (edition: string, canPlay: boolean): boolean => edition !== 'lite' && canPlay;
