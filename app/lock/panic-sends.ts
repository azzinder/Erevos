// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { canSealOpen, relaySeal, sealOpen, sealPublic } from '../lib/core';
import { fromBase64, randomBytes, sha256Bytes, toBase64, utf8Decode, utf8Encode } from '../lib/crypto';
import { carryTo, type Mark, type Relay } from '../lib/relay';
import { device } from '../modules/erevos-device';
import { secureGet, secureSet } from '../lib/secure';
import { SLOTS } from './slots';
import { markStart } from './start-mark';
import { withSecret } from '../lib/wipe';
import { keyHash, type StoreKey } from '../lib/store-key';

// What the panic password sends before Erevos wipes itself (lock/config.ts PanicPasswordError):
// the SOS, quietly, and the asks to delete the chats chosen on the panic screen on the other side
// (lib/sos.ts). Typed on the lock screen, no space is open, so nothing can be sealed for a contact
// then: each space seals it beforehand, as its owner looks at it (lib/panic-seal.ts), ready for
// the relays as phones nearby carry a message (lib/space-chats.ts carriedFor), with its own server
// to hand it to.
//
// Each space has an entry of its own here, one for every slot, used or not, all the same size, all
// sealed the same way, with the core's sealing to a public key (relay_seal, X25519 and
// ChaCha20-Poly1305): to the key each space keeps in its own sealed entry (lib/sos.ts `pp`). Only
// the space the panic password was set in keeps the one whose secret its entry holds
// (panicPublic); every other space keeps one made from nothing kept, so none can tell whether its
// key is the panic password's, and neither these entries nor what a space keeps shows whether a
// panic password is set, or which spaces are used. Typed, the panic password's key tries every
// entry: the one that opens is sent. The public key is never shown or sent anywhere: what is sealed
// to it cannot be opened later by someone who could break X25519 without it.

/** The entry of the space in slot `space`. */
export const panicSendsKey = (space: number) => `erevos.panic-sends-${space}`;

/** How much an entry holds, before it is sealed: what is sealed beforehand must fit. */
export const PANIC_SENDS_SIZE = 32 * 1024;

const NO_SENDER = new Uint8Array(24);
const SECRET_INFO = utf8Encode('erevos panic sends v1');

/**
 * What is sent: through which server, and each packet sealed for the relay at `url`. The packets
 * of one contact share a group (`g`) and go in their order; the groups go all at once. `small`: the
 * same packet sealed with that relay's X25519 key alone, sent when the relay does not open the first,
 * sealed to an ML-KEM key it may have no more: nobody is there to be told or to ask for the new one.
 */
export type PanicSends = { own: Relay; packets: { url: string; sealed: Uint8Array; mark?: Mark; g?: number; small?: Uint8Array }[] };

const NOTHING: PanicSends = { own: { url: '' }, packets: [] };

/** The secret what the panic password sends is opened with, from the key its entry holds. */
function secretOf(panicKey: StoreKey): Uint8Array {
  return keyHash(SECRET_INFO, panicKey);
}

/** The public key a space seals what the panic password sends to, for the key its entry holds. */
export function panicPublic(panicKey: StoreKey): Promise<Uint8Array> {
  return withSecret(secretOf(panicKey), sealPublic);
}

/** A public key made from nothing kept: what a space seals to when the panic password is not its. */
export function anyPublic(): Promise<Uint8Array> {
  return sealPublic(randomBytes(32));
}

// What is sent, as words: the server's address and token only, and the packets.
function written(sends: PanicSends): Uint8Array {
  const own = { u: sends.own.url, ...(sends.own.token ? { t: sends.own.token } : {}), ...(sends.own.tor ? { o: 1 } : {}), ...(sends.own.torOnly ? { y: 1 } : {}) };
  return utf8Encode(JSON.stringify({ o: own, p: sends.packets.map((p) => [p.url, toBase64(p.sealed), p.mark ?? '', p.g ?? 0, ...(p.small ? [toBase64(p.small)] : [])]) }));
}

function read(bytes: Uint8Array): PanicSends {
  try {
    const v = JSON.parse(utf8Decode(bytes)) as { o?: { u?: unknown; t?: unknown; o?: unknown; y?: unknown }; p?: unknown };
    if (!v?.o || typeof v.o.u !== 'string' || !Array.isArray(v.p)) return NOTHING;
    const own: Relay = { url: v.o.u, ...(typeof v.o.t === 'string' ? { token: v.o.t } : {}), ...(v.o.o === 1 ? { tor: true } : {}), ...(v.o.y === 1 ? { torOnly: true } : {}) };
    const packets = v.p.flatMap((p: unknown) => {
      if (!Array.isArray(p) || typeof p[0] !== 'string' || typeof p[1] !== 'string') return [];
      const mark = p[2] === 'message' || p[2] === 'quiet' ? (p[2] as Mark) : undefined;
      const g = typeof p[3] === 'number' && Number.isInteger(p[3]) ? p[3] : 0;
      return [{ url: p[0], sealed: fromBase64(p[1]), ...(mark ? { mark } : {}), g, ...(typeof p[4] === 'string' ? { small: fromBase64(p[4]) } : {}) }];
    });
    return { own, packets };
  } catch {
    return NOTHING;
  }
}

