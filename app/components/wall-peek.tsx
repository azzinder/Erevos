// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { View } from 'react-native';

import { canWall, sawPosts } from '../lib/space-channels';
import { useWall } from '../lib/use-wall';
import { lookAtPosts, type WallLook } from '../lib/wall-look';
import { space } from '../theme/colors';
import { PostCard, usePostMenu } from './post-card';
import { useSaid } from './wall';

// The wall, or one channel of it, in a small place outside Messages: its last posts as the wall
// shows them, and what a card of it needs to know. Of the open space only: a contact hidden, and
// whatever is of hidden chats, is never here.

/** What the wall has, or only the channel `of` (its id): null until it is read, or where there is no wall. Draws again as it changes. */
export function useWallLook(of?: string, most = 3): (WallLook & { view: ReturnType<typeof useWall> }) | null {
  // Not the wall on the screen: its channels are not looked at more often for it.
  const view = useWall(false);
  const { it, turn, people } = view;
  const look = useMemo(
    () => (it ? lookAtPosts(it, new Set(people.map((p) => p.identity)), of, most) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [it, turn, people.length, of, most],
  );
  return look && { ...look, view };
}

/** The last posts, ready to be shown anywhere. Those shown `seen` count as read after a moment. */
export function WallPeek({ of, most = 3, seen = true }: { of?: string; most?: number; seen?: boolean }) {
  const look = useWallLook(of, most);
  const { said, say } = useSaid();
  const posts = look?.posts ?? [];
  const fresh = posts.filter((p) => p.fresh);
  const key = fresh.map((p) => p.id).join();
  useEffect(() => {
    if (!seen || !key || !canWall()) return;
    const timer = setTimeout(() => void sawPosts(fresh).catch(() => undefined), 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, key]);
  const menu = usePostMenu(look?.view ?? NO_VIEW, say);
  if (!look?.view.it) return null;
  const view = { ...look.view, it: look.view.it };
  return (
    <View style={{ gap: space.md }}>
      {said}
      {posts.map((post) => (
        <PostCard key={`${post.from}|${post.id}`} post={post} view={view} head={!of} onMenu={menu.open} onSaid={say} />
      ))}
      {menu.menu}
    </View>
  );
}

const NO_VIEW: ReturnType<typeof useWall> = { it: null, error: '', turn: 0, people: [], person: (identity) => ({ identity, name: '', avatar: null }) };

/** Opens a channel's own page. */
export const openChannel = (id: string) => router.push({ pathname: '/channel', params: { id } });
