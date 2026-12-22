// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { History } from '../lock/history';
import { newTag, WAITING } from '../lock/history';
import { placeWords, type Place } from './chat-parts';
import { t } from './i18n';

// SOS (Settings → Privacy and security → SOS, app/sos.tsx): a few contacts chosen beforehand, words
// of the owner's, and whether where the phone is goes with them. Pressed, it counts down a few
// seconds, which Cancel stops, while the phone looks for where it is; then the words go to each of
// them as an ordinary message of their chat, end-to-end encrypted, with the place when it was
// found, and as words too, for an Erevos from before, LoRa or SMS. Each goes as any message that
// waits (lib/waiting.ts): at once where a way is open, by itself as soon as one opens. Nothing goes
// to anyone else, no server learns it is an SOS, and it never goes by itself: only a press does.
//
// What the space keeps of it goes in its own entry (lock/space-extra.ts 'sos'), sealed with the
// space's key, padded, written for every space alike: whether one is set says nothing of which
// spaces are used. Only the space's own contacts can be chosen, never a hidden chat's.
//
// The same entry keeps the chats the panic button also deletes on the other side (app/panic.tsx,
// `erase`): as Erevos wipes from the button, it first asks each of those contacts' phones to delete
// the messages of their chat with this one, as Delete messages → Both phones does, and waits a few
// seconds at most for that to go (lib/sos-run.ts eraseTheirs).

/** How long the count before an SOS goes can be, seconds. */
export const SOS_WAITS = [5, 10, 15] as const;
export type SosWait = (typeof SOS_WAITS)[number];

/** The most contacts an SOS goes to. */
export const MAX_SOS_CONTACTS = 10;
/** The longest words of an SOS, letters. */
export const MAX_SOS_WORDS = 300;
/** How long, after the count, the phone still looks for where it is before the SOS goes without it (ms). */
export const PLACE_GRACE = 10_000;

/** The most chats the panic button deletes on the other side too. */
export const MAX_ERASE_CHATS = 100;

/**
 * What the space keeps of its SOS: to whom (identities), the words ('' for the usual ones), with
 * the place or not, and the count; and the chats the panic button deletes on the other side too.
 * `pp`: the key what the panic password sends is sealed to (hex, '' until the first look made one),
 * and `ps` when that was last sealed (0: to seal again at the next look), lock/panic-sends.ts.
 * `pk`: for each contact it was sealed for, since when (the time of the last message of ours to
 * them that went) and how many of the chat's message keys were spent on it since, never sent: a
 * contact's phone opens a message only so many keys on (lib/panic-seal.ts MAX_SPENT). `pt`: how
 * the space and those chats went through Tor as it was sealed (lib/panic-seal.ts torSaid).
 */
export type SosSettings = { to: string[]; words: string; place: boolean; wait: SosWait; erase: string[]; pp: string; ps: number; pk: Record<string, [number, number]>; pt: string };

export const NO_SOS: SosSettings = { to: [], words: '', place: true, wait: 10, erase: [], pp: '', ps: 0, pk: {}, pt: '' };

/** Whether nothing is set, as with none kept. */
export const noSos = (s: SosSettings) => s.to.length === 0 && !s.words && s.place && s.wait === NO_SOS.wait && s.erase.length === 0;

const IDENTITY = /^[0-9a-f]{64}$/;
const identities = (value: unknown, most: number) => (Array.isArray(value) ? [...new Set(value.filter((x): x is string => typeof x === 'string' && IDENTITY.test(x)))].slice(0, most) : []);

/** The SOS as kept, cleaned: what is not well formed is left out, and none is `NO_SOS`. */
export function readSos(value: unknown): SosSettings {
  const v = value as Partial<Record<keyof SosSettings, unknown>> | null;
  if (!v || typeof v !== 'object') return NO_SOS;
  const to = identities(v.to, MAX_SOS_CONTACTS);
  const words = typeof v.words === 'string' ? v.words.trim().slice(0, MAX_SOS_WORDS) : '';
  const wait = (SOS_WAITS as readonly unknown[]).includes(v.wait) ? (v.wait as SosWait) : NO_SOS.wait;
  const pp = typeof v.pp === 'string' && IDENTITY.test(v.pp) ? v.pp : '';
  const ps = typeof v.ps === 'number' && Number.isFinite(v.ps) && v.ps > 0 ? v.ps : 0;
  const pk: Record<string, [number, number]> = {};
  if (v.pk && typeof v.pk === 'object' && !Array.isArray(v.pk)) {
    for (const [identity, kept] of Object.entries(v.pk as Record<string, unknown>).slice(0, MAX_SOS_CONTACTS + MAX_ERASE_CHATS)) {
      if (IDENTITY.test(identity) && Array.isArray(kept) && kept.length === 2 && kept.every((x) => typeof x === 'number' && Number.isFinite(x) && x >= 0)) pk[identity] = [kept[0], kept[1]];
    }
  }
  const pt = typeof v.pt === 'string' && /^[0-9a-z]{1,16}$/.test(v.pt) ? v.pt : '';
  return { to, words, place: v.place !== false, wait, erase: identities(v.erase, MAX_ERASE_CHATS), pp, ps, pk, pt };
}

