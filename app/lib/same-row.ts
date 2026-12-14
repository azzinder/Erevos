// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { InboxRow } from './inbox';

// The home list draws a chat's row again only when what it shows changes (app/index.tsx
// HomeChatRow): rows are made anew each time the list is read, so they are compared by
// what they hold.

/** Whether two rows show the same: each of their fields the same, an object one by what it holds. */
export function sameRow(a: InboxRow, b: InboxRow): boolean {
  if (a === b) return true;
  const keys = Object.keys(a) as (keyof InboxRow)[];
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys) {
    const x = a[key];
    const y = b[key];
    if (x === y) continue;
    if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object' || JSON.stringify(x) !== JSON.stringify(y)) return false;
  }
  return true;
}
