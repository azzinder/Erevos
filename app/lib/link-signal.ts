// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { MAX_SDP } from './call-signal';

// The signal that makes a «typing» link straight between two phones (lib/typing-links.ts), as it is
// carried in an encrypted message (lib/chat-parts.ts Carried.tl).

/** A link's signal, inside an encrypted message: its id, offer (`o`), answer (`a`) or no (`x`), and the description. */
export type LinkSignal = { i: string; k: 'o' | 'a' | 'x'; s?: string };

/** A link signal as it came: checked, or null. */
export function checkedLinkSignal(value: unknown): LinkSignal | null {
  if (!value || typeof value !== 'object') return null;
  const { i, k, s } = value as Record<string, unknown>;
  if (typeof i !== 'string' || !/^[0-9a-f]{16}$/.test(i)) return null;
  if (k === 'x') return { i, k };
  if ((k === 'o' || k === 'a') && typeof s === 'string' && s.length > 0 && s.length <= MAX_SDP) return { i, k, s };
  return null;
}
