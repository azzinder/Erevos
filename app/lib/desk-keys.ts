// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { mark } from './i18n';

// The keys Erevos answers to on a computer (components/desk-keys.tsx): in the desktop app and in a
// browser, which keeps Ctrl+Tab for its own tabs, so Alt+↓ and Alt+↑ do the same in both. On a Mac
// ⌘ works as Ctrl does. ↑ in an empty field is the message bar's own (components/composer.tsx).

export type DeskKey = 'search' | 'next' | 'before' | 'keys';

type Pressed = { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; shiftKey?: boolean; isComposing?: boolean };

/** What the keys pressed ask for, or null: a letter being put together (an accent, a kana) never counts. */
export function deskKey(event: Pressed): DeskKey | null {
  if (event.isComposing) return null;
  const command = !!event.ctrlKey !== !!event.metaKey;
  const key = event.key.toLowerCase();
  if (event.altKey) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return null;
    return key === 'arrowdown' ? 'next' : key === 'arrowup' ? 'before' : null;
  }
  if (event.ctrlKey && !event.metaKey && key === 'tab') return event.shiftKey ? 'before' : 'next';
  if (!command || event.shiftKey) return null;
  // On a Greek keyboard the K key types κ: the same key.
  if (key === 'k' || key === 'κ') return 'search';
  return key === '/' ? 'keys' : null;
}

/** The place `by` steps from `at` in a list of `count`, round its ends; from none, its first or its last. */
export function stepIn(count: number, at: number, by: 1 | -1): number {
  if (count === 0) return -1;
  if (at < 0) return by > 0 ? 0 : count - 1;
  return (at + by + count) % count;
}

/** The keys, for the list of them: what is pressed, and what it does. */
export const DESK_KEYS: { keys: string; does: string }[] = [
  { keys: 'Ctrl+K', does: mark('Search the chats') },
  { keys: 'Ctrl+Tab · Alt+↓', does: mark('The next chat') },
  { keys: 'Ctrl+Shift+Tab · Alt+↑', does: mark('The chat before') },
  { keys: '↑', does: mark('In an empty field, change your last message') },
  { keys: 'Enter', does: mark('Send') },
  { keys: 'Shift+Enter', does: mark('A new line') },
  { keys: 'Ctrl+/', does: mark('This list') },
];
