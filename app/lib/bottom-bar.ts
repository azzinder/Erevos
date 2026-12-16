// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { mixHex } from '../theme/colors';
import { mark } from './i18n';

// The bar at the foot of the main screens (#139): Messages · Calls · Contacts · Collection · Devices,
// each only where the edition and the modules have it (Lite: no Calls, no Collection), and Settings
// stay behind the gear of the home screen.

export type BarTab = 'messages' | 'calls' | 'contacts' | 'collection' | 'devices' | 'more';

export const BAR_LABELS: Record<BarTab, string> = {
  messages: mark('Messages'),
  calls: mark('Calls'),
  contacts: mark('Contacts'),
  collection: mark('Collection'),
  devices: mark('Devices'),
  // Clear view's fourth tab (Κ2): the Collection, Devices, Settings and the guide, each with a line.
  more: mark('Others'),
};

export const BAR_HREFS: Record<BarTab, string> = {
  messages: '/',
  calls: '/phone',
  contacts: '/contacts',
  collection: '/collection',
  devices: '/devices',
  more: '/more',
};

/** The tabs shown: the phone's calls where the Phone module is on and the phone can call (not a
 *  browser or a computer), the Collection where it is on; Messages, Contacts and Devices always. */
export function barTabs(on: { phone: boolean; collection: boolean; web: boolean; clear?: boolean }): BarTab[] {
  // Clear view (Κ2): four at most, the rest behind «Others».
  const all: BarTab[] = on.clear ? ['messages', 'calls', 'contacts', 'more'] : ['messages', 'calls', 'contacts', 'collection', 'devices'];
  return all.filter(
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

/** The bell of Remind me and the envelope of Invite, one size, as the two buttons are alike (#203). */
export const SIDE_FAB_ICON = 21;

/** The room the bar takes at the foot of a screen, so the last of it is never under the bar. */
export const BAR_ROOM = 84;
/** The same in Clear view (Κ2): taller tabs (56 dp at least) and larger words. */
export const CLEAR_BAR_ROOM = 112;

/** Clear view's tab under which a screen that has no tab of its own there stands (the Collection, Devices). */
export function shownTab(tab: BarTab, clear: boolean): BarTab {
  return clear && (tab === 'collection' || tab === 'devices') ? 'more' : tab;
}

/** Clear view's tab words: 17 sp, 16 on a narrow phone (under 380 dp). */
export function clearTabSize(width: number): number {
  return width < 380 ? 16 : 17;
}

/** From how wide a screen the computer and the browser show the bar at the left and a chat beside the list (#139 Δ3). */
export const SPLIT_WIDTH = 1000;

/** From how wide a screen the contact's details stand beside a chat opened in the pane (#139 Δ3). */
export const PANEL_WIDTH = 1280;

/** How wide the list stands beside the chat: narrower below 1440 points, so the chat keeps its room beside the details. */
export function listWidth(windowWidth: number): number {
  return windowWidth >= 1440 ? 400 : 320;
}

/**
 * What «Others» (app/more.tsx) holds in Clear view. First what the home screen no longer has buttons
 * for (Κ6 2): Remind me and Invite someone; then the Collection where it is on, Devices and Settings;
 * then what the home's «⋯» held, which Clear view's home no longer shows: the panic button, SOS, groups,
 * an outing, starred messages, nearby phones; and the guide last.
 */
export function moreItems(on: { collection: boolean; erevos?: boolean; invite?: boolean; groups?: boolean; publicGroups?: boolean; messages?: boolean; nearby?: 'on' | 'off' | null; radio?: boolean }): { title: string; detail: string; href: string; danger?: true }[] {
  return [
    ...(on.erevos ? [{ title: mark('Reminder'), detail: mark('Remind me of something later'), href: '/?remind=1' }] : []),
    ...(on.erevos && on.invite ? [{ title: mark('Invite someone'), detail: mark('Send a friend the way to find you'), href: '/chat?setup=invite' }] : []),
    ...(on.collection ? [{ title: mark('Collection'), detail: mark('Your photos and files, kept encrypted'), href: '/collection' }] : []),
    { title: mark('Devices'), detail: mark('Your computer and other phones linked to this one'), href: '/devices' },
    { title: mark('Settings'), detail: mark('Language, privacy, notifications, appearance'), href: '/settings' },
    { title: mark('Panic button'), detail: mark('Wipe Erevos at once'), href: '/panic', danger: true as const },
    ...(on.erevos ? [{ title: mark('SOS'), detail: mark('Ask chosen contacts for help, with where you are'), href: '/sos' }] : []),
    ...(on.erevos && on.groups ? [{ title: mark('New group'), detail: mark('A group chat with your contacts, end-to-end encrypted'), href: '/new-group' }] : []),
    ...(on.erevos ? [{ title: mark('New outing'), detail: mark('Out with no internet: where each is, SOS, short texts'), href: '/outing?new=1' }] : []),
    ...(on.erevos && on.publicGroups ? [{ title: mark('Public groups'), detail: mark('Make a group anyone with its link can join, or join one by a link'), href: '/public-groups' }] : []),
    ...(on.messages ? [{ title: mark('Starred messages'), detail: mark('The messages you starred, in all your chats'), href: '/starred' }] : []),
    ...(on.erevos && on.nearby
      ? [
          on.nearby === 'off'
            ? { title: mark('Nearby phones'), detail: mark('Off on this phone. Tap to turn on Look for phones nearby.'), href: '/chat?setup=nearby' }
            : { title: mark('Nearby phones'), detail: on.radio ? mark('Your contacts over Bluetooth and Wi-Fi, without internet') : mark('Your contacts on the same Wi-Fi, without internet'), href: '/chat' },
        ]
      : []),
    { title: mark('User guide'), detail: mark('How the app works, step by step'), href: '/guide' },
  ];
}
