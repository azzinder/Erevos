// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { loadBin, type NotesPlace } from '../lock/myself-data';
import { hiddenHolder } from '../lock/sealed-file';
import { onHiddenPlaceChange, openHiddenPlace } from './hidden-contacts';
import { myselfPlace } from './myself';

// The notes deleted more than 30 days ago go for good (#314, lock/myself-data.ts BIN_FOR_MS), with
// their photos, files and voice messages, whether or not anyone looks at the Trash: as the space
// opens, as its hidden chats do, and while they stay open. Closed, no key here opens what they are in.

/** How often, while the space stays open. */
export const SWEEP_MS = 6 * 60 * 60 * 1000;

/** While a space is open (app/_layout.tsx): its Trash, and that of the hidden chats open in it. The return value stops it. */
export function startBinSweep(every = SWEEP_MS): () => void {
  // The space's own now: another may be the open one by the time it is next looked at, and then this has stopped.
  const space = myselfPlace();
  const sweep = (place: NotesPlace) => void loadBin(place).catch(() => undefined);
  const hidden = () => {
    const open = openHiddenPlace();
    if (open) sweep({ holder: hiddenHolder(open.pocket), space: open.space, key: open.key });
  };
  const all = () => {
    sweep(space);
    hidden();
  };
  all();
  const off = onHiddenPlaceChange(hidden);
  const timer = setInterval(all, every);
  return () => {
    clearInterval(timer);
    off();
  };
}
