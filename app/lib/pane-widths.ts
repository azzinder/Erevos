// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How wide the panes beside a chat stand on a computer (his word 12-13): the list at the left and
// the details at the right, each moved by its edge and kept on this computer only (no chat, no
// name in it: a width). Until moved, as before (lib/bottom-bar.ts listWidth, 340 for the details).

import { useSyncExternalStore } from 'react';

export type PaneKey = 'list' | 'details';

const KEY: Record<PaneKey, string> = { list: 'erevos.pane.list', details: 'erevos.pane.details' };
/** The narrowest a pane may be made, and the room the chat between them always keeps, points. */
export const PANE_LEAST = 260;
export const CHAT_LEAST = 420;
/** The widest the details may be made. */
export const DETAILS_MOST = 560;
/** The bar at the left on a computer (components/bottom-bar.tsx SideRail), and the details' own width. */
export const RAIL_ROOM = 88;
export const DETAILS_WIDTH = 340;
/** How far an arrow key moves an edge. */
export const EDGE_STEP = 16;

const listeners = new Set<() => void>();
const kept: Partial<Record<PaneKey, number>> = {};

function read(key: PaneKey): number | undefined {
  if (key in kept) return kept[key];
  let value: number | undefined;
  try {
    const raw = globalThis.localStorage?.getItem(KEY[key]);
    const n = raw ? Number(raw) : NaN;
    value = Number.isFinite(n) && n > 0 ? n : undefined;
  } catch {
    value = undefined;
  }
  kept[key] = value;
  return value;
}

/** Keeps a pane's width, or forgets it (null: back to the width it has by itself). */
export function setPaneWidth(key: PaneKey, width: number | null): void {
  kept[key] = width === null ? undefined : Math.round(width);
  try {
    if (width === null) globalThis.localStorage?.removeItem(KEY[key]);
    else globalThis.localStorage?.setItem(KEY[key], String(Math.round(width)));
  } catch {
    // Not kept past this run: the width still holds while Erevos is open.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The width a pane was given, if any. */
export function usePaneWidth(key: PaneKey): number | undefined {
  return useSyncExternalStore(subscribe, () => read(key), () => undefined);
}

/**
 * The width a pane may have in a window `window` wide, with the other pane `other` wide and the bar
 * at the left `rail`: never under PANE_LEAST, and never so wide that the chat has less than CHAT_LEAST.
 */
export function paneWidth(wanted: number, window: number, other: number, rail: number, most = Infinity): number {
  const room = window - rail - other - CHAT_LEAST;
  return Math.round(Math.max(PANE_LEAST, Math.min(wanted, most, room)));
}
