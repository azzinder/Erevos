// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { note } from './debug-log';
import { fromBase64, toBase64 } from './crypto';
import { loraSent } from './lora-sent';
import { nearby } from './nearby';
import type { History, LoraLater } from '../lock/history';

// A text of ours that went through the server, or Nostr, and to which no word came from their phone
// that it reached it: their phone may have no internet. With a radio linked, it goes over LoRa too,
// by itself, the same packets, so their phone shows it once whichever way it came first: once ten
// minutes after it went (at once, as soon as a radio is linked, to a contact set Over LoRa too,
// #147), and once more at thirty, should still no word have come. Then no more: it
// waits on the server. Text only, at most LORA_HOUR_MOST messages an hour, the newest first, under the
// radio's own share of the hour's air for messages (lib/lora.ts CHAT_AIR). What goes when, and that it
// went, is kept with the message (lock/history.ts LoraLater), so it holds when Erevos opens again; the
// packets are let go once it came or went twice. Hidden chats' only while they are open, as only an
// open chat screen sends them (app/chat.tsx); the space's also from the receiver. Only the phone that
// wrote it sends it: nothing new is asked of the server, nor said on the air.

/** How long after it went a text goes over LoRa first, and again, with no word that it came (ms). */
export const LORA_FIRST = 10 * 60_000;
export const LORA_SECOND = 30 * 60_000;
/** The least time between the two (ms): a first that went late goes again only so long after. */
export const LORA_GAP = 20 * 60_000;
/** After this long (ms), a text that could not go over LoRa yet no longer does. */
export const LORA_GIVE_UP = 2 * 60 * 60_000;
/** At most this many texts go over LoRa so in an hour, each up to twice. */
export const LORA_HOUR_MOST = 10;
const HOUR = 60 * 60_000;

/**
 * What to keep with a text that went through the server or Nostr: its packets, if LoRa can take them.
 * `soon`: the contact is set Over LoRa too (or was heard over it lately), and no radio took it as it
 * went: it goes over LoRa as soon as one is linked, not ten minutes on (#147).
 */
export function loraLaterOf(packets: Uint8Array[], most: number, soon = false): LoraLater | undefined {
  if (packets.length === 0 || packets.length > 2) return undefined;
  if (packets.reduce((sum, packet) => sum + packet.length, 0) > most) return undefined;
  return { p: packets.map(toBase64), n: 0, ...(soon ? { s: 1 as const } : {}) };
}

/**
 * What becomes of one of ours with a LoraLater now: it goes over LoRa ('go'); not yet ('wait');
 * its packets are let go, what was counted for the hour kept ('done'); or nothing is kept ('drop').
 */
export function loraStep({ at, mark = 0, later }: { at: number; mark?: number; later: LoraLater }, now: number): 'go' | 'wait' | 'done' | 'drop' {
  const ended = later.f ? 'done' : 'drop';
  if (!later.p) return later.f && now - later.f < HOUR ? 'wait' : 'drop';
  if (mark >= 1 || later.n >= 2 || now - at > LORA_GIVE_UP) return ended;
  if (later.n === 0) return later.s || now >= at + LORA_FIRST ? 'go' : 'wait';
  return now >= Math.max(at + LORA_SECOND, (later.f ?? 0) + LORA_GAP) ? 'go' : 'wait';
}

// When each text that went over LoRa so first went, by tag, across the space and hidden chats, for
// the hour's most; and how many times each went, so two runs at once never send one twice.
const firstWent = new Map<string, number>();
const wentTimes = new Map<string, number>();
// One run at a time.
let running: Promise<unknown> = Promise.resolve();

/** Forgets what was counted (the checks). */
export function forgetLoraLater(): void {
  firstWent.clear();
  wentTimes.clear();
}

/**
 * Sends over LoRa what of `history` is due (loraStep), newest first, with `send`, which says whether
 * the radio took it; keeps that it went, and as gone through the server and over LoRa. Returns the
 * tags that went now, by chat.
 */
export function sendLoraLater(
  history: Pick<History, 'loraLater' | 'setLoraLater'>,
  send: (identity: string, packets: Uint8Array[], tag: string) => boolean,
  now = Date.now(),
): Promise<{ peer: string; tag: string }[]> {
  const run = running.then(() => sendDue(history, send, now));
  running = run.catch(() => undefined);
  return run;
}

async function sendDue(history: Pick<History, 'loraLater' | 'setLoraLater'>, send: (identity: string, packets: Uint8Array[], tag: string) => boolean, now: number) {
  const went: { peer: string; tag: string }[] = [];
  const list = history.loraLater();
  for (const m of list) if (m.loraLater.f && !firstWent.has(m.tag)) firstWent.set(m.tag, m.loraLater.f);
  for (const [tag, at] of firstWent) if (now - at >= HOUR) firstWent.delete(tag);
  for (const m of list) {
    // Another run went further with it meanwhile (the chat screen's and the receiver's).
    const later: LoraLater = { ...m.loraLater, n: Math.max(m.loraLater.n, wentTimes.get(m.tag) ?? 0) };
    const step = loraStep({ at: m.at, mark: m.mark, later }, now);
    if (step === 'wait') continue;
    if (step !== 'go') {
      await history.setLoraLater(m.peer, m.tag, step === 'done' ? { n: later.n, f: later.f } : undefined);
      if (step === 'drop') wentTimes.delete(m.tag);
      continue;
    }
    if (later.n === 0 && firstWent.size >= LORA_HOUR_MOST) continue;
    const packets = (later.p ?? []).map(fromBase64);
    if (!send(m.peer.slice(m.peer.indexOf(':') + 1), packets, m.tag)) continue;
    const n = later.n + 1;
    const f = later.f ?? now;
    firstWent.set(m.tag, f);
    wentTimes.set(m.tag, n);
    await history.setLoraLater(m.peer, m.tag, n >= 2 ? { n, f } : { ...later, n, f }, 'relay-lora');
    went.push({ peer: m.peer, tag: m.tag });
  }
  return went;
}

/** Sends a contact's packets over the radio linked now (lib/nearby.ts overSlow), followed as LoRa's (lib/lora-sent.ts). */
// Whether «waits for a radio» was noted since a radio was last linked: once, not at each run (#208).
let waitNoted = false;

export function loraLaterSend(identity: string, packets: Uint8Array[], tag: string): boolean {
  // No radio linked: nothing is tried, and the log says so once, not twice a minute (#208).
  if (!nearby.hasSlow()) {
    if (!waitNoted) note('lora', 'later-waits-radio');
    waitNoted = true;
    return false;
  }
  waitNoted = false;
  if (!nearby.overSlow(identity, packets)) {
    note('lora', 'later-refused');
    return false;
  }
  loraSent(tag, packets);
  note('lora', 'later-sent', { packets: packets.length });
  return true;
}
