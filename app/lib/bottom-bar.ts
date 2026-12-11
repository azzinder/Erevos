// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { mixHex } from '../theme/colors';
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

/**
 * The bar's lit edge (#157, «Lit glass»): a line of light around it that runs from a warm tint of the
 * accent through the accent to a cool one, so the bar stands out from the list passing under it.
 * Only for an accent written as #rrggbb; another is drawn in the accent alone.
 */
/** How thick the bar's coloured frame is, dp (#177: thinner than the 1.5 of APK 132). */
export const BAR_EDGE = 0.75;

export function barEdge(accent: string): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(accent)) return `linear-gradient(120deg, ${accent} 0%, ${accent} 100%)`;
  return `linear-gradient(120deg, ${mixHex(accent, '#FFB54D', 0.55)} 0%, ${accent} 45%, ${mixHex(accent, '#4FB3FF', 0.6)} 100%)`;
}

/** From how wide a window Remind me and Invite are named beside Add a contact, not round (#163): the
 *  three named need about 560 dp in the longest language, so a phone never has them run off. */
export const FABS_NAMED_WIDTH = 600;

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
