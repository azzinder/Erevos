// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { packetKey, type LoraSent } from './lora';

// Which packets each message sent over LoRa went in, by its tag, so its menu can say what became
// of it as the radio told (Lora.sentState): on this phone only, while Erevos runs, an hour at most.
// Whether it came to their phone their Erevos says, as for any message, with the tick.

const MAX_SENT = 200;
const SENT_FOR = 3600_000;
const sent = new Map<string, { keys: string[]; at: number }>();
let stateOf: (key: string) => LoraSent | null = () => null;

/** Where the radio's word on a packet comes from (lib/radio.ts). */
export function loraSentFrom(state: (key: string) => LoraSent | null): void {
  stateOf = state;
}

/** A message (`tag`) went over LoRa in these packets. */
export function loraSent(tag: string, packets: Uint8Array[], now = Date.now()): void {
  for (const [t, kept] of sent) if (now - kept.at > SENT_FOR) sent.delete(t);
  sent.delete(tag);
  sent.set(tag, { keys: packets.map(packetKey), at: now });
  while (sent.size > MAX_SENT) sent.delete(sent.keys().next().value as string);
}

// From the least far along to the furthest: a message is as far as its least far packet.
const ORDER: readonly LoraSent[] = ['waiting', 'dropped', 'unheard', 'sent', 'passed'];

/** What became of a message sent over LoRa lately, as far as the radio told; null when not known. */
export function loraSentState(tag: string): LoraSent | null {
  const kept = sent.get(tag);
  if (!kept) return null;
  const states = kept.keys.map((key) => stateOf(key)).filter((s): s is LoraSent => s !== null);
  if (states.length === 0) return null;
  return ORDER.find((state) => states.includes(state)) ?? null;
}
