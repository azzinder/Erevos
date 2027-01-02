// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { itemThere, openItem, type CollectionItem } from '../lock/collection-data';
import { cardFace, passFace, type CardFace } from './card-face';
import { MOST_CARD, readCard } from './collection-card';
import { fileLook } from './collection-view';
import { isPassesFile, MOST_PASS, readPass } from './pkpass';

// The faces of the cards and passes the list shows (lib/card-face.ts), each read from its own
// encrypted file as the list shows, one at a time, and held in memory only: the catalogue says
// nothing of a card's colour, kind or number, so nothing of them goes to an older Erevos or is left
// behind by one. Let go of with everything else once the space locks or the Collection closes. A
// file that is not on this device is not fetched for its face: the list shows its name, and it is
// looked for again each time the list is read.

const faces = new Map<string, CardFace | 'unread'>();
let round = 0;

/** The face of a card read already; null while it is not read, or cannot be. */
export function faceOf(item: CollectionItem): CardFace | null {
  const face = faces.get(item.file.id);
  return face && face !== 'unread' ? face : null;
}

/** Reads the faces not read yet of `items`, telling `each` after every one, until the function it gives is called. One damaged, too large or not here does not stop the others. */
export function readFaces(items: CollectionItem[], each: () => void, open: typeof openItem = openItem, there: typeof itemThere = itemThere): () => void {
  let live = true;
  const mine = round;
  const on = () => live && mine === round;
  void (async () => {
    for (const item of items) {
      if (!on()) return;
      const id = item.file.id;
      if (faces.has(id)) continue;
      const look = fileLook(item);
      const card = look === 'card';
      if ((!card && look !== 'pass') || isPassesFile(item.file.name, item.file.mime) || item.file.size > (card ? MOST_CARD * 2 : MOST_PASS)) continue;
      try {
        if (!(await there(item))) continue;
        const bytes = await open(item);
        if (!bytes) continue;
        const face = card ? cardFace(readCard(bytes)) : passFace(await readPass(bytes));
        // Let go of meanwhile (the space locked): nothing is kept.
        if (mine !== round) return;
        faces.set(id, face);
      } catch {
        if (mine !== round) return;
        // Damaged: not read again while the Collection is open; its own screen says what is wrong.
        faces.set(id, 'unread');
      }
      if (on()) each();
    }
  })();
  return () => {
    live = false;
  };
}

/** Lets go of every face. */
export function dropFaces(): void {
  round++;
  faces.clear();
}
