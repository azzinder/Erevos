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



/** A contact's chat to open in the pane instead (`/chat?contact=…`, with the number to link to them, `phone`), or null. */
export function paneChatOf(href: string): { contact: string; phone?: string } | null {
  const [path, query = ''] = href.split('?');
  if (path !== '/chat') return null;
  const params = new URLSearchParams(query);
  const contact = params.get('contact') ?? '';
  if (!/^[0-9a-f]{64}$/.test(contact)) return null;
  const phone = params.get('phone');
  return phone ? { contact, phone } : { contact };
}

/** Whether both show the same chat. */
export const samePane = (a: PaneRoute | null, b: PaneRoute | null): boolean => !!a && !!b && a.path === b.path && Object.keys(a.params).length === Object.keys(b.params).length && Object.entries(a.params).every(([key, value]) => b.params[key] === value);
