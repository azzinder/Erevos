// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { REACTIONS } from './chat-parts';
import { secureGet, secureSet } from './secure';

// The reaction a double tap on a message sends, or takes back (components/double-tap.ts): one of the
// first reactions, chosen under Appearance, or none. The same in every space and hidden chat, so
// it says nothing of which was open.

const KEY = 'erevos.quick-reaction';

export const QUICK_FIRST = '❤️';

let now = QUICK_FIRST;
const waiting = new Set<() => void>();

/** The reaction, or empty when a double tap does nothing. */
export const quickReaction = (): string => now;

export function onQuickReaction(changed: () => void): () => void {
  waiting.add(changed);
  return () => void waiting.delete(changed);
}

function set(next: string) {
  if (next === now) return;
  now = next;
  for (const changed of waiting) changed();
}

/** What was kept, as a reaction there is: anything else is the first. */
export const readQuick = (kept: string | null): string => (kept === 'off' ? '' : kept && REACTIONS.includes(kept) ? kept : QUICK_FIRST);

export async function loadQuickReaction(): Promise<string> {
  set(readQuick(await secureGet(KEY).catch(() => null)));
  return now;
}

/** Keeps the choice, empty for none. Throws when the phone could not keep it. */
export async function saveQuickReaction(sign: string): Promise<void> {
  await secureSet(KEY, sign || 'off');
  set(sign);
}

/** Two taps no further apart than this are one double tap, ms. */
export const DOUBLE_TAP_MS = 300;

/** Whether a tap at `at` ends a double tap begun at `last` (0: none begun). */
export const endsDouble = (last: number, at: number): boolean => last > 0 && at >= last && at - last <= DOUBLE_TAP_MS;
