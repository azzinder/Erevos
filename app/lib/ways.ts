// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { plural, t } from './i18n';
import type { LoraStatus } from './lora';
import type { TorWay } from './relay';

// The Ways screen (app/ways.tsx): each way the open space's messages go out by, one card each,
// with how it is now in a sentence, a short figure, and a line under it, full when the way works,
// faint when it is on but reaches no one now, and dashed when it is off, and who it reaches by
// name, where it knows them; above them, in a word, whether messages go, wait or have no way at all,
// what to do first when something keeps them, and how many of the space's own messages wait to go.
// Only the space's: never its hidden chats, nor whether it has any, nor any of their contacts.
// Self-contained on purpose (but for i18n), so it runs under plain Node for checks.

export type WayId = 'relay' | 'nostr' | 'nearby' | 'lora' | 'sms' | 'tor';

/** How a way's line shows: it works, it is on and reaches no one now, or it is off. */
export type WayLook = 'up' | 'trying' | 'off';

/** `who`: the space's contacts it reaches now, or is on for, by name ('' when none). */
export type Way = { id: WayId; title: string; line: string; figure: string; look: WayLook; href: string; who: string };

/** How the space's messages go now, in a word: a way takes them; none does yet, as the server was not
 *  asked yet in this run or Tor is starting; they wait for one that is on and tries; or none is on at all. */
export type WaysState = 'sends' | 'starts' | 'waits' | 'none';

/** What to do first about what keeps messages from going, and the screen where it is done. */
export type WaysStep = { text: string; button: string; href: string };

/** What the screen knows of each way now; null for a way this device does not have. */
export type WaysInput = {
  /** The space's relay: its address ('' with none), when it last answered and when it could not be reached (0 for never), its home relay's address, and whether sends go through a second relay. */
  relay: { url: string; answered: number; failed: number; spare: string; via: boolean };
  /** Whether the space's texts go through Nostr, on how many relays, and on how many of them it reads now. */
  nostr: { on: boolean; relays: number; reading: number } | null;
  /** Phones nearby linked now, which ways it looks on, how many messages of others it carries, and the
   *  names of the space's contacts heard on one of them now (lib/nearby.ts isNear). */
  nearby: { phones: number; bluetooth: boolean; lan: boolean; direct: boolean; carried: number; near: string[] } | null;
  /** The LoRa radio: whether one is set, how its link is, and its name. */
  lora: { set: boolean; status: LoraStatus; name: string } | null;
  /** SMS as the last way: whether Erevos is the SMS app, and the names of the contacts it is on for
   *  (for all, or for them one by one: lib/sms-link.ts smsWayOn) that have a number linked, and of
   *  those that have none, whom it cannot reach. */
  /** For whom SMS is on: ready (`on`), with no number linked (`noNumber`), and those whose phone
   *  said Erevos is not its SMS app (`notApp`). */
  sms: { app: boolean; on: string[]; noNumber: string[]; notApp?: string[] } | null;
  /** Which of the space's requests go through Tor, and whether Tor is ready. */
  tor: { way: TorWay; ready: boolean } | null;
};

