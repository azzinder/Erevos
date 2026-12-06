// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Live } from './chat-parts';
import type { Groups, GroupTransport } from './groups';
import { groupLiveKey, groupMemberKey, type LiveShares } from './live-place';

// The group map (lib/live-place.ts) and the groups (lib/groups.ts), for the space's (lib/live-run.ts)
// and a hidden place's (app/chat.tsx): each member's place as they share it in the group; anything
// from a group says its members read their queues; a group this phone is no longer in (taken out,
// left, closed by its admin, forgotten) takes this phone's share there with it, and their places; a
// member who leaves takes theirs. One who joins while this phone shares there is told of (`joined`).

/** Follows the groups for the group map. Returns how to stop. */
export function followGroupMap(shares: LiveShares, groups: Groups, joined: (group: string, who: string) => void): () => void {
  const stops = [
    groups.onLive((group, from, said) => {
      shares.answered(groupLiveKey(group));
      shares.heard(groupMemberKey(group, from), said, 'server');
    }),
    groups.onMessage((group) => shares.answered(groupLiveKey(group))),
    groups.onOut((group) => {
      void shares.stop(groupLiveKey(group), true);
      shares.forgetGroup(group);
    }),
    groups.onMember((group, who, what) => {
      if (what === 'left') shares.forgetGroup(group, who);
      else if (shares.isSharing(groupLiveKey(group))) joined(group, who);
    }),
  ];
  return () => stops.forEach((stop) => stop());
}

/**
 * Says this phone's place to a group: unless it is no longer in it, or the group cannot have its
 * map (public, or too large), when the share there stops, quietly, as no one would get it.
 */
export async function tellGroup(shares: LiveShares, groups: Groups, group: string, said: Live, transport: GroupTransport): Promise<void> {
  if (!(await groups.canLive(group))) {
    void shares.stop(groupLiveKey(group), true);
    if (groups.list().find((g) => g.id === group)?.status !== 'in') shares.forgetGroup(group);
    return;
  }
  await groups.live(group, said, transport);
}
