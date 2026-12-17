// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Whether this phone reaches its server and Nostr now, as the looks at the server (lib/receiver.ts)
// and the Nostr connections (lib/nostr-dm-net.ts) find it: what the DNS road goes by when it opens
// by itself (lib/road-auto.ts, lib/vpn.ts). Numbers only, nothing of where or of whom; nothing to
// load, so that both can tell it.

export type Reach = {
  /** Since when every look at the server failed to reach it, or null while the last one reached it. */
  serverFailSince: number | null;
  /** How many looks in a row failed to reach it. */
  serverFails: number;
  /** When a look last reached the server, 0 for never. */
  serverAt: number;
  /** When a connection to a Nostr server last opened, 0 for never. */
  nostrAt: number;
  /** How many connections to Nostr servers are open now. */
  nostrOpen: number;
};

let reach: Reach = { serverFailSince: null, serverFails: 0, serverAt: 0, nostrAt: 0, nostrOpen: 0 };

/** A look at the server: `reached`, or it could not be reached at all (an answer of any kind counts as reached). */
export function serverLooked(reached: boolean, now = Date.now()): void {
  reach = reached
    ? { ...reach, serverFailSince: null, serverFails: 0, serverAt: now }
    : { ...reach, serverFailSince: reach.serverFailSince ?? now, serverFails: reach.serverFails + 1 };
}

/** A connection to a Nostr server opened: the function it gives says it ended (once). */
export function nostrOpened(now = Date.now()): () => void {
  reach = { ...reach, nostrAt: now, nostrOpen: reach.nostrOpen + 1 };
  let ended = false;
  return () => {
    if (ended) return;
    ended = true;
    reach = { ...reach, nostrOpen: Math.max(0, reach.nostrOpen - 1) };
  };
}

export const reachNow = (): Reach => reach;

/** The failures counted so far are of a way no longer taken (another network, the road opened or closed): counted anew. */
export function reachAnew(): void {
  reach = { ...reach, serverFailSince: null, serverFails: 0 };
}
