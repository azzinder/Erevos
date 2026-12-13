// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Which chats stand in the wide home's pane beside the list, and with what (#215, lib/pane-route.ts).

export type PaneRoute = { path: string; params: Record<string, string> };

/** The paths whose screens can stand in the pane. */
export const PANE_PATHS = ['/sms', '/group', '/matrix-chat', '/xmpp-chat', '/nostr-chat'] as const;

/** A row's address as a pane's: its path and parameters, or null for one that keeps a screen of its own. */
export function paneRouteOf(href: string): PaneRoute | null {
  const [path, query = ''] = href.split('?');
  if (!(PANE_PATHS as readonly string[]).includes(path)) return null;
  const params: Record<string, string> = {};
  for (const [key, value] of new URLSearchParams(query)) params[key] = value;
  return { path, params };
}


