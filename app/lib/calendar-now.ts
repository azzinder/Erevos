// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { NotesPlace } from '../lock/myself-data';
import { currentSpace } from '../lock/keys';
import { followChanges } from './calendar-changes';
import { sendQuietly } from './send-quietly';

// When the changes of events sent to chats are looked for (lib/calendar-changes.ts): as Erevos comes
// to the screen with a space open, once in EVERY_MS at most.

const EVERY_MS = 10 * 60_000;
let looked = 0;

/** As Erevos comes to the screen with a space open. */
export function followNow(now = Date.now()): void {
  if (now - looked < EVERY_MS) return;
  let place: NotesPlace;
  try {
    place = { holder: 'space', ...currentSpace() };
  } catch {
    return;
  }
  looked = now;
  void followChanges(place, undefined, sendQuietly).catch(() => undefined);
}
