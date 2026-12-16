// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { sha256Bytes, toHex, utf8Encode } from './crypto';

// When the same note of Chat with myself was changed on two of the account's devices before they
// heard of each other (#231), its words are joined line by line, as git joins two changes to a file
// (lock/myself-data.ts mergeNotes): what each changed of the words both had (`base`) is kept. Where
// both changed the same lines, differently, both versions stay, one after the other, so nothing is
// lost; the note then says so. A device knows the words both had by their fingerprint (`baseOf`):
// each change carries those of the words the note had before (Note.a), so a device holding any of
// them takes the change as later, and one that changed them too joins the two from them.

/** The fingerprint of a note's words, as a change carries it: what the words it changed were. */
export function baseOf(text: string): string {
  return toHex(sha256Bytes(utf8Encode(text))).slice(0, 16);
}

/**
 * The most cells the table of matching lines may have (lines changed in one by lines changed in
 * the other, after those alike at the start and the end): 2 bytes each, so 8 MB at most. Past it
 * the two changes are not joined, and both stay as they are (lock/myself-data.ts).
 */
export const MAX_MERGE_CELLS = 4_000_000;

// For each line of `a`, the line of `b` it stays as (the longest common lines), or -1 where it went;
// null when the lines between those alike at the start and the end need more than MAX_MERGE_CELLS.
export function matches(a: string[], b: string[]): number[] | null {
  const out = new Array<number>(a.length).fill(-1);
  // Those alike at the start and the end first: most changes are a few lines in the middle.
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) {
    out[start] = start;
    start++;
  }
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
    out[endA] = endB;
  }
  const n = endA - start;
  const m = endB - start;
  if (n === 0 || m === 0) return out;
  if ((n + 1) * (m + 1) > MAX_MERGE_CELLS) return null;
  // By one flat table of 16-bit counts (a note has at most 8001 lines): row i, column j at i * (m + 1) + j.
  const w = m + 1;
  const table = new Uint16Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) {
    const line = a[start + i];
    for (let j = m - 1; j >= 0; j--) {
      table[i * w + j] = line === b[start + j] ? table[(i + 1) * w + j + 1] + 1 : Math.max(table[(i + 1) * w + j], table[i * w + j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[start + i] === b[start + j]) {
      out[start + i] = start + j;
      i++;
      j++;
    } else if (table[(i + 1) * w + j] >= table[i * w + j + 1]) i++;
    else j++;
  }
  return out;
}

const sameLines = (a: string[], b: string[]) => a.length === b.length && a.every((line, i) => line === b[i]);

/**
 * Joins two changes (`ours`, `theirs`) of the same words (`base`), as diff3 does: between the lines
 * all three keep, each change is taken where only one side made it; where both changed the same
 * lines differently, ours then theirs. `clashed` says whether that happened. Null when the lines
 * changed are too many to tell within MAX_MERGE_CELLS: then nothing is joined.
 */
export function mergeLines(base: string, ours: string, theirs: string): { text: string; clashed: boolean } | null {
  if (ours === theirs || theirs === base) return { text: ours, clashed: false };
  if (ours === base) return { text: theirs, clashed: false };
  const b = base.split('\n');
  const o = ours.split('\n');
  const t = theirs.split('\n');
  const mo = matches(b, o);
  const mt = mo && matches(b, t);
  // Too many lines changed to tell, within the room it may take: not joined.
  if (!mo || !mt) return null;
  const out: string[] = [];
  let clashed = false;
  // The last line kept by all three, in each: -1 before the first.
  let bi = -1;
  let oi = -1;
  let ti = -1;
  const take = (nb: number, no: number, nt: number) => {
    const cb = b.slice(bi + 1, nb);
    const co = o.slice(oi + 1, no);
    const ct = t.slice(ti + 1, nt);
    if (sameLines(co, cb)) out.push(...ct);
    else if (sameLines(ct, cb) || sameLines(co, ct)) out.push(...co);
    else {
      clashed = true;
      out.push(...co, ...ct);
    }
  };
  for (let i = 0; i < b.length; i++) {
    // A line all three keep, after those kept before it on each side.
    if (mo[i] > oi && mt[i] > ti) {
      take(i, mo[i], mt[i]);
      out.push(b[i]);
      bi = i;
      oi = mo[i];
      ti = mt[i];
    }
  }
  take(b.length, o.length, t.length);
  return { text: out.join('\n'), clashed };
}
