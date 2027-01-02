// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { StoreKey } from '../lib/store-key';
import { cleanPost, cleanSay, decodeItem, isPostId, type WallItem } from '../lib/wall-items';
import { isFileRef, isIdList, type FileRef } from './attachment-files';
import { isRelay } from './e2e-data';
import { isReactionEmoji } from './history';
import { sealedFile, type Holder } from './sealed-file';

// The posts a space keeps for its wall (lib/wall.ts, docs/channels.md): those of the channels it
// follows and of its contacts, and its own, with what was said under each. Apart from the channels'
// own state (lock/channels-data.ts), which changes with every packet. Kept sealed in FILE.

/** What was written under a post: `who` is '' for this phone, else who wrote it (Post.from, or a reader's sender id). `to`: on an own post, whom it answers. */
export type Said = { id: string; who: string; to?: string; at: number; text: string; fresh?: true };

/** Where a file is on a relay, and since when. `drop`: what deletes it there, when its ids do not (lib/relay.ts putGuarded). */
export type Up = { relay: string; ids: string; at: number; drop?: string };

export type Post = {
  id: string;
  /** Whose it is: `c:` and a channel's identity, `p:` and a contact's, or `me` for this space's own to its contacts. */
  from: string;
  /** Written here, in an own channel or for contacts. */
  mine?: true;
  /** When it was written, and when it came here. */
  at: number;
  came: number;
  text: string;
  files: FileRef[];
  edited?: number;
  /** When it goes from every phone. */
  until?: number;
  /** Not seen yet. */
  fresh?: true;
  /** Put in Saved: it stays when older ones go. */
  kept?: true;
  /** This phone's reaction. */
  react?: string;
  said: Said[];
  /** Of an own one: who saw it, and each one's reaction, by who they are. */
  seen?: string[];
  reacts?: Record<string, string>;
  /** Of an own one for contacts: the lists chosen (their names as they were), and each contact it is for: still to go, gone, or there. */
  lists?: string[];
  to?: Record<string, 'due' | 'sent' | 'got'>;
  /** Of an own one: where its files are on the relay, one for each, and since when (they expire there). */
  up?: Up[];
  /** Deleted, and still to be said to those left in `to`. */
  gone?: true;
};

/**
 * Something still to go to a contact. `mark`, of a word that theirs came or was seen: 'held' back
 * from one this space appears offline to, or 'goes', since it was written to.
 */
export type Out = { to: string; item: WallItem; mark?: 'held' | 'goes' };

/** `out`: what is still to go to contacts about posts, oldest first (lib/people-posts.ts). */
export type WallData = { posts: Post[]; out: Out[] };
export const EMPTY_WALL: WallData = { posts: [], out: [] };

export const FILE = 'erevos-wall';
const BLOCK = 16 * 1024;

/** The most posts kept of one channel or contact, and of all: the oldest not saved go. */
export const MAX_OF_ONE = 300;
export const MAX_POSTS = 2000;
export const MAX_SAID = 200;

const isText = (v: unknown): v is string => typeof v === 'string';
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isWho = (v: unknown): v is string => isText(v) && /^[0-9a-f]{48}$|^[0-9a-f]{64}$/.test(v);
const isFrom = (v: unknown): v is string => v === 'me' || (isText(v) && /^[cpo]:[0-9a-f]{64}$/.test(v));

function checkedSaid(value: unknown): Said | null {
  const v = (value ?? {}) as Partial<Record<keyof Said, unknown>>;
  const text = cleanSay(v.text);
  if (!isPostId(v.id) || !(v.who === '' || isWho(v.who)) || !isTime(v.at) || !text) return null;
  return { id: v.id, who: v.who as string, at: v.at, text, ...(isWho(v.to) ? { to: v.to } : {}), ...(v.fresh === true ? { fresh: true as const } : {}) };
}

function checkedUp(value: unknown): Up | null {
  const v = (value ?? {}) as Partial<Record<keyof Up, unknown>>;
  return isRelay(v.relay) && isText(v.ids) && isIdList(v.ids) && isTime(v.at) ? { relay: v.relay, ids: v.ids, at: v.at, ...(isText(v.drop) && isIdList(v.drop) ? { drop: v.drop } : {}) } : null;
}

function checkedOut(value: unknown): Out | null {
  const v = (value ?? {}) as { to?: unknown; item?: unknown; mark?: unknown };
  const item = decodeItem({ v: 1, ...((v.item ?? {}) as object) });
  return isText(v.to) && /^[0-9a-f]{64}$/.test(v.to) && item ? { to: v.to, item, ...(v.mark === 'held' || v.mark === 'goes' ? { mark: v.mark } : {}) } : null;
}

function checkedPost(value: unknown): Post | null {
  const v = (value ?? {}) as Partial<Record<keyof Post, unknown>>;
  if (!isPostId(v.id) || !isFrom(v.from) || !isTime(v.at)) return null;
  const entries = (o: unknown) => Object.entries(o && typeof o === 'object' ? o : {});
  const mine = v.mine === true;
  return {
    id: v.id,
    from: v.from,
    ...(mine ? { mine: true as const } : {}),
    at: v.at,
    came: isTime(v.came) ? v.came : v.at,
    text: cleanPost(v.text),
    files: Array.isArray(v.files) ? v.files.filter((f): f is FileRef => isFileRef(f)) : [],
    ...(isTime(v.edited) ? { edited: v.edited } : {}),
    ...(isTime(v.until) ? { until: v.until } : {}),
    ...(v.fresh === true ? { fresh: true as const } : {}),
    ...(v.kept === true ? { kept: true as const } : {}),
    ...(isReactionEmoji(v.react) ? { react: v.react } : {}),
    said: Array.isArray(v.said) ? v.said.map(checkedSaid).filter((s): s is Said => s !== null).slice(-MAX_SAID) : [],
    ...(mine
      ? {
          seen: Array.isArray(v.seen) ? v.seen.filter(isWho) : [],
          reacts: Object.fromEntries(entries(v.reacts).filter(([who, emoji]) => isWho(who) && isReactionEmoji(emoji))) as Record<string, string>,
        }
      : {}),
    ...(mine && Array.isArray(v.up) ? { up: v.up.map(checkedUp).filter((u): u is Up => u !== null) } : {}),
    ...(v.to !== undefined
      ? {
          to: Object.fromEntries(entries(v.to).filter(([who, how]) => isWho(who) && (how === 'due' || how === 'sent' || how === 'got'))) as Post['to'],
          lists: Array.isArray(v.lists) ? v.lists.filter(isText) : [],
        }
      : {}),
    ...(v.gone === true ? { gone: true as const } : {}),
  };
}

function checked(value: unknown): WallData {
  const v = (value ?? {}) as { posts?: unknown; out?: unknown };
  return {
    posts: Array.isArray(v.posts) ? v.posts.map(checkedPost).filter((p): p is Post => p !== null) : [],
    out: Array.isArray(v.out) ? v.out.map(checkedOut).filter((o): o is Out => o !== null) : [],
  };
}

const store = sealedFile({ name: FILE, empty: EMPTY_WALL, checked, block: BLOCK });

export const loadWallData = (space: number, key: StoreKey, holder: Holder = 'space') => store.load(holder, space, key);
export const saveWallData = (space: number, key: StoreKey, data: WallData, holder: Holder = 'space') => store.save(holder, space, key, data);
