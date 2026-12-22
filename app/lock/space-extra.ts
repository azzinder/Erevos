// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { decryptText, encryptText, randomBytes } from '../lib/crypto';
import { secureGet, secureSet } from '../lib/secure';

import { SLOTS } from './slots';
import { notGone, type StoreKey } from '../lib/store-key';

// What a space keeps besides its data (lock/space-data.ts), each kind in a keystore entry of its own
// per space, `erevos.<kind>.<n>`: its live location shares and outings (lib/live-run.ts), the small
// packets it has seen, its sessions to Immich (lib/immich-kept.ts), and its SOS (lib/sos.ts). Keystore entry names are not
// secret on Android (lock/slots.ts), so these follow lock/space-data.ts: every slot up to SLOTS (and
// the space open) has an entry of each kind, used or not, the unused ones sealed with random keys;
// one emptied is written empty, never deleted; and every value is padded to whole blocks of BLOCK
// characters. So which entries there are, and how long, says nothing of which spaces are used.

export type ExtraKind = 'live' | 'outings' | 'small-seen' | 'immich' | 'sos';
export const EXTRA_KINDS: ExtraKind[] = ['live', 'outings', 'small-seen', 'immich', 'sos'];

const BLOCK = 1024;
const entry = (kind: ExtraKind, space: number) => `erevos.${kind}.${space}`;

const seal = (key: StoreKey, text: string) => encryptText(key, text.padEnd(Math.max(1, Math.ceil(text.length / BLOCK)) * BLOCK, ' '));

/** What a space keeps of a kind, as written (JSON), or null when nothing is, or it is not this key's. */
export async function loadExtra(kind: ExtraKind, space: number, key: StoreKey): Promise<string | null> {
  const raw = await secureGet(entry(kind, space));
  if (!raw) return null;
  try {
    const text = decryptText(key, raw).trimEnd();
    return text === '' ? null : text;
  } catch (error) {
    notGone(error);
    return null;
  }
}

/** Keeps what a space keeps of a kind (`text`, JSON), or empties it (null): written, padded, never deleted. */
export async function saveExtra(kind: ExtraKind, space: number, key: StoreKey, text: string | null): Promise<void> {
  await secureSet(entry(kind, space), seal(key, text ?? ''));
}

/**
 * Every space up to SLOTS, and up to `space`, has an entry of each kind from now on: one missing is
 * written sealed with a random key. Those of the space open (`key`) are written again padded, as
 * those kept before this were not.
 */
export async function prepareExtras(space: number, key: StoreKey | null): Promise<void> {
  for (let n = 0; n < Math.max(SLOTS, space + 1); n++) {
    for (const kind of EXTRA_KINDS) {
      const raw = await secureGet(entry(kind, n));
      if (n === space && key) {
        await saveExtra(kind, n, key, await loadExtra(kind, n, key));
        continue;
      }
      if (!raw) await secureSet(entry(kind, n), seal(randomBytes(32), ''));
    }
  }
}
