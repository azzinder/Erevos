// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { deleteChunks, type FileRef } from '../lock/attachment-files';
import { MAX_OF_ONE, MAX_POSTS, MAX_SAID, type Post, type Said, type WallData } from '../lock/wall-data';
import { offerRef } from './attachments';
import type { WallItem } from './wall-items';

// The wall: every post this space reads, in one place (docs/channels.md), apart from its chats.
// Those of the channels it follows come from lib/channels.ts, those of its contacts from
// lib/people-posts.ts, and both keep its own here too. What is said about a post is taken only from
// whoever may say it: its text and its end from who wrote it, and on an own one what its readers say.

/** Who a post is from, as the wall keeps it: a channel, an own channel, a contact. */
export const fromChannel = (id: string) => `c:${id}`;
export const fromOwn = (id: string) => `o:${id}`;
export const fromPerson = (identity: string) => `p:${identity}`;
/** This space's own posts to its contacts. */
export const ME = 'me';

export type WallShow = 'all' | 'channels' | 'people';

/** A post's own key among all: two writers could give two posts the same id. */
export const postKey = (post: Pick<Post, 'from' | 'id'>) => `${post.from}|${post.id}`;
const isPeople = (from: string) => from === ME || from.startsWith('p:');

/** Whether a part of the wall shows a post. */
export const shownIn = (show: WallShow, post: Pick<Post, 'from'>) => show === 'all' || isPeople(post.from) === (show === 'people');

export const isOver = (post: Post, now = Date.now()) => !!post.until && post.until <= now;

export class Wall {
  private data: WallData;
  private readonly store: (data: WallData) => Promise<void>;
  private queue: Promise<unknown> = Promise.resolve();
  private readonly listeners = new Set<() => void>();
  private closed = false;

  constructor(data: WallData, store: (data: WallData) => Promise<void>) {
    this.data = data;
    this.store = store;
  }

  /** Calls `listener` after each change. Returns how to stop. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Nothing more is kept: the space closed, and another copy may be opened. */
  close(): void {
    this.closed = true;
    this.listeners.clear();
  }

  /** What is kept changed by `change`, one at a time; files of posts that went are deleted once it is kept. */
  change(change: (data: WallData) => WallData): Promise<void> {
    const next = this.queue
      .catch(() => undefined)
      .then(async () => {
        const was = this.data;
        const data = change(was);
        if (data === was || this.closed) return;
        await this.store(data);
        this.data = data;
        if (data.posts !== was.posts) {
          const here = new Set(data.posts.flatMap((p) => p.files.map((f) => f.id)));
          for (const file of was.posts.flatMap((p) => p.files)) if (!here.has(file.id)) await deleteChunks(file.id, file.count).catch(() => undefined);
        }
        this.listeners.forEach((listener) => listener());
      });
    this.queue = next;
    return next;
  }

  /** Every post kept, those deleted and those past their time left out, the newest first. */
  posts(now = Date.now()): Post[] {
    return this.data.posts.filter((p) => !p.gone && !isOver(p, now)).sort((a, b) => b.at - a.at || (a.id < b.id ? 1 : -1));
  }

  all(): readonly Post[] {
    return this.data.posts;
  }

  out(): WallData['out'] {
    return this.data.out;
  }

  find(from: string, id: string): Post | undefined {
    return this.data.posts.find((p) => p.id === id && p.from === from);
  }

  of(from: string): Post[] {
    return this.posts().filter((p) => p.from === from);
  }

  /** How many posts wait to be seen, with what was written under this phone's own. */
  fresh(show: WallShow = 'all', now = Date.now()): number {
    return this.data.posts.reduce((n, p) => n + (p.gone || isOver(p, now) || !shownIn(show, p) ? 0 : p.fresh || p.said.some((s) => s.fresh) ? 1 : 0), 0);
  }

  private edit(from: string, id: string, change: (post: Post) => Post): Promise<void> {
    return this.change((data) => {
      const at = data.posts.findIndex((p) => p.id === id && p.from === from);
      if (at < 0) return data;
      const next = change(data.posts[at]);
      if (next === data.posts[at]) return data;
      const posts = [...data.posts];
      posts[at] = next;
      return { ...data, posts };
    });
  }

  /** Keeps a post, and lets go of the oldest when there are too many. */
  add(post: Post): Promise<void> {
    return this.change((data) => (data.posts.some((p) => p.id === post.id && p.from === post.from) ? data : { ...data, posts: trimmed([...data.posts, post]) }));
  }

  /** A post that came from `from`, or its text changed. Says whether it is new here. */
  async take(from: string, item: Extract<WallItem, { t: 'post' }>, now = Date.now()): Promise<boolean> {
    const had = this.find(from, item.id);
    if (had) {
      if (item.edited && item.edited > (had.edited ?? 0)) await this.edit(from, item.id, (p) => ({ ...p, text: item.text, edited: item.edited }));
      return false;
    }
    const post: Post = {
      id: item.id,
      from,
      // A clock that runs ahead does not put a post above all that come after it.
      at: Math.min(item.at, now),
      came: now,
      text: item.text,
      files: item.files.map(offerRef),
      ...(item.edited ? { edited: item.edited } : {}),
      ...(item.until ? { until: item.until } : {}),
      ...(item.old ? {} : { fresh: true as const }),
      said: [],
    };
    if (isOver(post, now)) return false;
    await this.add(post);
    return !item.old;
  }

