// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The home screen's search (app/index.tsx) closes by itself (#225), so nothing of it is left to
// close by hand once it has done its work. While it is open the home screen is not as usual (no
// tiles at the top, no bar at the bottom), and coming back from a chat it found, that is what waited:
//  - as the home screen goes out of view (a chat or a message it found opened, the hidden chats its
//    PIN opened, any other screen) it closes, once that screen covers the home screen, so the list
//    is not seen to change under it;
//  - as its field loses the keyboard with nothing in it, it closes too: not while the keyboard only
//    went to one of its own controls (a chip of its filters, in a browser), nor while a list of
//    its filters is open over it («In which chat», «From whom»), which are the search still;
//  - as the password screen comes in front of the home screen, which stays drawn behind it (#220),
//    it closes and what was typed is let go: it may be a PIN of hidden chats or another space's
//    password, typed wrong, and showed again once the same space opened (components/behind-lock.tsx
//    AtLock). The PIN asked by New chat held down goes the same way.
// A chat that opens beside the list (the wide layout) leaves the home screen in view, and its
// search as it is. With something typed or chosen and the home screen in view it stays, as it
// says what the list shows: ✕, Back or its button close it then.

/** How long after the home screen went out of view its search closes: once the screen that opened covers it (ms). */
export const SEARCH_CLOSES_AFTER_MS = 450;

/**
 * Whether the search still has the keyboard's attention, a moment after its field lost it: the
 * field has it again, a list of its filters is open over it, or it went to one of the search's own
 * controls (`inside`, focusInside). Then nothing closes, and its filters stay.
 */
export function searchKept(field: boolean, choosing: boolean, inside: boolean): boolean {
  return field || choosing || inside;
}

/**
 * In a browser, whether the keyboard is on something inside `frame` (its element): one of its own
 * controls. On a phone nothing but a field takes the keyboard, and none is asked: false.
 */
export function focusInside(frame: unknown): boolean {
  const page = (globalThis as { document?: { activeElement?: unknown; body?: unknown } }).document;
  if (!page || !frame) return false;
  const active = page.activeElement;
  if (!active || active === page.body) return false;
  const contains = (frame as { contains?: (other: unknown) => boolean }).contains;
  return typeof contains === 'function' && contains.call(frame, active) === true;
}

/** Whether a search has nothing in it: nothing typed but spaces, and no kind, chat or person chosen. */
export function searchEmpty(query: string, filtering: boolean): boolean {
  return query.trim() === '' && !filtering;
}

/** What the filters are after the search closed: none; the same ones when there were none, so nothing is drawn again for it. */
export function filtersClosed<T extends object>(was: T, filtering: boolean): T | Record<string, never> {
  return filtering ? {} : was;
}
