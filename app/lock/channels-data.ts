// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { StoreKey } from '../lib/store-key';
import { checkedChannelAbout, checkedDesk, decodeItem, isPostId, type ChannelAbout, type Desk, type WallItem } from '../lib/wall-items';
import { cleanName, isRelay, isRelayKey } from './e2e-data';
import type { DoorKept } from './public-group-data';
import { sealedFile, type Holder } from './sealed-file';

// What a space keeps of its channels (lib/channels.ts, docs/channels.md), beside their posts
// (lock/wall-data.ts): those made here, each with an account of its own, its two queues and its
// readers; those followed, each with a queue and a conversation of its own; and the lists of
// contacts its own posts go to (lib/people-posts.ts). Kept sealed in FILE (sealed-file.ts).

/** A reader of a channel made here. */
export type Reader = {
  /** What names them here, and in the seal of their packets: the sender id of the first queue they said, hex. */
  who: string;
  /** Where they read, and the key packets to them are sealed to. */
  at: Desk;
  /** The name they gave, or ''. */
  name: string;
  since: number;
  /** The conversation with them, base64: empty after a restore, until they start anew (Channels.again). */
  c: string;
  /** What they say again to start anew. */
  proof: string;
  /** What is still to go to them, oldest first (Channels, Due). */
  due: string[];
  /** They wait for the owner's yes. */
  waits?: true;
  /** Packets in a row from them that did not open. */
  bad?: number;
  /** When they were last asked to start anew. */
  nudged?: number;
  /** What names them on packets they write, once it is not `who`: the sender id of the queue they last started from. */
  by?: string;
};

/** A reader whose queue was gone: let back in, as who they were, should they come from a new one with the proof. */
export type PastReader = Pick<Reader, 'who' | 'name' | 'since' | 'proof'>;

export type OwnChannel = ChannelAbout & {
  /** Its identity, hex. */
  id: string;
  /** Its account, as the vault sealed it or as bytes, base64. */
  account: string;
  bundle: string;
  at: number;
  /** Where requests come: the link names it, and a new link has a new one. */
  door: DoorKept;
  /** Where its readers write: they alone are told. */
  desk: DoorKept;
  /** The owner lets each reader in. */
  asks: boolean;
  /** Newcomers get its last posts. */
  old: boolean;
  readers: Reader[];
  /** The latest whose queue was gone. */
  past?: PastReader[];
  /** Deleted here, when: kept until its readers were told (Channels.flush). */
  ended?: number;
};

export type FollowState = 'asking' | 'in' | 'no' | 'full' | 'ended' | 'lost';

export type Follow = ChannelAbout & {
  /** The channel's identity, hex. */
  id: string;
  bundle: string;
  /** This phone's queue for that channel alone. */
  queue: DoorKept;
  /** What names this phone to it: the sender id of the queue it last started from. */
  who: string;
  c: string;
  proof: string;
  /** The name given to it, or ''. */
  as: string;
  state: FollowState;
  /** Where the request went, and then where the channel reads. */
  desk: Desk;
  /** The request, base64, until it is answered: it goes again should it have been lost. */
  ask?: string;
  askedAt: number;
  at: number;
  /** Tells the channel which posts were read. */
  tells: boolean;
  /** Each post of it makes a notice. */
  notify: boolean;
  /** What is still to go to it. */
  out: WallItem[];
  bad?: number;
};

/** A list of contacts, for posts: known on this phone alone. */
export type PeopleList = { id: string; name: string; people: string[] };

export type ChannelsData = {
  own: OwnChannel[];
  follows: Follow[];
  lists: PeopleList[];
  /** Contacts whose posts do not show here: they are not told. */
  muted: string[];
  /** The restore of a backup these were opened after (lock/restored.ts). */
  restore: string;
};

export const EMPTY_CHANNELS: ChannelsData = { own: [], follows: [], lists: [], muted: [], restore: '' };

export const FILE = 'erevos-channels';
const BLOCK = 16 * 1024;

/** The most readers of a private channel: each post goes to each on its own. */
export const MAX_READERS = 100;
export const MAX_PAST = 200;
export const MAX_OWN = 20;
export const MAX_FOLLOWS = 60;
export const MAX_LISTS = 30;
export const MAX_IN_LIST = 200;

const isText = (v: unknown): v is string => typeof v === 'string';
const isBase64 = (v: unknown): v is string => isText(v) && /^[A-Za-z0-9+/]*={0,2}$/.test(v);
const isHex = (v: unknown, length: number): v is string => isText(v) && v.length === length && /^[0-9a-f]*$/.test(v);
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0;
const list = <T>(items: unknown, check: (item: unknown) => T | null, max: number): T[] =>
  (Array.isArray(items) ? items.map(check).filter((item): item is T => item !== null) : []).slice(0, max);

function checkedDoor(value: unknown): DoorKept | null {
  const v = (value ?? {}) as Partial<Record<keyof DoorKept, unknown>>;
  if (!isRelay(v.relay) || !isHex(v.recipient, 48) || !isHex(v.sender, 48) || !isBase64(v.secret) || !isRelayKey(v.key)) return null;
  return { relay: v.relay, recipient: v.recipient, sender: v.sender, relayKey: isRelayKey(v.relayKey) ? v.relayKey : '', secret: v.secret, key: v.key };
}

