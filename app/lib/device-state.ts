// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { mark, plural, t } from './i18n';

// My devices (his card 12-13, erevos-ui-preview/my-devices): what is the same on a linked device, by
// kind, in a word and a tone, from what the phone truly knows. «The same» only once the device said
// it has all the phone sealed for it, with nothing sealed since (lib/devices.ts, `here` with `p` and
// `had`); a device from before, which never says, shows what went, never that it is the same.

/** What a linked device is told of, one line each on its page. */
export type ShareKind = 'chats' | 'contacts' | 'files' | 'settings' | 'accounts' | 'sms' | 'collection';

/** ok: the same, said by the device; coming: on its way, with how far; waits: sent or waiting, not
 *  said yet; warn: something did not go; off: does not go to this device; info: only words, of
 *  what is not the phone's to send (Erevos+'s accounts), which counts for nothing in the whole. */
export type ShareTone = 'ok' | 'coming' | 'waits' | 'warn' | 'off' | 'info';

export type ShareState = { kind: ShareKind; tone: ShareTone; words: string };

/** What the phone knows of one linked device (lib/devices.ts DeviceInfo). */
export type DeviceNow = {
  linked: boolean;
  heard: number;
  history: { done: number } | null;
  same: number;
  waits: number;
  behind: number;
  /** Behind because its outbox was full (something did not go), not only away (closed for a while). */
  full: boolean;
  files: number;
};

/** How long a device may go unheard and still be called open: more than its beat (BEAT_EVERY, 30 min). */
export const OPEN_FOR = 45 * 60_000;

export type DeviceMood = 'open' | 'closed' | 'linking' | 'problem';

export const SHARE_NAMES: Record<ShareKind, string> = {
  chats: mark('Chats and groups'),
  contacts: mark('Contacts'),
  files: mark('Photos and files'),
  settings: mark('Settings'),
  accounts: mark('Network accounts'),
  sms: mark('SMS'),
  collection: mark('Collection'),
};

/** Short names for the dots under a device's card. */
export const SHARE_SHORT: Record<ShareKind, string> = {
  chats: mark('Chats'),
  contacts: mark('Contacts'),
  files: mark('Files'),
  settings: mark('Settings'),
  accounts: mark('Accounts'),
  sms: mark('SMS'),
  collection: mark('Collection'),
};

/** The time, with the day before it when not today (FABLE! ν1: «14:05» from two days ago read as today). */
export function clockOf(ms: number, now = Date.now()): string {
  const at = new Date(ms);
  const time = at.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  if (at.toDateString() === new Date(now).toDateString()) return time;
  return `${at.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} ${time}`;
}

/** Open (heard lately), closed, still being linked, or behind (its outbox was full). */
export function moodOf(device: DeviceNow, now: number): DeviceMood {
  if (!device.linked) return 'linking';
  // Full is a problem; only away (closed a while) is how a laptop is every night, and it is closed.
  if (device.behind > 0) return device.full ? 'problem' : 'closed';
  return device.heard > 0 && now - device.heard < OPEN_FOR ? 'open' : 'closed';
}

/** What went over the link to it, by what the phone knows: the same, on its way, or behind. */
function linkState(kind: ShareKind, device: DeviceNow): ShareState {
  if (!device.linked) return { kind, tone: 'waits', words: t('Waits for the link') };
  if (device.behind > 0 && device.full) return { kind, tone: 'warn', words: t('Behind since {time}: it gets what is new once it is on', { time: clockOf(device.behind) }) };
  if (device.behind > 0) return { kind, tone: 'waits', words: t('It gets what is new once it opens') };
  if (device.same > 0) return { kind, tone: 'ok', words: t('The same · {time}', { time: clockOf(device.same) }) };
  if (device.waits > 0) return { kind, tone: 'waits', words: t('Waiting for the server') };
  return { kind, tone: 'waits', words: t('Sent, not confirmed yet') };
}

/**
 * Each kind on a linked device's page, on the phone. `settings`: the settings go to the devices
 * (lib/sync/settings.ts); `sms`, `collection`: null where this edition or space has none;
 * `accounts`: Erevos+ only, where its Matrix, XMPP and Nostr accounts go.
 */
export function sharesOf(device: DeviceNow, opts: { settings: boolean; sms: boolean | null; collection: boolean | null; accounts: boolean }): ShareState[] {
  const link = (kind: ShareKind) => linkState(kind, device);
  const chats: ShareState = device.history && device.linked ? { kind: 'chats', tone: 'coming', words: t('Coming · {n} so far', { n: device.history.done }) } : link('chats');
  const files: ShareState =
    device.files > 0 && device.linked && device.behind === 0
      ? { kind: 'files', tone: 'waits', words: plural(device.files, '{n} waits for it to take it', '{n} wait for it to take them') }
      : link('files');
  const list: ShareState[] = [chats, link('contacts'), files, opts.settings ? link('settings') : { kind: 'settings', tone: 'off', words: t('Not sent to this device') }];
  if (opts.accounts) list.push({ kind: 'accounts', tone: 'info', words: t('Matrix, XMPP and Nostr go from here; Telegram, Signal, Messenger and Session sign in on the device itself') });
  if (opts.sms !== null) list.push(opts.sms ? { ...link('sms'), kind: 'sms' } : { kind: 'sms', tone: 'off', words: t('Not sent to this device') });
  if (opts.collection !== null) list.push(opts.collection ? { ...link('collection'), kind: 'collection' } : { kind: 'collection', tone: 'off', words: t('Not sent to this device') });
  return list;
}

/** The one word on a device's card: all the same, what is missing, closed since when, or linking. */
export function overallOf(device: DeviceNow, shares: ShareState[], now: number): { tone: ShareTone; words: string } {
  const mood = moodOf(device, now);
  if (mood === 'linking') return { tone: 'coming', words: t('Linking…') };
  const warn = shares.filter((s) => s.tone === 'warn');
  if (warn.length > 0) return { tone: 'warn', words: t('Missing: {what}', { what: warn.map((s) => t(SHARE_SHORT[s.kind]).toLowerCase()).join(', ') }) };
  if (shares.some((s) => s.tone === 'coming')) return { tone: 'coming', words: t('Bringing over…') };
  const going = shares.filter((s) => s.tone !== 'off' && s.tone !== 'info');
  if (going.length > 0 && going.every((s) => s.tone === 'ok')) return { tone: 'ok', words: t('All the same') };
  if (mood === 'closed' && device.heard > 0) return { tone: 'off', words: t('Closed since {time}', { time: clockOf(device.heard, now) }) };
  return { tone: 'waits', words: t('Not confirmed yet') };
}
