// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { cleanName, isRelay, isRelayKey } from '../lock/e2e-data';
import { isReactionEmoji } from '../lock/history';
import type { FileOffer } from './attachments';
import { readOffer } from './attachments';
import { fromBase64Url, toBase64Url, utf8Decode, utf8Encode } from './crypto';
import { t } from './i18n';

// What the wall says as it travels (docs/channels.md): posts, and what is said about them. The same
// items go between a channel and each of its readers, in a conversation of the two (lib/channels.ts),
// and between contacts, in their chat's own conversation (lib/people-posts.ts). Each is read back
// checked, as what comes from someone with a channel's link may be anything.

/** The longest text of a post, in characters. */
export const MAX_POST_TEXT = 4000;
/** The most photos and files of a post. */
export const MAX_POST_FILES = 10;
/** The longest reply under a post, in characters. */
export const MAX_SAY_TEXT = 1000;
/** The longest description of a channel, in characters. */
export const MAX_ABOUT = 300;
/** The longest picture of a channel, base64 letters: a small square JPEG (lib/channel-picture.ts). */
export const MAX_PICTURE = 9000;
/** Post ids one item says at most. */
export const MAX_IDS = 50;
/** The most bytes an item takes: what the core's largest padding holds (crates/erevos-core, padding.rs). */
export const MOST_ITEM = 16000;
/** The same in a chat's own message, which says more beside it: newer keys, a list of devices. */
export const MOST_CHAT_ITEM = 11000;

const LINK = 'erevos://channel?';

/** Where packets for a queue go: its relay, that relay's key (base64url, '' for none), the queue's sender id (hex) and the key they are sealed to (base64url). */
export type Desk = { relay: string; relayKey: string; sender: string; key: string };

/** A private channel as its link says it: its public keys, the door requests go to, its name, and whether its owner lets each in. */
export type ChannelLink = { bundle: string; door: Desk; name: string; asks: boolean };

/** What a channel says of itself. `replies`: readers may write under its posts; `old`: newcomers get its last posts. */
export type ChannelAbout = { name: string; about: string; picture: string; replies: boolean };

export type WallItem =
  // To a channel: asks to read it. `proof` is said again by one who starts anew, also from a new queue (Channels.anew).
  | { t: 'join'; name: string; at: Desk; proof: string; anew?: true }
  // A reader's answer to the channel, as it lets them in, or changes what it says of itself.
  | { t: 'hi'; about: ChannelAbout; desk: Desk }
  | { t: 'no' | 'full' | 'end' | 'bye' }
  | { t: 'post'; id: string; at: number; text: string; files: FileOffer[]; edited?: number; until?: number; old?: true }
  | { t: 'gone'; id: string }
  | { t: 'seen' | 'got'; ids: string[] }
  | { t: 'react'; id: string; emoji: string }
  | { t: 'say'; id: string; say: string; at: number; text: string };

const isHex = (v: unknown, length: number): v is string => typeof v === 'string' && v.length === length && /^[0-9a-f]*$/.test(v);
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
/** A post's id, and a reply's. */
export const isPostId = (v: unknown): v is string => isHex(v, 32);
/** A channel's picture: a small JPEG, base64. */
export const isPicture = (v: unknown): v is string => typeof v === 'string' && v.length <= MAX_PICTURE && /^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(v);

