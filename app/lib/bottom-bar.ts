// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { mark } from './i18n';

// The bar at the foot of the main screens (#139): Messages · Calls · Contacts · Collection · Devices,
// each only where the edition and the modules have it (Lite: no Calls, no Collection), and Settings
// stay behind the gear of the home screen.

export type BarTab = 'messages' | 'calls' | 'contacts' | 'collection' | 'devices';

export const BAR_LABELS: Record<BarTab, string> = {
  messages: mark('Messages'),
  calls: mark('Calls'),
  contacts: mark('Contacts'),
  collection: mark('Collection'),
  devices: mark('Devices'),
};

export const BAR_HREFS: Record<BarTab, string> = {
  messages: '/',
  calls: '/phone',
  contacts: '/contacts',
  collection: '/collection',
  devices: '/devices',
};

/** The tabs shown: the phone's calls where the Phone module is on and the phone can call (not a
 *  browser or a computer), the Collection where it is on; Messages, Contacts and Devices always. */
export function barTabs(on: { phone: boolean; collection: boolean; web: boolean }): BarTab[] {
  return (['messages', 'calls', 'contacts', 'collection', 'devices'] as BarTab[]).filter(
    (tab) => (tab !== 'calls' || (on.phone && !on.web)) && (tab !== 'collection' || on.collection),
  );
}

/** The room the bar takes at the foot of a screen, so the last of it is never under the bar. */
export const BAR_ROOM = 84;

/** From how wide a screen the computer and the browser show the bar at the left and a chat beside the list (#139 Δ3). */
export const SPLIT_WIDTH = 1000;

/** From how wide a screen the contact's details stand beside a chat opened in the pane (#139 Δ3). */
export const PANEL_WIDTH = 1280;

/** How wide the list stands beside the chat: narrower below 1440 points, so the chat keeps its room beside the details. */
export function listWidth(windowWidth: number): number {
  return windowWidth >= 1440 ? 400 : 320;
}
