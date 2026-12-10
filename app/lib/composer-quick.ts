// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// "+" opened on an empty field (#150, components/composer.tsx): the bar turns over like a card,
// with round buttons for the panel's quickest tiles on its other face (his words 12-10): a video,
// the camera, a photo in the middle of the top row (where the chat has them, else the next of its
// tiles), the place, a sticker and a reminder in the middle of the bottom row beside "✕" and the
// microphone, and one more over each of those two, from the panel's ways: Send later over "✕", a
// disappearing message over the microphone (a poll, and the Collection or a contact card, where the
// chat has no such ways). Never two in the rows with the same icon.

/** How many round buttons stand in a row's middle, between "✕" and the microphone. */
export const QUICK_ROW = 3;
/** How many there are at most: two middles, and one over "✕" and one over the microphone. */
export const QUICK_COUNT = 8;

const ABOVE = ['video', 'camera', 'photo'];
const BELOW = ['place', 'sticker', 'reminder'];
const OVER_CLOSE = ['later', 'poll'];
const OVER_MIC = ['vanish', 'collection', 'card'];

/**
 * The panel's tiles that show as "+" opens, by place: `top` and `bottom` the rows' middles, `overClose`
 * and `overMic` the one over "✕" and the one over the microphone (null where there is none to put).
 */
export function quickTiles<T extends { key: string; icon: string }>(
  tiles: readonly T[],
  ways: readonly T[] = [],
): { top: T[]; bottom: T[]; overClose: T | null; overMic: T | null } {
  const used: T[] = [];
  const fits = (tile: T | undefined): tile is T => !!tile && !used.includes(tile) && !used.some((one) => one.icon === tile.icon);
  const take = (keys: readonly string[], most: number, list: T[], others: readonly string[] = []) => {
    for (const key of keys) {
      const tile = tiles.find((one) => one.key === key);
      if (list.length < most && fits(tile)) {
        list.push(tile);
        used.push(tile);
      }
    }
    for (const tile of tiles) {
      if (list.length < most && !others.includes(tile.key) && fits(tile)) {
        list.push(tile);
        used.push(tile);
      }
    }
    return list;
  };
  const spare = [...BELOW, ...OVER_CLOSE, ...OVER_MIC];
  const top = take(ABOVE, QUICK_ROW, [], spare);
  const bottom = take(BELOW, QUICK_ROW, [], [...OVER_CLOSE, ...OVER_MIC]);
  // The sides by kind only, a way first: none there is better than one out of place.
  const side = (keys: readonly string[]): T | null => {
    for (const key of keys) {
      const found = ways.find((one) => one.key === key) ?? tiles.find((one) => one.key === key);
      if (found && !used.includes(found)) {
        used.push(found);
        return found;
      }
    }
    return null;
  };
  const overClose = side(OVER_CLOSE);
  const overMic = side(OVER_MIC);
  return { top, bottom, overClose, overMic };
}

/** How long the bar takes to turn a quarter, edge on, speeding up and fading, ms. */
export const FLIP_AWAY_MS = 420;
/** How long it takes to turn the rest of the way to its other face, slowing down and coming back into view, ms. */
export const FLIP_BACK_MS = 520;
/** How long a quick button held down shows its name over it, ms. */
export const NAME_SHOWN_MS = 1600;