/**
 * The packets of `sends` that fit in an entry, in order: the first contacts' whole, as many as fit.
 * The rest are left out (those the SOS goes to come first, lib/panic-seal.ts).
 */
export function fitting(sends: PanicSends): PanicSends {
  const packets = [...sends.packets];
  while (packets.length > 0 && written({ ...sends, packets }).length > PANIC_SENDS_SIZE - 4) {
    const last = packets[packets.length - 1].g;
    while (packets.length > 0 && packets[packets.length - 1].g === last) packets.pop();
  }
  return { ...sends, packets };
}

// The entry's words, their length first, padded to PANIC_SENDS_SIZE.
function padded(bytes: Uint8Array): Uint8Array {
  const out = randomBytes(PANIC_SENDS_SIZE);
  new DataView(out.buffer, out.byteOffset).setUint32(0, bytes.length);
  out.set(bytes, 4);
  return out;
}

function unpadded(bytes: Uint8Array): Uint8Array | null {
  if (bytes.length !== PANIC_SENDS_SIZE) return null;
  const length = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0);
  return length <= PANIC_SENDS_SIZE - 4 ? bytes.subarray(4, 4 + length) : null;
}

/** Seals what space `space` sends, to `publicKey`, into its entry. */
export async function writePanicSends(space: number, publicKey: Uint8Array, sends: PanicSends): Promise<void> {
  const sealed = await relaySeal(publicKey, NO_SENDER, padded(written(fitting(sends))));
  await secureSet(panicSendsKey(space), toBase64(sealed));
}

/**
 * Every slot has its entry, sealed to a key made from nothing kept until its space seals its own,
 * so they all look alike from the first start. A build whose core cannot seal so writes none.
 */
export async function preparePanicSends(count = SLOTS): Promise<void> {
  if (!canSealOpen()) return;
  for (let space = 0; space < Math.max(count, SLOTS); space++) {
    if (!(await secureGet(panicSendsKey(space)).catch(() => null))) await writePanicSends(space, await anyPublic(), NOTHING);
  }
}

/** What the spaces sealed for the panic password's key: of the entries, those it opens. */
export async function openPanicSends(panicKey: StoreKey, count = SLOTS): Promise<PanicSends[]> {
  if (!canSealOpen()) return [];
  const secret = secretOf(panicKey);
  const found: PanicSends[] = [];
  try {
    for (let space = 0; space < Math.max(count, SLOTS); space++) {
      try {
        const raw = await secureGet(panicSendsKey(space));
        if (!raw) continue;
        const bytes = unpadded((await sealOpen(secret, fromBase64(raw))).message);
        const sends = bytes ? read(bytes) : NOTHING;
        if (sends.own.url && sends.packets.length) found.push(sends);
      } catch {
        // Not sealed to it: another space's, or one made from nothing kept.
      }
    }
  } finally {
    secret.fill(0);
  }
  return found;
}

/** How long, at most, the panic password waits for what it sends to go before Erevos wipes itself (ms). */
export const PANIC_SEND_WAIT = 6_000;

/**
 * Sends what the spaces sealed for the panic password's key, all at once, each packet to its relay
 * through the server sealed with it, and waits for them `wait` at most. Never fails: Erevos wipes
 * itself all the same. Says how many packets went in time.
 */
export async function sendPanicSends(panicKey: StoreKey, wait = PANIC_SEND_WAIT, carry: typeof carryTo = carryTo, count = SLOTS): Promise<number> {
  let went = 0;
  const all = (async () => {
    // Every space's entry, as many as the lock has (lock/hidden.ts prepareHidden made them).
    const found = await openPanicSends(panicKey, count).catch(() => []);
    // They are in memory now, sealed and addressed, and need no key of the phone's: so the keys
    // go here, before the seconds the sending may take, and nothing on the phone opens any more
    // should it be taken or turned off meanwhile (12-21 AI-assisted security review).
    // Said first, outside the keystore, that nothing is set here any more (start-mark.ts), as the
    // wipe itself says before its keys go: should Erevos close during the sending, the next start
    // is an empty one, not "Erevos cannot read its keys".
    await markStart({ set: false, lock: false }).catch(() => undefined);
    try {
      device?.panicKeys?.();
    } catch {
      // The wipe that follows deletes them all the same.
    }
    const groups = found.flatMap(({ own, packets }) => [...new Set(packets.map((p) => p.g))].map((g) => ({ own, packets: packets.filter((p) => p.g === g) })));
    await Promise.all(
      groups.map(async ({ own, packets }) => {
        // In order: a contact's packets after the conversation's first; one that does not go stops the rest of theirs.
        let small = false;
        for (const p of packets) {
          let took: boolean | null = small && p.small ? null : await carry(own, p.url, p.sealed, p.mark).catch(() => false);
          // Once their relay did not open one, the rest go with the smaller at once: there is little time.
          if (!took && p.small) {
            small = true;
            took = await carry(own, p.url, p.small, p.mark).catch(() => false);
          }
          if (!took) return;
          went++;
        }
      }),
    );
  })();
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([all, new Promise<void>((resolve) => (timer = setTimeout(resolve, wait)))]);
  clearTimeout(timer);
  return went;
}
