// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A chat of any kind shown in the wide home's pane beside the list (#215): an SMS conversation, a
// group, a Matrix room, an XMPP or a Nostr chat, as a contact's chat already was (#139 Δ3). The
// screen reads what it shows from the pane when it is in one, else from its address; back closes
// the pane where a screen would go back.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { createContext, useContext } from 'react';

export { PANE_PATHS, paneChatOf, paneRouteOf, type PaneRoute } from './pane-paths';

/** In the pane: what it shows, what closes it, and what opens another chat in it (false: not one for the pane). */
const PaneRouteContext = createContext<{ params: Record<string, string>; close: () => void; open: (href: string) => boolean } | null>(null);
export const PaneRouteProvider = PaneRouteContext.Provider;

/** What the screen shows: the pane's parameters inside the pane, else its address's. */
export function useScreenParams<T extends Record<string, string | undefined>>(): Partial<T> {
  const pane = useContext(PaneRouteContext);
  const address = useLocalSearchParams<T>();
  return (pane ? pane.params : address) as Partial<T>;
}

/** Back from the screen: the pane closes; a screen goes back, or home if there is nothing behind. */
export function useScreenBack(): () => void {
  const pane = useContext(PaneRouteContext);
  const router = useRouter();
  return pane ? pane.close : () => (router.canGoBack() ? router.back() : router.replace('/'));
}

/** Whether the screen stands in the pane beside the list. */
export function useInPane(): boolean {
  return useContext(PaneRouteContext) !== null;
}

/** What closes the pane, inside one; null on a screen of its own. */
export function usePaneClose(): (() => void) | null {
  return useContext(PaneRouteContext)?.close ?? null;
}

/**
 * Goes from the screen to another chat in its place (FABLE! φ1 on #215): inside the pane, the pane
 * shows it, or, if it is not one for the pane, it opens over the home; on a screen of its own, it
 * takes the screen's place.
 */
export function useScreenGo(): (href: string) => void {
  const pane = useContext(PaneRouteContext);
  const router = useRouter();
  return (href) => {
    if (!pane) router.replace(href as Parameters<typeof router.replace>[0]);
    else if (!pane.open(href)) router.push(href as Parameters<typeof router.push>[0]);
  };
}