  /** Whoever wrote it deleted it, or the owner let go of it. */
  drop(from: string, id: string): Promise<void> {
    return this.change((data) => (data.posts.some((p) => p.id === id && p.from === from) ? { ...data, posts: data.posts.filter((p) => p.id !== id || p.from !== from) } : data));
  }

  /** All of a channel's or contact's, as it is left; those kept stay with `keep`. */
  dropAll(from: string): Promise<void> {
    return this.change((data) => (data.posts.some((p) => p.from === from) ? { ...data, posts: data.posts.filter((p) => p.from !== from) } : data));
  }

  /** What is past its time goes. */
  sweep(now = Date.now()): Promise<void> {
    return this.change((data) => (data.posts.some((p) => isOver(p, now)) ? { ...data, posts: data.posts.filter((p) => !isOver(p, now)) } : data));
  }

  /** These were on the screen: gives those that were not seen before. */
  async see(posts: Pick<Post, 'from' | 'id'>[]): Promise<Post[]> {
    const keys = new Set(posts.map(postKey));
    const fresh = this.data.posts.filter((p) => p.fresh && keys.has(postKey(p)));
    if (fresh.length === 0) return [];
    await this.change((data) => ({ ...data, posts: data.posts.map((p) => (p.fresh && keys.has(postKey(p)) ? without(p, 'fresh') : p)) }));
    return fresh;
  }

  /** What is written under it was read. */
  seeSaid(from: string, id: string): Promise<void> {
    return this.edit(from, id, (p) => (p.said.some((s) => s.fresh) ? { ...p, said: p.said.map((s) => without(s, 'fresh')) } : p));
  }

  keep(from: string, id: string, kept: boolean): Promise<void> {
    return this.edit(from, id, (p) => (kept ? { ...p, kept: true } : without(p, 'kept')));
  }

  react(from: string, id: string, emoji: string): Promise<void> {
    return this.edit(from, id, (p) => (emoji ? { ...p, react: emoji } : without(p, 'react')));
  }

  say(from: string, id: string, said: Said): Promise<void> {
    return this.edit(from, id, (p) => (p.said.some((s) => s.id === said.id) ? p : { ...p, said: [...p.said, said].slice(-MAX_SAID) }));
  }

  /** On an own post: `who` saw it, or reacted ('' takes it back). */
  seenBy(from: string, id: string, who: string): Promise<void> {
    return this.edit(from, id, (p) => (!p.mine || p.seen?.includes(who) ? p : { ...p, seen: [...(p.seen ?? []), who] }));
  }

  reactBy(from: string, id: string, who: string, emoji: string): Promise<void> {
    return this.edit(from, id, (p) => {
      if (!p.mine) return p;
      const reacts = { ...p.reacts };
      if (emoji) reacts[who] = emoji;
      else delete reacts[who];
      return { ...p, reacts };
    });
  }

  /** A file of a post is here now. Says whether its post still is. */
  async setFile(from: string, id: string, taken: FileRef): Promise<boolean> {
    if (!this.find(from, id)?.files.some((f) => f.id === taken.id)) return false;
    await this.edit(from, id, (p) => ({ ...p, files: p.files.map((f) => (f.id === taken.id ? taken : f)) }));
    return this.find(from, id)?.files.some((f) => f.id === taken.id) ?? false;
  }

  put(from: string, id: string, change: (post: Post) => Post): Promise<void> {
    return this.edit(from, id, change);
  }
}

function without<T extends object, K extends keyof T>(item: T, key: K): T {
  if (!(key in item)) return item;
  const { [key]: _gone, ...rest } = item;
  return rest as T;
}

// The oldest not put in Saved go: past MAX_OF_ONE of one writer, and past MAX_POSTS of all.
function trimmed(posts: Post[]): Post[] {
  const count = new Map<string, number>();
  let all = 0;
  const stays = new Set<Post>();
  for (const post of [...posts].sort((a, b) => b.at - a.at)) {
    const n = (count.get(post.from) ?? 0) + 1;
    count.set(post.from, n);
    if (post.kept || (n <= MAX_OF_ONE && all < MAX_POSTS)) {
      stays.add(post);
      all += 1;
    }
  }
  return stays.size === posts.length ? posts : posts.filter((p) => stays.has(p));
}

/** What a post's readers reacted with, each emoji once with how many, the most first. */
export function reactionsOf(post: Post): { emoji: string; count: number }[] {
  const count = new Map<string, number>();
  for (const emoji of Object.values(post.reacts ?? {})) count.set(emoji, (count.get(emoji) ?? 0) + 1);
  return [...count].map(([emoji, n]) => ({ emoji, count: n })).sort((a, b) => b.count - a.count);
}