/** The usual words of an SOS, in the app's language. */
export const usualSosWords = () => t('SOS: I need help.');

/**
 * The words that go: 🆘, the owner's (or the usual), and where the phone is as words too, for an
 * Erevos from before, LoRa or SMS; or, with no place found though asked for, that it was not.
 */
export function sosText(words: string, place: Place | null, asked: boolean, foundAt = 0): string {
  const said = `🆘 ${words.trim() || usualSosWords()}`;
  // Where the phone was found a while before (the panic password's, lib/panic-seal.ts): said when.
  if (place && foundAt) return `${said}\n${t('Where I was at {time}:', { time: stamp(foundAt) })} ${placeWords(place)}`;
  if (place) return `${said}\n${placeWords(place)}`;
  return asked ? `${said}\n${t('Where I am was not found.')}` : said;
}

// A time as the phone's clock says it, the same in every language: 2026-12-16 09:05.
function stamp(at: number): string {
  const d = new Date(at);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}

type Kept = readonly { identity: string; request?: boolean; blocked?: boolean }[];

/** The contacts an SOS can go to among those kept: the chosen who are still contacts, not requests, not blocked. */
export function sosContacts(settings: SosSettings, contacts: Kept): string[] {
  const ok = new Set(contacts.filter((c) => !c.request && !c.blocked).map((c) => c.identity));
  return settings.to.filter((identity) => ok.has(identity));
}

/** The chats the panic button deletes on the other side too, among those kept: the chosen who are still contacts, not requests. */
export function eraseContacts(settings: SosSettings, contacts: Kept): string[] {
  const ok = new Set(contacts.filter((c) => !c.request).map((c) => c.identity));
  return settings.erase.filter((identity) => ok.has(identity));
}

/**
 * Keeps the SOS in each chat of `to` as a message of ours that waits (WAITING), so it goes as
 * soon as a way is open, at once where one is (lib/waiting.ts). One the phone cannot write down (it
 * is full, say) stops none of the others, and goes all the same while Erevos runs, as the open chats
 * hold it. Says the tags, one for each that is in its chat, and what failed, null when all were
 * written; throws only when it is in none.
 */
export async function keepSos(history: Pick<History, 'add' | 'has'>, to: string[], text: string, place: Place | null, now = Date.now()): Promise<{ tags: string[]; failed: unknown }> {
  const tags: string[] = [];
  let failed: unknown = null;
  for (const identity of to) {
    const peer = `contact:${identity}`;
    const tag = newTag();
    try {
      await history.add({ peer, text, mine: true, at: now, tag, mark: WAITING, sos: true, ...(place ? { place } : {}) });
      tags.push(tag);
    } catch (error) {
      failed = error ?? new Error('not kept');
      if (history.has(peer, tag)) tags.push(tag);
    }
  }
  if (failed && tags.length === 0) throw failed;
  return { tags, failed };
}

/** How long, at most, the panic button waits for the asks to delete on the other side to go before it wipes (ms). */
export const ERASE_WAIT = 8_000;

/** Asks each of `to` with `tell`, all at once, and waits for all of them `wait` at most. Says how many went in time. */
export async function askAll(to: string[], tell: (identity: string) => Promise<void>, wait = ERASE_WAIT): Promise<number> {
  if (to.length === 0) return 0;
  let went = 0;
  const all = Promise.all(to.map((identity) => tell(identity).then(() => void went++, () => undefined)));
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([all, new Promise<void>((resolve) => (timer = setTimeout(resolve, wait)))]);
  clearTimeout(timer);
  return went;
}
