// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { addToCollection, carryMarks, deleteItems, renameItem, type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { bytesSource } from './attachments';
import { CARD_MIME, cardBytes, cardFileName, type Card } from './collection-card';

// Cards the owner makes (lib/collection-card.ts, components/card-maker.tsx), kept in the
// Collection as any file is, encrypted: a new one in the folder open, with the small picture of its
// front for the list; a changed one in the place of the one it was, a favourite and used as it
// was (lock/collection-data.ts carryMarks).

/** Keeps a new card in the Collection, in `folder`, with `thumb` (its front's small picture) for the list. Throws CardError when it cannot be kept as it is. */
export function keepCard(place: CollectionPlace, card: Card, { folder = '', thumb }: { folder?: string; thumb?: Uint8Array } = {}): Promise<CollectionItem> {
  const bytes = cardBytes(card);
  return addToCollection(place, bytesSource(bytes), { name: cardFileName(card.name), mime: CARD_MIME, kind: 'file' }, { folder, thumb });
}

/** Keeps a card changed in the place of `old`: next to it, a favourite and used as it was, then `old` deleted, named for its name. */
export async function keepCardChange(place: CollectionPlace, old: CollectionItem, card: Card, thumb?: Uint8Array): Promise<CollectionItem> {
  const made = await keepCard(place, card, { folder: old.folder, thumb });
  await carryMarks(place, old.id, made.id);
  await deleteItems(place, [old.id]);
  const name = cardFileName(card.name);
  if (made.file.name === name) return made;
  await renameItem(place, made.id, name);
  return { ...made, file: { ...made.file, name } };
}
