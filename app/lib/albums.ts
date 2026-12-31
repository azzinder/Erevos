// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Photos sent together (components/photos-sheet.tsx) show as one in the chat: a grid of them, with
// the words they went with under it, in one bubble. Each is still a message of its own, as an
// Erevos from before shows it, so each opens, is answered, forwarded and deleted by itself, and one
// that did not go yet does not hold the others. They say they belong together (`al` in FileMeta,
// lock/attachment-files.ts); their words are a message that answers the first of them, right after
// the last, which an Erevos from before shows as that.

import { randomBytes, toHex } from './crypto';

/** The most photos sent together. */
export const ALBUM_MOST = 20;

// Words so long after the photos are an answer to one, not what they went with.
const WITH_MS = 10 * 60_000;

/** What a row's message is, for the photos sent together. */
export type AlbumView = { tag: string; writer: string; at: number; al?: string; re?: string; words: boolean };

/** `album`: the photos of it, the row's own the first; `said`: the words they went with. */
export type Gathered<M> = { album?: M[]; said?: M };

/**
 * The rows with each album's photos, and its words, gathered at its first: the others leave the
 * list, and `home` says at which row's key each of them is. A photo alone, with no words, stays a
 * row as it was. `see` reads a row's message, null for a row that has none.
 */
export function gatherAlbums<R extends { key: string }, M>(rows: readonly R[], see: (row: R) => { message: M; view: AlbumView } | null): { rows: (R & Gathered<M>)[]; home: Map<string, string> } {
  const home = new Map<string, string>();
  const out: (R & Gathered<M>)[] = [];
  // Each album met, by who wrote it and its mark, at its place among the rows out.
  const met = new Map<string, { row: R & Gathered<M>; first: AlbumView; message: M; last: number }>();
  let latest: { id: string; row: R & Gathered<M>; first: AlbumView; last: number } | null = null;
  for (const row of rows) {
    const seen = see(row);
    if (!seen) {
      latest = null;
      out.push(row);
      continue;
    }
    const { message, view } = seen;
    if (view.al) {
      const id = `${view.writer}|${view.al}`;
      const album = met.get(id);
      if (album && (album.row.album?.length ?? 1) < ALBUM_MOST) {
        album.row.album = [...(album.row.album ?? [album.message]), message];
        album.last = view.at;
        home.set(view.tag, album.row.key);
        latest = { id, ...album };
        continue;
      }
      const copy = { ...row } as R & Gathered<M>;
      const made = { row: copy, first: view, message, last: view.at };
      met.set(id, made);
      latest = { id, ...made };
      out.push(copy);
      continue;
    }
    if (latest && view.words && view.re && view.re === latest.first.tag && view.writer === latest.first.writer && !latest.row.said && view.at - latest.last <= WITH_MS) {
      latest.row.said = message;
      home.set(view.tag, latest.row.key);
      continue;
    }
    latest = null;
    out.push(row);
  }
  return { rows: out, home };
}

/** Where each photo of the grid lies, and how large, in points: as wide as it is given, no more than about as high. */
export type Tile = { left: number; top: number; width: number; height: number };

const GAP = 3;

/**
 * The grid of `sizes` in `wide`: two side by side, or one over the other when both are wide; three
 * as one large and two; more, in rows of two and three. Each photo fills its tile.
 */
export function albumTiles(sizes: readonly { w?: number; h?: number }[], wide: number): { tiles: Tile[]; height: number } {
  const n = sizes.length;
  if (n === 0) return { tiles: [], height: 0 };
  const flat = (i: number) => (sizes[i].w ?? 1) / (sizes[i].h ?? 1) > 1.2;
  const rowsOf: number[] = [];
  if (n === 1) rowsOf.push(1);
  else if (n === 2) rowsOf.push(...(flat(0) && flat(1) ? [1, 1] : [2]));
  else if (n === 3) rowsOf.push(1, 2);
  else {
    // Twos first, the rest in threes: 4 as 2+2, 5 as 2+3, 7 as 2+2+3, 9 as 3+3+3.
    const twos = n % 3 === 0 ? 0 : n % 3 === 2 ? 1 : 2;
    for (let i = 0; i < twos; i++) rowsOf.push(2);
    for (let left = n - twos * 2; left > 0; left -= 3) rowsOf.push(3);
  }
  const tiles: Tile[] = [];
  let top = 0;
  for (const count of rowsOf) {
    const width = (wide - GAP * (count - 1)) / count;
    const height = Math.round(count === 1 ? (wide * 9) / 16 : count === 2 ? width : Math.min(width * 1.15, 110));
    for (let i = 0; i < count; i++) tiles.push({ left: Math.round(i * (width + GAP)), top, width: Math.round(width), height });
    top += height + GAP;
  }
  return { tiles, height: top - GAP };
}

/** The same list, its photos marked to go together when there are two or more of them. */
export function markTogether<T extends { al?: string }>(list: T[], isPhoto: (one: T) => boolean): T[] {
  if (list.filter(isPhoto).length < 2) return [...list];
  const al = toHex(randomBytes(8));
  return list.map((one) => (isPhoto(one) ? { ...one, al } : one));
}