/** A relay's address as shown: without its scheme, path or port. */
export function hostOf(url: string): string {
  return url
    .trim()
    .replace(/^[a-z]+:\/\//i, '')
    .replace(/[/?#].*$/, '')
    .replace(/:\d+$/, '');
}

function relayWay({ url, answered, failed, spare, via }: WaysInput['relay']): Way {
  const base = { id: 'relay' as const, title: t('Server'), href: '/chat?setup=relay', who: '' };
  if (!url.trim()) return { ...base, line: t('No server yet. Contacts reach you only nearby or through Nostr.'), figure: t('none'), look: 'off' };
  const figure = hostOf(url);
  const more = [spare.trim() ? t('Home server: {host}.', { host: hostOf(spare) }) : '', via ? t('Sends go through a second server first.') : ''].filter(Boolean).join(' ');
  const with_ = (line: string) => (more ? `${line} ${more}` : line);
  if (answered > 0 && answered >= failed) return { ...base, line: with_(t('It answers.')), figure, look: 'up' };
  if (failed > 0) return { ...base, line: with_(t('It cannot be reached now. Erevos tries again by itself.')), figure, look: 'trying' };
  return { ...base, line: with_(t('Not asked yet in this run.')), figure, look: 'trying' };
}

function nostrWay({ on, relays, reading }: NonNullable<WaysInput['nostr']>): Way {
  const base = { id: 'nostr' as const, title: 'Nostr', href: '/nostr', who: '' };
  if (!on || relays === 0) return { ...base, line: t('Off: your texts do not go through Nostr.'), figure: t('off'), look: 'off' };
  const figure = `${reading}/${relays}`;
  if (reading === 0) return { ...base, line: t('None of its servers answers now.'), figure, look: 'trying' };
  return { ...base, line: plural(relays, '{reading} of {n} Nostr server answers.', '{reading} of {n} Nostr servers answer.', { reading }), figure, look: 'up' };
}

function nearbyWay({ phones, bluetooth, lan, direct, carried, near }: NonNullable<WaysInput['nearby']>): Way {
  // Those of the space's contacts heard on a phone nearby that is still linked; others are counted only.
  const who = near.length > 0 ? t('Near now: {names}.', { names: namesOf(near) }) : '';
  const base = { id: 'nearby' as const, title: t('Nearby'), href: '/chat?setup=nearby', who };
  const on = [bluetooth ? 'Bluetooth' : '', lan ? t('the same Wi-Fi') : '', direct ? 'Wi-Fi Direct' : ''].filter(Boolean);
  const carries = carried > 0 ? ` ${plural(carried, 'You carry {n} encrypted message of others.', 'You carry {n} encrypted messages of others.')}` : '';
  if (on.length === 0) return { ...base, line: `${t('It looks for no phone nearby.')}${carries}`, figure: t('off'), look: 'off' };
  const looks = t('Looks for phones by {ways}.', { ways: on.join(', ') });
  const figure = plural(phones, '{n} phone', '{n} phones');
  if (phones === 0) return { ...base, line: `${looks} ${t('No phone with Erevos is near now.')}${carries}`, figure, look: 'trying' };
  return { ...base, line: `${looks}${carries}`, figure, look: 'up' };
}

function loraWay({ set, status, name }: NonNullable<WaysInput['lora']>): Way {
  const base = { id: 'lora' as const, title: 'LoRa', href: '/lora', who: '' };
  if (!set || status === 'off') return { ...base, line: t('No radio set.'), figure: t('off'), look: 'off' };
  if (status === 'up') return { ...base, line: t('Linked to {name}. Texts only.', { name }), figure: t('linked'), look: 'up' };
  if (status === 'down') return { ...base, line: t('The radio is not linked. Erevos tries again by itself.'), figure: t('not linked'), look: 'trying' };
  return { ...base, line: t('Linking to the radio…'), figure: '…', look: 'trying' };
}

function smsWay({ app, on, noNumber, notApp = [] }: NonNullable<WaysInput['sms']>): Way {
  const base = { id: 'sms' as const, title: 'SMS', href: '/sms-settings?part=last' };
  // On for them, but with no number to send to: linked from an SMS conversation with their number
  // (app/sms.tsx), or given by their phone once its owner says yes there (lib/e2e.ts `pn`).
  const missing = noNumber.length > 0 ? t('No number linked for {names}, so SMS does not reach them. Link one from an SMS conversation with their number, or ask them to give it, under Settings → SMS when nothing else works.', { names: namesOf(noNumber) }) : '';
  // Their phone said Erevos is not its SMS app: nothing sent by SMS reaches them until it is.
  const notTheirs = notApp.length > 0 ? t('Erevos is not the SMS app on the phone of {names}, so SMS does not reach them yet.', { names: namesOf(notApp) }) : '';
  const more = [notTheirs, missing].filter(Boolean).join(' ');
  if (!app) return { ...base, line: t('Erevos is not the SMS app, so nothing goes by SMS.'), figure: t('off'), look: 'off', who: '' };
  if (on.length === 0) return { ...base, line: more || t('Off for every contact.'), figure: t('off'), look: 'off', who: '' };
  // Ready on this phone; theirs must take SMS with Erevos too, which this phone knows only once they say.
  const who = plural(on.length, 'Ready for {names}. Their phone needs Erevos as its SMS app too.', 'Ready for {names}. Their phones need Erevos as their SMS app too.', { names: namesOf(on) });
  return {
    ...base,
    line: t('Texts only, encrypted, when nothing else takes them. The phone company sees who wrote to whom.'),
    figure: plural(on.length, '{n} contact', '{n} contacts'),
    look: 'up',
    who: more ? `${who} ${more}` : who,
  };
}

function torWay({ way, ready }: NonNullable<WaysInput['tor']>): Way {
  const base = { id: 'tor' as const, title: 'Tor', href: '/tor', who: '' };
  if (way === 'off') return { ...base, line: t('Off: the servers see your IP address.'), figure: t('off'), look: 'off' };
  const what = way === 'all' ? t('Everything goes through Tor.') : t('Your messages go through Tor.');
  if (!ready) return { ...base, line: `${what} ${t('Tor is starting…')}`, figure: '…', look: 'trying' };
  return { ...base, line: what, figure: t('on'), look: 'up' };
}

// Tor is on and not ready yet: the server cannot be reached through it meanwhile, as the Tor card says.
const torStarting = (input: WaysInput) => !!input.tor && input.tor.way !== 'off' && !input.tor.ready;

// What to do first, the most pressing first: no server, while nothing else takes messages (with
// none, on purpose, Nostr or the phones nearby may); a server that cannot be reached, unless Tor
// is still starting; SMS turned on while Erevos is not the SMS app, so it silently takes nothing.
function firstStep(input: WaysInput, state: WaysState): WaysStep | null {
  const { url, answered, failed } = input.relay;
  if (!url.trim()) {
    if (state === 'sends') return smsStep(input);
    return { text: t('Set a server, so that messages go to contacts far away too.'), button: t('Set a server'), href: '/chat?setup=relay' };
  }
  if (failed > 0 && failed > answered && !torStarting(input)) {
    return { text: t('The server does not answer. Check that the phone has internet; if it has, the server may be down for a while. Erevos tries again by itself.'), button: t('Server settings'), href: '/chat?setup=relay' };
  }
  return smsStep(input);
}

function smsStep(input: WaysInput): WaysStep | null {
  if (!input.sms || input.sms.app || (input.sms.on.length === 0 && input.sms.noNumber.length === 0)) return null;
  return { text: t('SMS is turned on, but Erevos is not the SMS app, so nothing goes by SMS.'), button: t('Make Erevos the SMS app'), href: '/sms-settings' };
}

/**
 * The ways out, in order, with the sentence above them and how many of the space's own messages
 * wait to go; and above all, whether messages go now in a word (`state`, `word`), and what to do
 * first when something keeps them (`first`).
 */
export function waysNow(input: WaysInput, waiting: number): { lead: string; waiting: string; ways: Way[]; state: WaysState; word: string; first: WaysStep | null } {
  const ways: Way[] = [relayWay(input.relay)];
  if (input.nostr) ways.push(nostrWay(input.nostr));
  if (input.nearby) ways.push(nearbyWay(input.nearby));
  if (input.lora) ways.push(loraWay(input.lora));
  if (input.sms) ways.push(smsWay(input.sms));
  if (input.tor) ways.push(torWay(input.tor));
  // Tor is no way out of its own: it covers the relay and Nostr.
  const out = ways.filter((way) => way.id !== 'tor' && way.look === 'up').map((way) => way.title);
  const lead = out.length === 0 ? t('Nothing takes messages now. They wait, and go by themselves once a way opens.') : t('Messages go out by {ways}.', { ways: listOf(out) });
  const left = waiting > 0 ? plural(waiting, '{n} of your messages waits to go.', '{n} of your messages wait to go.') : t('Nothing of yours waits to go.');
  const { url, answered, failed } = input.relay;
  const starts = (!!url.trim() && answered === 0 && failed === 0) || torStarting(input);
  const state: WaysState = out.length > 0 ? 'sends' : starts ? 'starts' : ways.some((way) => way.id !== 'tor' && way.look === 'trying') ? 'waits' : 'none';
  const word = { sends: t('Sending'), starts: t('Connecting…'), waits: t('Waiting'), none: t('No connection') }[state];
  return { lead, waiting: left, ways, state, word, first: firstStep(input, state) };
}

// "a", "a and b", "a, b and c", in the language shown.
function listOf(items: string[]): string {
  if (items.length < 2) return items.join('');
  return t('{some} and {last}', { some: items.slice(0, -1).join(', '), last: items[items.length - 1] });
}

// How many names a card gives before it counts the rest.
const MOST_NAMES = 3;

// Names as listOf gives them, a few at most: "a, b, c and 2 more".
function namesOf(names: string[]): string {
  if (names.length <= MOST_NAMES + 1) return listOf(names);
  return t('{names} and {n} more', { names: names.slice(0, MOST_NAMES).join(', '), n: String(names.length - MOST_NAMES) });
}

/**
 * What goes out of the space now, for the banner on home (components/goes-banner.tsx): everything,
 * as the server answers; only texts, as it cannot be reached and another way still takes them
 * (Nostr, the phones nearby, LoRa, SMS: `by`, in words), while photos, files and voice messages
 * wait for it, as only texts go another way while a server is between the two; or nothing. Null
 * while it is not known: no server, or none asked yet in this run.
 */
export type Goes = 'all' | 'texts' | 'none';

export function whatGoes(input: WaysInput): { goes: Goes; by: string } | null {
  const { url, answered, failed } = input.relay;
  if (!url.trim()) return null;
  if (answered > 0 && answered >= failed) return { goes: 'all', by: '' };
  if (failed === 0) return null;
  const by = waysNow(input, 0)
    .ways.filter((way) => way.id !== 'relay' && way.id !== 'tor' && way.look === 'up')
    .map((way) => way.title);
  return by.length > 0 ? { goes: 'texts', by: listOf(by) } : { goes: 'none', by: '' };
}

/** What the banner shows: that only texts go, that nothing does, that everything goes again, or nothing. */
export type GoesShown = 'texts' | 'none' | 'back' | null;

/** The banner as it stands: what went out when last read, since when the server is out of reach (0 while it is not), what it shows, and since when. */
export type GoesBanner = { goes: Goes | null; down: number; shown: GoesShown; shownAt: number };

export const NO_GOES_BANNER: GoesBanner = { goes: null, down: 0, shown: null, shownAt: 0 };

/** How long the server stays out of reach before the banner says so, and how long it then says that everything goes again, milliseconds. */
export const GOES_STEADY_MS = 20_000;
export const GOES_BACK_MS = 10_000;

const isOut = (goes: Goes | null): goes is 'texts' | 'none' => goes === 'texts' || goes === 'none';
const warns = (shown: GoesShown) => shown === 'texts' || shown === 'none';

/**
 * The banner once what goes (whatGoes) was read at `now`. It warns once the server stayed out of
 * reach GOES_STEADY_MS, so a moment's trouble, as when the phone changes network, shows nothing;
 * from then on it follows what goes at once. When the server answers again after it warned, it
 * says that everything goes again, for GOES_BACK_MS. Not known (no server, or not asked yet), it
 * shows nothing.
 */
export function nextGoesBanner(was: GoesBanner, goes: Goes | null, now: number): GoesBanner {
  const down = isOut(goes) ? (isOut(was.goes) ? was.down : now) : 0;
  const back = was.shown === 'back' && now - was.shownAt < GOES_BACK_MS;
  if (isOut(goes)) {
    if (warns(was.shown) || now - down >= GOES_STEADY_MS) return { goes, down, shown: goes, shownAt: was.shown === goes ? was.shownAt : now };
    return { goes, down, shown: back ? 'back' : null, shownAt: back ? was.shownAt : 0 };
  }
  if (goes === 'all' && warns(was.shown)) return { goes, down, shown: 'back', shownAt: now };
  if (goes === 'all' && back) return { goes, down, shown: 'back', shownAt: was.shownAt };
  return { goes, down, shown: null, shownAt: 0 };
}

/** When the banner changes next by itself, as its time comes, with nothing read anew; null when it does not. */
export function goesBannerChanges(banner: GoesBanner): number | null {
  const times: number[] = [];
  if (isOut(banner.goes) && banner.shown !== banner.goes) times.push(banner.down + GOES_STEADY_MS);
  if (banner.shown === 'back') times.push(banner.shownAt + GOES_BACK_MS);
  return times.length > 0 ? Math.min(...times) : null;
}
