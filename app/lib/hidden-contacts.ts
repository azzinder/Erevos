// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';

import { ownerShown, ownersGone, pageOwner } from '../lock/damaged-files';
import { hiddenHolder } from '../lock/sealed-file';
import type { Message } from '../lock/history';
import type { ErevosPerson } from './contacts';
import type { StoreKey } from './store-key';

// The hidden chats open now, lent to the contacts screens (app/contacts.tsx with `hidden`) while
// they are: the chat screen sets them when they open and takes them away when they close (going
// to the background closes them). Held in memory only. The contacts screens show only these then,
// and nothing once they go.

export type OpenHiddenPlace = {
  space: number;
  pocket: number;
  key: StoreKey;
  /** The hidden chats' contacts, as they are now. */
  erevos(): ErevosPerson[];
  /** Their messages with a contact, the oldest first. */
  messages(identity: string): Message[];
  /** Opens that contact's chat in the hidden chats, and starts a call in it when asked. */
  open(identity: string, call?: 'voice' | 'video'): void;
  /** The groups of the hidden chats this phone is in, by name. */
  groups?(): Promise<{ id: string; name: string }[]>;
  /** Shows one of those groups in the hidden chats. */
  openGroup?(id: string): void;
  /**
   * Gives a contact of the hidden chats the name of the contact linked to it, while it has none of
   * its own (lib/linked-name.ts), and shows it in them. Returns the name given, or '' (also once
   * they have closed).
   */
  takeName(identity: string, name: string): Promise<string>;
  /** Open only for a call answered with no PIN (app/chat.tsx `callOnly`): it shows no name, and the
   *  place's Matrix account stays as while they are closed (lib/place-networks.ts), as its calls show names. */
  nameless?: boolean;
  /** Whether, while they are open, a message says so with Erevos away: Receive while closed or Say when a message comes. */
  tells?(): boolean;
};

let place: OpenHiddenPlace | null = null;
const listeners = new Set<() => void>();
// How many contacts screens of the hidden chats are over them now.
let screens = 0;

export function setOpenHiddenPlace(open: OpenHiddenPlace | null): void {
  // They closed, or others opened: a damaged page of their messages is named no longer (lock/damaged-files.ts).
  if (open?.space !== place?.space || open?.pocket !== place?.pocket) {
    const now = open ? pageOwner(hiddenHolder(open.pocket), open.space) : '';
    ownersGone((owner) => owner.startsWith('hidden') && owner !== now);
    if (now) ownerShown(now);
  }
  place = open;
  for (const listener of listeners) listener();
}

/**
 * Whether a message in a group of the hidden chats in `pocket` says so, as their contacts' do: with
 * Erevos on the screen (`shown`), with the place receiving while closed (`receives`), or while it is
 * open and says so with Erevos away.
 */
export function placeGroupTells(space: number, pocket: number, shown: boolean, receives: boolean): boolean {
  return shown || receives || (place?.space === space && place.pocket === pocket && !!place.tells?.());
}

export function openHiddenPlace(): OpenHiddenPlace | null {
  return place;
}

export function onHiddenPlaceChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The hidden chats open now, or null; the screen shows again when they open or close. */
export function useOpenHiddenPlace(): OpenHiddenPlace | null {
  const [open, setOpen] = useState(place);
  useEffect(() => {
    setOpen(place);
    return onHiddenPlaceChange(() => setOpen(place));
  }, []);
  return open;
}

/** Counts a contacts screen of the hidden chats while it is open. Returns what to call when it goes. */
export function enterHiddenScreen(): () => void {
  screens++;
  let left = false;
  return () => {
    if (left) return;
    left = true;
    screens--;
  };
}

/** How many contacts screens of the hidden chats are open over them: to dismiss, back to them. */
export function hiddenScreens(): number {
  return screens;
}
