// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { WAITING, type History } from '../lock/history';
import { currentSpace } from '../lock/keys';
import { anyPublic, fitting, writePanicSends, type PanicSends } from '../lock/panic-sends';
import { canRelaySeal, canSealOpen } from './core';
import { fromHex, toHex } from './crypto';
import type { E2E, Extra } from './e2e';
import type { Carried } from './nearby';
import { contentOf } from './chat-parts';
import { lastFoundPlace } from './place-last';
import { onChatTor, onTorWay, torOff, type Mark } from './relay';
import { eraseContacts, sosContacts, sosText, type SosSettings } from './sos';
import { loadSos, saveSos } from './sos-kept';
import { carriedFor, spaceChatsNow } from './space-chats';
import type { SendPlace } from './waiting';

// What the panic password sends (lock/panic-sends.ts), sealed beforehand by the space open, as its
// owner looks at it (lib/waiting.ts): the SOS to the contacts chosen for it, with where the phone
// was last found while Erevos ran, within PLACE_WITHIN, and the asks to delete the chats chosen on
// the panic screen on the other side (lib/sos.ts). Each is sealed for the contact as any message
// is, then for their relay, as phones nearby carry a message, and kept with this phone's server
// to hand them to. Sealed again every SEAL_EVERY as the owner looks, and at the next look once
// the SOS or the chats chosen changed: each time a message key of each of those chats is spent on
// it, never sent unless the panic password is typed.
//
// A contact's phone opens a message only so many of the chat's keys after the last it opened
// (crates ratchet MAX_SKIP, 1000): the keys spent here are counted for each contact since the last
// message of ours to them that went, and once MAX_SPENT would be passed nothing is sealed again
// until one goes; what was sealed last stays, and still opens.
//
// A space set to go through Tor (Anonymous, Invisible) has what it sends go only through Tor
// (Relay.torOnly): with Erevos locked Tor does not run, so then nothing goes in the panic
// password's few seconds, rather than straight. A chat set to go through Tor is left out alike.
//
// Every space does this the same way, whether the panic password was set in it or not: it cannot
// tell, as it keeps only a public key (lib/sos.ts `pp`), one made from nothing kept until the panic
// password is set in it. So what a space does says nothing of whether a panic password is set.

/** How often what the panic password sends is sealed again, as the owner looks. */
export const SEAL_EVERY = 12 * 3_600_000;

/** How recently the phone must have been found for where it was to go with the SOS. */
export const PLACE_WITHIN = 6 * 3_600_000;

/** The most message keys of a chat spent on what the panic password sends, since the last message of ours that went to them. */
export const MAX_SPENT = 800;

let sealing: Promise<void> | null = null;

/**
 * How the space goes through Tor, and which chats chosen go only through Tor: said shortly, kept
 * with what was sealed (SosSettings.pt). Once it is otherwise, what was sealed would go the wrong
 * way: it is emptied at once (followTor), and sealed again at the next look.
 */