const isDue = (v: unknown): v is string => isText(v) && /^(hi|no|full|end|[pog][0-9a-f]{32}|s[0-9a-f]{64})$/.test(v);

function checkedReader(value: unknown): Reader | null {
  const v = (value ?? {}) as Partial<Record<keyof Reader, unknown>>;
  const at = checkedDesk(v.at);
  if (!at || !isHex(v.who, 48) || !isBase64(v.c) || !isHex(v.proof, 32)) return null;
  return {
    who: v.who,
    at,
    name: isText(v.name) ? cleanName(v.name) : '',
    since: isTime(v.since) ? v.since : 0,
    c: v.c,
    proof: v.proof,
    due: Array.isArray(v.due) ? v.due.filter(isDue) : [],
    ...(v.waits === true ? { waits: true as const } : {}),
    ...(isCount(v.bad) ? { bad: v.bad } : {}),
    ...(isTime(v.nudged) ? { nudged: v.nudged } : {}),
    ...(isHex(v.by, 48) ? { by: v.by } : {}),
  };
}

function checkedPast(value: unknown): PastReader | null {
  const v = (value ?? {}) as Partial<Record<keyof PastReader, unknown>>;
  return isHex(v.who, 48) && isHex(v.proof, 32) ? { who: v.who, name: isText(v.name) ? cleanName(v.name) : '', since: isTime(v.since) ? v.since : 0, proof: v.proof } : null;
}

function checkedOwn(value: unknown): OwnChannel | null {
  const v = (value ?? {}) as Partial<Record<keyof OwnChannel, unknown>>;
  const about = checkedChannelAbout(v);
  const door = checkedDoor(v.door);
  const desk = checkedDoor(v.desk);
  if (!about || !door || !desk || !isHex(v.id, 64) || !isBase64(v.account) || !isText(v.bundle)) return null;
  return {
    ...about,
    id: v.id,
    account: v.account,
    bundle: v.bundle,
    at: isTime(v.at) ? v.at : 0,
    door,
    desk,
    asks: v.asks === true,
    old: v.old !== false,
    readers: list(v.readers, checkedReader, MAX_READERS * 2),
    ...(Array.isArray(v.past) ? { past: list(v.past, checkedPast, MAX_PAST) } : {}),
    ...(isTime(v.ended) ? { ended: v.ended } : {}),
  };
}

const STATES: FollowState[] = ['asking', 'in', 'no', 'full', 'ended', 'lost'];

function checkedFollow(value: unknown): Follow | null {
  const v = (value ?? {}) as Partial<Record<keyof Follow, unknown>>;
  const about = checkedChannelAbout(v);
  const queue = checkedDoor(v.queue);
  const desk = checkedDesk(v.desk);
  if (!about || !queue || !desk || !isHex(v.id, 64) || !isHex(v.who, 48) || !isText(v.bundle) || !isBase64(v.c) || !isHex(v.proof, 32)) return null;
  return {
    ...about,
    id: v.id,
    bundle: v.bundle,
    queue,
    who: v.who,
    c: v.c,
    proof: v.proof,
    as: isText(v.as) ? cleanName(v.as) : '',
    state: STATES.includes(v.state as FollowState) ? (v.state as FollowState) : 'lost',
    desk,
    ...(isBase64(v.ask) && v.ask ? { ask: v.ask } : {}),
    askedAt: isTime(v.askedAt) ? v.askedAt : 0,
    at: isTime(v.at) ? v.at : 0,
    tells: v.tells !== false,
    notify: v.notify === true,
    out: list(v.out, (i) => decodeItem({ v: 1, ...(i as object) }), 200),
    ...(isCount(v.bad) ? { bad: v.bad } : {}),
  };
}

function checkedList(value: unknown): PeopleList | null {
  const v = (value ?? {}) as Partial<Record<keyof PeopleList, unknown>>;
  const name = isText(v.name) ? cleanName(v.name) : '';
  if (!isPostId(v.id) || !name) return null;
  return { id: v.id, name, people: list(v.people, (p) => (isHex(p, 64) ? p : null), MAX_IN_LIST) };
}

function checked(value: unknown): ChannelsData {
  const v = (value ?? {}) as Partial<Record<keyof ChannelsData, unknown>>;
  return {
    own: list(v.own, checkedOwn, MAX_OWN * 2),
    follows: list(v.follows, checkedFollow, MAX_FOLLOWS),
    lists: list(v.lists, checkedList, MAX_LISTS),
    muted: list(v.muted, (p) => (isHex(p, 64) ? p : null), 500),
    restore: isHex(v.restore, 32) ? v.restore : '',
  };
}

const store = sealedFile({ name: FILE, empty: EMPTY_CHANNELS, checked, block: BLOCK });

export const loadChannelsData = (space: number, key: StoreKey, holder: Holder = 'space') => store.load(holder, space, key);
export const saveChannelsData = (space: number, key: StoreKey, data: ChannelsData, holder: Holder = 'space') => store.save(holder, space, key, data);
