// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { clearListNote, heardListTicks, listNote } from '../modules/erevos-widget';

/**
 * What the phone's home screen keeps of notes (lib/note-widget.ts) goes, the note and the boxes
 * ticked on any, except of the note `keep`: of a space that no longer opens, nothing else would take
 * it away, and it would go on saying what was there.
 */
export function dropListNotes(keep: string | null): void {
  const there = listNote();
  if (!there) return;
  if (there.id && there.id !== keep) clearListNote();
  for (const id of new Set(there.ticks.map((one) => one.id))) {
    if (id !== keep) heardListTicks(id, Math.max(...there.ticks.map((one) => (one.id === id ? one.n : 0))));
  }
}
