// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { currentSpace } from '../lock/keys';
import { decryptText, encryptText } from './crypto';
import { openHiddenPlace } from './hidden-contacts';
import { secureDelete, secureGet, secureSet } from './secure';

// The sessions to Immich (lib/immich-session.ts) a space keeps between its openings, so the browser
// signs in only the first time and then only the PIN is asked (the owner's word, 2026-12-06, #114):
// in the phone's secure store, encrypted with the space's own key, one entry for each space. Never
// while a hidden place is open. A session the server no longer knows, signing out, and the panic
// button take it away.

export type KeptSession = { token: string; tor: boolean };

const keyOf = (space: number) => `erevos.immich.${space}`;

function spaceKey(): { space: number; key: Uint8Array } | null {
  try {
    return currentSpace();
  } catch {
    return null;
  }
}

function checked(value: unknown): Record<string, KeptSession> {
  const out: Record<string, KeptSession> = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const [url, s] of Object.entries(value as Record<string, unknown>)) {
    const v = s as { token?: unknown; tor?: unknown } | null;
    if (/^https?:\/\//.test(url) && url.length <= 2048 && v && typeof v.token === 'string' && v.token.length > 0 && v.token.length <= 4096) out[url] = { token: v.token, tor: v.tor === true };
  }
  return out;
}

/** The sessions the space open keeps, by the server's address: none in a hidden place, or when they cannot be read. */
export async function keptImmichSessions(): Promise<{ space: number; sessions: Record<string, KeptSession> }> {
  const at = spaceKey();
  if (!at || openHiddenPlace() !== null) return { space: -1, sessions: {} };
  try {
    const saved = await secureGet(keyOf(at.space));
    return { space: at.space, sessions: saved ? checked(JSON.parse(decryptText(at.key, saved))) : {} };
  } catch {
    return { space: at.space, sessions: {} };
  }
}

/** Keeps the space's sessions as they are now (`space`: the one they are of; another open now writes nothing). */
export async function keepImmichSessions(space: number, sessions: Record<string, KeptSession>): Promise<void> {
  const at = spaceKey();
  if (!at || at.space !== space || openHiddenPlace() !== null) return;
  if (Object.keys(sessions).length === 0) await secureDelete(keyOf(space)).catch(() => undefined);
  else await secureSet(keyOf(space), encryptText(at.key, JSON.stringify(sessions))).catch(() => undefined);
}

/** The panic button: the space's kept sessions go. */
export async function forgetKeptImmichSessions(): Promise<void> {
  const at = spaceKey();
  if (at) await secureDelete(keyOf(at.space)).catch(() => undefined);
}
