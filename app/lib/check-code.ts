// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The delivery check code of a chat: 8 letters and digits that name, on the server, the queue this
// phone writes to for a contact, made from its sender id as the server makes it
// (crates/erevos-relay/src/queue.rs check_code). Someone whose messages reached the server and
// came late gives it to the server's administrator, whose panel then says what the server knows
// now of that one queue: how many wait there and how old, when the contact's phone last asked of
// it, whether it waits there now, whether it has notifications while closed. Nothing more: the
// code cannot send to the queue, read it, or be turned back into its ids, and it says nothing of
// this phone or of the contact's other queues. A new queue of theirs gives a new code.

import { sha256 } from '@noble/hashes/sha2.js';

const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LABEL = 'erevos-check-1';

/** The code for a sender id (hex, 24 bytes), as XXXX-XXXX; null for anything else. */
export function checkCode(senderHex: string | null | undefined): string | null {
  if (!senderHex || !/^[0-9a-fA-F]{48}$/.test(senderHex)) return null;
  const data = new Uint8Array(LABEL.length + 24);
  for (let i = 0; i < LABEL.length; i++) data[i] = LABEL.charCodeAt(i);
  for (let i = 0; i < 24; i++) data[LABEL.length + i] = parseInt(senderHex.slice(2 * i, 2 * i + 2), 16);
  const digest = sha256(data);
  // The first 40 bits, as 8 letters of 5 bits each.
  let bits = 0;
  for (let i = 0; i < 5; i++) bits = bits * 256 + digest[i];
  let code = '';
  for (let i = 0; i < 8; i++) code += LETTERS[Math.floor(bits / 2 ** (35 - 5 * i)) % 32];
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}
