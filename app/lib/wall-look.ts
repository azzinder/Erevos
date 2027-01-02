// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Post } from '../lock/wall-data';
import type { SpaceWall } from './space-channels';
import { fromChannel, fromOwn, ME } from './wall';

// What the wall, or one channel of it, has to show in a small place (components/wall-peek.tsx):
// read from the open space's own, so nothing of hidden chats can be in it, and a contact who is
// not among `people` any more (hidden, or gone) is left out.

/** A channel made here or followed. `fresh`: how many of its posts are not read, or are answered since. */
export type WallChannel = { id: string; name: string; picture?: string; own: boolean; open: boolean; fresh: number; at: number };
export type WallLook = {
  /** The newest first. */
  posts: Post[];
  /** Not read: of the channel asked for, or of the whole wall with those who ask to read a channel made here. */
  fresh: number;
  /** All of them, the one that wrote last first. */
  channels: WallChannel[];
  /** The channel asked for; null when it is not there any more. */
  channel: WallChannel | null;
};

const isFresh = (post: Post) => !!post.fresh || post.said.some((s) => s.fresh);

export function lookAtPosts(it: Pick<SpaceWall, 'wall' | 'channels' | 'open'>, people: ReadonlySet<string>, of?: string, most = 3): WallLook {
  const all = it.wall.posts().filter((p) => p.from === ME || !p.from.startsWith('p:') || people.has(p.from.slice(2)));
  const fresh = new Map<string, number>();
  const last = new Map<string, number>();
  for (const post of all) {
    if (isFresh(post)) fresh.set(post.from, (fresh.get(post.from) ?? 0) + 1);
    if (!last.has(post.from)) last.set(post.from, post.at);
  }
  const channel = (c: { id: string; name: string; picture?: string; at: number }, own: boolean, open: boolean, asks = 0): WallChannel => {
    const from = own ? fromOwn(c.id) : fromChannel(c.id);
    return { id: c.id, name: c.name, picture: c.picture, own, open, fresh: (fresh.get(from) ?? 0) + asks, at: last.get(from) ?? c.at };
  };
  const channels = [
    ...it.channels.own().map((c) => channel(c, true, false, c.waiting.length)),
    ...it.open.own().map((c) => channel(c, true, true)),
    ...it.channels.follows().map((c) => channel(c, false, false)),
    ...it.open.follows().map((c) => channel(c, false, true)),
  ].sort((a, b) => b.at - a.at);
  if (of === undefined) return { posts: all.slice(0, most), fresh: all.filter(isFresh).length + it.channels.asks(), channels, channel: null };
  const one = channels.find((c) => c.id === of) ?? null;
  const from = one && (one.own ? fromOwn(of) : fromChannel(of));
  return { posts: all.filter((p) => p.from === from).slice(0, most), fresh: one?.fresh ?? 0, channels, channel: one };
}
