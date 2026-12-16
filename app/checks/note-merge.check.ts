// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Joining a note changed on two devices (lib/note-merge.ts, lock/myself-data.ts mergeNotes) within
// a bounded room: the same joins as the full table gave, on thousands of random changes; a note of
// thousands of short lines changed all over on both sides is not joined, quickly, and nothing of
// either is cut or lost: theirs stays the note, ours a note of its own after it.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { blobs, files } from './files-memory';
import { randomBytes } from '../lib/crypto';
import { baseOf, matches, MAX_MERGE_CELLS, mergeLines } from '../lib/note-merge';
import { addNote, editNote, loadNotes, MAX_NOTE_TEXT, mergeNotes, newNoteId, noteHistory, type NoteCame, type NotesPlace } from '../lock/myself-data';

// The join as it was, by the whole table of lines (before MAX_MERGE_CELLS): what it gives is the reference.
function oldMatches(a: string[], b: string[]): number[] {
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

// How many lines of `a` stay in `b` as `out` says, checked to be in order and the same lines.
function kept(a: string[], b: string[], out: number[]): number {
  let last = -1;
  let n = 0;
  out.forEach((j, i) => {
    if (j < 0) return;
    assert.ok(j > last, 'in order');
    assert.equal(a[i], b[j], 'the same line');
    last = j;
    n++;
  });
  return n;
}

// A seeded random, so a failure comes again the same.
function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return s / 0x100000000;
  };
}

function changed(lines: string[], rnd: () => number, words: string[]): string[] {
  const out = [...lines];
  const edits = Math.floor(rnd() * 5);
  for (let e = 0; e < edits; e++) {
    const at = Math.floor(rnd() * (out.length + 1));
    const kind = rnd();
    const line = words[Math.floor(rnd() * words.length)];
    if (kind < 0.35) out.splice(at, 0, line);
    else if (kind < 0.7 && out.length > 0) out.splice(Math.min(at, out.length - 1), 1);
    else if (out.length > 0) out[Math.min(at, out.length - 1)] = line;
  }
  return out;
}

test('fuzz: as many lines kept as the whole table kept, in order, on 5000 random pairs', () => {
  const rnd = random(231);
  const words = ['a', 'b', 'c', '- [ ] milk', '- [x] milk', '', 'tea'];
  for (let round = 0; round < 5000; round++) {
    const a = Array.from({ length: Math.floor(rnd() * 14) }, () => words[Math.floor(rnd() * words.length)]);
    const b = changed(a, rnd, words);
    const now = matches(a, b);
    assert.ok(now);
    assert.equal(kept(a, b, now), kept(a, b, oldMatches(a, b)), JSON.stringify({ a, b }));
  }
});

test('fuzz: nothing either side added is lost, and one side alone is taken as it is, on 5000 random changes', () => {
  const rnd = random(4);
  const words = ['x', 'y', 'z', '', '- [ ] tea'];
  const count = (list: string[], line: string) => list.filter((l) => l === line).length;
  for (let round = 0; round < 5000; round++) {
    const base = Array.from({ length: 1 + Math.floor(rnd() * 10) }, () => words[Math.floor(rnd() * words.length)]).join('\n');
    const ours = changed(base.split('\n'), rnd, words).join('\n');
    const theirs = changed(base.split('\n'), rnd, words).join('\n');
    const joined = mergeLines(base, ours, theirs);
    assert.ok(joined, 'small changes are always joined');
    const [b, o, t, out] = [base, ours, theirs, joined.text].map((x) => x.split('\n'));
    for (const line of new Set([...o, ...t])) {
      const added = Math.max(count(o, line), count(t, line)) - count(b, line);
      if (added > 0) assert.ok(count(out, line) >= added, JSON.stringify({ base, ours, theirs, out: joined.text, line }));
    }
    assert.deepEqual(mergeLines(base, ours, base), { text: ours, clashed: false });
    assert.deepEqual(mergeLines(base, base, theirs), { text: theirs, clashed: false });
    assert.deepEqual(mergeLines(base, ours, ours), { text: ours, clashed: false });
  }
});

test('thousands of short lines changed all over on both sides: not joined, at once, in bounded room', () => {
  const lines = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('\n');
  // 4000 lines of one letter each: a note at its longest, MAX_NOTE_TEXT characters.
  const base = lines(4000, (i) => String.fromCharCode(97 + (i % 26)));
  assert.ok(base.length < MAX_NOTE_TEXT);
  const ours = lines(4000, (i) => String.fromCharCode(97 + ((i * 7) % 26)));
  const theirs = lines(4000, (i) => String.fromCharCode(97 + ((i * 11) % 26)));
  assert.ok(4001 * 4001 > MAX_MERGE_CELLS);
  const at = Date.now();
  assert.equal(mergeLines(base, ours, theirs), null);
  assert.ok(Date.now() - at < 2000, `${Date.now() - at} ms`);
  // A change in the middle of the same long note on each side: what is alike at both ends is not
  // counted, so it is joined, quickly.
  const b = base.split('\n');
  const o = [...b];
  o[1000] = 'ours';
  const t = [...b];
  t[3000] = 'theirs';
  const start = Date.now();
  const joined = mergeLines(base, o.join('\n'), t.join('\n'));
  assert.ok(joined && !joined.clashed);
  const out = joined.text.split('\n');
  assert.equal(out[1000], 'ours');
  assert.equal(out[3000], 'theirs');
  assert.ok(Date.now() - start < 2000);
});