// Text without the marks that turn what follows around, or that no one sees.
function cleanText(text: unknown, most: number): string {
  if (typeof text !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  const clean = text.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ');
  return [...clean].slice(0, most).join('').trim();
}
export const cleanPost = (text: unknown): string => cleanText(text, MAX_POST_TEXT);
export const cleanSay = (text: unknown): string => cleanText(text, MAX_SAY_TEXT);
export const cleanAbout = (text: unknown): string => cleanText(text, MAX_ABOUT);

export function checkedDesk(value: unknown): Desk | null {
  const v = (value ?? {}) as Partial<Record<keyof Desk, unknown>>;
  if (!isRelay(v.relay) || !isHex(v.sender, 48) || !isRelayKey(v.key) || !(v.relayKey === '' || isRelayKey(v.relayKey))) return null;
  return { relay: v.relay, relayKey: v.relayKey, sender: v.sender, key: v.key };
}

const deskOut = (d: Desk) => ({ relay: d.relay, relayKey: d.relayKey, sender: d.sender, key: d.key });

export function checkedChannelAbout(value: unknown): ChannelAbout | null {
  const v = (value ?? {}) as Partial<Record<keyof ChannelAbout, unknown>>;
  const name = typeof v.name === 'string' ? cleanName(v.name) : '';
  if (!name) return null;
  return { name, about: cleanAbout(v.about), picture: isPicture(v.picture) ? v.picture : '', replies: v.replies === true };
}

/** An item as it goes. Throws when it is larger than a message takes: the small previews of its photos go first. */
export function encodeItem(item: WallItem, most = MOST_ITEM): Uint8Array {
  return utf8Encode(JSON.stringify({ v: 1, ...fitted(item, most) }));
}

/** The item as it fits in `most` bytes: without the small previews of its photos when it would not with them. Throws when it still does not. */
export function fitted(item: WallItem, most = MOST_ITEM): WallItem {
  if (utf8Encode(JSON.stringify({ v: 1, ...item })).length <= most) return item;
  if (item.t === 'post' && item.files.some((f) => f.tb)) return fitted({ ...item, files: item.files.map(({ tb: _tb, ...f }) => f) }, most);
  throw new Error(t('That is too much for one post. Take out some of its text or files.'));
}

/** Reads an item, from its JSON value or its bytes. Null when it is not one this Erevos knows. */
export function decodeItem(value: unknown): WallItem | null {
  let v: Record<string, unknown>;
  try {
    v = (value instanceof Uint8Array ? JSON.parse(utf8Decode(value)) : value) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!v || typeof v !== 'object' || v.v !== 1) return null;
  switch (v.t) {
    case 'join': {
      const at = checkedDesk(v.at);
      return at && isHex(v.proof, 32) ? { t: 'join', name: typeof v.name === 'string' ? cleanName(v.name) : '', at, proof: v.proof, ...(v.anew === true ? { anew: true as const } : {}) } : null;
    }
    case 'hi': {
      const about = checkedChannelAbout(v.about);
      const desk = checkedDesk(v.desk);
      return about && desk ? { t: 'hi', about, desk } : null;
    }
    case 'no':
    case 'full':
    case 'end':
    case 'bye':
      return { t: v.t };
    case 'post': {
      if (!isPostId(v.id) || !isTime(v.at) || !Array.isArray(v.files)) return null;
      const files = v.files.slice(0, MAX_POST_FILES).map((f) => readOffer(f)).filter((f): f is FileOffer => f !== null && f.via === undefined);
      const text = cleanPost(v.text);
      if (!text && files.length === 0) return null;
      return { t: 'post', id: v.id, at: v.at, text, files, ...(isTime(v.edited) ? { edited: v.edited } : {}), ...(isTime(v.until) ? { until: v.until } : {}), ...(v.old === true ? { old: true as const } : {}) };
    }
    case 'gone':
      return isPostId(v.id) ? { t: 'gone', id: v.id } : null;
    case 'seen':
    case 'got':
      return Array.isArray(v.ids) ? { t: v.t, ids: v.ids.filter(isPostId).slice(0, MAX_IDS) } : null;
    case 'react':
      return isPostId(v.id) && (v.emoji === '' || isReactionEmoji(v.emoji)) ? { t: 'react', id: v.id, emoji: v.emoji } : null;
    case 'say': {
      const text = cleanSay(v.text);
      return isPostId(v.id) && isPostId(v.say) && isTime(v.at) && text ? { t: 'say', id: v.id, say: v.say, at: v.at, text } : null;
    }
    default:
      return null;
  }
}

/** A private channel's link: what its QR code holds too. */
export function channelLink(link: ChannelLink): string {
  const { door } = link;
  const rk = door.relayKey ? `&rk=${door.relayKey}` : '';
  return `${LINK}d=${door.sender}&relay=${encodeURIComponent(door.relay)}${rk}&k=${door.key}${link.asks ? '&a=1' : ''}&n=${encodeURIComponent(link.name)}&b=${link.bundle}`;
}

/** Checks the parts of a channel's link: null when one is missing or not what Erevos makes. */
export function checkChannelLink(f: Record<string, unknown>): ChannelLink | null {
  const door = checkedDesk({ relay: f.relay, relayKey: f.rk ?? '', sender: f.d, key: f.k });
  if (!door || typeof f.b !== 'string' || !/^[A-Za-z0-9_-]{1000,4096}$/.test(f.b)) return null;
  return { bundle: f.b, door, name: typeof f.n === 'string' ? cleanName(f.n) : '', asks: f.a === '1' };
}

// What a channel's link says, by name. Null if the text is not one.
function linkFields(text: string): Record<string, string> | null {
  const clean = text.trim();
  if (!clean.toLowerCase().startsWith(LINK)) return null;
  const fields: Record<string, string> = {};
  for (const pair of clean.slice(LINK.length).split('&')) {
    const at = pair.indexOf('=');
    if (at < 0) continue;
    try {
      fields[pair.slice(0, at)] = decodeURIComponent(pair.slice(at + 1).replace(/\+/g, ' '));
    } catch {
      return null;
    }
  }
  return fields;
}

/** Reads a private channel's link. Null if the text is not one. */
export function parseChannelLink(text: string): ChannelLink | null {
  const fields = linkFields(text);
  return fields && checkChannelLink(fields);
}

/** A public channel's link: its id, which is the hash of its keys, and the relay it is on. */
export type PublicLink = { id: string; relay: string; relayKey: string; name: string };

export function publicLink(link: PublicLink): string {
  return `${LINK}p=${link.id}&relay=${encodeURIComponent(link.relay)}${link.relayKey ? `&rk=${link.relayKey}` : ''}&n=${encodeURIComponent(link.name)}`;
}

/** Checks the parts of a public channel's link: null when one is missing or not what Erevos makes. */
export function checkPublicLink(f: Record<string, unknown>): PublicLink | null {
  if (!isHex(f.p, 64) || !isRelay(f.relay) || !(f.rk === undefined || f.rk === '' || isRelayKey(f.rk))) return null;
  return { id: f.p, relay: f.relay, relayKey: f.rk ?? '', name: typeof f.n === 'string' ? cleanName(f.n) : '' };
}

export const parsePublicLink = (text: string): PublicLink | null => {
  const fields = linkFields(text);
  return fields && checkPublicLink(fields);
};

export const deskOf = (d: { relay: string; relayKey: string; sender: string; key: string }): Desk => deskOut(d);
export const bundleText = (bundle: Uint8Array): string => toBase64Url(bundle);
export const bundleBytes = (link: ChannelLink): Uint8Array => fromBase64Url(link.bundle);
