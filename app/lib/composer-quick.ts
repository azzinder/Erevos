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
/** How long the bar takes to grow to its tiles or back, and the chat above it to make room, ms (#175): as long as it takes to come round. */
export const GLIDE_MS = FLIP_BACK_MS;
/** How long the panel under the turned bar takes to open from «More», and the chat above it to make room, ms (#252). */
export const MORE_OPEN_MS = 460;
/** How long it takes to close again from «Fewer», ms (#252). */
export const MORE_CLOSE_MS = 340;

/** How many coloured tiles stand in a row of the turned bar (#169). */
export const TILE_COLUMNS = 4;

/** The tiles in the order the grid shows them: the one that went over «✕», the top row, the one over the microphone, the bottom row. */
export function quickOrder<T>(places: { top: T[]; bottom: T[]; overClose: T | null; overMic: T | null }): T[] {
  return [places.overClose, ...places.top, places.overMic, ...places.bottom].filter((tile): tile is T => tile !== null);
}

// Each kind of tile its own colour (#169, his card 12-11 «Χρωματιστά πλακίδια»), the same in light and
// dark, deep enough for a white sign on it (3:1 at least, checks/composer-quick.check.ts).
export const TILE_COLORS: Readonly<Record<string, string>> = {
  later: '#5b4cff',
  camera: '#f2551f',
  video: '#e0457b',
  photo: '#1a8cf0',
  file: '#5f6b8a',
  timer: '#8a3df0',
  place: '#0f9159',
  sticker: '#b87400',
  reminder: '#e83e6b',
  poll: '#0e9a9a',
  collection: '#4b5563',
  contact: '#b45309',
  talkie: '#2563eb',
  sms: '#64748b',
  quiet: '#6d28d9',
  sketch: '#c026d3',
  // The panel's own tiles (#249, his 12-17: «όλα χρωματιστά όπως τα πάνω»): each its own colour too,
  // near its kind's (the photos' blues, the camera's orange) so they read as one family.
  'hidden-photo': '#3949ab',
  'once-photo': '#0369a1',
  'once-camera': '#c2410c',
  'once-voice': '#4338ca',
  paper: '#8b5a2b',
  stick: '#047857',
  nudge: '#b91c1c',
  card: '#a16207',
};

/**
 * The order the «+» panel shows its tiles in (#249, his 12-17 «σε μια πιο λογική σειρά»): first what
 * is photographed or recorded, then what is a file or drawn, then the rest one sends (a place, a poll,
 * a contact, a nudge, a reminder). A tile not named here goes last, in the order it came.
 */
export const PANEL_ORDER: readonly string[] = [
  'photo',
  'camera',
  'video',
  'hidden-photo',
  'once-photo',
  'once-camera',
  'once-voice',
  'file',
  'collection',
  'paper',
  'stick',
  'sketch',
  'sticker',
  'place',
  'poll',
  'card',
  'nudge',
  'reminder',
];

/** The panel's tiles in PANEL_ORDER; the rest after, as they came. */
export function panelOrder<T extends { key: string }>(tiles: readonly T[]): T[] {
  const at = (key: string) => {
    const i = PANEL_ORDER.indexOf(key);
    return i < 0 ? PANEL_ORDER.length : i;
  };
  return tiles
    .map((tile, i) => ({ tile, i }))
    .sort((a, b) => at(a.tile.key) - at(b.tile.key) || a.i - b.i)
    .map(({ tile }) => tile);
}

/** A tile's colour by its key, else by its sign, else the accent. */
export function tileColor(key: string, icon: string, accent: string): string {
  return TILE_COLORS[key] ?? TILE_COLORS[icon] ?? accent;
}