test('a note changed all over on two devices: theirs stays the note, ours a note of its own after it, nothing cut', async () => {
  files.clear();
  blobs.clear();
  const mine: NotesPlace = { holder: 'space', space: 0, key: randomBytes(32) };
  const lines = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('\n');
  const base = lines(3000, (i) => String.fromCharCode(97 + (i % 26)));
  const note = await addNote(mine, { id: newNoteId(), at: 1000, text: base });
  const ours = lines(3000, (i) => String.fromCharCode(97 + ((i * 7) % 26)));
  await editNote(mine, note.id, ours, false);
  const theirs = lines(3000, (i) => String.fromCharCode(97 + ((i * 11) % 26)));
  const came: NoteCame = { note: { id: note.id, at: 1000, text: theirs, v: Date.now() + 1000, a: [baseOf(base)] }, make: async () => ({}) };
  await mergeNotes(mine, [came], []);
  const all = await loadNotes(mine);
  assert.equal(all.length, 2);
  assert.equal(all[0].id, note.id);
  assert.equal(all[0].text, theirs);
  assert.equal(all[1].text, ours);
  assert.equal(all[1].k, true);
  assert.deepEqual(all[1].kv, [baseOf(ours), baseOf(theirs)]);
  // Made here, it goes to the other devices.
  assert.equal(all[1].o, true);
  // Both versions kept, to show side by side.
  assert.ok((await noteHistory(mine, all[1].id)).some((v) => v.text === theirs));
  assert.ok((await noteHistory(mine, note.id)).some((v) => v.text === ours));
  // Two changes that join past MAX_NOTE_TEXT: not cut, apart too.
  files.clear();
  const long = await addNote(mine, { id: newNoteId(), at: 1000, text: 'base' });
  const big = 'o'.repeat(MAX_NOTE_TEXT - 10);
  await editNote(mine, long.id, big, false);
  const there = 't'.repeat(MAX_NOTE_TEXT - 10);
  await mergeNotes(mine, [{ note: { id: long.id, at: 1000, text: there, v: Date.now() + 1000, a: [baseOf('base')] }, make: async () => ({}) }], []);
  const both = await loadNotes(mine);
  assert.deepEqual(both.map((n) => n.text), [there, big]);
  // Joined within the room: one note, the two versions said, both among its versions.
  files.clear();
  const small = await addNote(mine, { id: newNoteId(), at: 1000, text: 'plain' });
  await editNote(mine, small.id, 'plain, here', false);
  await mergeNotes(mine, [{ note: { id: small.id, at: 1000, text: 'plain, there', v: Date.now() + 1000, a: [baseOf('plain')] }, make: async () => ({}) }], []);
  const one = await loadNotes(mine);
  assert.equal(one.length, 1);
  assert.equal(one[0].text, 'plain, here\nplain, there');
  assert.deepEqual(one[0].kv, [baseOf('plain, here'), baseOf('plain, there')]);
  const versions = (await noteHistory(mine, small.id)).map((v) => v.text);
  assert.ok(versions.includes('plain, here') && versions.includes('plain, there'));
  // Changed again, neither k nor kv stays.
  const again = await editNote(mine, small.id, 'one');
  assert.equal(again?.k, undefined);
  assert.equal(again?.kv, undefined);
});

test('the chat: Compare the two versions shows them side by side, the lines the other lacks marked, Keep this one', async () => {
  const { readFileSync } = await import('node:fs');
  const chat = readFileSync(new URL('../components/myself-chat.tsx', import.meta.url), 'utf8');
  assert.match(chat, /if \(!note\.pin && note\.k && note\.kv\) actions\.push\(\{ title: t\('Compare the two versions'\)/);
  // From its words and its versions here, by the fingerprints it keeps.
  assert.match(chat, /setComparing\(\{ note, ours: find\(note\.kv\[0\]\), theirs: find\(note\.kv\[1\]\), apart: baseOf\(note\.text\) === note\.kv\[0\] \}\)/);
  // Side by side: one row of two columns, each as wide.
  assert.match(chat, /compare: \{\n\s+flexDirection: 'row',/);
  assert.match(chat, /compareSide: \{\n\s+flex: 1,\n\s+minWidth: 0,/);
  assert.match(chat, /side\.other !== null && !others\.has\(line\) \? \{ backgroundColor: withAlpha\(colors\.primary, 0\.22\) \}/);
  // Keep this one puts that version back, as Earlier versions does; not for two notes set apart.
  assert.match(chat, /side\.text !== null && !comparing\.apart \? <Button title=\{t\('Keep this one'\)\}[^\n]*putBack\(comparing\.note, side\.text!\)/);
});
