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

// For each line of `a`, the line of `b` it stays as (the longest common lines), or -1 where it went.
function matches(a: string[], b: string[]): number[] {
  // By a table: notes are short (8000 characters at most).
  const n = a.length;
  const m = b.length;
  const table: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  const out = new Array<number>(n).fill(-1);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out[i] = j;
      i++;
      j++;
    } else if (table[i + 1][j] >= table[i][j + 1]) i++;
    else j++;
  }
  return out;
}

const sameLines = (a: string[], b: string[]) => a.length === b.length && a.every((line, i) => line === b[i]);

/**
 * Joins two changes (`ours`, `theirs`) of the same words (`base`), as diff3 does: between the lines
 * all three keep, each change is taken where only one side made it; where both changed the same
 * lines differently, ours then theirs. `clashed` says whether that happened.
 */
export function mergeLines(base: string, ours: string, theirs: string): { text: string; clashed: boolean } {
  if (ours === theirs || theirs === base) return { text: ours, clashed: false };
  if (ours === base) return { text: theirs, clashed: false };
  const b = base.split('\n');
  const o = ours.split('\n');
  const t = theirs.split('\n');
  const mo = matches(b, o);
  const mt = matches(b, t);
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