export function torSaid(contacts: readonly { identity: string; tor?: boolean }[], settings: SosSettings, off = torOff()): string {
  const chosen = new Set([...settings.to, ...settings.erase]);
  const said = `${off ? 'o' : 't'}${contacts
    .filter((c) => c.tor && chosen.has(c.identity))
    .map((c) => c.identity)
    .sort()
    .join('')}`;
  // FNV-1a, 32 bits: short, and the same for the same.
  let h = 0x811c9dc5;
  for (let i = 0; i < said.length; i++) h = Math.imul(h ^ said.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(36);
}

/** As the space's Tor way or a chat's changes: what was sealed for another way is emptied, to be sealed again at the next look. */
export async function followTor(): Promise<void> {
  const open = currentSpace();
  const chats = spaceChatsNow();
  if (!open.key || !chats) return;
  const settings = await loadSos();
  if (!settings.pp || !settings.pt || currentSpace() !== open) return;
  if (torSaid(chats.e2e.contacts(), settings) === settings.pt) return;
  await writePanicSends(open.space, fromHex(settings.pp), { own: { url: '' }, packets: [] });
  await saveSos(settings, 0, settings.pp, settings.pk, '');
}

onTorWay(() => void followTor().catch(() => undefined));
onChatTor(() => void followTor().catch(() => undefined));

/**
 * Seals again what the panic password sends, for the space open, when it is due: the owner looks
 * (lib/safety.ts ownerLooks), its server can be reached, and it is not hidden chats'.
 */
export function sealPanicSends(e2e: E2E, history: Pick<History, 'messages'>, place: SendPlace, now = Date.now()): Promise<void> {
  if (sealing) return sealing;
  if (place.hidden || !place.relayUp || !place.sends || !canSealOpen() || !canRelaySeal()) return Promise.resolve();
  const sends = place.sends;
  sealing = sealDue(e2e, history, { ...place, sends }, now).finally(() => {
    sealing = null;
  });
  return sealing;
}

async function sealDue(e2e: E2E, history: Pick<History, 'messages'>, place: SendPlace & { sends: NonNullable<SendPlace['sends']> }, now: number): Promise<void> {
  const open = currentSpace();
  const settings = await loadSos();
  if (currentSpace() !== open) return;
  const pp = settings.pp || toHex(await anyPublic());
  if (settings.pp && settings.ps > 0 && settings.ps <= now && now - settings.ps < SEAL_EVERY) return;
  const spent = spentSince(settings.pk, lastWent(history, now));
  const sends = overSpent(e2e, settings, spent) ? null : await sealedSends(e2e, place, settings, now, spent);
  // The space may have been left meanwhile: then nothing is written for it.
  if (currentSpace() !== open) return;
  // Failed or not, it is tried again only when due again: the keys it spent stay counted.
  if (sends) await writePanicSends(open.space, fromHex(pp), sends).catch(() => undefined);
  // What a screen changed meanwhile stays, to be sealed at the next look.
  const latest = await loadSos();
  await saveSos(latest, sameChoice(latest, settings) ? now : 0, pp, spent, sends ? torSaid(e2e.contacts(), settings) : settings.pt);
}

const sameChoice = (a: SosSettings, b: SosSettings) => JSON.stringify({ ...a, pp: '', ps: 0, pk: {}, pt: '' }) === JSON.stringify({ ...b, pp: '', ps: 0, pk: {}, pt: '' });

// When the last message of ours to each contact went, by the history.
function lastWent(history: Pick<History, 'messages'>, now: number): Map<string, number> {
  const went = new Map<string, number>();
  for (const m of history.messages()) {
    if (!m.mine || m.mark === WAITING || m.at > now || !m.peer.startsWith('contact:')) continue;
    const identity = m.peer.slice('contact:'.length);
    if (m.at > (went.get(identity) ?? 0)) went.set(identity, m.at);
  }
  return went;
}

/** The keys spent for each contact as kept, counted anew from 0 for one a message of ours went to since. */
export function spentSince(kept: SosSettings['pk'], went: Map<string, number>): SosSettings['pk'] {
  const spent: SosSettings['pk'] = {};
  for (const [identity, at] of went) {
    // Counted anew only once a later one went: a message deleted here counts nothing back.
    const before = kept[identity];
    spent[identity] = before && at <= before[0] ? before : [at, 0];
  }
  for (const [identity, before] of Object.entries(kept)) if (!(identity in spent)) spent[identity] = before;
  return spent;
}

/** Whether sealing again would spend more than MAX_SPENT keys of a chat. */
export function overSpent(e2e: Pick<E2E, 'contacts' | 'onLinkedDevice'>, settings: SosSettings, spent: SosSettings['pk']): boolean {
  const contacts = e2e.onLinkedDevice() ? [] : e2e.contacts();
  const sos = new Set(sosContacts(settings, contacts));
  const erase = new Set(eraseContacts(settings, contacts));
  return [...new Set([...sos, ...erase])].some((identity) => (spent[identity]?.[1] ?? 0) + (sos.has(identity) ? 1 : 0) + (erase.has(identity) ? 1 : 0) > MAX_SPENT);
}

/**
 * What the panic password would send now, sealed: the SOS first, then the asks to delete. `spent`
 * counts the keys spent for each contact (SosSettings.pk), as they are.
 */
export async function sealedSends(e2e: Pick<E2E, 'contacts' | 'seal' | 'onLinkedDevice'>, place: SendPlace & { sends: NonNullable<SendPlace['sends']> }, settings: SosSettings, now = Date.now(), spent: SosSettings['pk'] = {}): Promise<PanicSends> {
  // A linked device reaches contacts only through its phone: there its own panic password sends
  // nothing. A chat set to go through Tor is left out: its own circuits are not there while locked.
  const contacts = (e2e.onLinkedDevice() ? [] : e2e.contacts()).filter((c) => !c.tor);
  const found = settings.place ? lastFoundPlace(PLACE_WITHIN, now) : null;
  // Where the phone was found, said with when, as it may be hours before it goes.
  const text = sosText(settings.words, found?.place ?? null, false, found?.at ?? 0);
  const sosMore = contentOf({ sos: true, ...(found ? { place: found.place } : {}) });
  const packets: PanicSends['packets'] = [];
  // Each contact's in one group, in order: the conversation's first packet while the relay has not
  // taken it yet, the ask to delete, then the SOS, so the SOS stays on their phone. Those the SOS
  // goes to first, should not all fit.
  const sos = sosContacts(settings, contacts);
  const erase = new Set(eraseContacts(settings, contacts));
  const order = [...sos, ...[...erase].filter((identity) => !sos.includes(identity))];
  for (const [g, identity] of order.entries()) {
    const firsts = new Set<string>();
    const group: Sealed[] = [];
    const spend = () => {
      const was = spent[identity] ?? [0, 0];
      spent[identity] = [was[0], was[1] + 1];
    };
    if (erase.has(identity)) group.push(...(await sealedFor(e2e, place, identity, '', { erase: { all: true } }, 'quiet', firsts, spend)));
    // Marked an SOS with its place, so it rings and shows on a map on their phone (lib/sos-alarm.ts).
    if (sos.includes(identity)) group.push(...(await sealedFor(e2e, place, identity, text, { more: sosMore }, 'message', firsts, spend)));
    packets.push(...group.map((p) => ({ ...p, g })));
  }
  const first = place.sends.via ?? place.sends;
  // Through Tor only where the space goes through it: never straight then (lib/relay.ts torOnly).
  const torOnly = !torOff() || !!first.torOnly;
  const own = { url: first.url, ...(first.token ? { token: first.token } : {}), ...(first.tor ? { tor: true } : {}), ...(torOnly ? { torOnly: true } : {}) };
  // Post-quantum for their relays, with the smaller beside, for the first contacts for whom that fits
  // with the smaller alone for the rest: whom it reaches comes first, and what is inside is each
  // chat's own encryption either way.
  const upTo = (count: number): PanicSends => ({ own, packets: packets.map(({ small, ...p }) => (small && (p.g ?? 0) < count ? { ...p, small } : { ...p, sealed: small ?? p.sealed })) });
  const all = fitting(upTo(0)).packets.length;
  let count = order.length;
  while (count > 0 && fitting(upTo(count)).packets.length < all) count--;
  return upTo(count);
}

// One message to a contact, sealed for them and then for their relay; none when it cannot be (no
// relay queue of theirs, no key for their relay, no conversation). Post-quantum for their relay when
// this phone has its ML-KEM key, which may be one kept for long: so the same with X25519 alone is
// `small`, which goes should the relay not open the first (lock/panic-sends.ts).
type Sealed = Carried & { small?: Uint8Array };
async function sealedFor(e2e: Pick<E2E, 'seal'>, place: SendPlace, identity: string, text: string, extra: Extra, mark: Mark, firsts: Set<string>, spend: () => void): Promise<Sealed[]> {
  try {
    const sealed = await e2e.seal(identity, text, place.senderHex, { ...extra, at: place.here });
    spend();
    const first = sealed.first && !firsts.has(identity) ? [sealed.first] : [];
    firsts.add(identity);
    const all = [...first, sealed.packet];
    const own = { url: place.here.relay, key: place.ownKey };
    const small = await carriedFor(sealed, all, own, mark, 'classic');
    return (await carriedFor(sealed, all, own, mark, 'kept')).map((one, i) => (one.sealed.length > small[i].sealed.length ? { ...one, small: small[i].sealed } : one));
  } catch {
    return [];
  }
}
