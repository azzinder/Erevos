// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { StoreKey } from '../lib/store-key';
import { cleanAbout, isPicture } from '../lib/wall-items';
import { cleanName, isRelay, isRelayKey } from './e2e-data';
import { MAX_FOLLOWS, MAX_OWN } from './channels-data';
import { sealedFile, type Holder } from './sealed-file';

// What a space keeps of public channels (lib/public-channels.ts, docs/channels.md): those made here,
// each with an account whose keys sign what it says, and those followed, each with how far it was
// read. Their posts are on the wall (lock/wall-data.ts), as those of private ones. Kept sealed in FILE.

/** What a public channel says of itself. `topic` and `lang`: short codes it is found by, '' for none. */
export type PublicAbout = { name: string; about: string; picture: string; topic: string; lang: string };

export type OwnPublic = PublicAbout & {
  /** The hash of its keys, hex. */
  id: string;
  /** Its account, as the vault sealed it or as bytes, base64. */
  account: string;
  /** Its public keys, base64. */
  keys: string;
  relay: string;
  relayKey: string;
  at: number;
  /** When what it says of itself last changed, as its signature says. */
  rev: number;
  /** When the relay last took that. 0 before the first time. */
  said: number;
  /** Roughly how many read it in a day, as the relay said then. */
  readers: number;
  /** What is still to go to the relay, oldest first: `head`, and posts written or changed (`p`) and deleted (`g`), with their ids. */
  due: string[];
  /** Whoever runs the relay took it off. */
  removed?: true;
  /** Deleted here, when: kept until the relay was told. */
  ended?: number;
};

export type FollowPublic = PublicAbout & {
  id: string;
  keys: string;
  relay: string;
  relayKey: string;
  at: number;
  rev: number;
  /** When what it says of itself was last asked for. */
  asked: number;
  /** The relay's numbers of the last post read from it, and of the oldest. */
  after: number;
  first: number;
  /** There are older posts on the relay than those here. */
  older: boolean;
  /** Its posts were read once: what comes after is new. */
  begun: boolean;
  state: 'in' | 'gone' | 'removed';
  /** Each post of it makes a notice. */
  notify: boolean;
  /** The number that counts this phone among its readers for a day, drawn for that day alone. */
  mark: { day: number; n: string };
};

export type PublicChannelsData = { own: OwnPublic[]; follows: FollowPublic[] };
export const EMPTY_PUBLIC: PublicChannelsData = { own: [], follows: [] };

export const FILE = 'erevos-public-channels';
const BLOCK = 16 * 1024;

const isText = (v: unknown): v is string => typeof v === 'string';
const isBase64 = (v: unknown): v is string => isText(v) && /^[A-Za-z0-9+/]+={0,2}$/.test(v);
const isHex = (v: unknown, length: number): v is string => isText(v) && v.length === length && /^[0-9a-f]*$/.test(v);
const count = (v: unknown): number => (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : 0);
const code = (v: unknown): string => (isText(v) && /^[a-z]{1,12}$/.test(v) ? v : '');
const list = <T>(items: unknown, check: (item: unknown) => T | null, max: number): T[] =>
  (Array.isArray(items) ? items.map(check).filter((item): item is T => item !== null) : []).slice(0, max);

/** What a public channel says of itself, checked: null without a name. */
export function checkedPublicAbout(value: unknown): PublicAbout | null {
  const v = (value ?? {}) as Partial<Record<keyof PublicAbout, unknown>>;
  const name = isText(v.name) ? cleanName(v.name) : '';
  return name ? { name, about: cleanAbout(v.about), picture: isPicture(v.picture) ? v.picture : '', topic: code(v.topic), lang: code(v.lang) } : null;
}

function checkedOwn(value: unknown): OwnPublic | null {
  const v = (value ?? {}) as Partial<Record<keyof OwnPublic, unknown>>;
  const about = checkedPublicAbout(v);
  if (!about || !isHex(v.id, 64) || !isBase64(v.account) || !isBase64(v.keys) || !isRelay(v.relay)) return null;
  return {
    ...about,
    id: v.id,
    account: v.account,
    keys: v.keys,
    relay: v.relay,
    relayKey: isRelayKey(v.relayKey) ? v.relayKey : '',
    at: count(v.at),
    rev: count(v.rev),
    said: count(v.said),
    readers: count(v.readers),
    due: Array.isArray(v.due) ? v.due.filter((d): d is string => isText(d) && /^(head|[pg][0-9a-f]{32})$/.test(d)) : [],
    ...(v.removed === true ? { removed: true as const } : {}),
    ...(count(v.ended) ? { ended: count(v.ended) } : {}),
  };
}

function checkedFollow(value: unknown): FollowPublic | null {
  const v = (value ?? {}) as Partial<Record<keyof FollowPublic, unknown>>;
  const about = checkedPublicAbout(v);
  if (!about || !isHex(v.id, 64) || !isBase64(v.keys) || !isRelay(v.relay)) return null;
  const mark = (v.mark ?? {}) as { day?: unknown; n?: unknown };
  return {
    ...about,
    id: v.id,
    keys: v.keys,
    relay: v.relay,
    relayKey: isRelayKey(v.relayKey) ? v.relayKey : '',
    at: count(v.at),
    rev: count(v.rev),
    asked: count(v.asked),
    after: count(v.after),
    first: count(v.first),
    older: v.older === true,
    begun: v.begun === true,
    state: v.state === 'gone' || v.state === 'removed' ? v.state : 'in',
    notify: v.notify === true,
    mark: isHex(mark.n, 16) ? { day: count(mark.day), n: mark.n } : { day: 0, n: '' },
  };
}

function checked(value: unknown): PublicChannelsData {
  const v = (value ?? {}) as Partial<Record<keyof PublicChannelsData, unknown>>;
  return { own: list(v.own, checkedOwn, MAX_OWN * 2), follows: list(v.follows, checkedFollow, MAX_FOLLOWS) };
}

const store = sealedFile({ name: FILE, empty: EMPTY_PUBLIC, checked, block: BLOCK });

export const loadPublicChannels = (space: number, key: StoreKey, holder: Holder = 'space') => store.load(holder, space, key);
export const savePublicChannels = (space: number, key: StoreKey, data: PublicChannelsData, holder: Holder = 'space') => store.save(holder, space, key, data);
