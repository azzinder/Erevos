// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { CHAT_TRIES, countedCheck } from '../lock/tries';

import { DecryptError, decryptText, encryptText, fromBase64, hardCost, hardKey, isHardCost, randomBytes, toBase64, utf8Encode, type HardCost } from './crypto';
import { withSecret } from './wipe';

// A note of Chat with myself locked with a PIN of its own (#231): its words are sealed with a key
// made from the PIN by Argon2id with a salt of its own (lib/crypto.ts hardKey), as a chat's PIN is
// kept (lock/chat-pin.ts), so each guess costs time and memory; the note keeps no words in the clear,
// and nothing of the PIN. Opened, the key is held only while the note shows, to seal it again if
// it is changed. Wrong PINs count with those of chats locked with a PIN (lock/tries.ts): after a
// few, the next waits. Only words are locked: a note with a photo, a file or a voice message is not.

/** A note's words sealed with its PIN: `s` the salt, `m` and `t` the cost, `c` the words sealed. */
export type NotePin = { s: string; m: number; t: number; c: string };

/** The longest the sealed words are, as kept and as they go to the account's other devices: MAX_NOTE_TEXT letters of three bytes each (as Chinese ones are), sealed (32 047). */
export const MAX_SEALED = 32_200;
const SALT = 16;

/** The key a PIN makes for a note. */
async function keyOf(pin: string, salt: Uint8Array, cost: HardCost): Promise<Uint8Array> {
  return withSecret(utf8Encode(pin.normalize('NFC')), (bytes) => hardKey(bytes, salt, cost));
}

/** A note's words locked with a new PIN, and the key, to keep it open meanwhile. */
export async function lockWords(text: string, pin: string): Promise<{ pin: NotePin; key: Uint8Array }> {
  const salt = randomBytes(SALT);
  const cost = hardCost();
  const key = await keyOf(pin, salt, cost);
  return { pin: { s: toBase64(salt), ...cost, c: encryptText(key, text) }, key };
}

/** The same lock with new words, sealed with the key it was opened with. */
export function sealAgain(kept: NotePin, key: Uint8Array, text: string): NotePin {
  return { ...kept, c: encryptText(key, text) };
}

/**
 * Opens a locked note: its words and the key, or null for a wrong PIN, which counts. Throws
 * LockedOutError while too many wrong ones make it wait.
 */
export function openWords(pin: string, kept: NotePin, now = Date.now()): Promise<{ text: string; key: Uint8Array } | null> {
  return countedCheck(
    CHAT_TRIES,
    now,
    async () => {
      const key = await keyOf(pin, fromBase64(kept.s), kept);
      try {
        return { text: decryptText(key, kept.c), key };
      } catch (error) {
        if (error instanceof DecryptError) return null;
        throw error;
      }
    },
    (opened) => opened !== null,
  );
}

/** A note's lock as kept or said by another device, or null if of the wrong shape. */
export function checkedNotePin(value: unknown): NotePin | null {
  const v = (value ?? {}) as Partial<Record<keyof NotePin, unknown>>;
  if (typeof v.s !== 'string' || v.s.length > 64 || typeof v.c !== 'string' || v.c.length > MAX_SEALED || !v.c.startsWith('EVENC1:')) return null;
  try {
    if (fromBase64(v.s).length !== SALT) return null;
  } catch {
    return null;
  }
  const cost = { m: v.m, t: v.t } as HardCost;
  return isHardCost(cost) ? { s: v.s, m: cost.m, t: cost.t, c: v.c } : null;
}
