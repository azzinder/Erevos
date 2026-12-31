// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { t } from './i18n';
import { packetKey, type LoraSent } from './lora';

// Which packets each message sent over LoRa went in, by its tag, so its menu can say what became
// of it as the radio told (Lora.sentState): on this phone only, while Erevos runs, an hour at most.
// Whether it came to their phone their Erevos says, as for any message, with the tick.

const MAX_SENT = 200;
const SENT_FOR = 3600_000;
const sent = new Map<string, { keys: string[]; at: number }>();
let stateOf: (key: string) => LoraSent | null = () => null;
let errorOf: (key: string) => number = () => 0;

/** Where the radio's word on a packet comes from (lib/radio.ts). */
export function loraSentFrom(state: (key: string) => LoraSent | null, error: (key: string) => number = () => 0): void {
  stateOf = state;
  errorOf = error;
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

// What the radio may answer in place of sending (Meshtastic's Routing.Error), and why in plain words:
// the rest it says is of no use to who reads it, and shows as its number.
const NO_INTERFACE = 4;
const NO_CHANNEL = 6;
const TOO_LARGE = 7;

/**
 * Why a message sent over LoRa lately did not go, or may not have come: what the radio is set to now
 * first, as that is what the person can change, then what it said of the message. '' with nothing known.
 */
export function loraWhy(tag: string, radio: { status: string; region: number | null; transmits: boolean }): string {
  const state = loraSentState(tag);
  if (!state || state === 'passed') return '';
  if (radio.status !== 'up') return t('Your radio is not linked now.');
  if (radio.region === 0) return t('Your radio has no region set, so it sends nothing: choose it in LoRa radio.');
  if (!radio.transmits) return t('Your radio is set to only listen, so nothing goes out: change it in LoRa radio.');
  const error = sent.get(tag)?.keys.map((key) => errorOf(key)).find((e) => e !== 0) ?? 0;
  if (error === NO_CHANNEL) return t('The radio has no channel to send it on: set its first channel in the Meshtastic app.');
  if (error === TOO_LARGE) return t('The radio said it was too large for one piece.');
  if (error === NO_INTERFACE) return t('The radio said its LoRa part is not working: restart it.');
  if (error) return t('The radio said it could not send it (reason {n}).', { n: error });
  if (state === 'unheard') return t('Most often no radio is in reach, or theirs has other settings: compare them in LoRa radio, Same settings as the others.');
  return '';
}
